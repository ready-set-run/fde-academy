import { estimateTokens } from "./tokenize.js";

const STOP = new Set("the a an of to and or for in on with from by is are was be this that it as at".split(" "));

function terms(text) {
  return String(text ?? "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2 && !STOP.has(t));
}

export function auditPrompt({ system = "", user = "", context = "", examples = "" }) {
  const findings = [];
  const sys = system.trim();
  const ctx = context.trim();
  if (sys.length < 40) findings.push({ level: "warn", text: "The system prompt is very short. Role, method, and refusal behavior are unspecified." });
  if (!/you are|role|act as/i.test(sys)) findings.push({ level: "info", text: "No explicit role. Product description may be there; process description is easier to miss." });
  if (!/json|format|fields|bullet/i.test(sys + examples)) findings.push({ level: "info", text: "No output format. Downstream systems will have to parse prose." });
  if (!/example|e\.g\.|for instance/i.test(sys) && !examples.trim()) findings.push({ level: "info", text: "No examples. In-context examples are often the cheapest quality lever." });
  const grounded = /not found|do not invent|only use|cite|quote the/i.test(sys);
  if (ctx && !grounded) findings.push({ level: "warn", text: "Context is attached, but the instructions never say what to do when the answer is missing." });
  if (!ctx) findings.push({ level: "warn", text: "No source context. A real model will answer from training patterns." });
  if (/be brief/i.test(sys) && /explain (everything|in detail)|comprehensive/i.test(sys)) {
    findings.push({ level: "bad", text: "Contradictory instructions: brief and comprehensive at the same time." });
  }
  const tokens = estimateTokens([sys, examples, ctx, user].join("\n"));
  if (tokens > 1800) findings.push({ level: "warn", text: "This teaching tokenizer counts a large prompt. Context rot is a reason to retrieve, not to paste." });
  return { findings, grounded, tokens };
}

function retrieveSentences(context, user) {
  const sentences = String(context)
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const q = new Set(terms(user));
  const scored = sentences.map((s) => {
    const overlap = terms(s).filter((t) => q.has(t)).length;
    return { s, overlap };
  });
  scored.sort((a, b) => b.overlap - a.overlap);
  return scored.filter((x) => x.overlap > 0).slice(0, 2);
}

export function mockRespond({ system = "", user = "", context = "", examples = "" }) {
  const audit = auditPrompt({ system, user, context, examples });
  const hits = context.trim() ? retrieveSentences(context, user) : [];
  if (audit.grounded && context.trim()) {
    if (!hits.length) {
      return {
        kind: "grounded",
        text: "Not found in the provided context.",
        audit,
        note: "Mock mode followed the grounding instruction because the system prompt asked it not to invent an answer.",
      };
    }
    const quote = hits.map((h) => h.s).join(" ");
    const wantsJson = /json/i.test(system + examples);
    const text = wantsJson
      ? JSON.stringify({ answer: quote, citation: "provided context", found: true }, null, 2)
      : `From the provided context: ${quote}`;
    return {
      kind: "grounded",
      text,
      audit,
      note: "Mock mode retrieved overlapping sentences. It did not use outside knowledge.",
    };
  }
  return {
    kind: "simulated-failure",
    text: "International refunds are typically allowed for 30 days, and most vendors refund shipping. You should tell the customer they are fully covered.",
    audit,
    note: "Simulated failure, not a model call. A fluent answer with no source is what you get when the prompt neither grounds the model nor supplies the fact. A real model might say something different; the failure mode is the lesson.",
  };
}

export function assemble({ system = "", user = "", context = "", examples = "" }) {
  const blocks = [];
  if (system.trim()) blocks.push({ role: "system", text: system.trim() });
  if (examples.trim()) blocks.push({ role: "examples", text: examples.trim() });
  if (context.trim()) blocks.push({ role: "context", text: context.trim() });
  if (user.trim()) blocks.push({ role: "user", text: user.trim() });
  return blocks;
}

export const PROMPT_PRESETS = {
  weak: {
    system: "Summarize the policy.",
    user: "What is the refund window for international orders?",
    context: "",
    examples: "",
  },
  strong: {
    system:
      "You are a support assistant for Harborline. Answer only from the context. Quote the sentence you used. If the context does not contain the answer, say not found. Respond as JSON with keys answer, citation, and found.",
    user: "What is the refund window for international orders?",
    context:
      "Domestic product orders may be refunded within 30 days of delivery. International orders may be refunded within 14 days of delivery. The buyer pays return freight.",
    examples:
      'Example: user asks about domestic refunds. Answer: {"answer":"within 30 days of delivery","citation":"Domestic product orders may be refunded within 30 days of delivery.","found":true}',
  },
};
