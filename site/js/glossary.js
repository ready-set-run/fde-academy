export const glossary = [
  ["Agent", "A system where the model chooses the next step, including whether to call a tool. Your code executes the tool and sends the result back."],
  ["Agent loop", "Call the model, run any requested tool, append the observation, repeat until a final answer or a stop condition."],
  ["Attention", "The transformer mechanism that lets each token weigh other tokens in the context. It is why order and placement in a long prompt matter."],
  ["Baseline", "The measured current state, captured before a pilot starts. Without it, a readout has no denominator."],
  ["BM25", "A keyword ranking function. It is strong on exact identifiers such as part numbers and weak on paraphrases. Hybrid search pairs it with vectors."],
  ["Chunk", "A piece of a document you embed and retrieve. Structure-aware chunks keep sections and tables intact and carry metadata."],
  ["Compaction", "Summarizing a long conversation or agent trace so it still fits in the window, with an explicit list of what must survive."],
  ["Context engineering", "Choosing everything that enters the window: instructions, examples, retrieval, tool results, history, and memory. Distinct from wording the instruction itself."],
  ["Context rot", "Anthropic's term for degraded use of any one token as the window gets crowded. The response is a smaller, higher-signal context."],
  ["Context window", "The maximum tokens the model can consider at once. Larger windows still cost money and still miss buried details."],
  ["Decode", "Generating output one token at a time. Usually the slow, expensive part of a long answer."],
  ["Delegation", "In the 4D framework, deciding what the model does, what you do, and what you do together."],
  ["Diligence", "Standing behind the system you deploy: disclosure, review, logging, and ownership when it is wrong."],
  ["Discernment", "Judging output quality, the reasoning, and the behavior along the way. For an FDE it has to be visible in cases and traces."],
  ["Embedding", "A list of numbers representing a piece of text so that similar meanings land near each other. The basis of vector search."],
  ["Eval", "A set of inputs plus a way to judge outputs. Used to define done, catch regressions, and show a customer evidence."],
  ["Fine-tuning", "Further training that changes model weights. A fit for stable behavior, not for facts that change every week."],
  ["Forward deployed engineer", "An engineer embedded with one customer who builds the solution and stays through adoption. Palantir's Delta role is the origin of the title. Anthropic also says Frontier Deployed Engineer."],
  ["Hallucination", "A fluent continuation that is not supported by the context or by a tool. A property you design around, not a bug you fully patch out of the base model."],
  ["Harness", "Everything around the model: instructions, tools, permissions, hooks, tests, and the exit condition."],
  ["Hook", "A deterministic script at a fixed point in a coding-agent session. The model cannot talk it out of running."],
  ["Hybrid search", "Combining vector similarity and keyword ranking. The usual default when users ask both fuzzy questions and exact codes."],
  ["KV cache", "Stored intermediate attention state for tokens already processed. A major GPU-memory consumer during serving."],
  ["Lethal trifecta", "Simon Willison's name for private data, plus untrusted content, plus an external communication channel."],
  ["LLM as judge", "Using a model to grade outputs against a rubric. Calibrate it against humans. It has known biases, including length and position."],
  ["LoRA", "Low-rank adaptation. Fine-tuning a small set of added weights instead of every parameter."],
  ["MCP", "Model Context Protocol. An open standard for connecting an AI host to tools, resources, and prompts exposed by a server."],
  ["MCP resource", "Application-controlled data the host can pull into context. Not chosen by the model the way a tool is."],
  ["MCP tool", "A model-controlled function the server exposes. The model may request it. Your runtime, or the server, executes it."],
  ["Precision", "Of the items you flagged, how many were truly positive. High precision means few false alarms."],
  ["Prefill", "The model reading the input before the first output token. Dominates time-to-first-token when prompts are large."],
  ["Productivity J-curve", "The pattern, described by Brynjolfsson, Rock, and Syverson, where measured productivity dips while a general-purpose technology is absorbed."],
  ["Prompt caching", "Reusing computation for a repeated prompt prefix. Put stable text first. Savings depend on the workload and the provider's current feature."],
  ["Prompt injection", "Instructions hidden in user input or in retrieved content that try to override the system's intent. OWASP LLM01."],
  ["Quantization", "Storing model weights at lower numeric precision to cut memory and cost. Re-run evals. The quality change is empirical."],
  ["RAG", "Retrieval-augmented generation. Put relevant source text in the prompt so the answer can be grounded and cited."],
  ["Recall", "Of the items that were truly positive, how many you flagged. High recall means few misses."],
  ["Routing", "Sending each request to a different model or pipeline. Easy cases go to a cheaper model. Hard cases escalate."],
  ["Skill", "A folder, led by SKILL.md, that an agent loads when the description matches the task. On-demand procedure, not always-on memory."],
  ["Structural gain", "A change to the unit of work, not only a faster version of the same steps. What delivery methodology tells you to hunt."],
  ["Temperature", "A sampling control. Lower means more repeatable. Extraction usually wants it low."],
  ["Token", "The unit a model reads and writes. Often a piece of a word. Provider tokenizers disagree with each other and with this academy's teaching tokenizer."],
  ["Trace", "One full request and the spans inside it: retrieval, model calls, tool calls, timings, and token counts."],
  ["Workflow", "A path your code defines, with the model filling steps. Prefer this when you already know the steps."],
];

export function renderGlossary(root) {
  root.innerHTML = `
    <div class="wrap prose">
      <p class="kicker">Reference</p>
      <h1>Glossary</h1>
      <p class="lede">Short definitions for the words that show up in the first customer meeting. They are teaching definitions, not a standard's legal text.</p>
      <label class="field search">Filter
        <input id="gloss-q" type="search" placeholder="Try RAG, trifecta, baseline">
      </label>
      <dl class="glossary-list" id="gloss-list"></dl>
    </div>`;
  const list = root.querySelector("#gloss-list");
  const paint = () => {
    const q = root.querySelector("#gloss-q").value.trim().toLowerCase();
    const rows = glossary.filter(([term, def]) => !q || term.toLowerCase().includes(q) || def.toLowerCase().includes(q));
    list.innerHTML = rows.map(([term, def]) => `<dt>${term}</dt><dd>${def}</dd>`).join("") || "<p>No matching terms.</p>";
  };
  root.querySelector("#gloss-q").addEventListener("input", paint);
  paint();
}
