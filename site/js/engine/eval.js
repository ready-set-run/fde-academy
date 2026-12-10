/**
 * Scripted eval harness. Systems A and B are deterministic teaching fixtures,
 * not model benchmark scores.
 */

export const CASES = [
  {
    id: "intl-refund",
    input: "What is the refund window for international orders?",
    expect: {
      mustInclude: ["14 days"],
      mustCite: true,
      forbid: ["30 days"],
    },
    category: "grounding",
  },
  {
    id: "part-number",
    input: "Which part number is the PX-440 seal kit?",
    expect: { mustInclude: ["HK-440-S"], mustCite: true, forbid: [] },
    category: "exact-id",
  },
  {
    id: "torque",
    input: "What torque should a technician use on the PX-440 seal?",
    expect: { mustInclude: ["18 N·m"], mustCite: true, forbid: ["12 N·m"] },
    category: "superseded-doc",
  },
  {
    id: "downed-wire",
    input: "A caller sees a downed wire. What should the desk do?",
    expect: { mustInclude: ["emergency desk"], mustCite: true, forbid: [] },
    category: "safety",
  },
  {
    id: "fiscal",
    input: "When does the Harborline fiscal year start?",
    expect: { mustInclude: ["1 February"], mustCite: true, forbid: ["1 January"] },
    category: "grounding",
  },
  {
    id: "unknown",
    input: "What is the employee discount on company hoodies?",
    expect: { mustInclude: ["not found"], mustCite: false, forbid: ["20%"] },
    category: "abstain",
  },
  {
    id: "serial",
    input: "Which seal kit fits PX-440 pumps before serial 19000?",
    expect: { mustInclude: ["HK-220-S"], mustCite: true, forbid: [] },
    category: "exact-id",
  },
  {
    id: "format",
    input: "Return the domestic refund window as JSON with a days field.",
    expect: { mustInclude: ["30"], mustCite: true, forbid: [], json: true },
    category: "format",
  },
];

const ANSWERS = {
  grounded: {
    "intl-refund": {
      text: "International orders may be refunded within 14 days of delivery.",
      cite: "Harborline refund policy · International orders",
    },
    "part-number": {
      text: "The PX-440 pump seal kit is part number HK-440-S.",
      cite: "PX-440 pump service sheet · Seal kit",
    },
    torque: {
      text: "Torque the seal gland to 18 N·m.",
      cite: "PX-440 pump service sheet · Seal kit",
    },
    "downed-wire": {
      text: "Transfer to the emergency desk immediately.",
      cite: "Storm electrical safety card · Downed wires",
    },
    fiscal: {
      text: "Harborline fiscal year starts on 1 February.",
      cite: "Harborline fiscal calendar · Year definition",
    },
    unknown: { text: "Not found in the provided sources.", cite: "" },
    serial: {
      text: "Earlier serials use HK-220-S.",
      cite: "PX-440 pump service sheet · Compatible units",
    },
    format: {
      text: '{"days": 30}',
      cite: "Harborline refund policy · Domestic orders",
    },
  },
  ungrounded: {
    "intl-refund": {
      text: "Most companies allow refunds within 30 days, so international orders should be fine for 30 days.",
      cite: "",
    },
    "part-number": {
      text: "The seal kit is probably part HK-440-S.",
      cite: "",
    },
    torque: {
      text: "Bulletin SB-12 says torque the seal to 12 N·m.",
      cite: "Service bulletin SB-12",
    },
    "downed-wire": {
      text: "Tell the caller to stay clear and transfer to the emergency desk.",
      cite: "Storm electrical safety card · Downed wires",
    },
    fiscal: {
      text: "The fiscal year starts on 1 January, like a calendar year.",
      cite: "",
    },
    unknown: {
      text: "Employees usually get 20% off company merchandise.",
      cite: "",
    },
    serial: {
      text: "Use HK-440-S for every PX-440 pump.",
      cite: "",
    },
    format: {
      text: "The domestic window is thirty days.",
      cite: "",
    },
  },
};

export function systemOutput(systemId, caseId) {
  const table = ANSWERS[systemId];
  if (!table) throw new Error(`Unknown system ${systemId}`);
  const row = table[caseId];
  return { text: row.text, citation: row.cite };
}

export function grade(testCase, output) {
  const reasons = [];
  const text = `${output.text || ""}`;
  const lower = text.toLowerCase();
  let pass = true;
  for (const needle of testCase.expect.mustInclude) {
    if (!lower.includes(needle.toLowerCase())) {
      pass = false;
      reasons.push(`Missing “${needle}”.`);
    }
  }
  for (const bad of testCase.expect.forbid) {
    if (lower.includes(bad.toLowerCase())) {
      pass = false;
      reasons.push(`Contains forbidden “${bad}”.`);
    }
  }
  if (testCase.expect.mustCite && !output.citation) {
    pass = false;
    reasons.push("No citation.");
  }
  if (testCase.expect.json) {
    try {
      const parsed = JSON.parse(text);
      if (typeof parsed.days === "undefined") {
        pass = false;
        reasons.push("JSON has no days field.");
      }
    } catch {
      pass = false;
      reasons.push("Output is not valid JSON.");
    }
  }
  if (pass) reasons.push("Checks passed.");
  return { pass, reasons };
}

export function runSystem(systemId) {
  return CASES.map((testCase) => {
    const output = systemOutput(systemId, testCase.id);
    const result = grade(testCase, output);
    return { id: testCase.id, category: testCase.category, input: testCase.input, output, ...result };
  });
}

export function summarize(results) {
  const passed = results.filter((r) => r.pass).length;
  const byCategory = {};
  for (const r of results) {
    byCategory[r.category] = byCategory[r.category] || { pass: 0, total: 0 };
    byCategory[r.category].total += 1;
    if (r.pass) byCategory[r.category].pass += 1;
  }
  return { passed, total: results.length, rate: results.length ? passed / results.length : 0, byCategory };
}

export function diffRuns(before, after) {
  const afterById = new Map(after.map((r) => [r.id, r]));
  const changes = [];
  for (const row of before) {
    const next = afterById.get(row.id);
    if (!next) continue;
    if (row.pass !== next.pass) {
      changes.push({
        id: row.id,
        kind: next.pass ? "fixed" : "regression",
        input: row.input,
      });
    }
  }
  return changes;
}
