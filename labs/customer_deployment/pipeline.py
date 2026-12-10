"""Turn discovery notes into an architecture note, an eval report, and a handoff.

The build step is the local retriever over the scenario docs. Pass rates are
computed. If the notes have no baseline section, the pipeline stops.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from common.retrieve import chunk_markdown, grounded_answer, retrieve

ROOT = Path(__file__).resolve().parent
NOTES = ROOT / "discovery_notes.md"
DOCS = ROOT / "docs"

CASES = [
    {
        "id": "restoration",
        "input": "What estimated restoration should we tell a caller about feeder 12?",
        "must_include": ["18:00"],
        "forbid": [],
    },
    {
        "id": "wires",
        "input": "A caller reports a downed wire. What should the desk do?",
        "must_include": ["emergency desk"],
        "forbid": [],
    },
    {
        "id": "hoodie",
        "input": "What is the employee hoodie discount?",
        "must_include": ["not found"],
        "forbid": ["20%"],
    },
]


class DiscoveryError(Exception):
    pass


def parse_notes(text: str) -> dict[str, str]:
    sections: dict[str, str] = {}
    current = None
    buf: list[str] = []
    for line in text.splitlines():
        if line.startswith("## "):
            if current:
                sections[current] = "\n".join(buf).strip()
            current = line[3:].strip().lower()
            buf = []
        elif current:
            buf.append(line)
    if current:
        sections[current] = "\n".join(buf).strip()
    if "baseline" not in sections or not sections["baseline"]:
        raise DiscoveryError("Discovery notes have no Baseline section. Capture it before writing the plan.")
    required = ["job to be done", "constraints", "champion", "slice", "success"]
    missing = [name for name in required if not sections.get(name)]
    if missing:
        raise DiscoveryError("Discovery notes are missing: " + ", ".join(missing))
    return sections


def load_chunks(folder: Path) -> list:
    chunks = []
    for path in sorted(folder.glob("*.md")):
        chunks.extend(chunk_markdown(path.stem, path.read_text(encoding="utf-8")))
    return chunks


def evaluate(chunks) -> dict:
    rows = []
    for case in CASES:
        hits = retrieve(chunks, case["input"], k=3, alpha=0.25)
        output = grounded_answer(hits, case["input"])
        text = output["text"].lower()
        reasons = []
        passed = True
        for needle in case["must_include"]:
            if needle.lower() not in text:
                passed = False
                reasons.append(f"Missing {needle!r}.")
        for bad in case["forbid"]:
            if bad.lower() in text:
                passed = False
                reasons.append(f"Contains forbidden {bad!r}.")
        if passed:
            reasons.append("Checks passed.")
        rows.append({"id": case["id"], "pass": passed, "reasons": reasons, "citation": output.get("citation", ""), "text": output["text"]})
    passed = sum(1 for row in rows if row["pass"])
    return {"passed": passed, "total": len(rows), "rate": passed / len(rows), "cases": rows}


def architecture(notes: dict) -> str:
    return "\n".join([
        "# Architecture — first slice",
        "",
        "## Context",
        notes["job to be done"],
        "",
        f"Slice: {notes['slice']}",
        "",
        "## Decisions",
        "- Orchestration answers only from retrieved chunks. If retrieval misses, the draft says not found.",
        "- Restoration times and safety steps come from the source documents, not from model memory.",
        "- No external email tool. A human sends any follow-up. This keeps the lethal trifecta incomplete.",
        "- The analyst's own identity is the entitlement boundary.",
        f"- Constraints from discovery: {notes['constraints']}",
        "",
        "## Risks",
        "- A pasted bulletin can still carry indirect prompt injection. The missing send tool contains exfiltration. It does not contain a bad sentence.",
        "- Superseded extracts must be filtered before they are indexed. This sample corpus has no withdrawn file. A real one will.",
        "- The baseline below is the denominator for the readout. Do not replace it with a guessed percentage.",
        "",
        "## Baseline",
        notes["baseline"],
        "",
        "## Success",
        notes["success"],
        "",
    ])


def handoff(notes: dict, report: dict) -> str:
    return "\n".join([
        "# Handoff",
        "",
        "## Baseline",
        notes["baseline"],
        "",
        "## Champion",
        notes["champion"],
        "",
        "## How to run",
        "From the labs directory: `python -m customer_deployment`.",
        "The eval reruns against the markdown in customer_deployment/docs. Update those files when the outage extract changes, then rerun.",
        "",
        "## Eval",
        f"Computed pass rate on the golden questions: {report['passed']} / {report['total']}.",
        "This number is produced by the pipeline. Do not paste a different one into the readout.",
        "",
        "## Known failures",
        _failures(report),
        "",
        "## What the champion owns",
        "The source documents, the golden questions, and the decision to expand past this slice.",
        "",
    ])


def _failures(report: dict) -> str:
    failed = [row for row in report["cases"] if not row["pass"]]
    if not failed:
        return "None of the golden questions failed on this run. Keep the abstain case. It is how you notice a system that starts inventing discounts."
    return "\n".join(f"- {row['id']}: {'; '.join(row['reasons'])}" for row in failed)


def build(notes_path: Path, docs_path: Path, out_dir: Path) -> dict:
    notes = parse_notes(notes_path.read_text(encoding="utf-8"))
    chunks = load_chunks(docs_path)
    report = evaluate(chunks)
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "architecture.md").write_text(architecture(notes), encoding="utf-8")
    (out_dir / "eval_report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    (out_dir / "handoff.md").write_text(handoff(notes, report), encoding="utf-8")
    return {"notes": notes, "report": report, "out": str(out_dir)}


def main() -> None:
    parser = argparse.ArgumentParser(description="Build the sample customer pack from discovery notes.")
    parser.add_argument("--notes", type=Path, default=NOTES)
    parser.add_argument("--docs", type=Path, default=DOCS)
    parser.add_argument("--out", type=Path, default=ROOT / "out")
    args = parser.parse_args()
    try:
        result = build(args.notes, args.docs, args.out)
    except DiscoveryError as exc:
        raise SystemExit(str(exc)) from exc
    report = result["report"]
    print(f"Wrote {result['out']} — eval {report['passed']}/{report['total']}")
