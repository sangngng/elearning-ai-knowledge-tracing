"""Command line for the course assistant (run from the ai_service folder).

  python -m rag.cli classes                         list classes and how many materials are indexed
  python -m rag.cli ingest --class-code CC01        ingest every material of a class
  python -m rag.cli ingest --material-id <uuid>     ingest one material
  python -m rag.cli show --material-id <uuid>       print stored chunks with page numbers
  python -m rag.cli ask --class-code CC01 "What is a stack?"
"""

from __future__ import annotations

import argparse
import json
import sys

from .config import get_settings
from .embedding import SentenceTransformerEmbedder
from .llm import create_llm
from .pipeline import RagPipeline
from .store import VectorStore


def _pipeline() -> RagPipeline:
    settings = get_settings()
    return RagPipeline(
        settings, VectorStore(settings.database_url), SentenceTransformerEmbedder(settings), create_llm(settings)
    )


def _class_id(store: VectorStore, class_code: str | None, class_id: str | None) -> str:
    if class_id:
        return class_id
    with store.connect() as connection:
        rows = connection.execute(
            "SELECT id::text FROM course_classes WHERE class_code = %s", (class_code,)
        ).fetchall()
    if len(rows) != 1:
        sys.exit(f"Class code {class_code!r} matches {len(rows)} classes; pass --class-id instead.")
    return rows[0]["id"]


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(prog="python -m rag.cli")
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("classes")
    for name in ("ingest", "ask", "status"):
        p = sub.add_parser(name)
        p.add_argument("--class-code")
        p.add_argument("--class-id")
        if name == "ingest":
            p.add_argument("--material-id")
        if name == "ask":
            p.add_argument("question")
    show = sub.add_parser("show")
    show.add_argument("--material-id", required=True)
    show.add_argument("--limit", type=int, default=5)
    args = parser.parse_args(argv)

    pipeline = _pipeline()
    store = pipeline.store

    if args.command == "classes":
        with store.connect() as connection:
            rows = connection.execute(
                """SELECT cc.id::text AS class_id, cc.class_code, c.title AS course,
                          count(DISTINCT sm.id) AS materials, count(dc.id) AS chunks
                   FROM course_classes cc JOIN courses c ON c.id = cc.course_id
                   LEFT JOIN course_sessions cs ON cs.class_id = cc.id
                   LEFT JOIN session_materials sm ON sm.session_id = cs.id
                   LEFT JOIN document_chunks dc ON dc.material_id = sm.id
                   GROUP BY cc.id, cc.class_code, c.title ORDER BY c.title, cc.class_code"""
            ).fetchall()
        for row in rows:
            print(f"{row['class_id']}  {row['class_code']:<8} {row['course'][:50]:<50} "
                  f"materials={row['materials']} chunks={row['chunks']}")
        return

    if args.command == "show":
        material = store.get_material(args.material_id)
        if material is None:
            sys.exit("Material not found")
        total, rows = store.material_chunks(args.material_id, args.limit, 0)
        print(f"{material.course_title} / {material.class_code} / session {material.session_number} "
              f"({material.session_title}) / {material.title} [{material.original_filename}]: {total} chunks")
        for row in rows:
            print(f"--- chunk {row['chunk_index']} page {row['page_number']} embedding={row['has_embedding']}")
            print(row["content"][:500])
        return

    if args.command == "ingest" and args.material_id:
        material = store.get_material(args.material_id)
        if material is None:
            sys.exit("Material not found")
        print(json.dumps(pipeline.ingest(material).__dict__, ensure_ascii=False))
        return

    class_id = _class_id(store, args.class_code, args.class_id)
    if args.command == "ingest":
        failures = 0
        for material in store.list_class_materials(class_id):
            try:
                result = pipeline.ingest(material)
                print(f"session {material.session_number:>2}  {material.title[:60]:<60} "
                      f"pages={result.pages:<4} chunks={result.chunks:<4} {result.duration_ms} ms")
            except Exception as error:  # report and continue with the next file
                failures += 1
                print(f"session {material.session_number:>2}  {material.title[:60]:<60} FAILED: {error}")
        sys.exit(1 if failures else 0)
    if args.command == "status":
        for row in store.class_index_status(class_id):
            print(f"session {row['session_number']:>2}  {row['title'][:60]:<60} chunks={row['chunks']} pages={row['pages']}")
        return
    if args.command == "ask":
        print(json.dumps(pipeline.answer(class_id, args.question).to_dict(), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
