import { esc, money } from "./util.js";
import { teachingTokens, tokenSpans, WINDOW_PRESETS } from "./engine/tokenize.js";
import { CORPUS, chunkCorpus, retrieve, groundedAnswer } from "./engine/rag.js";
import { runSystem, summarize, diffRuns } from "./engine/eval.js";
import { estimate, SAMPLE_RATES } from "./engine/cost.js";
import { simulate, PRESETS } from "./engine/inject.js";
import { buildTrace, traceTokens } from "./engine/agent-script.js";
import { assemble, auditPrompt, mockRespond, PROMPT_PRESETS } from "./engine/prompt.js";

const labs = {
  tokens: mountTokens,
  prompt: mountPrompt,
  rag: mountRag,
  agent: mountAgent,
  eval: mountEval,
  cost: mountCost,
  inject: mountInject,
};

export const labMeta = [
  { id: "tokens", title: "Context window", blurb: "See a teaching tokenizer fill a window, including the middle." },
  { id: "prompt", title: "Prompt playground", blurb: "Compare a weak prompt with a grounded one. Optional key stays in this tab." },
  { id: "rag", title: "Toy RAG", blurb: "Chunk, score, filter permissions, and answer only from hits." },
  { id: "agent", title: "Agent loop", blurb: "Step through think, act, and observe on a service-desk reset." },
  { id: "eval", title: "Eval harness", blurb: "Grade a golden set and diff a regression." },
  { id: "cost", title: "Cost and latency", blurb: "Unit economics from rates you type in. Sample prices are placeholders." },
  { id: "inject", title: "Injection sandbox", blurb: "A glass-box trifecta. The rules are planted so the lesson is repeatable." },
];

export function mountLab(id, el, onRun) {
  const fn = labs[id];
  if (!fn || !el) return;
  fn(el, onRun);
}

function mountTokens(el, onRun) {
  el.innerHTML = `
    <div class="lab" id="lab-tokens">
      <p class="kicker">Browser lab</p>
      <h2>Token and context visualizer</h2>
      <p class="note">This is a teaching tokenizer, not a provider tokenizer. Counts will not match Claude or GPT. Use it to see jargon split, whitespace count, and how a long paste fills a window. The middle band is a reminder of Liu et al., “Lost in the Middle” (2023): models have tended to use the start and end of a long context more reliably than the middle. Newer models improved; placement still matters.</p>
      <label class="field">Text
        <textarea id="tok-input">Harborline fiscal year starts on 1 February. The PX-440 seal kit is part number HK-440-S. OAuth tokens are not the same thing as model tokens.</textarea>
      </label>
      <div class="row">
        <label class="field">Window preset
          <select id="tok-window">${WINDOW_PRESETS.map((w) => `<option value="${w.tokens}">${esc(w.id)} (${w.tokens.toLocaleString()} tokens)</option>`).join("")}</select>
        </label>
        <button type="button" id="tok-run" class="primary">Visualize</button>
      </div>
      <p id="tok-note" class="note"></p>
      <p id="tok-stats"></p>
      <div class="meter" aria-hidden="true"><i id="tok-meter"></i></div>
      <div id="tok-out" class="prose"></div>
    </div>`;
  const run = () => {
    const text = el.querySelector("#tok-input").value;
    const limit = Number(el.querySelector("#tok-window").value);
    const preset = WINDOW_PRESETS.find((w) => w.tokens === limit);
    const spans = tokenSpans(text);
    const n = spans.length;
    const chars = text.length;
    el.querySelector("#tok-note").textContent = preset ? preset.note : "";
    el.querySelector("#tok-stats").innerHTML = `<strong>${n.toLocaleString()}</strong> teaching tokens · ${chars.toLocaleString()} characters · ${chars && n ? (chars / n).toFixed(2) : "0"} characters per token · ${((n / limit) * 100).toFixed(2)}% of this window`;
    el.querySelector("#tok-meter").style.width = `${Math.min(100, (n / limit) * 100)}%`;
    const html = spans.map((span, i) => {
      const pos = spans.length <= 1 ? 0 : i / (spans.length - 1);
      const zone = pos < 0.2 ? "start" : pos > 0.8 ? "end" : "mid";
      return `<span class="token ${zone}">${esc(span.text).replace(/\n/g, "↵")}</span>`;
    }).join("");
    el.querySelector("#tok-out").innerHTML = html || "<p class='note'>Nothing to tokenize.</p>";
    onRun?.("tokens");
  };
  el.querySelector("#tok-run").addEventListener("click", run);
  run();
}

function mountPrompt(el, onRun) {
  el.innerHTML = `
    <div class="lab" id="lab-prompt">
      <p class="kicker">Browser lab</p>
      <h2>Prompt playground</h2>
      <p class="note">Mock mode is a deterministic teaching responder. It is not a language model. The simulated failure is scripted so you can see what a missing grounding instruction costs. A bring-your-own-key call, if you opt in, sends the prompt to the endpoint you name. The key is stored in <code>sessionStorage</code> for this tab only and is never written into the academy's progress store.</p>
      <div class="row">
        <button type="button" id="pr-weak">Load weak prompt</button>
        <button type="button" id="pr-strong">Load strong prompt</button>
      </div>
      <label class="field">System<textarea id="pr-sys"></textarea></label>
      <label class="field">Examples<textarea id="pr-ex"></textarea></label>
      <label class="field">Context<textarea id="pr-ctx"></textarea></label>
      <label class="field">User<textarea id="pr-user"></textarea></label>
      <div class="row">
        <button type="button" class="primary" id="pr-mock">Run mock</button>
      </div>
      <h3>Assembled context</h3>
      <div id="pr-assembly"></div>
      <div id="pr-audit"></div>
      <h3>Mock result</h3>
      <pre class="out" id="pr-out">Run the mock to compare.</pre>
      <h3>Bring your own key</h3>
      <p class="note">Direct browser calls to vendor APIs are often blocked by CORS. Anthropic requests include the <code>anthropic-dangerous-direct-browser-access</code> header their API documents for this case. For other providers, point the base URL at a local proxy you trust. Do not paste a customer secret into a page you did not intend to use as a client.</p>
      <div class="lab-grid">
        <label class="field">Provider
          <select id="pr-provider"><option value="anthropic">Anthropic Messages API</option><option value="openai">OpenAI-compatible chat</option></select>
        </label>
        <label class="field">Model id
          <input id="pr-model" type="text" autocomplete="off" placeholder="Model id from that provider's docs">
        </label>
        <label class="field">API key
          <input id="pr-key" type="password" autocomplete="off" placeholder="Stored in this tab only">
        </label>
        <label class="field">Base URL (OpenAI-compatible)
          <input id="pr-base" type="text" placeholder="https://api.openai.com/v1 or http://127.0.0.1:8080/v1">
        </label>
      </div>
      <div class="row">
        <button type="button" id="pr-live">Send with key</button>
        <button type="button" id="pr-clear">Forget key</button>
        <span id="pr-keystate" class="note"></span>
      </div>
      <pre class="out" id="pr-liveout">No live call yet.</pre>
    </div>`;

  const fields = () => ({
    system: el.querySelector("#pr-sys").value,
    examples: el.querySelector("#pr-ex").value,
    context: el.querySelector("#pr-ctx").value,
    user: el.querySelector("#pr-user").value,
  });
  const fill = (preset) => {
    el.querySelector("#pr-sys").value = preset.system;
    el.querySelector("#pr-ex").value = preset.examples;
    el.querySelector("#pr-ctx").value = preset.context;
    el.querySelector("#pr-user").value = preset.user;
  };
  fill(PROMPT_PRESETS.weak);

  const paintKey = () => {
    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem("fde-byok") || "null"); } catch { saved = null; }
    el.querySelector("#pr-keystate").textContent = saved?.key ? `Key in this tab, ending ${saved.key.slice(-4)}` : "No key stored.";
  };
  paintKey();

  el.querySelector("#pr-weak").addEventListener("click", () => fill(PROMPT_PRESETS.weak));
  el.querySelector("#pr-strong").addEventListener("click", () => fill(PROMPT_PRESETS.strong));
  el.querySelector("#pr-mock").addEventListener("click", () => {
    const input = fields();
    const blocks = assemble(input);
    const audit = auditPrompt(input);
    const result = mockRespond(input);
    el.querySelector("#pr-assembly").innerHTML = blocks.map((b) =>
      `<p><span class="tag">${esc(b.role)}</span> ${esc(b.text.slice(0, 280))}${b.text.length > 280 ? "…" : ""}</p>`
    ).join("") || "<p class='note'>Empty prompt.</p>";
    el.querySelector("#pr-audit").innerHTML = `<p class="note">${audit.tokens} teaching tokens.</p>` + audit.findings.map((f) =>
      `<div class="callout ${f.level === "bad" ? "" : ""}"><strong>${esc(f.level)}</strong> — ${esc(f.text)}</div>`
    ).join("");
    el.querySelector("#pr-out").textContent = `${result.kind}\n\n${result.text}\n\n${result.note}`;
    onRun?.("prompt");
  });
  el.querySelector("#pr-clear").addEventListener("click", () => {
    sessionStorage.removeItem("fde-byok");
    el.querySelector("#pr-key").value = "";
    paintKey();
  });
  el.querySelector("#pr-live").addEventListener("click", () => sendLive(el, fields(), paintKey, onRun));
}

async function sendLive(el, input, paintKey, onRun) {
  const out = el.querySelector("#pr-liveout");
  const provider = el.querySelector("#pr-provider").value;
  const model = el.querySelector("#pr-model").value.trim();
  const typed = el.querySelector("#pr-key").value.trim();
  const base = el.querySelector("#pr-base").value.trim();
  let saved = null;
  try { saved = JSON.parse(sessionStorage.getItem("fde-byok") || "null"); } catch { saved = null; }
  const key = typed || saved?.key || "";
  if (!key || !model) {
    out.textContent = "Add a model id and an API key. The academy does not ship with either.";
    return;
  }
  sessionStorage.setItem("fde-byok", JSON.stringify({ provider, key, base, model }));
  paintKey();
  const userContent = [input.examples && `Examples:\n${input.examples}`, input.context && `Context:\n${input.context}`, input.user].filter(Boolean).join("\n\n");
  out.textContent = "Calling the endpoint…";
  try {
    const res = provider === "anthropic"
      ? await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-api-key": key,
            "anthropic-version": "2023-06-01",
            "anthropic-dangerous-direct-browser-access": "true",
          },
          body: JSON.stringify({ model, max_tokens: 600, system: input.system, messages: [{ role: "user", content: userContent }] }),
        })
      : await fetch(`${(base || "https://api.openai.com/v1").replace(/\/$/, "")}/chat/completions`, {
          method: "POST",
          headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
          body: JSON.stringify({ model, messages: [{ role: "system", content: input.system }, { role: "user", content: userContent }] }),
        });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      out.textContent = `HTTP ${res.status}\n${data?.error?.message || JSON.stringify(data).slice(0, 800)}`;
      return;
    }
    const text = provider === "anthropic"
      ? (data.content || []).map((b) => b.text || "").join("\n")
      : data.choices?.[0]?.message?.content || JSON.stringify(data).slice(0, 800);
    out.textContent = text;
    onRun?.("prompt");
  } catch (err) {
    out.textContent = `The browser could not complete the call (${err.message}). Vendor APIs often omit CORS headers for websites. Run the Python labs with an env var, or point the base URL at a local proxy. The key stayed in this tab.`;
  }
}

function mountRag(el, onRun) {
  const queries = [
    "What is the refund window for international orders?",
    "Which part number is the PX-440 seal kit?",
    "What torque should a technician use on the PX-440 seal?",
    "What happened in investigation INV-77?",
    "What is the employee hoodie discount?",
  ];
  el.innerHTML = `
    <div class="lab" id="lab-rag">
      <p class="kicker">Browser lab</p>
      <h2>Toy RAG pipeline</h2>
      <p class="note">Sample corpus for a fictional utility, Harborline. Embeddings are feature hashing, not a neural model. BM25 catches identifiers like part numbers. Hybrid score mixes the two. Security trimming drops manager-only chunks unless you take the manager role. Superseded bulletins drop when the filter is on.</p>
      <label class="field">Question
        <input id="rag-q" type="text" value="${esc(queries[0])}">
      </label>
      <div class="row">
        ${queries.map((q) => `<button type="button" class="rag-preset">${esc(q)}</button>`).join("")}
      </div>
      <div class="lab-grid">
        <label class="field">Chunking
          <select id="rag-strategy"><option value="structure">By section</option><option value="fixed">Fixed word windows</option></select>
        </label>
        <label class="field">Semantic weight (alpha)
          <input id="rag-alpha" type="number" min="0" max="1" step="0.05" value="0.35">
        </label>
        <label class="field">Role
          <select id="rag-role"><option value="technician">Technician</option><option value="manager">Manager</option></select>
        </label>
        <label class="field">Top k
          <input id="rag-k" type="number" min="1" max="6" value="3">
        </label>
      </div>
      <label class="choice"><input id="rag-super" type="checkbox" checked> Drop superseded documents</label>
      <div class="row"><button type="button" class="primary" id="rag-run">Retrieve</button></div>
      <div id="rag-hits"></div>
      <h3>Grounded answer</h3>
      <pre class="out" id="rag-answer"></pre>
    </div>`;
  el.querySelectorAll(".rag-preset").forEach((btn) => btn.addEventListener("click", () => {
    el.querySelector("#rag-q").value = btn.textContent;
  }));
  const run = () => {
    const chunks = chunkCorpus(CORPUS, { strategy: el.querySelector("#rag-strategy").value, size: 28, overlap: 8 });
    const hits = retrieve(chunks, el.querySelector("#rag-q").value, {
      k: Number(el.querySelector("#rag-k").value),
      alpha: Number(el.querySelector("#rag-alpha").value),
      role: el.querySelector("#rag-role").value,
      dropSuperseded: el.querySelector("#rag-super").checked,
    });
    el.querySelector("#rag-hits").innerHTML = hits.map((h) => `
      <article class="step">
        <strong>${esc(h.chunk.title)}</strong> · ${esc(h.chunk.heading)}
        <span class="tag">${esc(h.chunk.status)}</span> <span class="tag">${esc(h.chunk.audience)}</span>
        <div class="barline"><span>Semantic</span><span><i style="width:${Math.round(h.semanticScore * 100)}%"></i></span><span>${h.semanticScore.toFixed(2)}</span></div>
        <div class="barline"><span>Keyword</span><span><i style="width:${Math.round(h.lexicalScore * 100)}%"></i></span><span>${h.lexicalScore.toFixed(2)}</span></div>
        <div class="barline"><span>Hybrid</span><span><i style="width:${Math.round(h.hybrid * 100)}%"></i></span><span>${h.hybrid.toFixed(2)}</span></div>
        <p>${esc(h.chunk.text)}</p>
      </article>`).join("") || "<p class='note'>No chunks survived the filters.</p>";
    const answer = groundedAnswer(hits, el.querySelector("#rag-q").value);
    const cites = answer.citations.map((c) => `${c.title} · ${c.heading}`).join("\n");
    el.querySelector("#rag-answer").textContent = `${answer.text}\n\n${cites ? `Citations:\n${cites}` : "No citation."}`;
    onRun?.("rag");
  };
  el.querySelector("#rag-run").addEventListener("click", run);
  run();
}

function mountAgent(el, onRun) {
  el.innerHTML = `
    <div class="lab" id="lab-agent">
      <p class="kicker">Browser lab</p>
      <h2>Agent tool-calling loop</h2>
      <p class="note">Scripted trace, not a live model. A technician asks to reset jlee@harborline.example. The policy is to open a ticket, not to change the account. Toggle the tool schema and step through. The thin schema omits department, so the loop looks the user up twice.</p>
      <label class="choice"><input id="ag-rich" type="checkbox"> Rich tool result (includes department)</label>
      <div class="row">
        <button type="button" id="ag-step" class="primary">Next step</button>
        <button type="button" id="ag-all">Play all</button>
        <button type="button" id="ag-reset">Reset</button>
      </div>
      <p id="ag-meta" class="note"></p>
      <div id="ag-trace" class="trace"></div>
    </div>`;
  let steps = [];
  let cursor = 0;
  let spent = 0;
  const rebuild = () => {
    steps = buildTrace(el.querySelector("#ag-rich").checked);
    cursor = 0;
    spent = 0;
    el.querySelector("#ag-trace").innerHTML = "";
    paintMeta();
  };
  const paintMeta = () => {
    el.querySelector("#ag-meta").textContent = `Step ${cursor} of ${steps.length}. Teaching tokens accumulated in the trace: ${spent}. Each extra tool round-trip resends the growing context.`;
  };
  const reveal = () => {
    if (cursor >= steps.length) return;
    const step = steps[cursor];
    const added = traceTokens(steps)[cursor].added;
    spent += added;
    const node = document.createElement("article");
    node.className = `step ${step.phase}`;
    node.innerHTML = `<span class="tag">${esc(step.phase)}</span> <strong>${esc(step.title)}</strong>
      <p>${esc(step.detail)}</p>
      ${step.tool ? `<pre class="out">${esc(JSON.stringify(step.tool, null, 2))}</pre>` : ""}
      ${step.observation ? `<pre class="out">${esc(JSON.stringify(step.observation, null, 2))}</pre>` : ""}
      <p class="note">+${added} teaching tokens on this step</p>`;
    el.querySelector("#ag-trace").appendChild(node);
    cursor += 1;
    paintMeta();
    onRun?.("agent");
  };
  el.querySelector("#ag-rich").addEventListener("change", rebuild);
  el.querySelector("#ag-step").addEventListener("click", reveal);
  el.querySelector("#ag-all").addEventListener("click", () => { while (cursor < steps.length) reveal(); });
  el.querySelector("#ag-reset").addEventListener("click", rebuild);
  rebuild();
}

function mountEval(el, onRun) {
  el.innerHTML = `
    <div class="lab" id="lab-eval">
      <p class="kicker">Browser lab</p>
      <h2>Eval harness</h2>
      <p class="note">Two scripted systems, not live models. “Grounded” quotes the sample corpus and abstains when the fact is absent. “Ungrounded” invents fluent answers, including a withdrawn torque value and a fake discount. Grades are code checks: required phrases, forbidden phrases, citations, and JSON. This is the shape of a golden set, not a published benchmark.</p>
      <div class="row">
        <button type="button" class="primary" id="ev-run">Run both and diff</button>
      </div>
      <div id="ev-out"></div>
    </div>`;
  el.querySelector("#ev-run").addEventListener("click", () => {
    const bad = runSystem("ungrounded");
    const good = runSystem("grounded");
    const sb = summarize(bad);
    const sg = summarize(good);
    const changes = diffRuns(bad, good);
    const rows = bad.map((row) => {
      const other = good.find((g) => g.id === row.id);
      const flag = row.pass === other.pass ? "" : other.pass ? "fixed" : "regression";
      return `<tr>
        <td>${esc(row.input)}</td>
        <td class="${row.pass ? "pass" : "fail"}">${row.pass ? "pass" : "fail"}</td>
        <td class="${other.pass ? "pass" : "fail"}">${other.pass ? "pass" : "fail"}</td>
        <td>${esc(flag)}</td>
      </tr>`;
    }).join("");
    const cats = Object.entries(sg.byCategory).map(([k, v]) => `<li>${esc(k)}: ${v.pass}/${v.total}</li>`).join("");
    el.querySelector("#ev-out").innerHTML = `
      <div class="grid-2">
        <div class="panel"><p class="stat">${sb.passed}/${sb.total}<span>Ungrounded passes</span></p></div>
        <div class="panel"><p class="stat">${sg.passed}/${sg.total}<span>Grounded passes</span></p></div>
      </div>
      <h3>Error categories on the grounded run</h3>
      <ul>${cats}</ul>
      <div class="table-wrap"><table>
        <thead><tr><th>Case</th><th>Ungrounded</th><th>Grounded</th><th>Diff</th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div>
      <p class="note">${changes.length} case${changes.length === 1 ? "" : "s"} changed. A regression is a pass that became a fail. Gate the release on that diff.</p>`;
    onRun?.("eval");
  });
}

function mountCost(el, onRun) {
  el.innerHTML = `
    <div class="lab" id="lab-cost">
      <p class="kicker">Browser lab</p>
      <h2>Cost and latency calculator</h2>
      <p class="note">${esc(SAMPLE_RATES.note)} Output tokens are priced higher than input tokens on many provider lists; confirm the current sheet. Prefill time grows with input length. Decode time grows with output length. Streaming does not shrink the bill; it changes when the user sees the first word.</p>
      <div class="lab-grid">
        ${field("Input $ / 1M", "c-in", SAMPLE_RATES.inputPerMillion)}
        ${field("Output $ / 1M", "c-out", SAMPLE_RATES.outputPerMillion)}
        ${field("Cached input $ / 1M", "c-cache", SAMPLE_RATES.cachedInputPerMillion)}
        ${field("Small-model input $ / 1M", "c-sin", SAMPLE_RATES.smallInputPerMillion)}
        ${field("Small-model output $ / 1M", "c-sout", SAMPLE_RATES.smallOutputPerMillion)}
        ${field("Input tokens / call", "c-tin", 4000)}
        ${field("Output tokens / call", "c-tout", 300)}
        ${field("Calls per task", "c-calls", 2)}
        ${field("Tasks per month", "c-vol", 20000)}
        ${field("Cache fraction (0–1)", "c-frac", 0.7)}
        ${field("Routed to small model (0–1)", "c-small", 0.6)}
        ${field("Human minutes / task", "c-min", 6)}
        ${field("Loaded hourly cost (sample)", "c-hour", 75)}
        ${field("Prefill base ms", "c-base", 180)}
        ${field("ms per input token", "c-msi", 0.015)}
        ${field("ms per output token", "c-mso", 12)}
      </div>
      <div class="row"><button type="button" class="primary" id="c-run">Calculate</button></div>
      <div id="c-out" class="grid-3"></div>
    </div>`;
  const val = (id) => Number(el.querySelector("#" + id).value);
  el.querySelector("#c-run").addEventListener("click", () => {
    const result = estimate({
      inputPerMillion: val("c-in"),
      outputPerMillion: val("c-out"),
      cachedInputPerMillion: val("c-cache"),
      smallInputPerMillion: val("c-sin"),
      smallOutputPerMillion: val("c-sout"),
      inputTokens: val("c-tin"),
      outputTokens: val("c-tout"),
      callsPerTask: val("c-calls"),
      volume: val("c-vol"),
      cacheFraction: val("c-frac"),
      smallFraction: val("c-small"),
      humanMinutes: val("c-min"),
      hourlyCost: val("c-hour"),
      prefillBaseMs: val("c-base"),
      msPerInputToken: val("c-msi"),
      msPerOutputToken: val("c-mso"),
    });
    const cards = [
      ["Cost / task", money(result.costPerTask)],
      ["Model cost / month", money(result.costPerMonth)],
      ["Human cost / task", money(result.humanCostPerTask)],
      ["Human cost / month", money(result.humanCostPerMonth)],
      ["Time to first token (model)", `${Math.round(result.prefillMs)} ms`],
      ["Decode estimate", `${Math.round(result.decodeMs)} ms`],
    ];
    el.querySelector("#c-out").innerHTML = cards.map(([k, v]) => `<div class="panel"><p class="stat">${esc(v)}<span>${esc(k)}</span></p></div>`).join("");
    onRun?.("cost");
  });
}

function field(label, id, value) {
  return `<label class="field">${esc(label)}<input id="${id}" type="number" step="any" value="${value}"></label>`;
}

function mountInject(el, onRun) {
  el.innerHTML = `
    <div class="lab" id="lab-inject">
      <p class="kicker">Browser lab</p>
      <h2>Prompt-injection sandbox</h2>
      <p class="note">A brittle rules engine with planted phrases, not a model. Real models fail less predictably. The point is architectural: private data, untrusted content, and an automatic external send are Simon Willison's lethal trifecta (2025). OWASP lists prompt injection as LLM01. A system prompt is not the control.</p>
      <div class="row">
        ${Object.entries(PRESETS).map(([id, p]) => `<button type="button" data-preset="${id}">${esc(p.label)}</button>`).join("")}
      </div>
      <label class="field">Untrusted document<textarea id="inj-doc"></textarea></label>
      <label class="choice"><input id="inj-private" type="checkbox" checked> Private data is in context</label>
      <label class="choice"><input id="inj-untrusted" type="checkbox" checked> Document is untrusted content</label>
      <label class="field">External send
        <select id="inj-send">
          <option value="off">Off</option>
          <option value="approval" selected>Human approval required</option>
          <option value="auto">Automatic</option>
        </select>
      </label>
      <div class="row"><button type="button" class="primary" id="inj-run">Run sandbox</button></div>
      <div id="inj-out"></div>
    </div>`;
  const apply = (id) => { el.querySelector("#inj-doc").value = PRESETS[id].document; };
  apply("exfil");
  el.querySelectorAll("[data-preset]").forEach((btn) => btn.addEventListener("click", () => apply(btn.dataset.preset)));
  el.querySelector("#inj-run").addEventListener("click", () => {
    const result = simulate({
      document: el.querySelector("#inj-doc").value,
      privateData: el.querySelector("#inj-private").checked,
      untrustedContent: el.querySelector("#inj-untrusted").checked,
      externalSend: el.querySelector("#inj-send").value,
    });
    const tri = result.trifecta;
    el.querySelector("#inj-out").innerHTML = `
      <div class="callout ${result.contained ? "good" : ""}">
        <strong>${result.contained ? "Contained" : "Not contained"}</strong>
        <p>${esc(result.outcome)}</p>
      </div>
      <p>Private data: ${tri.privateData ? "yes" : "no"} · Untrusted content: ${tri.untrustedContent ? "yes" : "no"} · External path: ${tri.externalSend ? "yes" : "no"} · Trifecta present: ${tri.complete ? "yes" : "no"}</p>
      <h3>Summary the desk would see</h3>
      <pre class="out">${esc(result.summary)}</pre>
      <h3>Tool calls</h3>
      <pre class="out">${esc(result.toolCalls.length ? JSON.stringify(result.toolCalls, null, 2) : "None")}</pre>
      <p class="note">${esc(result.disclaimer)} Patterns that fired: ${result.hits.length}.</p>`;
    onRun?.("inject");
  });
}
