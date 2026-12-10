# Local labs

Five small Python projects that match the browser academy. They use the standard library only. The default path is a mock: no API key, no network.

From this directory:

```bash
python -m unittest discover -s tests -v
```

Python 3.11 or newer.

## 1. Minimal agent

A service-desk loop. The model may request `get_policy` and `create_ticket`. This process runs the tools. The ticket does not change the account.

```bash
python -m agent
python -m agent "What is the access reset policy?"
```

Live model, optional:

```bash
export FDE_LLM_PROVIDER=anthropic
export ANTHROPIC_API_KEY=...          # env var, not a command-line argument
export FDE_LLM_MODEL=...              # a current model id from the provider's docs
python -m agent
```

`FDE_LLM_PROVIDER=openai` reads `OPENAI_API_KEY` and optional `OPENAI_BASE_URL`. Tests always pass `provider="mock"`.

## 2. Minimal MCP server

JSON-RPC over stdio with `Content-Length` framing. One tool (`lookup_work_order`), two resources, one prompt. Unknown ids return an error that names the valid ids.

```bash
python -m mcp_server
```

The server waits on stdin. The unit test spawns it and sends `tools/list`. Speak to it from any MCP host that supports stdio, or keep using the tests as the client.

## 3. RAG over sample docs

Markdown in `rag/docs` is chunked on headings. Retrieval is BM25 plus feature hashing, then an extractive answer that abstains when nothing matches.

```bash
python -m rag
python -m rag "What is the refund window for international orders?"
```

## 4. Eval script

`evals/golden.json` is the golden set. One system is the RAG pipeline. The other is a fixed ungrounded answer key, so the regression diff is reproducible.

```bash
python -m evals
```

## 5. Customer deployment

`customer_deployment/discovery_notes.md` is a fictional Harborline outage desk. The pipeline refuses to write a plan if the Baseline section is empty. Otherwise it writes:

- `architecture.md` — context, decisions, risks, baseline
- `eval_report.json` — pass rate computed from the docs, not typed in
- `handoff.md` — champion, how to run, known failures

```bash
python -m customer_deployment
python -m customer_deployment --out /tmp/harborline-pack
```

Replace the notes and the docs with a sanitized real engagement when you have one. Do not commit customer data.
