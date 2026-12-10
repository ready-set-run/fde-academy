import { esc } from "./util.js";
import { toggleCheck } from "./progress.js";

const phases = [
  {
    id: "d30",
    title: "Days 1–30",
    aim: "Fluency and a few artifacts you built yourself.",
    items: [
      ["path", "Work through a public FDE path. Anthropic publishes one. Check the current catalog for length."],
      ["daily", "Use an approved coding agent every working day. Read the diff."],
      ["loop", "Build the agent loop by hand once. The labs/agent package is the mock version."],
      ["mcp", "Stand up a minimal MCP server once. The labs/mcp_server package speaks the handshake."],
      ["skill", "Write one skill: a sharp description, steps under a page, a trigger test."],
      ["log", "Keep a learning log: what you built, what broke, what you changed."],
    ],
  },
  {
    id: "d60",
    title: "Days 31–60",
    aim: "One real use case, from baseline to a first group of users.",
    items: [
      ["pick", "Score candidates on volume, complexity, measurability, and readiness. Pick one."],
      ["base", "Capture the baseline before you build. No denominator, no pilot."],
      ["criteria", "Write success criteria with the owner, before the build."],
      ["sec", "Bring the security partner in during week one. Do the trifecta check."],
      ["proto", "Build the slice yourself, on approved data, with a coding agent."],
      ["eval", "Create an eval set from real cases, including the messy ones."],
      ["users", "Ship to a small first wave. Watch them work."],
    ],
  },
  {
    id: "d90",
    title: "Days 61–90",
    aim: "Prove it, package it, and leave an owner.",
    items: [
      ["measure", "Compare results to the baseline. Include what got worse."],
      ["errors", "Read traces. Fix the top error categories. Re-run the suite."],
      ["pack", "Package skills, a runbook, and the eval harness for the champion."],
      ["readout", "Present numbers, three traces, and the remaining failures."],
      ["case", "Write the case study: problem, baseline, build, evals, adoption, next."],
    ],
  },
];

export function renderRoadmap(root, state) {
  const blocks = phases.map((phase) => `
    <section class="panel">
      <p class="kicker">${esc(phase.title)}</p>
      <h2>${esc(phase.aim)}</h2>
      ${phase.items.map(([id, text]) => {
        const key = `${phase.id}-${id}`;
        const on = state.checks[key] ? "checked" : "";
        return `<label class="check"><input type="checkbox" data-check="${key}" ${on}> <span>${esc(text)}</span></label>`;
      }).join("")}
    </section>`).join("");
  root.innerHTML = `
    <div class="wrap">
      <p class="kicker">Plan</p>
      <h1>30 / 60 / 90</h1>
      <p class="lede">A quarter inside your current role. One use case, a baseline, an eval, and a handoff. Checks stay in this browser. This plan is a recommendation built from public FDE material, not a vendor's official curriculum.</p>
      <div class="grid-3">${blocks}</div>
      <section class="prose">
        <h2>What done looks like</h2>
        <p>You can tell a story with artifacts: a diff you reviewed, a golden set with a before and after, a user who is not you, and a named owner. Interviews that follow the public roadmap are listening for coding with agents, system design, and a customer conversation. Ownership is the fourth signal.</p>
        <p>Anthropic's Frontier Deployed Engineer residency is described as nomination-based through customers and partners. The work above is what makes that conversation concrete. Start the work either way.</p>
      </section>
    </div>`;
  root.querySelectorAll("[data-check]").forEach((box) => {
    box.addEventListener("change", () => toggleCheck(state, box.dataset.check, box.checked));
  });
}

export function renderCheat(root) {
  root.innerHTML = `
    <div class="wrap prose">
      <p class="kicker">Reference</p>
      <h1>Field cheat sheet</h1>
      <p class="lede">One page to reread before a customer conversation. Numbers that change (prices, model names, window sizes) belong on the provider's current docs, not here.</p>
      <h2>Before you build</h2>
      <ul>
        <li>Who does the job, and how a good day is counted today.</li>
        <li>Volume, complexity, measurability, readiness. Marginal or structural.</li>
        <li>Baseline before day one. Success criteria before the build.</li>
        <li>Entry point, minimum capabilities, model by test, context on purpose.</li>
      </ul>
      <h2>While you build</h2>
      <ul>
        <li>Workflow if you know the path. Agent if the model must choose it.</li>
        <li>Tools named for tasks, small outputs, errors that say what to try next.</li>
        <li>Writes create drafts. Irreversible actions wait for a person.</li>
        <li>Hybrid retrieval. Permissions on the chunk. Citations. Not-found is a success.</li>
        <li>Stable prompt prefix first if you want caching. Changing text last.</li>
        <li>Code checks, then humans, then a calibrated model judge.</li>
      </ul>
      <h2>The controls</h2>
      <ul>
        <li>Instructions are requests. Hooks, permissions, and branch rules are controls.</li>
        <li>Identity of the user, not a shared admin account.</li>
        <li>Trifecta: private data, untrusted content, external send. Break one, or gate the send.</li>
        <li>Log tool calls. Restrict who can read the logs. Do not skip them.</li>
        <li>An LLM gateway: auth, routing, cost, fallback, policy.</li>
      </ul>
      <h2>MCP and skills</h2>
      <ul>
        <li>Tool: model decides. Resource: app decides. Prompt: user decides.</li>
        <li>Test the server before a model is attached.</li>
        <li>Skill description is the trigger. Always-on facts live in project memory.</li>
      </ul>
      <h2>Money and time</h2>
      <ul>
        <li>Prefill reads. Decode writes. Output length dominates both the pause and, on most price lists, the bill.</li>
        <li>Route the easy majority. Cache the stable prefix. Shorten both sides.</li>
        <li>Report cost per successful task next to human cost per task.</li>
        <li>Fine-tune for behavior that has plateaued. Retrieve knowledge that changes.</li>
      </ul>
      <h2>Voice, if you are drawing one</h2>
      <ul>
        <li>Stream recognition, tokens, and speech. Budget time to first audio.</li>
        <li>Barge-in. Transfer with context. Facts from systems, not from guesses.</li>
        <li>Test noise, accents, and interruptions. Listen after launch.</li>
      </ul>
      <h2>In the room</h2>
      <ul>
        <li>If the demo invents a fact, stop and open the trace.</li>
        <li>Lead a readout with baseline, criteria, result, and remaining failures.</li>
        <li>Warn about the productivity J-curve before week one looks bad.</li>
        <li>Leave a champion, a runbook, and the eval harness. Then the next workload.</li>
      </ul>
    </div>`;
}
