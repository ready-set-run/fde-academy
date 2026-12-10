# FDE Academy

A static field manual for becoming a forward deployed engineer. Eighteen modules, seven browser labs, a customer-conversation simulator, and five Python labs you can run with no API key.

The live site is **[https://ready-set-run.github.io/fde-academy/](https://ready-set-run.github.io/fde-academy/)**.

GitHub Pages publishes the `site/` directory from `main` via [`.github/workflows/pages.yml`](.github/workflows/pages.yml). The first time, set the repository’s Pages source to **GitHub Actions** (Settings → Pages → Build and deployment → Source). After that workflow succeeds, the URL above serves the academy. Pull requests run the tests in [`.github/workflows/ci.yml`](.github/workflows/ci.yml) and do not deploy.

No server and no API key are required to read the site or to pass the tests. A prompt lab can call a provider from the browser if you paste a key; that key stays in `sessionStorage` for the tab and is never written into the progress store.

## Run the site locally

```bash
cd site
python3 -m http.server 4173
```

Open `http://127.0.0.1:4173`. Use a local server so the ES modules load. The hash routes (`#/module/03`, `#/lab/rag`, and the rest) work on GitHub Pages without extra redirects.

Theme follows the operating system until you toggle it. Quiz scores, lab flags, simulator scores, and the 90-day checks live in `localStorage` under `fde-academy-v1`.

## Modules

| ID | Title | Browser lab |
| --- | --- | --- |
| 00 | The role and the roadmap | — |
| 01 | AI fluency: the 4D framework | Prompt playground |
| 02 | Platform and model foundations | Context window, cost calculator |
| 03 | The agent loop and tool use | Agent loop |
| 04 | Claude Code: explore, plan, code, commit | — |
| 05 | Long runs and loop engineering | — |
| 06 | Model Context Protocol | — (local MCP lab) |
| 07 | Agent skills | — |
| 08 | Delivery methodology | — (local deployment lab) |
| 09 | Enterprise adoption | — |
| 10 | How LLMs work | Context window |
| 11 | Models, prompts, and context | Prompt playground, context window |
| 12 | RAG on customer data | Toy RAG |
| 13 | Evals and observability | Eval harness |
| 14 | Safety, security, and trust | Injection sandbox |
| 15 | Latency, cost, and fine-tuning | Cost and latency calculator |
| 16 | System design and a voice agent | Cost calculator |
| 17 | Interviews and the 90-day plan | — (local deployment lab) |

Each module has a plain-language explainer, a mechanism section with an SVG diagram, a step-by-step, customer-site pitfalls, what a senior FDE would do, and a quiz with immediate feedback. A video slot at the top reads [`site/data/videos.json`](site/data/videos.json). Put a YouTube, Vimeo, or direct media URL on the module id and it embeds. Other URLs are shown as links. Empty strings leave the placeholder.

Also on the site: the [customer engagement simulator](https://ready-set-run.github.io/fde-academy/#/simulator) (discovery, scoping, a demo going wrong, security review, executive readout), three [case studies](https://ready-set-run.github.io/fde-academy/#/cases) (attestation, controlled-document RAG, a legacy ERP behind a gateway), [communication drills](https://ready-set-run.github.io/fde-academy/#/comms) (must-ask discovery questions, scope pushback, limits, demo recovery, a five-minute readout, ten role-plays, and a rubric), the [30/60/90 plan](https://ready-set-run.github.io/fde-academy/#/roadmap), the [cheat sheet](https://ready-set-run.github.io/fde-academy/#/cheatsheet), and the [glossary](https://ready-set-run.github.io/fde-academy/#/glossary).

The cases are fictional. Example thresholds are labeled as targets to negotiate. Authorization and regulatory statements say to verify current status. The communication drills keep your written answers in this browser and reveal a model answer only after you write one.

## Browser labs

| Lab | What it shows |
| --- | --- |
| Context window | A teaching tokenizer and how a paste fills a window, including the middle. Not a provider tokenizer. |
| Prompt playground | A scripted mock that grounds answers only when told to, plus an optional bring-your-own-key call. |
| Toy RAG | Section and fixed chunking, feature-hashing embeddings, BM25, hybrid scores, permission and superseded-document filters. |
| Agent loop | Think / act / observe on a reset request. A thin tool schema adds an extra lookup. |
| Eval harness | Golden cases, code checks, and a diff between a grounded and an ungrounded scripted system. |
| Cost and latency | Unit economics from rates you type. The defaults are labeled samples, not a price list. |
| Injection sandbox | A glass-box rules engine for the lethal trifecta. Planted triggers, not a live model. |

## Local labs

See [labs/README.md](labs/README.md). From `labs/`:

```bash
python3 -m unittest discover -s tests -v
python3 -m agent
python3 -m mcp_server
python3 -m rag
python3 -m evals
python3 -m customer_deployment
```

| Lab | What it is |
| --- | --- |
| `labs/agent` | Tool-calling loop. Mock by default. Optional `FDE_LLM_PROVIDER=anthropic` or `openai` with a key in the environment, not on the command line. |
| `labs/mcp_server` | Stdio MCP server: `lookup_work_order`, resources, and a prompt. Helpful errors for unknown ids. |
| `labs/rag` | Retrieval over sample markdown. Abstains when the question’s terms are not in the chunk. |
| `labs/evals` | Golden file, two systems, pass rate, regression diff. |
| `labs/customer_deployment` | Discovery notes → architecture, computed eval, handoff. Refuses to plan without a baseline. |

Harborline Utilities is fictional. Do not commit real customer data.

## Checks

```bash
cd site && node --test js/engine/engines.test.js js/site.test.js
cd labs && python3 -m unittest discover -s tests -v
```

## Sources

The writing follows public material and says so on each module: Anthropic’s FDE learning path and engineering notes (agents, tools, context, prompt caching, contextual retrieval, skills, MCP), Amit Shekhar’s [forward deployed engineer roadmap](https://github.com/amitshekhariitbhu/forward-deployed-engineer-roadmap), Palantir’s [Dev versus Delta](https://blog.palantir.com/dev-versus-delta-demystifying-engineering-roles-at-palantir-ad44c2a6e87) essay, the OWASP LLM Top 10 entry on prompt injection, Simon Willison’s lethal trifecta, and the papers cited inline (Lost in the Middle, Liu et al. 2023; Zheng et al. 2023 on LLM-as-judge; Brynjolfsson, Rock, and Syverson on the productivity J-curve). Scenarios are practice fiction. Vendor prices and model ids are left as inputs because they change.
