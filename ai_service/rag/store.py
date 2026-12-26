"""PostgreSQL/pgvector access for the course assistant.

Chunks are stored in ``document_chunks`` (one row per chunk, linked to the uploaded
``session_materials`` row). Course, class and session metadata are not copied into the
chunk: they are joined from the LMS tables at query time, so renaming a session or a
material is reflected in citations without re-ingesting.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Sequence
from uuid import UUID

import psycopg
from pgvector.psycopg import register_vector
from psycopg.rows import dict_row

from .chunking import Chunk


@dataclass(frozen=True)
class MaterialRecord:
    material_id: str
    title: str
    original_filename: str | None
    storage_key: str | None
    mime_type: str | None
    session_id: str
    session_number: int
    session_title: str
    class_id: str
    class_code: str
    course_title: str


@dataclass(frozen=True)
class RetrievedChunk:
    chunk_id: str
    material_id: str
    material_title: str
    original_filename: str | None
    session_number: int
    session_title: str
    page_number: int | None
    content: str
    similarity: float
    # Last page of a run of consecutive pages with this same text (None: a single page).
    page_end: int | None = None


_MATERIAL_SELECT = """
SELECT sm.id::text AS material_id, sm.title, sm.original_filename, sm.storage_key, sm.mime_type,
       cs.id::text AS session_id, cs.session_number, cs.title AS session_title,
       cc.id::text AS class_id, cc.class_code, c.title AS course_title
FROM session_materials sm
JOIN course_sessions cs ON cs.id = sm.session_id
JOIN course_classes cc ON cc.id = cs.class_id
JOIN courses c ON c.id = cc.course_id
"""


class VectorStore:
    def __init__(self, database_url: str) -> None:
        self._database_url = database_url

    def connect(self) -> psycopg.Connection:
        connection = psycopg.connect(self._database_url, row_factory=dict_row)
        register_vector(connection)
        return connection

    def get_material(self, material_id: UUID | str) -> MaterialRecord | None:
        with self.connect() as connection:
            row = connection.execute(_MATERIAL_SELECT + " WHERE sm.id = %s", (str(material_id),)).fetchone()
        return MaterialRecord(**row) if row else None

    def list_class_materials(self, class_id: UUID | str) -> list[MaterialRecord]:
        with self.connect() as connection:
            rows = connection.execute(
                _MATERIAL_SELECT + " WHERE cc.id = %s ORDER BY cs.session_number, sm.position",
                (str(class_id),),
            ).fetchall()
        return [MaterialRecord(**row) for row in rows]

    def replace_chunks(
        self, material_id: str, chunks: Sequence[Chunk], embeddings: Sequence[Sequence[float]]
    ) -> int:
        """Atomically replace every chunk of one material (re-ingesting is idempotent)."""
        if len(chunks) != len(embeddings):
            raise ValueError("each chunk needs exactly one embedding")
        import numpy as np

        with self.connect() as connection, connection.transaction():
            connection.execute("SELECT id FROM session_materials WHERE id = %s FOR UPDATE", (material_id,))
            connection.execute("DELETE FROM document_chunks WHERE material_id = %s", (material_id,))
            with connection.cursor() as cursor:
                cursor.executemany(
                    """INSERT INTO document_chunks (material_id, chunk_index, content, page_number, embedding)
                       VALUES (%s, %s, %s, %s, %s)""",
                    [
                        (material_id, chunk.chunk_index, chunk.content, chunk.page_number,
                         np.asarray(vector, dtype=np.float32))
                        for chunk, vector in zip(chunks, embeddings)
                    ],
                )
        return len(chunks)

    def delete_chunks(self, material_id: str) -> int:
        with self.connect() as connection:
            result = connection.execute("DELETE FROM document_chunks WHERE material_id = %s", (material_id,))
            return result.rowcount

    def material_chunks(self, material_id: str, limit: int, offset: int) -> tuple[int, list[dict]]:
        with self.connect() as connection:
            total = connection.execute(
                "SELECT count(*) AS n FROM document_chunks WHERE material_id = %s", (material_id,)
            ).fetchone()["n"]
            rows = connection.execute(
                """SELECT chunk_index, page_number, content, embedding IS NOT NULL AS has_embedding
                   FROM document_chunks WHERE material_id = %s ORDER BY chunk_index LIMIT %s OFFSET %s""",
                (material_id, limit, offset),
            ).fetchall()
        return total, rows

    def class_index_status(self, class_id: str) -> list[dict]:
        with self.connect() as connection:
            return connection.execute(
                """SELECT sm.id::text AS material_id, sm.title, cs.session_number,
                          count(dc.id) AS chunks, count(DISTINCT dc.page_number) AS pages
                   FROM session_materials sm
                   JOIN course_sessions cs ON cs.id = sm.session_id
                   LEFT JOIN document_chunks dc ON dc.material_id = sm.id
                   WHERE cs.class_id = %s
                   GROUP BY sm.id, sm.title, cs.session_number, sm.position
                   ORDER BY cs.session_number, sm.position""",
                (class_id,),
            ).fetchall()

    def search(
        self,
        class_id: str,
        query_embedding: Sequence[float],
        top_k: int,
        session_ids: Sequence[str] | None = None,
    ) -> list[RetrievedChunk]:
        """Nearest chunks by cosine distance, restricted to the materials of one class."""
        import numpy as np

        vector = np.asarray(query_embedding, dtype=np.float32)
        session_filter = ""
        params: list = [vector, class_id]
        if session_ids:
            session_filter = " AND cs.id = ANY(%s::uuid[])"
            params.append(list(session_ids))
        params.extend([vector, top_k])
        with self.connect() as connection, connection.transaction():
            # Filtered HNSW scans can return fewer than top_k rows; pgvector >= 0.8 keeps
            # scanning with iterative_scan. On older versions the setting is ignored.
            connection.execute("SELECT set_config('hnsw.iterative_scan', 'strict_order', true)")
            connection.execute("SELECT set_config('hnsw.ef_search', '100', true)")
            rows = connection.execute(
                f"""SELECT dc.id::text AS chunk_id, sm.id::text AS material_id, sm.title AS material_title,
                           sm.original_filename, cs.session_number, cs.title AS session_title,
                           dc.page_number, dc.content, 1 - (dc.embedding <=> %s) AS similarity
                    FROM document_chunks dc
                    JOIN session_materials sm ON sm.id = dc.material_id
                    JOIN course_sessions cs ON cs.id = sm.session_id
                    WHERE cs.class_id = %s AND dc.embedding IS NOT NULL{session_filter}
                    ORDER BY dc.embedding <=> %s
                    LIMIT %s""",
                params,
            ).fetchall()
        return [RetrievedChunk(**{**row, "similarity": float(row["similarity"])}) for row in rows]
