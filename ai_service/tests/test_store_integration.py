"""Ingestion and class-scoped retrieval against a real PostgreSQL + pgvector database.

Runs only when TEST_DATABASE_URL points at a database with the project schema
(backend/db/schema.sql). Every row it creates is removed at the end.
"""

import os
import shutil
import uuid

import pytest

from rag.pipeline import RagPipeline
from rag.store import VectorStore

from conftest import HashingEmbedder, ScriptedLLM

DATABASE_URL = os.environ.get("TEST_DATABASE_URL")
pytestmark = pytest.mark.skipif(not DATABASE_URL, reason="TEST_DATABASE_URL is not set")

FILES = {
    1: "CO2003_Ch01_Basic-Concepts_Recursion_Complexity.pdf",
    3: "CO2003_Ch03_Lists-P2_Doubly-Circular-Lists_Stack_Queue.pdf",
}


@pytest.fixture
def world(settings, materials_dir):
    """Two classes of one throwaway course; only class A has materials."""
    store = VectorStore(DATABASE_URL)
    ids = {key: str(uuid.uuid4()) for key in ("user", "semester", "course", "class_a", "class_b")}
    material_ids = {}
    with store.connect() as db:
        db.execute("INSERT INTO users (id, email, password_hash, name, role) VALUES (%s, %s, 'x', 'RAG Test', 'instructor')",
                   (ids["user"], f"rag-{ids['user']}@test.local"))
        db.execute("INSERT INTO semesters (id, code, name, start_date, end_date) VALUES (%s, %s, 'RAG test', '2026-09-01', '2026-12-31')",
                   (ids["semester"], f"T{ids['semester'][:6]}"))
        db.execute("INSERT INTO courses (id, instructor_id, title) VALUES (%s, %s, 'RAG test course')", (ids["course"], ids["user"]))
        for key in ("class_a", "class_b"):
            db.execute("INSERT INTO course_classes (id, course_id, semester_id, class_code, instructor_id) VALUES (%s, %s, %s, %s, %s)",
                       (ids[key], ids["course"], ids["semester"], key.upper(), ids["user"]))
        for number, filename in FILES.items():
            session_id = str(uuid.uuid4())
            db.execute("""INSERT INTO course_sessions (id, class_id, session_number, title, session_date, start_time, end_time)
                          VALUES (%s, %s, %s, %s, '2026-10-20', '07:00', '09:50')""", (session_id, ids["class_a"], number, f"Session {number}"))
            material_id = str(uuid.uuid4())
            storage_key = f"{material_id}.pdf"
            shutil.copy(materials_dir / filename, os.path.join(settings.material_storage_dir, storage_key))
            db.execute("""INSERT INTO session_materials (id, session_id, title, material_type, file_url, original_filename, storage_key, mime_type)
                          VALUES (%s, %s, %s, 'slide', '/x', %s, %s, 'application/pdf')""",
                       (material_id, session_id, filename[:-4], filename, storage_key))
            material_ids[number] = material_id
        db.commit()
    yield store, ids, material_ids
    with store.connect() as db:
        db.execute("DELETE FROM course_classes WHERE course_id = %s", (ids["course"],))
        db.execute("DELETE FROM courses WHERE id = %s", (ids["course"],))
        db.execute("DELETE FROM semesters WHERE id = %s", (ids["semester"],))
        db.execute("DELETE FROM users WHERE id = %s", (ids["user"],))
        db.commit()


def test_ingest_two_materials_and_answer_only_within_the_class(world, settings):
    store, ids, material_ids = world
    pipeline = RagPipeline(settings, store, HashingEmbedder(), ScriptedLLM("Base case and general case [1]."))

    results = [pipeline.ingest(store.get_material(m)) for m in material_ids.values()]
    assert all(r.chunks > 20 for r in results)

    # Metadata is stored and joinable: page numbers, session, class.
    total, rows = store.material_chunks(material_ids[1], 200, 0)
    assert total == results[0].chunks and all(r["has_embedding"] for r in rows)
    page17 = [r for r in rows if r["page_number"] == 17]
    assert page17 and "Base case" in page17[0]["content"]
    material = store.get_material(material_ids[1])
    assert (material.class_code, material.session_number) == ("CLASS_A", 1)

    # Re-ingesting replaces instead of duplicating.
    again = pipeline.ingest(store.get_material(material_ids[1]))
    assert store.material_chunks(material_ids[1], 1, 0)[0] == again.chunks

    answer = pipeline.answer(ids["class_a"], "What are the two main components of a recursive algorithm, base case and general case?")
    assert not answer.refused
    assert answer.citations[0].session_number == 1 and answer.citations[0].page_number is not None

    # Class B has no materials: nothing from class A may leak into it.
    assert store.search(ids["class_b"], HashingEmbedder().embed_query("recursive base case"), 5) == []
    assert pipeline.answer(ids["class_b"], "What are the components of a recursive algorithm?").refused

    status = store.class_index_status(ids["class_a"])
    assert [row["session_number"] for row in status] == [1, 3] and all(row["chunks"] > 0 for row in status)
