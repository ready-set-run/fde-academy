import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { modules } from "./modules.js";
import { scenarios } from "./simulator.js";
import { glossary } from "./glossary.js";
import { cases } from "./cases.js";
import { drills, mustAsks } from "./comms.js";
import { diagrams } from "./diagrams.js";

test("eighteen modules, quizzes, diagrams, and video slots", () => {
  assert.equal(modules.length, 18);
  const videos = JSON.parse(readFileSync(new URL("../data/videos.json", import.meta.url), "utf8"));
  const ids = modules.map((m) => m.id);
  assert.deepEqual(ids, ["00","01","02","03","04","05","06","07","08","09","10","11","12","13","14","15","16","17"]);
  for (const mod of modules) {
    assert.ok(Object.prototype.hasOwnProperty.call(videos, mod.id), mod.id);
    assert.ok(mod.explainer.length >= 2);
    assert.ok(mod.deep.length >= 1);
    assert.ok(mod.howto.length >= 3);
    assert.ok(mod.pitfalls.length >= 3);
    assert.ok(mod.senior.length >= 1);
    assert.ok(mod.quiz.length >= 3);
    assert.ok(mod.sources.length >= 1);
    for (const q of mod.quiz) {
      assert.ok(q.answer >= 0 && q.answer < q.choices.length);
      assert.equal(new Set(q.choices).size, q.choices.length);
    }
    for (const id of mod.diagrams) assert.equal(typeof diagrams[id], "function", id);
    assert.ok(!JSON.stringify(mod).includes("Alex"), mod.id);
  }
});

test("simulator scenarios each have three scored beats", () => {
  assert.equal(scenarios.length, 5);
  for (const scenario of scenarios) {
    let scored = 0;
    for (const node of Object.values(scenario.nodes)) {
      if (node.choices) scored += 1;
    }
    assert.equal(scored, 3, scenario.id);
  }
});

test("case studies and communication drills are complete and impersonal", () => {
  assert.equal(cases.length, 3);
  const blob = JSON.stringify(cases) + JSON.stringify(drills) + mustAsks.join(" ");
  assert.equal(blob.includes("Alex"), false);
  assert.equal(blob.includes("Voice Craft"), false);
  for (const item of cases) {
    assert.ok(item.discovery.length >= 14, item.id);
    assert.ok(item.security.length >= 14, item.id);
    assert.ok(item.risks.length >= 8, item.id);
    assert.ok(item.quiz.length >= 3, item.id);
    assert.equal(typeof diagrams[item.diagram], "function");
    const svg = diagrams[item.diagram]();
    assert.match(svg, /<svg/);
    for (const q of item.quiz) {
      assert.ok(q.answer >= 0 && q.answer < q.choices.length);
      assert.ok(q.modules.length >= 1);
    }
  }
  assert.equal(mustAsks.length, 8);
  assert.equal(drills.length, 10);
  for (const drill of drills) {
    assert.ok(drill.model.length > 40, drill.id);
    assert.ok(drill.notes.length >= 2, drill.id);
  }
});

test("glossary has the meeting vocabulary", () => {
  const terms = new Set(glossary.map(([term]) => term));
  for (const term of ["RAG", "MCP", "Lethal trifecta", "Baseline", "Hallucination", "Skill"]) {
    assert.ok(terms.has(term), term);
  }
});
