"""Small hybrid retriever: feature hashing + BM25. No network, no model weights."""

from __future__ import annotations

import math
import re
from dataclasses import dataclass


TOKEN = re.compile(r"[a-z0-9]+")
STOP = {
    "what", "should", "we", "tell", "a", "about", "the", "to", "from", "and", "or",
    "for", "is", "of", "do", "how", "when", "which", "an", "in", "on", "with", "by",
    "this", "that", "it", "are", "was", "be", "if", "only", "not",
}


@dataclass
class Chunk:
    doc_id: str
    title: str
    heading: str
    text: str

    @property
    def citation(self) -> str:
        return f"{self.title} · {self.heading}"


def tokenize(text: str) -> list[str]:
    return TOKEN.findall(text.lower())


def _hash(token: str) -> int:
    h = 2166136261
    for ch in token:
        h ^= ord(ch)
        h = (h * 16777619) & 0xFFFFFFFF
    return h


def embed(text: str, dims: int = 96) -> list[float]:
    vec = [0.0] * dims
    tokens = tokenize(text)
    grams = list(tokens)
    grams.extend(f"{tokens[i]}_{tokens[i + 1]}" for i in range(len(tokens) - 1))
    for gram in grams:
        h = _hash(gram)
        vec[h % dims] += 1 if h & 1 else -1
    norm = math.sqrt(sum(v * v for v in vec)) or 1.0
    return [v / norm for v in vec]


def chunk_markdown(doc_id: str, markdown: str) -> list[Chunk]:
    lines = markdown.splitlines()
    title = doc_id
    heading = "document"
    buf: list[str] = []
    chunks: list[Chunk] = []

    def flush() -> None:
        text = " ".join(part.strip() for part in buf if part.strip())
        if text:
            chunks.append(Chunk(doc_id, title, heading, text))

    for line in lines:
        if line.startswith("# "):
            flush()
            buf = []
            title = line[2:].strip()
            heading = "document"
        elif line.startswith("## "):
            flush()
            buf = []
            heading = line[3:].strip()
        else:
            buf.append(line)
    flush()
    return chunks


def _bm25(query: list[str], docs: list[list[str]]) -> list[float]:
    k1, b = 1.2, 0.75
    avgdl = sum(len(d) for d in docs) / (len(docs) or 1)
    df: dict[str, int] = {}
    for doc in docs:
        for token in set(doc):
            df[token] = df.get(token, 0) + 1
    n = len(docs) or 1
    scores = []
    for doc in docs:
        tf: dict[str, int] = {}
        for token in doc:
            tf[token] = tf.get(token, 0) + 1
        score = 0.0
        for token in query:
            freq = tf.get(token, 0)
            if not freq:
                continue
            idf = math.log(1 + (n - df.get(token, 0) + 0.5) / (df.get(token, 0) + 0.5))
            # Identifiers and numbers are why hybrid search exists. Weight them up.
            weight = 3.0 if any(ch.isdigit() for ch in token) else 1.0
            score += weight * idf * (freq * (k1 + 1)) / (freq + k1 * (1 - b + b * (len(doc) / (avgdl or 1))))
        scores.append(score)
    return scores


def _norm(values: list[float]) -> list[float]:
    top = max(values) if values else 0
    if top <= 0:
        return [0.0 for _ in values]
    return [v / top for v in values]


def retrieve(chunks: list[Chunk], query: str, k: int = 3, alpha: float = 0.35) -> list[tuple[Chunk, float]]:
    if not chunks:
        return []
    q_tokens = tokenize(query)
    q_vec = embed(query)
    lexical = _norm(_bm25(q_tokens, [tokenize(f"{c.title} {c.heading} {c.text}") for c in chunks]))
    semantic = []
    for chunk in chunks:
        vec = embed(f"{chunk.title} {chunk.heading} {chunk.text}")
        semantic.append(max(0.0, sum(a * b for a, b in zip(q_vec, vec))))
    semantic = _norm(semantic)
    ranked = []
    for i, chunk in enumerate(chunks):
        score = alpha * semantic[i] + (1 - alpha) * lexical[i]
        ranked.append((chunk, score))
    ranked.sort(key=lambda pair: pair[1], reverse=True)
    return ranked[:k]


def content_terms(text: str) -> set[str]:
    return {token for token in tokenize(text) if token not in STOP}


def grounded_answer(hits: list[tuple[Chunk, float]], query: str = "") -> dict:
    """Abstain unless a content word from the question actually appears in the chunk.

    Relative hybrid scores always crown some neighbor. That neighbor is not evidence.
    """
    if not hits:
        return {"found": False, "text": "Not found in the provided sources.", "citation": ""}
    chunk, _score = hits[0]
    needed = content_terms(query)
    have = content_terms(f"{chunk.title} {chunk.heading} {chunk.text}")
    if needed and not (needed & have):
        return {"found": False, "text": "Not found in the provided sources.", "citation": ""}
    return {"found": True, "text": chunk.text, "citation": chunk.citation}
