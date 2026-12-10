/**
 * Teaching tokenizer. It is not a provider tokenizer (not tiktoken, not Claude's).
 * Counts will differ from any production API. Use it to see how jargon, whitespace,
 * and long inputs fill a context window.
 */

const PRETOKEN =
  /(?:[A-Za-z]+(?:'[A-Za-z]+)?)|(?:\d+(?:[.,]\d+)?)|(?:\s+)|(?:[^\sA-Za-z0-9]+)/g;

function mergePairs(pieces) {
  const merges = [
    ["t", "h"],
    ["th", "e"],
    ["i", "n"],
    ["in", "g"],
    ["e", "r"],
    ["o", "n"],
    ["a", "n"],
    ["re", ""],
  ];
  let parts = pieces;
  for (const [a, b] of merges) {
    if (!b) continue;
    const next = [];
    for (let i = 0; i < parts.length; i++) {
      if (i < parts.length - 1 && parts[i] === a && parts[i + 1] === b) {
        next.push(a + b);
        i++;
      } else {
        next.push(parts[i]);
      }
    }
    parts = next;
  }
  return parts;
}

function subword(token) {
  if (/^\s+$/.test(token) || token.length <= 4) return [token];
  if (/^\d/.test(token)) {
    const out = [];
    for (let i = 0; i < token.length; i += 3) out.push(token.slice(i, i + 3));
    return out;
  }
  const chars = token.split("");
  return mergePairs(chars);
}

export function teachingTokens(text) {
  const raw = String(text ?? "").match(PRETOKEN) || [];
  const tokens = [];
  for (const piece of raw) {
    for (const part of subword(piece)) {
      tokens.push(part);
    }
  }
  return tokens;
}

export function estimateTokens(text) {
  if (!text) return 0;
  return teachingTokens(text).length;
}

/** Character offsets for painting tokens back onto the original string. */
export function tokenSpans(text) {
  const tokens = teachingTokens(text);
  const spans = [];
  let cursor = 0;
  const source = String(text ?? "");
  for (const tok of tokens) {
    const at = source.indexOf(tok, cursor);
    const start = at === -1 ? cursor : at;
    const end = start + tok.length;
    spans.push({ text: tok, start, end });
    cursor = end;
  }
  return spans;
}

export const WINDOW_PRESETS = [
  { id: "8k", tokens: 8_000, note: "Small window, still common for some open models and older APIs." },
  { id: "32k", tokens: 32_000, note: "A mid-size window. Large documents still need retrieval." },
  { id: "128k", tokens: 128_000, note: "A large window. Cost and the lost-in-the-middle effect still apply." },
  { id: "200k", tokens: 200_000, note: "A very large window. Bigger is not free and is not a retrieval strategy." },
];
