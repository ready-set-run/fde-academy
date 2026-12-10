"""Index the sample docs and answer from the retrieved chunk only."""

from __future__ import annotations

import argparse
from pathlib import Path

from common.retrieve import chunk_markdown, grounded_answer, retrieve

DOCS = Path(__file__).resolve().parent / "docs"


def load_chunks(folder: Path | None = None):
    root = folder or DOCS
    chunks = []
    for path in sorted(root.glob("*.md")):
        chunks.extend(chunk_markdown(path.stem, path.read_text(encoding="utf-8")))
    return chunks


def answer(question: str, chunks=None) -> dict:
    chunks = load_chunks() if chunks is None else chunks
    hits = retrieve(chunks, question, k=3, alpha=0.25)
    result = grounded_answer(hits, question)
    result["hits"] = [{"citation": chunk.citation, "score": round(score, 3)} for chunk, score in hits]
    return result


def main() -> None:
    parser = argparse.ArgumentParser(description="Ask a question against the sample Harborline docs.")
    parser.add_argument("question", nargs="?", default="What is the torque spec for the PX-440 seal?")
    args = parser.parse_args()
    result = answer(args.question)
    print(result["text"])
    if result["citation"]:
        print(f"Citation: {result['citation']}")
