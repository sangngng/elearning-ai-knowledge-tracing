"""Run the quick check (docs/evaluation/quick_check_CO2003.json) against a running ai_service
and record every result. Nothing is estimated: each row is what the service returned.

  cd ai_service
  python -m rag.cli classes                       # find the class id of the demo class
  python eval/quick_check.py --class-id <uuid> [--url http://localhost:8000] [--label laptop-3b]

The full 40 + 10 evaluation uses the same script with
--set ../docs/evaluation/chatbot_eval_CO2003.json.

Writes docs/evaluation/results/<quick|full>_<date>_<label>.csv and .json. The column
answer_correct is left empty on purpose: it is graded by hand against reference_answer.
Automatic columns: source_ok (a citation names the expected file and a page, or page range,
within +/-1 of the expected page), refusal_ok (refused exactly when the question is out of
scope), used_for_threshold (the question is outside the quick check, so
calibrate_threshold.py used it to choose RAG_MIN_SIMILARITY; the summary also reports the
questions that were not used).
"""

from __future__ import annotations

import argparse
import csv
import json
import os
import platform
import statistics
import time
from datetime import datetime
from pathlib import Path

import httpx

ROOT = Path(__file__).resolve().parents[2]
QUICK_SET = ROOT / "docs/evaluation/quick_check_CO2003.json"


def load_items(path: str | Path) -> list[dict]:
    return json.loads(Path(path).read_text(encoding="utf-8"))["items"]


def page_label(citation: dict) -> str:
    page, end = citation.get("page_number"), citation.get("page_end")
    return f"{page}-{end}" if end else f"{page}"


def machine_info() -> dict:
    info = {"os": platform.platform(), "python": platform.python_version(), "cpu": platform.processor() or platform.machine(),
            "cpu_count": os.cpu_count()}
    try:
        import psutil  # optional

        info["ram_gb"] = round(psutil.virtual_memory().total / 2**30, 1)
    except ImportError:
        pass
    return info


def source_ok(item: dict, citations: list[dict]) -> bool | None:
    if item["type"] != "in_scope":
        return None
    for citation in citations:
        same_file = (citation.get("original_filename") or "") == item["source_file"]
        page = citation.get("page_number")
        end = citation.get("page_end") or page
        if same_file and page is not None and page - 1 <= item["source_page"] <= end + 1:
            return True
    return False


def counts(rows: list[dict]) -> dict:
    in_scope = [r for r in rows if r["type"] == "in_scope"]
    out_scope = [r for r in rows if r["type"] == "out_of_scope"]
    return {
        "in_scope_answered": sum(not r["refused"] for r in in_scope),
        "in_scope_source_ok": sum(bool(r["source_ok"]) for r in in_scope),
        "in_scope_total": len(in_scope),
        "out_of_scope_refused": sum(r["refused"] for r in out_scope),
        "out_of_scope_total": len(out_scope),
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--class-id", required=True)
    parser.add_argument("--url", default=os.environ.get("AI_SERVICE_URL", "http://localhost:8000"))
    parser.add_argument("--set", default=str(QUICK_SET))
    parser.add_argument("--label", default=platform.node() or "run")
    parser.add_argument("--timeout", type=float, default=300)
    args = parser.parse_args()

    headers = {"X-Internal-Token": os.environ["AI_SERVICE_TOKEN"]} if os.environ.get("AI_SERVICE_TOKEN") else {}
    client = httpx.Client(base_url=args.url, headers=headers, timeout=args.timeout)
    config = client.get("/v1/config").json()
    items = load_items(args.set)
    quick_ids = {item["id"] for item in load_items(QUICK_SET)}
    kind = "quick" if {item["id"] for item in items} <= quick_ids else "full"

    rows = []
    for item in items:
        started = time.perf_counter()
        response = client.post("/v1/ask", json={"class_id": args.class_id, "question": item["question"]})
        wall_ms = int((time.perf_counter() - started) * 1000)
        response.raise_for_status()
        body = response.json()
        citations = body["citations"]
        expect_refusal = item["type"] == "out_of_scope"
        row = {
            "id": item["id"],
            "type": item["type"],
            "question": item["question"],
            "reference_answer": item["reference_answer"],
            "expected_source": f"{item['source_file']} p.{item['source_page']}" if item["source_file"] else "",
            "actual_answer": body["answer"],
            "actual_sources": "; ".join(
                f"{c['original_filename']} p.{page_label(c)} (sim {c['similarity']})" for c in citations
            ),
            "refused": body["refused"],
            "refusal_reason": body["refusal_reason"] or "",
            "best_similarity": body["best_similarity"],
            "refusal_ok": body["refused"] == expect_refusal,
            "source_ok": source_ok(item, citations),
            "answer_correct": "",
            "used_for_threshold": item["id"] not in quick_ids,
            "retrieval_ms": body["retrieval_ms"],
            "generation_ms": body["generation_ms"],
            "latency_ms": body["latency_ms"],
            "wall_ms": wall_ms,
        }
        rows.append(row)
        print(f"{item['id']:<6} refused={row['refused']!s:<5} refusal_ok={row['refusal_ok']!s:<5} "
              f"source_ok={row['source_ok']!s:<5} best={row['best_similarity']} {wall_ms} ms")

    answered = [r["wall_ms"] for r in rows if not r["refused"]]
    summary = {
        "run_at": datetime.now().isoformat(timespec="seconds"),
        "label": args.label,
        "machine": machine_info(),
        "config": config,
        "set": Path(args.set).name,
        **counts(rows),
        "not_used_for_threshold": counts([r for r in rows if not r["used_for_threshold"]]),
        "median_wall_ms_answered": int(statistics.median(answered)) if answered else None,
        "max_wall_ms": max(r["wall_ms"] for r in rows),
    }
    out_dir = ROOT / "docs/evaluation/results"
    out_dir.mkdir(parents=True, exist_ok=True)
    stem = f"{kind}_{datetime.now():%Y%m%d-%H%M}_{args.label}".replace(" ", "-")
    with open(out_dir / f"{stem}.csv", "w", newline="", encoding="utf-8-sig") as handle:
        writer = csv.DictWriter(handle, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)
    (out_dir / f"{stem}.json").write_text(json.dumps({"summary": summary, "rows": rows}, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps(summary, indent=2, ensure_ascii=False))
    print(f"Saved {out_dir / stem}.csv and .json")


if __name__ == "__main__":
    main()
