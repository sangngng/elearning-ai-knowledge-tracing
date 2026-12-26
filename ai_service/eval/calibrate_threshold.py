"""Choose RAG_MIN_SIMILARITY from data instead of from the demo questions.

Uses POST /v1/retrieve (no language model, a few seconds in total) on the questions of
docs/evaluation/chatbot_eval_CO2003.json that are NOT in the quick check, so the
threshold is fitted on one set and checked on another.

  python eval/calibrate_threshold.py --class-id <uuid> [--url http://localhost:8000]

Prints the best-chunk similarity of every question and the threshold that separates
in-scope from out-of-scope questions best (balanced accuracy). Put the value in
ai_service/.env as RAG_MIN_SIMILARITY and record it in the report.
"""

from __future__ import annotations

import argparse
import json
import math
import os
from pathlib import Path

import httpx

ROOT = Path(__file__).resolve().parents[2]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--class-id", required=True)
    parser.add_argument("--url", default=os.environ.get("AI_SERVICE_URL", "http://localhost:8000"))
    args = parser.parse_args()

    full = json.loads((ROOT / "docs/evaluation/chatbot_eval_CO2003.json").read_text(encoding="utf-8"))["items"]
    quick = {i["id"] for i in json.loads((ROOT / "docs/evaluation/quick_check_CO2003.json").read_text(encoding="utf-8"))["items"]}
    items = [i for i in full if i["id"] not in quick]

    headers = {"X-Internal-Token": os.environ["AI_SERVICE_TOKEN"]} if os.environ.get("AI_SERVICE_TOKEN") else {}
    client = httpx.Client(base_url=args.url, headers=headers, timeout=120)
    scores = []
    for item in items:
        body = client.post("/v1/retrieve", json={"class_id": args.class_id, "question": item["question"]}).json()
        best = body["best_similarity"] or 0.0
        top = body["hits"][0] if body["hits"] else {}
        hit_ok = ""
        if item["type"] == "in_scope" and top:
            hit_ok = "page-ok" if top.get("original_filename") == item["source_file"] and abs((top.get("page_number") or 0) - item["source_page"]) <= 1 else "page-miss"
        scores.append((item["type"] == "in_scope", best))
        print(f"{item['id']:<6} {item['type']:<13} best={best:.4f} {hit_ok}")

    # Rounded down, so a question whose score is the threshold itself still passes the gate.
    candidates = sorted({math.floor(s * 1000) / 1000 for _, s in scores})
    best_t, best_acc = None, -1.0
    for t in candidates:
        tpr = sum(1 for ins, s in scores if ins and s >= t) / max(1, sum(1 for ins, _ in scores if ins))
        tnr = sum(1 for ins, s in scores if not ins and s < t) / max(1, sum(1 for ins, _ in scores if not ins))
        if (tpr + tnr) / 2 > best_acc:
            best_t, best_acc = t, (tpr + tnr) / 2
    ins = [s for i, s in scores if i]
    outs = [s for i, s in scores if not i]
    print(f"\nin-scope best similarity: min {min(ins):.4f} max {max(ins):.4f}")
    print(f"out-of-scope best similarity: min {min(outs):.4f} max {max(outs):.4f}")
    print(f"Suggested RAG_MIN_SIMILARITY = {best_t} (balanced accuracy {best_acc:.2f} on {len(scores)} questions)")


if __name__ == "__main__":
    main()
