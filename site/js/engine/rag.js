/**
 * Toy retrieval: feature-hashing embeddings + BM25, hybrid scoring,
 * metadata filters. Original sample corpus. Not a production vector DB.
 */

export const CORPUS = [
  {
    id: "refund",
    title: "Harborline refund policy",
    audience: "all",
    status: "current",
    sections: [
      {
        heading: "Domestic orders",
        text: "Domestic product orders may be refunded within 30 days of delivery if the unit is unused. The refund request must quote the order id. Shipping fees are not refunded.",
      },
      {
        heading: "International orders",
        text: "International orders may be refunded within 14 days of delivery. The buyer pays return freight. This section is the 2024 international refund rule for Harborline field parts.",
      },
    ],
  },
  {
    id: "seal",
    title: "PX-440 pump service sheet",
    audience: "all",
    status: "current",
    sections: [
      {
        heading: "Seal kit",
        text: "The PX-440 pump seal kit is part number HK-440-S. Torque the seal gland to 18 N·m. Do not reuse the old O-ring.",
      },
      {
        heading: "Compatible units",
        text: "HK-440-S fits PX-440 pumps built after serial 19000. Earlier serials use HK-220-S.",
      },
    ],
  },
  {
    id: "bulletin-old",
    title: "Service bulletin SB-12",
    audience: "all",
    status: "superseded",
    sections: [
      {
        heading: "Torque (withdrawn)",
        text: "SUPERSEDED. Bulletin SB-12 set PX-440 seal torque at 12 N·m. This bulletin is withdrawn. Use the current PX-440 pump service sheet.",
      },
    ],
  },
  {
    id: "safety",
    title: "Storm electrical safety card",
    audience: "all",
    status: "current",
    sections: [
      {
        heading: "Downed wires",
        text: "If a caller reports a downed wire or a sparking transformer, do not troubleshoot. Transfer to the emergency desk immediately and tell the caller to stay at least 10 meters away.",
      },
    ],
  },
  {
    id: "hr",
    title: "People team investigation note",
    audience: "manager",
    status: "current",
    sections: [
      {
        heading: "Restricted",
        text: "Investigation INV-77 concerns a named employee complaint. This note is restricted to people managers. It must never be retrieved for a field technician.",
      },
    ],
  },
  {
    id: "calendar",
    title: "Harborline fiscal calendar",
    audience: "all",
    status: "current",
    sections: [
      {
        heading: "Year definition",
        text: "Harborline fiscal year starts on 1 February. Fiscal Q1 is February through April. Do not use the calendar year when quoting quarterly outage targets.",
      },
    ],
  },
];

const STOP = new Set("what should we tell a about the to from and or for is of do how when which an in on with by this that it are was be if only not".split(" "));

function tokenize(text) {
  return String(text ?? "")
    .toLowerCase()
    .split(/[^a-z0-9·]+/)
    .filter((t) => t && t.length > 1 && !STOP.has(t));
}

function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function embed(text, dims = 96) {
  const vec = new Float64Array(dims);
  const tokens = tokenize(text);
  const grams = tokens.slice();
  for (let i = 0; i < tokens.length - 1; i++) grams.push(`${tokens[i]}_${tokens[i + 1]}`);
  for (const g of grams) {
    const h = hashString(g);
    const idx = h % dims;
    const sign = h & 1 ? 1 : -1;
    vec[idx] += sign * (1 + Math.log(1 + g.length));
  }
  let norm = 0;
  for (const v of vec) norm += v * v;
  norm = Math.sqrt(norm) || 1;
  for (let i = 0; i < dims; i++) vec[i] /= norm;
  return vec;
}

function cosine(a, b) {
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
  return dot;
}

export function chunkCorpus(corpus, { strategy = "structure", size = 40, overlap = 8 } = {}) {
  const chunks = [];
  if (strategy === "structure") {
    for (const doc of corpus) {
      for (const section of doc.sections) {
        chunks.push({
          id: `${doc.id}:${section.heading}`,
          docId: doc.id,
          title: doc.title,
          heading: section.heading,
          text: section.text,
          audience: doc.audience,
          status: doc.status,
        });
      }
    }
    return chunks;
  }
  for (const doc of corpus) {
    const words = doc.sections.flatMap((s) => s.text.split(/\s+/));
    const step = Math.max(1, size - overlap);
    for (let i = 0; i < words.length; i += step) {
      const slice = words.slice(i, i + size);
      if (!slice.length) break;
      chunks.push({
        id: `${doc.id}:w${i}`,
        docId: doc.id,
        title: doc.title,
        heading: `words ${i + 1}–${i + slice.length}`,
        text: slice.join(" "),
        audience: doc.audience,
        status: doc.status,
      });
      if (i + size >= words.length) break;
    }
  }
  return chunks;
}

function bm25Scores(queryTokens, chunks) {
  const k1 = 1.2;
  const b = 0.75;
  const docs = chunks.map((c) => tokenize(`${c.title} ${c.heading} ${c.text}`));
  const avgdl = docs.reduce((s, d) => s + d.length, 0) / (docs.length || 1);
  const df = new Map();
  for (const d of docs) {
    for (const t of new Set(d)) df.set(t, (df.get(t) || 0) + 1);
  }
  const N = docs.length || 1;
  return docs.map((d) => {
    const tf = new Map();
    for (const t of d) tf.set(t, (tf.get(t) || 0) + 1);
    let score = 0;
    for (const q of queryTokens) {
      const f = tf.get(q) || 0;
      if (!f) continue;
      const n = df.get(q) || 0;
      const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
      const weight = /\d/.test(q) ? 3 : 1;
      score += weight * idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + b * (d.length / (avgdl || 1)))));
    }
    return score;
  });
}

function maxNorm(values) {
  const m = Math.max(...values, 0);
  if (m <= 0) return values.map(() => 0);
  return values.map((v) => v / m);
}

export function retrieve(chunks, query, options = {}) {
  const { k = 3, alpha = 0.5, role = "technician", dropSuperseded = true } = options;
  const filtered = chunks.filter((c) => {
    if (dropSuperseded && c.status === "superseded") return false;
    if (c.audience === "manager" && role !== "manager") return false;
    return true;
  });
  const qTokens = tokenize(query);
  const qVec = embed(query);
  const semantic = filtered.map((c) => Math.max(0, cosine(qVec, embed(`${c.title} ${c.heading} ${c.text}`))));
  const lexicalRaw = bm25Scores(qTokens, filtered);
  const lexical = maxNorm(lexicalRaw);
  const semNorm = maxNorm(semantic);
  const ranked = filtered.map((chunk, i) => {
    const semanticScore = semNorm[i];
    const lexicalScore = lexical[i];
    const hybrid = alpha * semanticScore + (1 - alpha) * lexicalScore;
    return { chunk, semanticScore, lexicalScore, hybrid, lexicalRaw: lexicalRaw[i] };
  });
  ranked.sort((a, b) => b.hybrid - a.hybrid);
  return ranked.slice(0, k);
}

export function groundedAnswer(hits, query) {
  const needed = tokenize(query);
  const top = hits[0];
  const have = top ? tokenize(`${top.chunk.title} ${top.chunk.heading} ${top.chunk.text}`) : [];
  const overlap = needed.filter((t) => have.includes(t));
  if (!hits.length || (needed.length && overlap.length === 0)) {
    return {
      found: false,
      text: "Not found in the retrieved sources.",
      citations: [],
    };
  }
  return {
    found: true,
    text: top.chunk.text,
    citations: hits.slice(0, 2).map((h) => ({
      title: h.chunk.title,
      heading: h.chunk.heading,
      id: h.chunk.id,
    })),
  };
}
