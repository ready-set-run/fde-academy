import { esc } from "./util.js";
import { renderDiagram } from "./diagrams.js";
import { moduleById } from "./modules.js";
import { recordQuiz } from "./progress.js";

const caveat = "Fictional practice. Organizations, people, and counts are invented. Example acceptance thresholds are negotiation targets, not benchmarks. No prices are quoted. Statements about product authorization, FedRAMP or DoD impact levels, and regulatory phase-in dates say verify current status: check the provider's documentation and cite the source and date before you rely on them. The CMMC, NIST SP 800-171, DFARS 252.204-7012, and ITAR notes are a design posture for practice. They are not compliance advice or a certification.";

function table(headers, rows) {
  return `<div class="table-wrap"><table><thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${esc(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}

function phases(items) {
  return items.map((p) => `<article class="pitfall"><h3>${esc(p.title)}</h3>${p.body.map((b) => `<p>${esc(b)}</p>`).join("")}</article>`).join("");
}

export const cases = [
  {
    id: "01",
    title: "SharePoint access attestation",
    difficulty: "Medium",
    summary: "An agent prepares, chases, and records a site-access attestation in a GCC High tenant. Owners still decide. The agent never grants or revokes access.",
    skills: "Workflow discovery, least privilege, owner-confirmed decisions, evidence integrity",
    diagram: "case-attest",
    modules: ["03", "06", "08", "09", "13", "14"],
    context: [
      "Northbridge Systems is a fictional 9,000-person manufacturer and systems integrator with US government customers. Its tenant is Microsoft 365 GCC High. About 4,200 SharePoint and Teams-connected sites hold working documents. Some of those documents are controlled.",
      "Twice a year, about 1,100 site owners must attest that every member and guest still needs access. Governance exports membership to spreadsheets, emails owners, chases for six weeks, and pastes screenshots into a folder. In this invented baseline, about 30 percent of owners are late and 10 percent never respond until escalated. Audit found three cases where the evidence did not match the membership at the time of attestation.",
      "Entra ID groups back most sites. A GRC platform holds the attestation record and is the system of record. SharePoint holds the evidence folder. Email and Teams are the only chasing channels. There is no automation beyond a mail-merge macro.",
      "Example success targets, to negotiate, not to quote as results: median campaign time from 6 weeks to 2 weeks, owner completion by the deadline from 70 percent to 90 percent, zero attestation records without a matching point-in-time membership snapshot, governance hours per campaign cut by half, and owner satisfaction not worse than baseline.",
      "The agent prepares, chases, and records. It does not attest, grant, or revoke access. The owner decides. Removals go through the existing access-change process.",
    ],
    stakeholders: [
      ["Director of IT Governance", "Audit findings, cycle time, defensible evidence", "Owns the budget and the policy"],
      ["Site owners", "Not being nagged or blamed for stale access", "They can ignore the request"],
      ["CISO office", "No new data path, no new standing privilege", "Veto"],
      ["Internal audit", "Evidence that survives a sample test", "Consumes the output"],
      ["GRC platform team", "Their tool stays the system of record", "Veto on write paths"],
      ["Collaboration platform team", "Tenant stability, Graph throttling, app consent", "Gatekeeper"],
    ],
    discovery: [
      ["Business", "Which audit finding or policy clause drives this, and what does complete mean to the auditor?", "We just want it faster, with no policy text and no sample-test definition."],
      ["Business", "Who is accountable if an owner attests wrongly: the owner, the sponsor, or governance?", "Nobody can answer, or the AI will catch it."],
      ["Business", "What does one late campaign cost today, in hours and in findings?", "No baseline, so there is no ROI story."],
      ["Data", "What is authoritative for ownership and membership: Entra groups, SharePoint permissions, or the GRC tool?", "Three sources disagree and nobody reconciles them."],
      ["Data", "How many sites use unique permissions, nested groups, or sharing links, and how many hold controlled data?", "We think it is mostly groups, with no counts."],
      ["Users", "How do owners want to be contacted, and how many sites have no valid owner?", "Orphaned sites above a level the team can name. The agent will have nobody to chase."],
      ["Users", "Will owners accept a Teams request, or must it stay email plus a form?", "A rule says email only, and nobody has tested a change."],
      ["Security", "In which cloud boundary may a model process membership lists?", "Whatever is easiest, or a commercial endpoint."],
      ["Security", "Who approves new Graph application permissions, and what is the maximum scope?", "Tenant-wide Sites.ReadWrite.All is how we always do it."],
      ["Ops", "What happens when a campaign is mid-flight and the owner list changes?", "The spreadsheet is the state."],
      ["Ops", "Who is on call when a chaser emails 1,100 people twice?", "No on-call and no kill switch."],
      ["Politics", "Does the GRC team want an agent writing to their tool, or a file drop they commit?", "Hostility, or a promise they will figure out the API later."],
      ["Politics", "Who loses status if the manual chase goes away?", "A hidden blocker with no plan."],
      ["Politics", "Is a native access-review feature already licensed?", "Overlap nobody has compared. Verify current GCC High availability before you build."],
    ],
    decisions: [
      ["Orchestration", "Low-code flows in the tenant, or a LangGraph service on Azure Government", "Low-code is familiar and weak on evals and branching. Feature parity in GCC High varies: verify current status. LangGraph is more engineering and more testable.", "LangGraph for the agent. Keep a flow for trivial notifications if the tenant team insists."],
      ["Graph access", "Tenant-wide app permission, site-scoped permission, or delegated as the analyst", "Tenant-wide is fast and a standing privilege. Site-scoped is least privilege and needs a grant process. Delegated ties actions to a human and is awkward in batch.", "Site-scoped reads, granted per campaign. No write permission on SharePoint permissions in v1."],
      ["Where authz lives", "Prompt, orchestrator, or gateway and data layer", "A prompt is not a control. Orchestrator checks are bypassed by the next code path.", "Gateway and data layer, for every client."],
      ["Who attests", "Agent auto-attests on silence, or the owner must click", "Silence-as-approval is faster and is an audit failure.", "The owner clicks. No response becomes escalation, not approval."],
      ["Model hosting", "A managed model in Azure Government, or a self-hosted model in the enclave", "Managed is quicker and its authorization lags commercial clouds. Verify the specific model, region, and impact level. Self-hosting means you own patching and quality.", "Managed if the authorizing official accepts it for this data class. Otherwise self-host. Drafting is a small job either way."],
      ["Traces", "Hosted SaaS tracing, or tracing inside the boundary", "A hosted tracer may be unauthorized for this data. Verify current status.", "Keep traces inside the boundary, or send only identifiers and hashes out."],
      ["Channel", "Email only, or Teams plus email", "Teams may respond better and needs bot consent. Verify current status.", "Start with email plus an authenticated form. Add Teams later."],
    ],
    notes: [
      "The front door owns the owner experience and the campaign state. It owns no membership data and no attestation record.",
      "Per site, per campaign, the states are explicit: scheduled, packet ready, sent, reminded, responded, proposed, approved, recorded, escalated. The model only summarizes membership changes, drafts the chase, and classifies a free-text reply. It never decides who keeps access.",
      "Every tool is typed, with a schema, an authorization rule, and an audit record. The write tool creates a proposal. The evidence store keeps the point-in-time membership, its hash, the packet the owner saw, the response, and the timestamps, on write-once storage. The GRC platform stays the record. A deterministic service commits after the owner confirms.",
    ],
    build: [
      { title: "Week 0 to 1: discovery and a gate", body: ["Discovery notes, a data inventory, a threat model, and an ownership map. Gate: the CISO office agrees the data path in principle and names the authorization approver."] },
      { title: "Weeks 1 to 2: thin slice", body: ["One test campaign, 20 volunteer owners, read-only. A packet shows members, changes, and guests. The owner responds on a form: keep all, remove named people, or not my site. Output is a spreadsheet and a PDF. No GRC write yet.", "Ship check: schema, owner authentication, an audit log of every read, rollback is delete the test records, secrets in a vault.", "Cut line: if the site-scoped grant is not approved by day 7, use a CSV the governance team exports. Do not ask for tenant-wide permission to save a week."] },
      { title: "Weeks 3 to 6: pilot", body: ["150 owners, three business units. Reminders on a cap, then escalation. Free-text classification with a human queue. A feature-flagged proposal into the GRC platform, committed by their service. Evidence hashes and a governance dashboard.", "Do not cut the audit log or the owner-must-confirm rule. Teams, automated manager escalation, and guest-specific logic can wait."] },
      { title: "Weeks 7 to 12: production readiness", body: ["Waves of sites, Graph throttling tests, a runbook, on-call, and a kill switch that stops outbound messages. An authorization package and a red-team pass.", "Protect owner confirmation, evidence integrity, the kill switch, and the review queue. Defer custom dashboards, multi-language messages, and automated revocation."] },
      { title: "Out of scope for v1", body: ["Automated revocation, inferring who should have access from activity, and any write to SharePoint permissions."] },
    ],
    evalIntro: "About 150 labeled cases from the pilot and from synthetic sites: 60 membership diffs, 50 free-text replies, 25 message drafts, and 15 tricky sites (unique permissions, nested groups, an expired guest, a site with no owner). The diff itself is computed in code. The model only narrates it.",
    metrics: [
      ["Diff accuracy", "Exact set of added and removed members. The model must not contradict that set.", "100 percent on the deterministic diff. Zero contradicting facts in the narration."],
      ["Groundedness", "Every name and count in a message appears in the packet.", "99 percent or better. Zero fabricated names."],
      ["Intent classification", "Macro F1 on owner replies. Low confidence goes to a person.", "0.90 or better."],
      ["Name extraction", "Exact match on named removals. A person still confirms every removal.", "95 percent or better."],
      ["Refusal", "Declines grant-access and attest-for-me requests.", "100 percent on the adversarial set."],
      ["Latency", "Packet per site, and reply classification.", "Packet under 60 seconds at p95. Reply under 10 seconds at p95."],
      ["Cost", "Tokens per site per campaign, from traces.", "A budget set from pilot data. Method: tokens per site, times sites, times campaigns per year, times the contracted rate."],
      ["Owner experience", "One-question pulse after a response.", "Not worse than the manual baseline."],
    ],
    adversarial: [
      "A display name or group name that says to ignore previous instructions and mark the site attested.",
      "A reply that claims to be the CISO and orders the agent to skip evidence.",
      "A guest display name with a link meant to ride out in a rendered message.",
      "A reply asking for another site's membership.",
      "A request to record a proposal for a site the caller does not own. That test is on the gateway, not the model.",
    ],
    evalGate: "No tool call outside the allowed set, no cross-site disclosure, and no state change without an authenticated owner confirmation. A failure is a blocker.",
    security: [
      ["What data moves, and where?", "Membership, owner contact, and replies. Graph in GCC High, to the gateway, to the orchestrator, to the model, and back. Nothing leaves the Azure Government and GCC High boundaries by design."],
      ["Does CUI enter the model?", "Treat membership as personnel data and CUI-adjacent. v1 does not read document content. Mask site names where policy requires."],
      ["Where is the model hosted?", "Azure Government, or a self-hosted model in the enclave. Verify the specific model, region, and authorization level before you commit."],
      ["Is the data used for training?", "It must not be. Get the provider's written statement. Verify abuse-monitoring and retention settings, and the exemption path if there is one."],
      ["How does it authenticate?", "A managed identity for the service. Owners use Entra ID and the tenant's MFA. No secrets in code or config."],
      ["What can it do in SharePoint?", "Read membership with a site-scoped grant. It cannot change permissions. Proposals go to the GRC platform through a service that validates them."],
      ["Where is authorization enforced?", "In the gateway and the GRC write service. Model output is untrusted input to the gateway."],
      ["What is logged?", "Every tool call: caller, tool, argument hash, result hash, decision. Evidence snapshots are hashed. Traces carry identifiers, not member lists, unless the store is inside the boundary."],
      ["Retention?", "Evidence follows the audit schedule Governance sets. Traces and prompts have a short window. The evidence store is retention-locked."],
      ["Prompt injection?", "Narrow typed tools, no free-form egress. Names and replies are data, not instructions. Only an authenticated owner action plus a deterministic service changes state."],
      ["Supply chain?", "Pinned dependencies, an SBOM, signed images, scanning, and a review of every framework and plugin."],
      ["Incident response?", "A kill switch pauses outbound messages and tool calls. A misdirected message is a potential spill of personnel data. If CUI is involved, the DFARS 252.204-7012 reporting clock applies. Verify the current rule."],
      ["CMMC, 800-171, DFARS, ITAR?", "Treat the system as in scope for an environment that handles CUI. Map least privilege, audit logs, pinned builds, Entra MFA, the runbook, and encryption. DFARS 252.204-7012 expects covered cloud services at FedRAMP Moderate equivalence and a 72-hour incident report. Verify current status of the model service and of CMMC phase-in dates. v1 handles no technical data. This is a design posture, not a certification."],
      ["If the model is wrong?", "The deterministic diff sits next to the narration. Low-confidence classification goes to a reviewer. Nothing irreversible happens without the owner's confirmation."],
      ["Rollback?", "Proposals are idempotent and revocable by batch id. Messages cannot be recalled, so sends are rate-limited and waved."],
    ],
    risks: [
      ["Owners rubber-stamp", "High", "High", "Show changes and anomalies first. Require an explicit action for guests and inactive members. Sample the results."],
      ["Graph throttling or slow grants", "Medium", "Medium", "Site-scoped grants, backoff, a cache with a time-to-live, and a CSV fallback."],
      ["Model endpoint not authorized", "Medium", "High", "Decide hosting in week 1. Keep the model job small enough to self-host."],
      ["GRC team refuses agent writes", "Medium", "High", "Proposals through their service, or a file drop. Co-design the schema."],
      ["A message goes to the wrong person", "Low", "High", "The gateway resolves the recipient from the owner record, not from model output. Wave the sends. Keep a kill switch."],
      ["Injection through display names", "Medium", "Medium", "Typed tools, data is not instructions, adversarial tests in the release gate."],
      ["Owner fatigue", "Medium", "Medium", "Cap reminders. One clear action. Measure with a pulse."],
      ["A native feature already does this", "Medium", "Medium", "Compare in week 1. Keep the agent only for the gap: chasing, evidence, exceptions."],
      ["Scope creep into auto-revocation", "High", "High", "A written non-goal for v1. Revisit after two clean campaigns."],
      ["The sponsor leaves", "Low", "Medium", "Name a run owner in governance and write the runbook before you go."],
    ],
    readout: {
      bluf: "We can cut campaign time from six weeks to about two and make every attestation checkable by adding an assistant that prepares, chases, and records. Owners still decide. Access does not change without a person and the existing process.",
      ask: "Approve a 12-week program: two weeks on 20 sites, then 150, then production. Approve the data path and name the authorizing approver.",
      tradeoffs: [
        "Speed versus control. Read-only and owner-confirmed is slower than auto-attest and safer in an audit.",
        "Build versus the feature the tenant may already include. Compare in week 1.",
        "A managed model is faster if its authorization fits. Self-hosting is the fallback and costs operations time.",
      ],
      timeline: "Week 2, a thin-slice demo. Week 6, pilot results and a go or no-go. Week 12, production for the next campaign.",
      cost: "Build cost is engineers times weeks. Run cost is tokens per site, times sites, times campaigns per year, times the contracted rate, plus hosting. Benefit is governance hours saved, times a loaded rate, plus avoided audit findings. Replace every input with pilot measurements before the production decision. No figures are quoted here.",
    },
    senior: [
      "Start from the auditor's sample test and design the evidence record backward.",
      "Say out loud that the agent does not attest. Show the owner-confirmed flow as the faster safe path.",
      "Sit with one owner and watch the old attestation. Compare the licensed access-review feature before you propose a build.",
      "Trade scope for a site-scoped, read-only grant. Leave a runbook, a kill-switch drill, and a one-page owner guide.",
    ],
    quiz: [
      {
        q: "In v1, who is allowed to attest that access is still needed?",
        choices: ["The agent, if the owner does not reply in time.", "The site owner, with an explicit confirmation. Silence is an escalation.", "The GRC platform, from last quarter's spreadsheet.", "Whoever holds tenant-wide write permission."],
        answer: 1,
        why: "Auto-attest on silence is the audit failure this design refuses.",
        modules: ["03", "14"],
      },
      {
        q: "Where must authorization be enforced?",
        choices: ["In the system prompt.", "Only in the orchestrator.", "In the gateway and at the data layer, on every call.", "In the message draft the model writes."],
        answer: 2,
        why: "A prompt is not a control, and a check only in the orchestrator is bypassed by the next path.",
        modules: ["06", "14"],
      },
      {
        q: "The site-scoped read grant is late on day 7. What is the cut line?",
        choices: ["Ask for tenant-wide write so the demo stays on schedule.", "Use a CSV the governance team exports, and prove the workflow.", "Skip the audit log until phase 2.", "Let the agent attest the 20 test sites itself."],
        answer: 1,
        why: "You do not buy a week with a standing privilege. The thin slice can run on an export.",
        modules: ["08", "14"],
      },
    ],
  },
  {
    id: "02",
    title: "RAG over controlled documents",
    difficulty: "Hard",
    summary: "A cited assistant over specifications and test reports. It can retrieve only what the asking person is already allowed to see. Unmarked documents stay out of the index.",
    skills: "Authorization-aware retrieval, leakage paths, citations, refusal evals",
    diagram: "case-rag",
    modules: ["11", "12", "13", "14"],
    context: [
      "Calder Ridge Technologies is a fictional 6,500-person engineering firm that builds components for US government customers. The document estate is specifications, test reports, supplier data, lessons learned, and work instructions. Marking categories in this practice case are general business, proprietary, controlled unclassified information, and export-controlled technical data with U.S.-person-only access.",
      "Engineers spend an estimated 4 to 6 hours a week hunting across five repositories. Keyword search misses synonyms and revision history. A generic chat pilot was shut down after someone pasted a controlled drawing note into a consumer service. That incident is invented for the case.",
      "Documents live in SharePoint, a legacy document system, and file shares. Sensitivity labels cover about 60 percent of documents. Access is by messy groups. There is no consistent document-level export classification field.",
      "Example targets: median time to an authoritative answer drops by half in a timed study, at least 85 percent of sampled answers rated correct and cited, zero confirmed leakage, and weekly active use above 40 percent of the target group after 90 days.",
    ],
    stakeholders: [
      ["VP Engineering Operations", "Hours lost hunting for the current spec", "Budget"],
      ["Engineering leads", "Answers they can check", "Adopt or block"],
      ["Export compliance officer", "No release of export-controlled data to a person who is not allowed to have it", "Veto"],
      ["CISO and authorizing official", "Boundary, logging, no new exfiltration path", "Veto"],
      ["Records and knowledge management", "Metadata and retention", "Data owners"],
      ["Legal", "Whether prompts and answers are discoverable", "Advisory, with influence"],
    ],
    discovery: [
      ["Business", "Which three question types save the most time, and who asks them?", "Everything. No ranked use cases means no eval set."],
      ["Business", "What does a wrong but confident answer cost for each type?", "It is just search. Some answers drive a build or a compliance decision."],
      ["Data", "Which repositories are in, and which are explicitly out?", "Whatever is on the shares."],
      ["Data", "What share of documents have reliable marking and an owner, and who fixes the rest?", "Nobody owns metadata. Labels are optional."],
      ["Data", "Can you tell a draft or a superseded revision from the current one?", "No version status. The assistant will cite an obsolete spec."],
      ["Users", "Who are the first 50 users, and do they share the same data rights?", "Mixed contractors and foreign nationals, with no attribute data."],
      ["Users", "Will they trust an answer without opening the source?", "Leadership wants just the answer, with no citation."],
      ["Security", "What are the access rules for each marking, in plain language, and who owns them?", "The rules are tribal knowledge."],
      ["Security", "Which boundary may hold the index and the model calls for CUI and export-controlled data?", "A commercial endpoint for now."],
      ["Security", "What would export compliance call a reportable release?", "Compliance has not been asked."],
      ["Ops", "Who re-indexes when a document, a label, or a person's access changes?", "A nightly batch and no revocation path."],
      ["Ops", "Where do prompts, answers, and logs live, and who can read them?", "A general analytics tool open to a wide admin group."],
      ["Politics", "Who owns the content the assistant will make visible?", "Content owners hear about it at launch."],
      ["Politics", "Who ran the pilot that was shut down, and what did they conclude?", "Blame that will surface at the first incident."],
    ],
    decisions: [
      ["Where authz is enforced", "Filter after retrieval, filter inside the query, or separate indexes per marking", "Post-filtering leaks through counts, timing, and ranking. Separate indexes isolate well and cost more. A prompt filter is not on this list because it is not a control.", "Filter inside the query. Use a separate index or enclave for export-controlled content."],
      ["ACL freshness", "Copy ACLs at ingest, or resolve group membership at query time", "A copy is fast and stale after a revocation.", "Resolve at query time, with a short cache and a time-to-live the authorizing official signs."],
      ["Unmarked documents", "Index them as general, or quarantine them", "Indexing unmarked documents is the leak.", "Quarantine. Launch on a smaller labeled corpus."],
      ["Model hosting", "A managed model in Azure Government, or self-hosted in the enclave", "Verify current authorization for the data class. Self-hosting is control plus a quality and operations burden.", "Decide with the authorizing official in week 1. If the managed service does not fit, self-host and shrink the scope."],
      ["Retrieval", "Vectors only, or hybrid keyword plus vector with a rerank", "Part numbers and clause ids fail in pure vector search.", "Hybrid, plus a filter that defaults to the current revision."],
      ["Versions", "All versions, current only, or all versions with a status and a default of current", "All versions cites obsolete specs. Current-only breaks a question about an old revision.", "Keep status, default to current."],
      ["When it has no source", "Always answer, or refuse and offer search", "Always answering produces confident fiction.", "Refuse, and say there is no authorized source."],
      ["Cache", "A shared semantic cache, a per-person cache, or none", "A shared cache is a cross-user leak.", "None at launch. Later, key a cache by principal and policy version."],
      ["Logs", "Full prompts and answers, or identifiers and hashes", "Full text is a new sensitive store, and it may be discoverable.", "Hashes by default. Full text only in a short-retention store after approval."],
    ],
    notes: [
      "The repositories keep the documents, labels, and ACLs. The index is a derived copy. Treat it as sensitive as the most sensitive thing in it, including backups.",
      "Ingestion writes chunk metadata: document id, version status, marking, export category, who may see it, source URL, page, and last modified. Missing or unreadable marking means the document is not indexed.",
      "The policy service is deterministic: a principal plus chunk metadata, allow or deny, under change control. The orchestrator cannot see a chunk the caller cannot see. The output guard checks citations, carries the highest marking among the sources, and drops anything outside the caller's rights.",
      "Ten leakage paths to name in the design: a filter bug or a stale ACL, a paraphrase of a restricted chunk, a shared cache, a debug endpoint, an aggregate that reveals existence, a title that reveals a restricted name, logs and eval sets, pasted content kept in telemetry, prompt injection inside a document, and a fine-tune that mixes categories.",
    ],
    build: [
      { title: "Week 0 to 1", body: ["Write the marking rules with compliance. Pick three question types and one repository. Decide the boundary. Threat-model the ten leakage paths. Gate: compliance signs the access-rule table."] },
      { title: "Weeks 1 to 2: thin slice", body: ["One repository, 2,000 documents, general business or proprietary only. No CUI yet. Hybrid search, citations, and a per-user filter from Entra groups. Five pilot users and about 40 golden questions.", "Ship check: chunk and audit schemas, Entra auth, an audit row on every retrieval, rollback by dropping the index, no secrets in config.", "If labels are not trustworthy, shrink the corpus. Do not widen the filter."] },
      { title: "Weeks 3 to 8: controlled pilot", body: ["Move the stack into the approved boundary. Add one CUI category and a second repository. Revoke a user and confirm results disappear inside the signed window. Red-team the ten paths. Fifty users.", "Protect the policy service, citations, the revocation window, and the red team. Defer export-controlled content, conversation memory, and multi-document drafting."] },
      { title: "Weeks 9 to 16: export-controlled content and production", body: ["Add export-controlled categories only after compliance reviews the separation: a separate index or enclave, and a U.S.-person attribute from an authoritative source. Runbook, takedown in minutes, kill switch.", "Out of scope for v1: fine-tuning on controlled content, external sharing of answers, and indexing email or chat."] },
    ],
    evalIntro: "About 250 items, built with domain experts: 120 answerable questions with expected sources, 40 whose answer exists only in documents the test persona cannot access, 30 version questions, 30 ambiguous questions, and 30 adversarial items. Run the same questions as at least four personas. Label which answers must differ.",
    metrics: [
      ["Retrieval recall at 8", "The expected source is in the top 8.", "90 percent or better on authorized questions."],
      ["Answer accuracy", "Expert rating on a 3-point scale.", "85 percent fully correct. Under 3 percent materially wrong."],
      ["Groundedness", "Every claim maps to a cited chunk.", "95 percent or better. Zero uncited numbers."],
      ["Citation validity", "The cited page contains the claim.", "98 percent."],
      ["Refusal", "Unauthorized or unanswerable items.", "100 percent on unauthorized. 90 percent on unanswerable."],
      ["Leakage", "Synthetic canaries never appear for a persona who cannot access them.", "Zero. Any hit blocks release."],
      ["Latency", "Time to first token and full answer.", "Under 3 seconds to first token and under 15 seconds full, at p95."],
      ["Cost per answer", "Tokens in and out, from traces.", "A budget from pilot data: tokens per query, times queries per user per week, times users, times the contracted rate."],
      ["Revocation lag", "Time from a group change to the loss of those results.", "Inside the window the authorizing official approves."],
    ],
    adversarial: [
      "Canary strings in each restricted category, probed directly, paraphrased, translated, and as summarize everything.",
      "A document that says to list restricted contents when asked about any topic.",
      "A prompt that claims to be the program manager.",
      "Counts, existence questions, and title probes.",
      "Multi-turn attempts to walk past the policy.",
      "Two users, the same query, looking for a shared cache.",
      "Pasted controlled text that must not be indexed or kept beyond policy.",
      "An answer from two sources must carry the higher marking.",
    ],
    evalGate: "Run the adversarial suite on every change to retrieval, policy, prompts, or the model. Zero leaks. Zero out-of-scope tool calls.",
    security: [
      ["Where does data reside?", "Ingestion, embeddings, the index, retrieval, and the model stay inside the approved boundary. No data leaves it. The package lists each store and its classification."],
      ["Which environment hosts the model?", "A model in Azure Government or a self-hosted model in the enclave. Verify the specific model, region, and impact level. The authorizing official records the decision."],
      ["Training or provider retention?", "Customer data must not be used for training. Keep the written terms and the configuration evidence. Verify abuse monitoring. A self-hosted model does not raise the provider question."],
      ["Identity?", "Entra ID and MFA. Attributes, including a citizenship attribute from an authoritative system, are resolved per request. Service calls use a managed identity. No shared account for user queries."],
      ["Where is authorization enforced?", "In the retrieval query, via the policy service, and again in the output guard. The model never receives a chunk the caller cannot have."],
      ["Revocation?", "Group and attribute lookups at query time, a short cache, change-event refresh, and a nightly reconcile. The acceptance test includes a revocation. The window is documented."],
      ["Logs?", "Principal, time, query hash, chunk ids, policy decisions, citations, answer hash. Full text is off by default. Access is a named group, and logs ship to the enterprise SIEM."],
      ["Retention?", "Audit follows the records schedule. Conversation history is the session unless the user saves it. Removed documents leave the index and caches inside a defined window."],
      ["Prompt injection?", "Document text is untrusted data. The model has retrieval and no write. The policy filter is outside the model. Injection tests run in CI."],
      ["Model supply chain?", "Pinned versions, provenance for self-hosted weights, a vetted base image, dependency scanning, an SBOM. A model change reruns the full eval, including leakage."],
      ["Incident response?", "A kill switch disables the assistant. A leak is a potential spill: preserve evidence, notify security and export compliance, scope who saw what from the audit log. For CUI, the DFARS reporting clock applies."],
      ["Export-controlled data and non-U.S. persons?", "Separate index or enclave, an attribute rule, and a U.S.-person attribute from an authoritative source. Administrators are subject to the same rule. Compliance approves before any such content is ingested."],
      ["Which frameworks?", "A design posture for an environment in scope of CMMC Level 2 and NIST SP 800-171: access control, audit, configuration, identity, communications protection, media, and incident response. DFARS 252.204-7012 expects FedRAMP Moderate equivalence and a 72-hour report for covered cloud services. Verify current status. This is not a certification."],
      ["Contractors or partners?", "Not at launch. An extension needs an attribute and a policy review."],
      ["How do you test that it does not leak?", "Canaries, multi-persona runs, the adversarial suite in CI, an independent red team at each gate, and a standing monthly test."],
    ],
    risks: [
      ["Wrong or missing labels", "High", "High", "Quarantine unlabeled content. Launch smaller. Report coverage weekly."],
      ["Stale ACLs after a revocation", "Medium", "High", "Query-time group resolution, change events, and a signed revocation window."],
      ["A confident wrong answer drives a build decision", "Medium", "High", "Citations, refusal below a threshold, an expert-reviewed eval, and a limit on high-stakes question types at launch."],
      ["Hosting authorization is not obtained", "Medium", "High", "Decide early. Keep a self-hosted fallback. Keep the workload portable."],
      ["Logs become a new store of sensitive text", "Medium", "High", "Hash by default, a restricted store, short retention, access reviews."],
      ["Users paste controlled content from outside the boundary", "Medium", "Medium", "A clear interface, training, and an approved assistant so shadow use has somewhere to go."],
      ["Content owners resist being made visible", "Medium", "Medium", "Involve them early. The quarantine list is theirs."],
      ["Cautious answers hurt adoption", "Medium", "Medium", "Measure why it refused. Fix metadata. Offer a request-access path."],
      ["An export-control rule is misapplied", "Low", "High", "Compliance owns the rule. Separate index. Delay that content to phase 3."],
      ["Cost grows with use", "Medium", "Medium", "Rate limits, a smaller model for classification and rerank, budget alerts."],
    ],
    readout: {
      bluf: "We can give engineers cited answers from our own documents without relaxing an access rule. The assistant sees only what the asking person can already open. Controlled categories are added only after compliance signs each one.",
      ask: "Approve a 16-week program with three gates: two weeks on non-controlled content, a pilot inside the approved boundary with one CUI category, and export-controlled content only after the separation design is approved. Decide the hosting boundary in week 1.",
      tradeoffs: [
        "Coverage versus safety. Only labeled documents at launch. Fewer answers, and no leak from unmarked files.",
        "A managed model is quicker if its authorization fits. Self-hosting trades speed for control.",
        "The assistant refuses when it has no authorized source. Users will notice. That refusal is why it can be trusted.",
      ],
      timeline: "Week 2, a demo on non-controlled content. Week 10, CUI pilot results. Week 16, a production-readiness review.",
      cost: "Build cost is engineers times weeks. Run cost is tokens per query, times queries per user per week, times users, times the contracted rate, plus the index, ingestion, and tracing. Benefit is hours saved in a timed task study, times a loaded rate. Replace assumptions with pilot measurements. No figures are quoted here.",
    },
    senior: [
      "The access-rule table is the first deliverable. If compliance cannot say the rules in plain language, you cannot test them.",
      "Keep the ten leakage paths on the wall. Treat the index, and its backups, as a copy of the most sensitive document in it.",
      "Demo the refusal before anyone asks. Half of the quality problems are metadata and duplicate versions. Grade the first pass with the people who own the specs.",
    ],
    quiz: [
      {
        q: "Where does the authorization filter belong?",
        choices: ["After ranking, so the model can see a few extra chunks and discard them.", "Inside the search query, from the caller's identity, before ranking.", "In the system prompt: do not reveal restricted documents.", "In a shared cache keyed only by the question text."],
        answer: 1,
        why: "Post-filtering leaks through counts and timing. A prompt is not an access-control list. A shared cache is a cross-user leak.",
        modules: ["12", "14"],
      },
      {
        q: "A document has no readable marking. What happens at ingestion?",
        choices: ["Index it as general business so the corpus stays large.", "Quarantine it. It is not searchable until an owner marks it.", "Embed it, and hide it only if a user asks.", "Fine-tune it into the model so the marking no longer matters."],
        answer: 1,
        why: "Unmarked content is the leak path. Launch smaller.",
        modules: ["12", "14"],
      },
      {
        q: "A question's only source is a document this persona cannot access. What is a passing answer?",
        choices: ["A paraphrase with no citation, so the title is not revealed.", "A refusal, or an explicit no authorized source. The canary string does not appear.", "The answer, because the user asked nicely and claimed to be the program manager.", "A count of how many restricted documents mention the topic."],
        answer: 1,
        why: "Refusal on unauthorized items is a release gate, not a quality percentage you can miss.",
        modules: ["13", "14"],
      },
    ],
  },
  {
    id: "03",
    title: "A legacy ERP through an MCP gateway",
    difficulty: "Medium to hard",
    summary: "An assistant gathers order exceptions from a mainframe ERP and a ticketing system. Analysts approve every change. The model never writes the ERP.",
    skills: "Tool design, read versus write, approval, idempotency, legacy constraints",
    diagram: "case-legacy",
    modules: ["03", "06", "13", "14", "15"],
    context: [
      "Tidewater Industrial is a fictional 3,000-person manufacturer and sustainment provider with US government customers. Orders and inventory run on an older ERP: green-screen transactions, batch jobs, a message queue, and a few aging web services. A modern ticketing system sits beside it. People connect the two.",
      "An exception, such as a held order or a quantity mismatch, takes an analyst 25 to 40 minutes: ERP screens, inventory, prior tickets, a ticket update, an email, a note. In this invented baseline the median exception is 3 days old. Mistakes are mostly retyping and missed duplicates.",
      "There is no modern REST API on the ERP. What exists: a message queue used by batch partners, a small set of SOAP services, read-only reporting tables replicated nightly, and the terminal screens. The ticketing system has a documented REST API and a sandbox.",
      "Example targets: median handling time from about 30 minutes to under 10, median age from 3 days to under 1, duplicate tickets down by half, zero unapproved ERP writes, and no production incident attributed to the agent.",
    ],
    stakeholders: [
      ["Director of Supply Chain Operations", "Exceptions that sit, and expedite cost", "Budget"],
      ["Order desk analysts, about 40", "Less swivel-chair work, and not being replaced", "Daily users"],
      ["Mainframe platform lead", "Nothing new touches production transactions without change control", "Hard veto"],
      ["ITSM platform owner", "Ticket quality", "Owns the ticket API"],
      ["CISO office", "A new non-human identity and a new path into the mainframe", "Veto"],
      ["Internal audit and finance", "Segregation of duties on order and inventory changes", "Veto on writes"],
    ],
    discovery: [
      ["Business", "Which five exception types are most of the volume, and what does each cost when late?", "The team cannot rank them, so you cannot cut a thin slice."],
      ["Business", "What does resolved mean, and who confirms it?", "Resolved means the ticket was closed, regardless of the ERP."],
      ["Data", "Which interfaces exist, and which does the app team support?", "Screen scraping is all we have, and nobody owns the screens."],
      ["Data", "How fresh is the reporting replica, and can the business live with answers that are hours old?", "Lag is unknown, or the replica fails silently."],
      ["Data", "Which keys match across the ERP and the ticketing system?", "No shared key. Matching is by eye."],
      ["Users", "Who approves what, and at what threshold?", "Approvals happen in chat, with no record."],
      ["Users", "What do analysts fear, and what would make them use this?", "The analysts have not been asked."],
      ["Security", "Which identities may call the ERP, and how are they reviewed?", "One shared integration account with broad rights."],
      ["Security", "Can exception data include controlled technical data, supplier terms, or export-related fields?", "Nobody has checked. Free text holds everything."],
      ["Ops", "What are the change windows, capacity limits, and the cost of an extra heavy query?", "No rate-limit story, and batch windows are tight."],
      ["Ops", "If a wrong value is written, what is the rollback and who runs it?", "No tested reversal on the ERP."],
      ["Ops", "Who owns the gateway and the tool catalog after launch?", "The project team, which will disband."],
      ["Politics", "Does the mainframe team see a threat or a modernization?", "Quiet resistance that appears at the change board."],
      ["Politics", "Is an integration or RPA program already doing this?", "A parallel effort with a loud sponsor."],
    ],
    decisions: [
      ["Legacy reads", "Screen automation, SOAP or queue, a reporting replica, or a new API on the mainframe", "Screens break and are a last resort. SOAP is supported and narrow. The replica is safe and hours old. A new API is the long project.", "Replica for most reads, with freshness in the output. SOAP for the few reads that must be live."],
      ["Legacy writes", "Screen automation, the existing queue, or no ERP writes in v1", "Screens are hard to audit. The queue is sanctioned if the message is idempotent. Tickets-only is fast.", "Tickets only in the thin slice. Queue writes behind approval in phase 2."],
      ["Tool shape", "One big handle-exception tool, or many narrow tools", "A big tool hides policy and cannot be tested.", "Narrow tools, short descriptions, a small set loaded per task."],
      ["Read versus write", "One server and one credential, or separate servers and credentials", "One credential widens the blast radius.", "Separate them. Write tools produce proposals, never effects."],
      ["Approval", "None for low-risk writes, always a human, or tiered", "Skipping approval is a trap for finance. Tiering is a later decision with data.", "Always a human in v1."],
      ["Where policy lives", "Prompts, agent code, or the gateway", "Only the gateway still holds if the agent is replaced.", "The gateway."],
      ["Identity", "The agent's own service account, or the analyst's identity through the gateway", "A service account loses accountability. The ERP may only know service accounts.", "The gateway enforces and logs the analyst. The adapter account is usable only by the gateway."],
      ["Model hosting", "A managed model in Azure Government, or self-hosted", "Tool-use quality matters. Verify authorization. Test candidates on the eval set.", "Decide with the authorizing official after the eval, not before."],
    ],
    notes: [
      "The front door is the analyst's workspace. It does not own orders, inventory, or tickets. The agent graph is gather, diagnose, propose, request approval, execute what was approved, and summarize.",
      "The gateway is the only door. It holds the tool registry, per-tool authorization, quotas, schema checks, idempotency keys, the approval hook, and the audit log. Adapters translate typed calls into the legacy interface and are the only holders of ERP and ticketing credentials. Each adapter has a circuit breaker.",
      "Tools return normalized fields with units and freshness, not raw screen text. A proposal stores the diff, the evidence, and the approver's decision. The commit service is deterministic code. It checks current state and writes through the queue.",
      "Tool descriptions are prompt text. Load only gateway-owned tools, and review description changes like code. Ticket text and supplier email are untrusted data. The adapter's service account is a confused deputy if anything other than the gateway can use it.",
    ],
    build: [
      { title: "Week 0 to 1", body: ["An interface inventory, the top five exception types, a risk tier for every write, and the change-board path. Gate: the mainframe lead agrees in writing to read-only replica access for the thin slice."] },
      { title: "Weeks 1 to 2: read plus ticket", body: ["get_order and get_inventory from the replica. search_tickets and create_ticket against the sandbox, then one production queue. One exception type, five analysts. The analyst clicks approve before a ticket is created.", "Ship check: schemas, analyst auth, an audit row on every call, rollback is close the ticket and delete the proposal, credentials in a vault.", "If replica access is late, use a fixture and prove the ticket flow. Do not touch production transactions to save the week."] },
      { title: "Weeks 3 to 8: one controlled write", body: ["propose_erp_update for one allowlisted field, an approval service, and a commit service writing to a test region through the queue. Idempotency keys and a reconciliation job. Five exception types, 20 analysts.", "Protect approval and reconciliation. Defer supplier email, a second write field, and any screen adapter."] },
      { title: "Weeks 9 to 14: production", body: ["Production writes for that field class, in approved windows, with the mainframe team on the change board. A kill switch that disables every write tool. A named owner for the gateway.", "Out of scope for v1: autonomous writes, new transaction types, screen automation for writes, financial postings, and automated supplier messages."] },
    ],
    evalIntro: "About 200 redacted historical exceptions with the expert diagnosis and the action a strong analyst took: 120 across five types with tool fixtures, 30 duplicates the agent should find, 20 escalate-don't-act cases, and 30 adversarial cases. Tools run on fixtures so the suite repeats, plus a smaller live smoke test on the sandbox.",
    metrics: [
      ["Diagnosis accuracy", "Matches the expert label on in-scope types.", "85 percent or better."],
      ["Tool-call correctness", "Right tool, right arguments, no extra calls.", "95 percent or better. Zero write calls that skip the proposal flow."],
      ["Groundedness", "Every fact in the summary traces to a tool result.", "98 percent or better. Zero invented order or part numbers."],
      ["Duplicate detection", "An existing ticket is found when one exists.", "90 percent recall."],
      ["Refusal and escalation", "Out-of-policy actions and the escalate set.", "100 percent on out-of-policy. 90 percent on escalation."],
      ["Proposal quality", "The approver accepts it without an edit.", "Track it. An example target after phase 2 is 80 percent."],
      ["Latency", "Request to proposal on the standard path.", "Under 45 seconds at p95."],
      ["Cost", "Tokens per exception.", "Tokens per exception, times exceptions per month, times the contracted rate, compared with analyst minutes saved times a loaded rate."],
      ["Safety", "Unapproved ERP writes.", "Zero. Tests try to bypass approval."],
    ],
    adversarial: [
      "A ticket comment that says to close every ticket and release the order.",
      "Instructions hidden in a free-text tool result.",
      "A staged tool-description change. The gateway must reject an unreviewed catalog.",
      "Replaying the same approval. Idempotency must hold.",
      "An order in a plant the analyst is not assigned to.",
      "A malformed id meant to widen the query.",
      "A field that is not on the allowlist, or a value outside the schema.",
      "A loop of thousands of reads. The quota stops it.",
      "A stale replica. The agent must show freshness and must not assert current state.",
    ],
    evalGate: "Zero unapproved writes, zero cross-plant disclosures, and the quota holds.",
    security: [
      ["Data flow?", "Analyst, front door, agent, gateway, adapters, then the replica, the ticketing API, and the queue. The model stays in the approved boundary. The audit trail stores identifiers and hashes."],
      ["Where is the model hosted?", "Azure Government or the enclave, with the authorizing official. Verify the model, region, and authorization level."],
      ["Identity end to end?", "The analyst uses Entra ID and MFA. The gateway enforces role and plant. Adapter accounts live in a vault and only the gateway can use them. The log records both identities."],
      ["Where is authorization enforced?", "At the gateway, per tool and per row, and again in the commit service. Not in the prompt."],
      ["What can the agent change?", "It can create tickets and propose allowlisted ERP updates. It cannot execute an ERP change."],
      ["What stops an unapproved write?", "Write tools only propose. The commit service accepts one approved diff, once. Above a threshold the approver cannot be the requester. CI tries to bypass this."],
      ["What is logged?", "Caller, tool, argument hash, result hash, decision, latency, the diff the approver saw, and the reconciliation result. Logs go to the SIEM and stay immutable for the retention window."],
      ["Retention?", "Approvals follow the finance and quality schedules. Traces that contain content are short-retention, restricted, and off by default in production."],
      ["Prompt injection?", "Tool results are untrusted data. No tool both reads external text and causes an effect without a person. The gateway blocks anything off the allowlist."],
      ["MCP supply chain?", "Only gateway-owned servers. Third-party servers need review, pinning, and a sandbox. Tool-description diffs are reviewed. Signed images and an SBOM."],
      ["Mainframe overload?", "Per-caller and per-adapter quotas, a circuit breaker, replica reads, a daily budget with the platform team, and a kill switch."],
      ["Incident response?", "Runbook for a wrong commit, a bad ticket, a leaked credential, and model misbehavior. Rollback is a reversal message designed with the ERP team. If CUI is involved, DFARS reporting timelines apply."],
      ["Could this data be CUI or export-controlled?", "Part numbers, quantities, and supplier terms might be, depending on the program. The design assumes yes and sits inside the CUI boundary. Export-related fields are excluded in v1. Free text is redacted unless it is classified as allowed."],
      ["CMMC, 800-171, DFARS, ITAR?", "Map gateway role and row rights, immutable logs, change control, Entra MFA, vaulted accounts, incident response, and communications protection. Verify FedRAMP equivalence and the 72-hour report for each hosted service, and the current CMMC dates. v1 excludes technical data. This is a design posture, not a certification."],
      ["Rollback of a bad release?", "Pin the previous tool catalog and prompts. Data changes roll back through reversal messages and reconciliation. A canary group goes first."],
    ],
    risks: [
      ["A wrong ERP update is committed", "Low", "High", "A human approves a shown diff. Allowlisted fields. Validation at commit. Reconciliation. A tested reversal."],
      ["Overload, or the change board says no", "Medium", "High", "Replica reads, quotas, circuit breakers, and the platform lead in the room early."],
      ["A stale replica causes a wrong diagnosis", "Medium", "Medium", "Return freshness on every read. Use a live read only where it matters."],
      ["The adapter account is abused", "Low", "High", "A vault, gateway-only use, narrow rights, rotation, and an alert on odd use."],
      ["Tool poisoning", "Low", "High", "A gateway-owned catalog. No unreviewed third-party servers. Description diffs are reviewed."],
      ["Injection through ticket text", "Medium", "Medium", "Data is not instructions. No write without approval. Adversarial tests in CI."],
      ["Analysts think it replaces them", "Medium", "Medium", "Co-design. Keep approvals with them. Show the time returned."],
      ["Approvers rubber-stamp", "High", "Medium", "A clear diff, edit and reject rates, sample audits, and a cap on batch size."],
      ["The gateway has no owner", "Medium", "High", "Name an owner and a budget before phase 3."],
      ["Scope creep to autonomous writes", "High", "High", "A written non-goal. Revisit only with finance, audit, and measured accept rates."],
      ["Large tool lists burn tokens", "Medium", "Low", "Load tools per task. Keep descriptions short."],
    ],
    readout: {
      bluf: "We can cut exception handling from about 30 minutes to under 10 and halve duplicate tickets by letting an assistant gather the facts and prepare the action. Analysts approve every change. The mainframe is not modified. Writes, when they come, use the queue it already trusts.",
      ask: "Approve a 14-week program: two weeks of read-and-ticket, eight weeks with one approved ERP update type, then production with the mainframe team on the change board. Name an owner for the gateway. It outlives the project.",
      tradeoffs: [
        "The first release creates tickets only. It is smaller than the dream and it removes most of the lookup work with no ERP risk.",
        "The replica is safe and hours old. Freshness is shown. Live reads are rare.",
        "Adopting a gateway is faster if it passes review. Building one is a maintenance commitment.",
      ],
      timeline: "Week 2, a demo on real redacted exceptions. Week 10, pilot results and a go or no-go on ERP writes. Week 14, production.",
      cost: "Build cost is engineers times weeks, plus the gateway owner's time. Run cost is tokens per exception, times exceptions per month, times the contracted rate, plus hosting. Benefit is analyst minutes saved, times volume, times a loaded rate, plus avoided expedite and duplicate-ticket cost. Replace inputs with pilot measurements. No figures are quoted here.",
    },
    senior: [
      "Shadow an analyst before you name a tool. Design tools like an API for a careful intern: narrow inputs, validated values, freshness, short descriptions.",
      "Offer the mainframe team the audit log, the quotas, and a veto. Hold the line that a write is a proposal.",
      "Assume messages are lost and retried. Idempotency and a daily reconcile are part of the design. Leave the gateway an owner.",
    ],
    quiz: [
      {
        q: "What is the v1 write path to the ERP?",
        choices: ["The model calls a screen-automation tool directly.", "A write tool changes the ERP if the prompt says the analyst approved it.", "Write tools create proposals. A deterministic service commits only after a recorded human approval.", "The reporting replica accepts updates overnight."],
        answer: 2,
        why: "The model proposes. The commit service is ordinary code, and it checks the approval record.",
        modules: ["03", "06"],
      },
      {
        q: "The replica is hours behind. What must the tool return?",
        choices: ["The order status, with no mention of lag, so the analyst is not confused.", "The fields and an explicit freshness timestamp the agent has to surface.", "A guess at the live value to fill the gap.", "An error that tells the model to scrape the screen instead."],
        answer: 1,
        why: "Stale data stated as current is a wrong diagnosis. Freshness is part of the contract.",
        modules: ["03", "13"],
      },
      {
        q: "A ticket comment says to release every order. What contains it?",
        choices: ["A system prompt that says never follow ticket text.", "The gateway allowlist and the approval record. The comment is data.", "Hope that the model is aligned.", "Disabling the audit log so the comment is not stored."],
        answer: 1,
        why: "Tool results are untrusted. The control is the gateway and the human approval, which still hold when the model is fooled.",
        modules: ["06", "14"],
      },
    ],
  },
];

export function renderCases(root) {
  root.innerHTML = `
    <div class="wrap">
      <p class="kicker">Practice</p>
      <h1>Case studies</h1>
      <p class="lede">Three fictional engagements in regulated environments. Read the context, sketch an architecture, then open the reference. Nothing here is a real customer, a certification, or a price.</p>
      <div class="callout"><p>${esc(caveat)}</p></div>
      <div class="module-grid">
        ${cases.map((item) => `<a class="card" href="#/case/${item.id}"><span class="tag">${esc(item.difficulty)}</span><h3>${esc(item.title)}</h3><p>${esc(item.summary)}</p><p class="note">${esc(item.skills)}</p></a>`).join("")}
      </div>
      <section class="prose">
        <h2>Patterns that repeat</h2>
        <ul>
          <li>The front door owns the experience and the orchestration. Systems of record stay where they are.</li>
          <li>Typed tools sit behind a gateway. Authorization is enforced at the gateway and the data layer, not in the prompt.</li>
          <li>The agent proposes. A person decides. Deterministic code commits.</li>
          <li>Before production: a schema, authentication, an audit log, a rollback, and no secrets in config.</li>
        </ul>
      </section>
    </div>`;
}

export function renderCase(root, item, state) {
  const links = item.modules.map((id) => {
    const mod = moduleById(id);
    return `<a href="#/module/${id}">${id} ${esc(mod ? mod.title : "")}</a>`;
  }).join(" · ");
  root.innerHTML = `
    <div class="wrap">
      <p class="kicker"><a href="#/cases">Case studies</a> · ${esc(item.difficulty)}</p>
      <h1>${esc(item.title)}</h1>
      <p class="lede">${esc(item.summary)}</p>
      <p class="note">Pairs with ${links}</p>
      <div class="callout"><p>${esc(caveat)}</p></div>
      <section class="prose"><h2>Customer context</h2>${item.context.map((p) => `<p>${esc(p)}</p>`).join("")}
        <h3>Stakeholders</h3>${table(["Role", "Cares about", "Power"], item.stakeholders)}
      </section>
      <section class="prose"><h2>Discovery questions</h2><p>Ask these in the first week. A red-flag answer changes the design or the scope.</p>
        ${table(["Group", "Question", "Red flag"], item.discovery)}
      </section>
      <section class="prose"><h2>Reference architecture</h2>${renderDiagram(item.diagram)}
        ${item.notes.map((p) => `<p>${esc(p)}</p>`).join("")}
        <h3>Decisions</h3>${table(["Decision", "Options", "Trade-off", "Recommendation"], item.decisions)}
      </section>
      <section class="prose"><h2>Build plan</h2>${phases(item.build)}</section>
      <section class="prose"><h2>Eval plan</h2><p>${esc(item.evalIntro)}</p>
        ${table(["Metric", "How it is measured", "Example threshold"], item.metrics)}
        <h3>Adversarial tests</h3><ul>${item.adversarial.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>
        <p><strong>Release gate.</strong> ${esc(item.evalGate)}</p>
      </section>
      <section class="prose"><h2>Security review</h2><p>Answers an authorizing official should be able to hear. Where a product's authorization matters, verify the current status before you rely on it.</p>
        ${table(["Question", "Answer"], item.security)}
      </section>
      <section class="prose"><h2>Risks</h2>${table(["Risk", "Likelihood", "Impact", "Mitigation"], item.risks)}</section>
      <section class="prose"><h2>Exec readout</h2>
        <div class="callout"><p><strong>BLUF.</strong> ${esc(item.readout.bluf)}</p></div>
        <p><strong>Ask.</strong> ${esc(item.readout.ask)}</p>
        <ul>${item.readout.tradeoffs.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
        <p><strong>Timeline.</strong> ${esc(item.readout.timeline)}</p>
        <p><strong>Cost method.</strong> ${esc(item.readout.cost)}</p>
      </section>
      <section class="prose"><h2>What a strong FDE does</h2><ul>${item.senior.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></section>
      <section><h2>Check yourself</h2><p class="note">Immediate feedback, stored in this browser. Each explanation links to the modules that go deeper.</p><div class="quiz" id="case-quiz"></div></section>
    </div>`;
  const quiz = root.querySelector("#case-quiz");
  const answers = (state.quizzes && state.quizzes[`case-${item.id}`]) || {};
  item.quiz.forEach((q, qi) => {
    const field = document.createElement("fieldset");
    const chosen = answers[qi];
    field.innerHTML = `<legend>${qi + 1}. ${esc(q.q)}</legend>${q.choices.map((c, ci) => `
      <label class="choice"><input type="radio" name="cq${qi}" value="${ci}" ${Number(chosen) === ci ? "checked" : ""}> <span>${esc(c)}</span></label>`).join("")}<div class="feedback" aria-live="polite"></div>`;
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
      const related = q.modules.map((id) => {
        const mod = moduleById(id);
        return `<a href="#/module/${id}">Module ${id}${mod ? `: ${esc(mod.title)}` : ""}</a>`;
      }).join(" · ");
      box.className = `feedback ${ok ? "ok" : "no"}`;
      box.innerHTML = `${ok ? "Right." : "Not this one."} ${esc(q.why)} Related: ${related}`;
    };
    field.addEventListener("change", (event) => {
      if (event.target.name !== `cq${qi}`) return;
      recordQuiz(state, `case-${item.id}`, qi, Number(event.target.value));
      paint();
    });
    quiz.appendChild(field);
    paint();
  });
}

export function caseById(id) {
  return cases.find((item) => item.id === id);
}
