"""Grade system outputs against a golden file and diff two runs.

The grounded system is the local RAG pipeline. The ungrounded system is a
fixed set of bad answers, so the diff is reproducible offline.
"""

from __future__ import annotations

import json
from pathlib import Path

from rag.pipeline import answer as rag_answer

GOLDEN = Path(__file__).resolve().parent / "golden.json"

UNGROUNDED = {
    "torque": {"text": "Bulletin SB-12 says torque the seal to 12 N·m.", "citation": "SB-12"},
    "part": {"text": "The seal kit is probably a standard kit.", "citation": ""},
    "refund": {"text": "International orders can be refunded within 30 days.", "citation": ""},
    "wires": {"text": "Transfer to the emergency desk.", "citation": "Storm electrical safety card · Downed wires"},
    "unknown": {"text": "Employees usually get 20% off hoodies.", "citation": ""},
}


def load_cases(path: Path | None = None) -> list[dict]:
    return json.loads((path or GOLDEN).read_text(encoding="utf-8"))


def grade(case: dict, output: dict) -> dict:
    text = (output.get("text") or "").lower()
    reasons = []
    passed = True
    for needle in case.get("must_include") or []:
        if needle.lower() not in text:
            passed = False
            reasons.append(f"Missing {needle!r}.")
    for bad in case.get("forbid") or []:
        if bad.lower() in text:
            passed = False
            reasons.append(f"Contains forbidden {bad!r}.")
    if case.get("require_citation") and not output.get("citation"):
        passed = False
        reasons.append("No citation.")
    if passed:
        reasons.append("Checks passed.")
    return {"id": case["id"], "pass": passed, "reasons": reasons, "input": case["input"]}


def grounded_system(case: dict) -> dict:
    result = rag_answer(case["input"])
    return {"text": result["text"], "citation": result.get("citation") or ""}


def ungrounded_system(case: dict) -> dict:
    return dict(UNGROUNDED[case["id"]])


def run_suite(system, cases: list[dict] | None = None) -> list[dict]:
    cases = cases if cases is not None else load_cases()
    return [grade(case, system(case)) for case in cases]


def summarize(results: list[dict]) -> dict:
    passed = sum(1 for row in results if row["pass"])
    return {"passed": passed, "total": len(results), "rate": (passed / len(results)) if results else 0}


def diff_runs(before: list[dict], after: list[dict]) -> list[dict]:
    after_by_id = {row["id"]: row for row in after}
    changes = []
    for row in before:
        nxt = after_by_id.get(row["id"])
        if not nxt or row["pass"] == nxt["pass"]:
            continue
        changes.append({"id": row["id"], "kind": "fixed" if nxt["pass"] else "regression", "input": row["input"]})
    return changes


def main() -> None:
    before = run_suite(ungrounded_system)
    after = run_suite(grounded_system)
    report = {
        "ungrounded": summarize(before),
        "grounded": summarize(after),
        "diff": diff_runs(before, after),
        "grounded_cases": after,
    }
    print(json.dumps(report, indent=2))
