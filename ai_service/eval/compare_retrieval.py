"""Compare retrieval with and without merging repeated slide pages, on the same questions.

No language model is called and nothing is re-ingested; the threshold and the other
settings come from ai_service/.env.

  cd ai_service
  python eval/compare_retrieval.py --class-id <uuid> [--label laptop]

source_ok: a passage that would be sent to the model names the expected file and a page (or
page range) within +/-1 of the expected page. distinct: number of different texts among the
passages sent. Writes docs/evaluation/results/retrieval_<date>_<label>.csv.
"""

from __future__ import annotations

import argparse
import csv
import platform
import sys
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from quick_check import ROOT, load_items, page_label, source_ok  # noqa: E402
from rag.config import get_settings  # noqa: E402
from rag.embedding import SentenceTransformerEmbedder  # noqa: E402
from rag.llm import create_llm  # noqa: E402
from rag.pipeline import RagPipeline  # noqa: E402
from rag.store import VectorStore  # noqa: E402


def evaluate(pipeline: RagPipeline, class_id: str, item: dict) -> dict:
    hits, passages = pipeline.retrieve(class_id, item["question"])
    return {
        "best_similarity": round(hits[0].similarity, 4) if hits else None,
        "refused": not passages,
        "source_ok": source_ok(item, [vars(p) for p in passages]),
        "distinct": len({(p.material_id, p.content) for p in passages}),
        "pages": "; ".join(f"{(p.original_filename or '')[:11]} p.{page_label(vars(p))}" for p in passages),
    }


def compare(embedder, class_id: str, items: list[dict], after: dict | None = None) -> list[dict]:
    settings = get_settings()
    store, llm = VectorStore(settings.database_url), create_llm(settings)
    modes = {
        name: RagPipeline(settings.model_copy(update=update), store, embedder, llm)
        for name, update in (
            ("before", {"merge_duplicate_pages": False}),
            ("after", {"merge_duplicate_pages": True} | (after or {})),
        )
    }
    rows = []
    for item in items:
        row = {"id": item["id"], "type": item["type"],
               "expected": f"{item['source_file'][:11]} p.{item['source_page']}" if item["source_file"] else ""}
        for name, pipeline in modes.items():
            row |= {f"{name}_{key}": value for key, value in evaluate(pipeline, class_id, item).items()}
        rows.append(row)
    return rows


def report(rows: list[dict]) -> None:
    in_scope = [r for r in rows if r["type"] == "in_scope"]
    out_scope = [r for r in rows if r["type"] == "out_of_scope"]
    for name in ("before", "after"):
        print(f"{name:<7} source_ok {sum(bool(r[f'{name}_source_ok']) for r in in_scope)}/{len(in_scope)}  "
              f"refused in-scope {sum(r[f'{name}_refused'] for r in in_scope)}  "
              f"refused out-of-scope {sum(r[f'{name}_refused'] for r in out_scope)}/{len(out_scope)}  "
              f"distinct passages/question {sum(r[f'{name}_distinct'] for r in in_scope) / max(1, len(in_scope)):.2f}")
    for row in in_scope:
        if row["before_source_ok"] != row["after_source_ok"]:
            print(f"{row['id']} {row['before_source_ok']} -> {row['after_source_ok']}  expected {row['expected']}")
            print(f"   before: {row['before_pages']}\n   after:  {row['after_pages']}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--class-id", required=True)
    parser.add_argument("--set", default=str(ROOT / "docs/evaluation/chatbot_eval_CO2003.json"))
    parser.add_argument("--label", default=platform.node() or "run")
    parser.add_argument("--after-margin", type=float, help="also try another RAG_RELATIVE_MARGIN in the 'after' run")
    args = parser.parse_args()

    after = {} if args.after_margin is None else {"relative_margin": args.after_margin}
    rows = compare(SentenceTransformerEmbedder(get_settings()), args.class_id, load_items(args.set), after)
    report(rows)
    path = ROOT / "docs/evaluation/results" / f"retrieval_{datetime.now():%Y%m%d-%H%M}_{args.label}.csv"
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", newline="", encoding="utf-8-sig") as handle:
        writer = csv.DictWriter(handle, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)
    print(f"Saved {path}")


if __name__ == "__main__":
    main()
