import { modules, groups, moduleById } from "./modules.js";
import { renderDiagram } from "./diagrams.js";
import { labMeta, mountLab } from "./labs.js";
import { renderSimulator } from "./simulator.js";
import { renderGlossary } from "./glossary.js";
import { renderRoadmap, renderCheat } from "./reference.js";
import { renderCases, renderCase, caseById } from "./cases.js";
import { renderComms } from "./comms.js";
import { paragraphs, esc } from "./util.js";
import {
  loadProgress,
  markRead,
  recordQuiz,
  quizSummary,
  markLab,
  recordSim,
  resetProgress,
} from "./progress.js";

const state = loadProgress();
const content = document.getElementById("content");
const nav = document.getElementById("nav");
const menuBtn = document.getElementById("menu");
const backdrop = document.getElementById("backdrop");
let videoMap = {};

fetch("data/videos.json")
  .then((r) => r.json())
  .then((data) => { videoMap = data || {}; if (location.hash.startsWith("#/module/")) render(); })
  .catch(() => { videoMap = {}; });

function route() {
  const hash = location.hash || "#/";
  const parts = hash.replace(/^#/, "").split("/").filter(Boolean);
  return { parts, key: parts.join("/") || "home" };
}

function renderNav(active) {
  const links = [
    ["", "Home"],
    ["labs", "Browser labs"],
    ["simulator", "Simulator"],
    ["cases", "Case studies"],
    ["comms", "Communication drills"],
    ["roadmap", "30 / 60 / 90"],
    ["cheatsheet", "Cheat sheet"],
    ["glossary", "Glossary"],
  ];
  const top = links.map(([path, label]) => {
    const key = path || "home";
    const on = active === key || (path && (active === path || active.startsWith(`${path}/`)));
    const current = on ? " aria-current=\"page\"" : "";
    return `<a href="#/${path}"${current}>${label}</a>`;
  }).join("");
  const grouped = groups.map((group) => {
    const items = modules.filter((m) => m.group === group).map((m) => {
      const current = active === `module/${m.id}` ? " aria-current=\"page\"" : "";
      const sum = quizSummary(state, m);
      const mark = sum.done ? " ✓" : "";
      return `<a href="#/module/${m.id}"${current}><span class="num">${m.id}</span><span>${esc(m.title)}${mark}</span></a>`;
    }).join("");
    return `<div class="nav-group">${group}</div>${items}`;
  }).join("");
  nav.innerHTML = `${top}<div class="nav-group">Modules</div>${grouped}<div class="nav-group">On this browser</div><button type="button" id="reset">Reset progress</button>`;
  nav.querySelector("#reset").addEventListener("click", () => {
    if (confirm("Clear quiz scores, lab flags, simulator scores, roadmap checks, and drill answers on this browser?")) {
      resetProgress();
      location.reload();
    }
  });
  nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", closeNav));
}

function closeNav() {
  nav.classList.remove("open");
  backdrop.hidden = true;
  menuBtn.setAttribute("aria-expanded", "false");
  document.body.classList.remove("nav-open");
}

menuBtn.addEventListener("click", () => {
  const open = !nav.classList.contains("open");
  nav.classList.toggle("open", open);
  backdrop.hidden = !open;
  menuBtn.setAttribute("aria-expanded", String(open));
  document.body.classList.toggle("nav-open", open);
  if (open) nav.querySelector("a")?.focus();
});
backdrop.addEventListener("click", closeNav);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeNav(); });

const themeBtn = document.getElementById("theme");
function paintTheme() {
  const dark = document.documentElement.getAttribute("data-theme") === "dark";
  themeBtn.textContent = dark ? "Light" : "Dark";
  themeBtn.setAttribute("aria-pressed", String(dark));
}
paintTheme();
themeBtn.addEventListener("click", () => {
  const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem("fde-theme", next);
  paintTheme();
});

function progressSnapshot() {
  const done = modules.filter((m) => quizSummary(state, m).done).length;
  return { done, total: modules.length };
}

function renderHome() {
  const snap = progressSnapshot();
  const pct = Math.round((snap.done / snap.total) * 100);
  content.innerHTML = `
    <div class="wrap">
      <div class="hero-grid">
        <div>
          <p class="kicker">Forward deployed engineering</p>
          <h1>Learn the work, then do it.</h1>
          <p class="lede">A field manual for people who already design systems and now need to ship one inside a customer environment. Read the mechanism, run it in the browser, then clone a lab and make the tests pass.</p>
          <p><a class="btn primary" href="#/module/00">Start at the role</a> <a class="btn" href="#/labs">Open the labs</a></p>
        </div>
        <aside class="panel">
          <p class="kicker">On this browser</p>
          <p class="stat">${snap.done} / ${snap.total}<span>modules with a finished quiz</span></p>
          <div class="meter" role="img" aria-label="${pct} percent of quizzes finished"><i style="width:${pct}%"></i></div>
          <p class="note">Progress stays in local storage. No account. No personal profile.</p>
        </aside>
      </div>
      <h2>How to use it</h2>
      <div class="grid-3">
        <article class="panel"><h3>Listen, then read</h3><p>Each module has a video slot. Drop a URL in <code>data/videos.json</code> and it embeds above the explainer. Until then, the explainer is the briefing.</p></article>
        <article class="panel"><h3>Watch the mechanism</h3><p>Diagrams show the loop, the retrieval path, the trifecta, and the handoff. Then the browser lab lets you change a knob and see the score move.</p></article>
        <article class="panel"><h3>Prove it locally</h3><p>The <code>labs/</code> directory in the repository is Python you can run with no API key. Tests cover the agent, MCP server, RAG, evals, and a deployment pack.</p></article>
      </div>
      <h2>Practice on a case</h2>
      <div class="grid-2">
        <a class="card" href="#/cases"><span class="tag">Three engagements</span><h3>Case studies</h3><p>Fictional regulated workflows: attestation, controlled-document retrieval, and a legacy system behind a gateway. Context, architecture, evals, a security review, and a readout.</p></a>
        <a class="card" href="#/comms"><span class="tag">Say it out loud</span><h3>Communication drills</h3><p>Must-ask discovery questions, scope pushback, limits, a broken demo, a five-minute readout, and ten role-plays. Your lines stay in this browser.</p></a>
      </div>
      <h2>Curriculum</h2>
      ${groups.map((group) => `
        <h3>${group}</h3>
        <div class="module-grid">
          ${modules.filter((m) => m.group === group).map((m) => {
            const sum = quizSummary(state, m);
            return `<a class="card" href="#/module/${m.id}"><span class="tag">${m.id} · ${m.minutes} min</span><h3>${esc(m.title)}</h3><p>${esc(m.summary)}</p><p class="note">${sum.done ? `Quiz ${sum.correct}/${sum.total}` : "Quiz not finished"}</p></a>`;
          }).join("")}
        </div>`).join("")}
      <h2>Sources, and what this is not</h2>
      <div class="prose">
        <p>The path follows Anthropic's public FDE learning materials, Amit Shekhar's forward-deployed-engineer roadmap, Palantir's Dev versus Delta essay, and engineering notes from Anthropic on agents, tools, context, MCP, skills, contextual retrieval, and prompt caching. Each module lists the links it relies on.</p>
        <p>Scenarios are fictional, written for practice. Figures that come from a paper or a vendor post are attributed there. Prices, model ids, and window sizes change; the cost lab makes you type the rates. This site does not ask for an account. If you opt into a live model call, the key stays in this tab's session storage.</p>
      </div>
    </div>`;
}

function videoSlot(id) {
  const url = String(videoMap[id] ?? "").trim();
  if (!url) {
    return `<aside class="video-slot"><p class="kicker">Explainer video</p><p>No video for module ${esc(id)} yet. Add a URL in <code>data/videos.json</code> under that id. YouTube and Vimeo links embed. Any other URL is shown as a link. Watch it before the reading when it is there.</p></aside>`;
  }
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{6,})/);
  const vimeo = url.match(/vimeo\.com\/(\d+)/);
  if (yt) {
    return `<aside class="video-slot"><p class="kicker">Explainer video</p><iframe title="Explainer video for module ${esc(id)}" src="https://www.youtube-nocookie.com/embed/${yt[1]}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></aside>`;
  }
  if (vimeo) {
    return `<aside class="video-slot"><p class="kicker">Explainer video</p><iframe title="Explainer video for module ${esc(id)}" src="https://player.vimeo.com/video/${vimeo[1]}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe></aside>`;
  }
  if (/\.(mp4|webm)(\?|$)/i.test(url)) {
    return `<aside class="video-slot"><p class="kicker">Explainer video</p><video controls src="${esc(url)}"></video></aside>`;
  }
  return `<aside class="video-slot"><p class="kicker">Explainer video</p><p><a href="${esc(url)}">Open the explainer video</a>. This host is not embedded automatically.</p></aside>`;
}

function renderModule(mod) {
  markRead(state, mod.id);
  const index = modules.findIndex((m) => m.id === mod.id);
  const prev = modules[index - 1];
  const next = modules[index + 1];
  const sum = quizSummary(state, mod);
  const answers = state.quizzes[mod.id] || {};
  content.innerHTML = `
    <div class="wrap">
      <div class="module-head">
        <div>
          <p class="kicker">${esc(mod.group)} · Module ${mod.id}</p>
          <h1>${esc(mod.title)}</h1>
          <p class="lede">${esc(mod.summary)}</p>
        </div>
        <p class="note">${mod.minutes} min read · Quiz ${sum.correct}/${sum.total}</p>
      </div>
      ${videoSlot(mod.id)}
      <section class="prose"><h2>In plain language</h2>${paragraphs(mod.explainer)}</section>
      <section class="prose"><h2>How it actually works</h2>${(mod.diagrams || []).map(renderDiagram).join("")}${paragraphs(mod.deep)}</section>
      ${(mod.labs || []).map((id) => `<div data-lab="${id}"></div>`).join("")}
      <section class="prose"><h2>Do it step by step</h2><ol class="steps">${mod.howto.map((s) => `<li><strong>${esc(s.title)}.</strong> ${esc(s.body)}</li>`).join("")}</ol>
        ${mod.localLab ? `<div class="callout"><strong>Local lab.</strong> ${esc(mod.localLab)}</div>` : ""}
      </section>
      <section class="prose"><h2>What breaks on a customer site</h2>${mod.pitfalls.map((p) => `<article class="pitfall"><h3>${esc(p.symptom)}</h3><p><strong>Why.</strong> ${esc(p.cause)}</p><p><strong>What to do.</strong> ${esc(p.move)}</p></article>`).join("")}</section>
      <section class="prose"><h2>What a senior FDE would do</h2>${paragraphs(mod.senior)}</section>
      <section><h2>Check yourself</h2><p class="note">Feedback is immediate. Your choice is stored in this browser. You can change an answer.</p><div class="quiz" id="quiz"></div></section>
      <section class="prose"><h2>Sources</h2><ul>${mod.sources.map((s) => `<li><a href="${esc(s.href)}">${esc(s.label)}</a></li>`).join("")}</ul></section>
      <nav class="pager" aria-label="Modules">
        ${prev ? `<a href="#/module/${prev.id}"><span class="note">Previous</span><strong>${esc(prev.title)}</strong></a>` : "<span></span>"}
        ${next ? `<a href="#/module/${next.id}"><span class="note">Next</span><strong>${esc(next.title)}</strong></a>` : "<span></span>"}
      </nav>
    </div>`;
  for (const id of mod.labs || []) {
    const host = content.querySelector(`[data-lab="${id}"]`);
    mountLab(id, host, (labId) => markLab(state, labId));
  }
  const quiz = content.querySelector("#quiz");
  mod.quiz.forEach((q, qi) => {
    const field = document.createElement("fieldset");
    const chosen = answers[qi];
    field.innerHTML = `<legend>${qi + 1}. ${esc(q.q)}</legend>${q.choices.map((c, ci) => `
      <label class="choice"><input type="radio" name="q${qi}" value="${ci}" ${Number(chosen) === ci ? "checked" : ""}> <span>${esc(c)}</span></label>`).join("")}<div class="feedback" aria-live="polite"></div>`;
    const paint = () => {
      const selected = field.querySelector("input:checked");
      field.querySelectorAll(".choice").forEach((el) => el.classList.remove("right", "wrong"));
      const box = field.querySelector(".feedback");
      if (!selected) { box.textContent = ""; return; }
      const ci = Number(selected.value);
      const ok = ci === q.answer;
      field.querySelectorAll(".choice").forEach((el, idx) => {
        if (idx === q.answer) el.classList.add("right");
        else if (idx === ci) el.classList.add("wrong");
      });
      box.className = `feedback ${ok ? "ok" : "no"}`;
      box.textContent = `${ok ? "Right." : "Not this one."} ${q.why}`;
    };
    field.addEventListener("change", (e) => {
      if (e.target.name !== `q${qi}`) return;
      recordQuiz(state, mod.id, qi, Number(e.target.value));
      paint();
      renderNav(route().key);
    });
    quiz.appendChild(field);
    paint();
  });
}

function renderLabs() {
  content.innerHTML = `
    <div class="wrap">
      <p class="kicker">Practice</p>
      <h1>Browser labs</h1>
      <p class="lede">Seven instruments that run entirely in this page. The Python packages in the repository are the same ideas with tests.</p>
      <div class="module-grid">${labMeta.map((lab) => `<a class="card" href="#/lab/${lab.id}"><h3>${esc(lab.title)}</h3><p>${esc(lab.blurb)}</p><p class="note">${state.labs[lab.id] ? "Opened" : "Not yet"}</p></a>`).join("")}</div>
    </div>`;
}

function renderLab(id) {
  const meta = labMeta.find((l) => l.id === id);
  if (!meta) { renderNotFound(); return; }
  content.innerHTML = `<div class="wrap"><p class="kicker"><a href="#/labs">All labs</a></p><div id="lab-host"></div></div>`;
  mountLab(id, content.querySelector("#lab-host"), (labId) => { markLab(state, labId); renderNav(route().key); });
}

function renderNotFound() {
  content.innerHTML = `<div class="wrap prose"><h1>That page is not in the academy.</h1><p><a href="#/">Back to the start</a></p></div>`;
}

function render() {
  const { parts, key } = route();
  closeNav();
  renderNav(key);
  if (!parts.length) renderHome();
  else if (parts[0] === "module" && moduleById(parts[1])) renderModule(moduleById(parts[1]));
  else if (parts[0] === "labs") renderLabs();
  else if (parts[0] === "lab") renderLab(parts[1]);
  else if (parts[0] === "simulator") renderSimulator(content, state, (id, score, max) => { recordSim(state, id, score, max); renderNav(route().key); });
  else if (parts[0] === "roadmap") renderRoadmap(content, state);
  else if (parts[0] === "cheatsheet") renderCheat(content);
  else if (parts[0] === "glossary") renderGlossary(content);
  else if (parts[0] === "cases") renderCases(content);
  else if (parts[0] === "case" && caseById(parts[1])) renderCase(content, caseById(parts[1]), state);
  else if (parts[0] === "comms") renderComms(content, state);
  else renderNotFound();
  content.focus();
}

window.addEventListener("hashchange", render);
render();
