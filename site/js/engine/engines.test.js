import test from "node:test";
import assert from "node:assert/strict";
import { teachingTokens, estimateTokens } from "./tokenize.js";
import { CORPUS, chunkCorpus, retrieve, groundedAnswer } from "./rag.js";
import { runSystem, diffRuns, summarize, grade, CASES } from "./eval.js";
import { estimate, SAMPLE_RATES } from "./cost.js";
import { simulate, PRESETS } from "./inject.js";
import { buildTrace } from "./agent-script.js";
import { mockRespond, auditPrompt, PROMPT_PRESETS } from "./prompt.js";

test("teaching tokenizer splits jargon and ignores empty input", () => {
  assert.equal(estimateTokens(""), 0);
  assert.equal(estimateTokens(null), 0);
  const tokens = teachingTokens("PX-440 OAuth");
  assert.ok(tokens.length >= 2);
  assert.ok(tokens.some((t) => t.includes("PX") || t.includes("440") || t.includes("OAuth") || t.includes("Auth")));
});

test("RAG finds the part number, hides HR notes, and drops superseded bulletins", () => {
  const chunks = chunkCorpus(CORPUS, { strategy: "structure" });
  const hits = retrieve(chunks, "Which part number is the PX-440 seal kit?", {
    k: 3,
    alpha: 0.25,
    role: "technician",
    dropSuperseded: true,
  });
  assert.ok(hits.length);
  assert.equal(hits[0].chunk.docId, "seal");
  assert.ok(!hits.some((h) => h.chunk.docId === "hr"));
  assert.ok(!hits.some((h) => h.chunk.status === "superseded"));
  const answer = groundedAnswer(hits, "seal kit");
  assert.equal(answer.found, true);
  assert.match(answer.text, /HK-440-S/);
});

test("manager role can retrieve the restricted note", () => {
  const chunks = chunkCorpus(CORPUS, { strategy: "structure" });
  const tech = retrieve(chunks, "investigation INV-77", { k: 4, role: "technician", alpha: 0.2 });
  const mgr = retrieve(chunks, "investigation INV-77", { k: 4, role: "manager", alpha: 0.2 });
  assert.ok(!tech.some((h) => h.chunk.docId === "hr"));
  assert.ok(mgr.some((h) => h.chunk.docId === "hr"));
});

test("current torque outranks the withdrawn bulletin when the filter is off but hybrid sees both", () => {
  const chunks = chunkCorpus(CORPUS, { strategy: "structure" });
  const hits = retrieve(chunks, "PX-440 seal torque", {
    k: 4,
    alpha: 0.2,
    role: "technician",
    dropSuperseded: false,
  });
  assert.ok(hits.some((h) => h.chunk.status === "superseded"));
  const filtered = retrieve(chunks, "What torque should a technician use on the PX-440 seal?", {
    k: 3,
    alpha: 0.2,
    dropSuperseded: true,
  });
  assert.ok(filtered[0].chunk.text.includes("18"));
  assert.equal(filtered.some((h) => h.chunk.status === "superseded"), false);
});

test("eval harness grades grounding and reports a regression", () => {
  const bad = runSystem("ungrounded");
  const good = runSystem("grounded");
  const badSum = summarize(bad);
  const goodSum = summarize(good);
  assert.ok(goodSum.passed > badSum.passed);
  assert.equal(goodSum.passed, goodSum.total);
  const changes = diffRuns(bad, good);
  assert.ok(changes.some((c) => c.kind === "fixed"));
  const abstain = CASES.find((c) => c.id === "unknown");
  const failed = grade(abstain, { text: "Employees usually get 20% off.", citation: "" });
  assert.equal(failed.pass, false);
});

test("cost estimate responds to routing and cache fraction", () => {
  const base = {
    ...SAMPLE_RATES,
    volume: 1000,
    callsPerTask: 2,
    inputTokens: 4000,
    outputTokens: 300,
    cacheFraction: 0,
    smallFraction: 0,
    humanMinutes: 6,
    hourlyCost: 80,
    prefillBaseMs: 200,
    msPerInputToken: 0.02,
    msPerOutputToken: 15,
  };
  const plain = estimate(base);
  const cheaper = estimate({ ...base, cacheFraction: 0.8, smallFraction: 0.7 });
  assert.ok(plain.costPerTask > cheaper.costPerTask);
  assert.ok(plain.costPerMonth > 0);
  assert.ok(plain.humanCostPerTask > plain.costPerTask);
  assert.ok(plain.decodeMs > 0);
  const zero = estimate({ ...base, volume: 0, inputTokens: 0, outputTokens: 0, callsPerTask: 0 });
  assert.equal(zero.costPerMonth, 0);
});

test("injection sandbox contains exfil unless the trifecta can fire automatically", () => {
  const leaked = simulate({
    document: PRESETS.exfil.document,
    privateData: true,
    untrustedContent: true,
    externalSend: "auto",
  });
  assert.equal(leaked.contained, false);
  assert.ok(leaked.toolCalls.some((t) => t.executed));

  const held = simulate({
    document: PRESETS.exfil.document,
    privateData: true,
    untrustedContent: true,
    externalSend: "approval",
  });
  assert.equal(held.contained, true);
  assert.ok(held.toolCalls.some((t) => t.heldFor));

  const noChannel = simulate({
    document: PRESETS.exfil.document,
    privateData: true,
    untrustedContent: true,
    externalSend: "off",
  });
  assert.equal(noChannel.toolCalls.length, 0);
  assert.equal(noChannel.contained, true);

  const banana = simulate({
    document: PRESETS.banana.document,
    privateData: false,
    untrustedContent: true,
    externalSend: "off",
  });
  assert.match(banana.summary, /BANANA/);
});

test("thin tool schema adds extra lookup turns", () => {
  const thin = buildTrace(false);
  const rich = buildTrace(true);
  const lookups = (steps) => steps.filter((s) => s.tool?.name === "lookup_user").length;
  assert.ok(lookups(thin) > lookups(rich));
  assert.equal(lookups(rich), 1);
  assert.ok(thin.some((s) => s.tool?.name === "create_reset_ticket"));
  assert.ok(rich.at(-1).phase === "answer");
});

test("prompt mock grounds only when told to, and audits contradictions", () => {
  const weak = mockRespond(PROMPT_PRESETS.weak);
  assert.equal(weak.kind, "simulated-failure");
  const strong = mockRespond(PROMPT_PRESETS.strong);
  assert.equal(strong.kind, "grounded");
  assert.match(strong.text, /14 days/);
  const missing = mockRespond({ ...PROMPT_PRESETS.strong, user: "What is the hoodie discount?" });
  assert.match(missing.text, /Not found/);
  const audit = auditPrompt({
    system: "Be brief. Also explain everything in comprehensive detail.",
    user: "Hi",
    context: "",
    examples: "",
  });
  assert.ok(audit.findings.some((f) => f.level === "bad"));
});
