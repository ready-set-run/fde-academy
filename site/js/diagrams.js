function frame(title, desc, height, body) {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  return `<figure class="diagram">
    <svg viewBox="0 0 360 ${height}" role="img" aria-labelledby="${slug}-t ${slug}-d">
      <title id="${slug}-t">${title}</title>
      <desc id="${slug}-d">${desc}</desc>
      <defs>
        <marker id="${slug}-m" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--accent)"/>
        </marker>
      </defs>
      ${body}
    </svg>
    <figcaption>${desc}</figcaption>
  </figure>`;
}

function box(x, y, w, h, label, sub) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="var(--bg-elev)" stroke="var(--accent)" stroke-width="1.6"/>
    <text x="${x + 14}" y="${y + 24}" fill="var(--ink)" font-size="15" font-family="Source Sans 3, sans-serif" font-weight="700">${label}</text>
    <text x="${x + 14}" y="${y + 44}" fill="var(--muted)" font-size="12" font-family="Source Sans 3, sans-serif">${sub}</text>`;
}

function down(x, y, slug) {
  return `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + 22}" stroke="var(--accent)" stroke-width="1.6" marker-end="url(#${slug}-m)"/>`;
}

export const diagrams = {
  "dev-delta": () => frame(
    "Dev and Delta",
    "Product engineering concentrates on one capability for many customers. Forward deployed work concentrates on one customer and the capabilities that customer needs.",
    250,
    `${box(24, 20, 312, 78, "Product engineering", "One capability, many customers")}
     ${box(24, 140, 312, 78, "Forward deployed engineering", "One customer, many capabilities")}`
  ),
  "four-d": () => frame(
    "The 4D framework",
    "Delegation, description, discernment, and diligence. Anthropic's AI fluency framework for builders, pointed at customer work.",
    430,
    `${box(24, 16, 312, 78, "1. Delegation", "What AI does, what you do, what you do together")}
     ${down(180, 98, "the-4d-framework")}
     ${box(24, 124, 312, 78, "2. Description", "Product, process, and performance")}
     ${down(180, 206, "the-4d-framework")}
     ${box(24, 232, 312, 78, "3. Discernment", "Quality, reasoning, and behavior")}
     ${down(180, 314, "the-4d-framework")}
     ${box(24, 340, 312, 72, "4. Diligence", "Stand behind what you ship")}`
  ),
  "four-decisions": () => frame(
    "Four decisions before the prompt",
    "Entry point, capabilities, model, and context set the ceiling. Each one should be auditable by the customer.",
    430,
    `${box(24, 16, 312, 72, "Entry point", "Chat, coding agent, API, or a cloud region")}
     ${down(180, 92, "four-decisions-before-the-prompt")}
     ${box(24, 118, 312, 72, "Capabilities", "Only the tools this workflow needs")}
     ${down(180, 194, "four-decisions-before-the-prompt")}
     ${box(24, 220, 312, 72, "Model", "Chosen with a test set, often routed")}
     ${down(180, 296, "four-decisions-before-the-prompt")}
     ${box(24, 322, 312, 72, "Context", "The smallest high-signal window")}`
  ),
  "agent-loop": () => frame(
    "The agent loop",
    "The model returns text or a tool request. Your code runs the tool, appends the result, and calls the model again.",
    460,
    `${box(24, 16, 312, 64, "Messages + tools + system prompt", "You assemble the request")}
     ${down(180, 84, "the-agent-loop")}
     ${box(24, 110, 312, 72, "Model", "Text means done. Tool use means act.")}
     ${down(180, 186, "the-agent-loop")}
     ${box(24, 212, 312, 72, "Your runtime", "Validate args, run the tool, log it")}
     ${down(180, 288, "the-agent-loop")}
     ${box(24, 314, 312, 72, "Observation", "Append the result. Call the model again.")}
     <text x="24" y="430" fill="var(--muted)" font-size="12" font-family="Source Sans 3, sans-serif">Stop on a final answer, a step cap, or a human gate.</text>`
  ),
  "explore-plan": () => frame(
    "Explore, plan, code, commit",
    "The coding-agent workflow from Anthropic's Claude Code guidance. Explore and plan are where architecture discipline pays off.",
    430,
    `${box(24, 16, 312, 70, "Explore", "Read the repo. Do not edit yet.")}
     ${down(180, 90, "explore-plan-code-commit")}
     ${box(24, 116, 312, 70, "Plan", "Review the plan. Push back.")}
     ${down(180, 190, "explore-plan-code-commit")}
     ${box(24, 216, 312, 70, "Code", "Implement against tests the agent can run")}
     ${down(180, 290, "explore-plan-code-commit")}
     ${box(24, 316, 312, 70, "Commit", "A diff a human can review")}`
  ),
  harness: () => frame(
    "The harness around the model",
    "Instructions are requests. Hooks, permissions, and tests are controls. Loop engineering is designing the exit condition.",
    360,
    `${box(70, 16, 220, 60, "Model", "Proposes the next step")}
     ${box(16, 120, 150, 78, "Instructions", "CLAUDE.md, skills")}
     ${box(194, 120, 150, 78, "Permissions", "What it may run")}
     ${box(16, 240, 150, 78, "Hooks and tests", "Cannot be talked past")}
     ${box(194, 240, 150, 78, "Exit condition", "Done means checks pass")}`
  ),
  mcp: () => frame(
    "MCP host, client, server",
    "One host can reach many systems through MCP servers. Tools are model-controlled, resources are app-controlled, prompts are user-controlled.",
    390,
    `${box(24, 16, 312, 64, "Host application", "Chat, coding agent, or your product")}
     ${down(180, 84, "mcp-host-client-server")}
     ${box(24, 110, 312, 64, "MCP client", "Speaks the protocol")}
     ${down(180, 178, "mcp-host-client-server")}
     ${box(24, 204, 312, 78, "MCP server", "Tools, resources, and prompts")}
     ${down(180, 286, "mcp-host-client-server")}
     ${box(24, 312, 312, 56, "System of record", "Tickets, files, warehouse")}`
  ),
  skills: () => frame(
    "Progressive disclosure",
    "A skill is a folder. The agent sees the description first, loads the instructions when the task matches, and reads references only if needed.",
    300,
    `${box(24, 16, 312, 64, "Always visible", "Name and description only")}
     ${down(180, 84, "progressive-disclosure")}
     ${box(24, 110, 312, 64, "Loaded on a match", "SKILL.md instructions")}
     ${down(180, 178, "progressive-disclosure")}
     ${box(24, 204, 312, 72, "On demand", "Reference files and scripts")}`
  ),
  delivery: () => frame(
    "Qualify, pilot, measure, hand off",
    "A pilot without a baseline and a pre-agreed success test produces a feeling, not a decision.",
    430,
    `${box(24, 16, 312, 70, "Qualify", "Volume, complexity, measure, readiness")}
     ${down(180, 90, "qualify-pilot-measure-hand-off")}
     ${box(24, 116, 312, 70, "Baseline", "Capture it before day one")}
     ${down(180, 190, "qualify-pilot-measure-hand-off")}
     ${box(24, 216, 312, 70, "Pilot", "One slice, one cohort, a date")}
     ${down(180, 290, "qualify-pilot-measure-hand-off")}
     ${box(24, 316, 312, 70, "Hand off", "Champion, runbook, skills")}`
  ),
  adoption: () => frame(
    "Activation, acceleration, expansion",
    "People and a success team come before licenses. The productivity J-curve says the first weeks can look worse.",
    340,
    `${box(24, 16, 312, 78, "Activation", "Team, access, safe-to-try, launch")}
     ${down(180, 98, "activation-acceleration-expansion")}
     ${box(24, 124, 312, 78, "Acceleration", "A small center of excellence")}
     ${down(180, 206, "activation-acceleration-expansion")}
     ${box(24, 232, 312, 78, "Expansion", "Measure, then the next workload")}`
  ),
  "next-token": () => frame(
    "Next-token generation",
    "The model assigns probabilities to the next token, picks one, and repeats. It has no separate I-don't-know state.",
    300,
    `${box(24, 16, 312, 64, "Context so far", "Tokens already in the window")}
     ${down(180, 84, "next-token-generation")}
     ${box(24, 110, 312, 72, "Predict the next token", "A distribution, then a sample")}
     ${down(180, 186, "next-token-generation")}
     ${box(24, 212, 312, 64, "Append and repeat", "Until stop, or the window fills")}`
  ),
  context: () => frame(
    "What fills the window",
    "Context engineering is choosing the smallest set of high-signal tokens: instructions, examples, retrieval, tool results, and history.",
    300,
    `${box(24, 16, 150, 70, "Instructions", "Stable prefix")}
     ${box(186, 16, 150, 70, "Examples", "Show the pattern")}
     ${box(24, 110, 150, 70, "Retrieved text", "Just the passages")}
     ${box(186, 110, 150, 70, "Tool results", "Small payloads")}
     ${box(24, 204, 312, 70, "Changing question last", "Cache the stable prefix")}`
  ),
  rag: () => frame(
    "Index, then retrieve",
    "Indexing happens ahead of time. At question time you embed the query, filter by permission and freshness, and put only the winning chunks in the prompt.",
    430,
    `${box(24, 16, 312, 64, "Extract and chunk", "Keep structure and metadata")}
     ${down(180, 84, "index-then-retrieve")}
     ${box(24, 110, 312, 64, "Embed and store", "Plus a keyword index")}
     ${down(180, 178, "index-then-retrieve")}
     ${box(24, 204, 312, 72, "Retrieve and rerank", "Hybrid search, then a cut")}
     ${down(180, 280, "index-then-retrieve")}
     ${box(24, 306, 312, 72, "Generate with citations", "Or say not found")}`
  ),
  "eval-trace": () => frame(
    "Evals and traces",
    "An eval set is how you define done. A trace is how you explain one bad answer. Read errors, then add tests for the categories that matter.",
    280,
    `${box(24, 16, 312, 78, "Golden cases", "Input plus a way to judge")}
     ${box(24, 120, 150, 86, "Code checks", "Format, tools, cites")}
     ${box(186, 120, 150, 86, "Human or model judge", "Calibrate the judge")}
     ${box(24, 230, 312, 36, "Trace: retrieval, model, tools", "")}`
  ),
  trifecta: () => frame(
    "The lethal trifecta",
    "Simon Willison's model: private data, untrusted content, and an external send. Break one leg, or put a hard gate on the send.",
    250,
    `${box(24, 16, 312, 56, "Private data", "Accounts, mail, files")}
     ${box(24, 86, 312, 56, "Untrusted content", "Docs, mail, the web, tool output")}
     ${box(24, 156, 312, 64, "External communication", "Send, browse, or post. Gate this.")}`
  ),
  prefill: () => frame(
    "Prefill, then decode",
    "Prefill reads the prompt. Decode writes the answer one token at a time. Output length dominates both latency and, on most price lists, cost.",
    250,
    `${box(24, 16, 312, 78, "Prefill", "Read input. Time to first token.")}
     ${down(180, 98, "prefill-then-decode")}
     ${box(24, 124, 312, 78, "Decode", "One token at a time until stop")}`
  ),
  voice: () => frame(
    "A streaming voice turn",
    "Speech recognition, the model, and speech synthesis each add delay. Stream all three. Time to first audio matters more than the full transcript.",
    390,
    `${box(24, 16, 312, 60, "Caller audio", "SIP or the browser")}
     ${down(180, 80, "a-streaming-voice-turn")}
     ${box(24, 106, 312, 60, "Streaming recognition", "Partial transcript")}
     ${down(180, 170, "a-streaming-voice-turn")}
     ${box(24, 196, 312, 60, "Model and tools", "Tokens stream out")}
     ${down(180, 260, "a-streaming-voice-turn")}
     ${box(24, 286, 312, 64, "Streaming speech", "Speak the first sentence early")}`
  ),
  "case-attest": () => frame(
    "Attestation architecture",
    "The front door orchestrates. The owner decides. The gateway is the only door to Graph, Entra, the GRC platform, and the evidence store. The model never attests.",
    640,
    `${box(24, 12, 312, 64, "Site owner", "Teams, email, or a web form")}
     ${down(180, 80, "attestation-architecture")}
     ${box(24, 106, 312, 64, "Front door", "Experience and campaign state only")}
     ${down(180, 174, "attestation-architecture")}
     ${box(24, 200, 312, 70, "Orchestrator and model", "Summarize, draft, classify. No decision.")}
     ${down(180, 274, "attestation-architecture")}
     ${box(24, 300, 312, 70, "MCP gateway", "Authz, audit, rate limits, typed tools")}
     ${down(180, 374, "attestation-architecture")}
     ${box(24, 400, 312, 78, "Systems of record", "Graph, Entra, GRC, write-once evidence")}
     ${box(24, 500, 312, 70, "Audit log", "Caller, hashes, owner confirmation")}`
  ),
  "case-rag": () => frame(
    "Controlled-document RAG",
    "Documents stay in their repositories. Ingestion copies only labeled chunks into an index. Retrieval filters by the caller's rights before ranking. The model never sees a chunk the caller cannot open.",
    620,
    `${box(24, 12, 312, 60, "Engineer", "Identity and attributes from Entra")}
     ${down(180, 76, "controlled-document-rag")}
     ${box(24, 102, 312, 64, "Front door and orchestrator", "Classify, retrieve, cite, check")}
     ${down(180, 170, "controlled-document-rag")}
     ${box(24, 196, 312, 70, "Policy service", "Allow or deny from identity, not the prompt")}
     ${down(180, 270, "controlled-document-rag")}
     ${box(24, 296, 312, 70, "Retrieval and index", "Filter inside the query, then rank")}
     ${down(180, 370, "controlled-document-rag")}
     ${box(24, 396, 312, 70, "Output guard", "Citations, highest marking, no extras")}
     ${box(24, 490, 312, 70, "Ingestion", "Quarantine unmarked documents")}`
  ),
  "case-legacy": () => frame(
    "Legacy systems through a gateway",
    "The analyst approves. Read tools hit a replica or a supported service. Write tools create proposals. A deterministic commit service is the only thing that touches the ERP, and only after approval.",
    640,
    `${box(24, 12, 312, 60, "Order desk analyst", "Signs in as themselves")}
     ${down(180, 76, "legacy-systems-through-a-gateway")}
     ${box(24, 102, 312, 64, "Front door and agent", "Gather, diagnose, propose")}
     ${down(180, 170, "legacy-systems-through-a-gateway")}
     ${box(24, 196, 312, 70, "MCP gateway", "Authz, quotas, audit, idempotency")}
     ${down(180, 270, "legacy-systems-through-a-gateway")}
     ${box(24, 296, 150, 78, "Read tools", "Order, stock, tickets")}
     ${box(186, 296, 150, 78, "Write tools", "Propose only")}
     ${down(260, 378, "legacy-systems-through-a-gateway")}
     ${box(24, 404, 312, 70, "Human approval", "Shown diff, named approver")}
     ${down(180, 478, "legacy-systems-through-a-gateway")}
     ${box(24, 504, 312, 70, "Commit service", "Queue into the ERP. No model.")}`
  ),
  ninety: () => frame(
    "Ninety days",
    "Foundations, one real use case, then a readout with a baseline and a handoff. The artifact is a story you personally shipped.",
    300,
    `${box(24, 16, 312, 64, "Days 1–30", "Path, daily coding agent, one loop")}
     ${down(180, 84, "ninety-days")}
     ${box(24, 110, 312, 64, "Days 31–60", "Baseline, slice, evals, first users")}
     ${down(180, 178, "ninety-days")}
     ${box(24, 204, 312, 64, "Days 61–90", "Fix, hand off, readout")}`
  ),
};

export function renderDiagram(id) {
  const fn = diagrams[id];
  if (!fn) return "";
  return fn();
}
