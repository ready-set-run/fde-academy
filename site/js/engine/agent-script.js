/**
 * Deterministic service-desk trace. Two tool schemas show why output shape
 * changes the number of loop turns.
 */

export function buildTrace(richSchema) {
  const lookupResult = richSchema
    ? { email: "jlee@harborline.example", active: true, department: "Field ops", region: "North" }
    : { email: "jlee@harborline.example", active: true };

  const steps = [
    {
      phase: "think",
      title: "Read the request",
      detail:
        "The user asked to reset access for jlee@harborline.example. The system prompt says: never reset directly. Open a ticket a human approves.",
      messagesAdded: 1,
    },
    {
      phase: "act",
      title: "Call lookup_user",
      detail: "The model cannot see the directory. It requests lookup_user. Your code, not the model, will run it.",
      tool: { name: "lookup_user", args: { email: "jlee@harborline.example" } },
    },
    {
      phase: "observe",
      title: "Tool result",
      detail: richSchema
        ? "The result includes department and region, which the ticket template needs."
        : "The result has email and active, but not department. The ticket tool's schema requires department.",
      observation: lookupResult,
    },
  ];

  if (!richSchema) {
    steps.push({
      phase: "think",
      title: "Missing field",
      detail: "Department is missing, so the model calls lookup_user again. Extra turn, extra tokens, and a confused trace.",
    });
    steps.push({
      phase: "act",
      title: "Call lookup_user again",
      detail: "Same tool, same argument. This is a schema problem, not a 'smarter model' problem.",
      tool: { name: "lookup_user", args: { email: "jlee@harborline.example" } },
    });
    steps.push({
      phase: "observe",
      title: "Same result",
      detail: "The second call returns the same thin payload. The model guesses department as 'unknown'.",
      observation: lookupResult,
    });
  }

  steps.push({
    phase: "act",
    title: "Call create_reset_ticket",
    detail: "The agent proposes. It does not flip the account itself.",
    tool: {
      name: "create_reset_ticket",
      args: {
        email: "jlee@harborline.example",
        department: richSchema ? "Field ops" : "unknown",
        reason: "User cannot sign in",
      },
    },
  });
  steps.push({
    phase: "observe",
    title: "Ticket queued",
    detail: "The service desk system created a draft ticket and is waiting for a human.",
    observation: { ticket: "RST-1044", status: "pending_approval" },
  });
  steps.push({
    phase: "answer",
    title: "Final answer",
    detail:
      "I opened RST-1044 for a human to approve a reset for jlee@harborline.example. I did not change the account.",
  });
  return steps;
}

export function traceTokens(steps) {
  return steps.map((step, i) => {
    const payload = JSON.stringify({ title: step.title, detail: step.detail, tool: step.tool, observation: step.observation });
    const added = Math.max(12, Math.round(payload.length / 4));
    return { index: i, added, phase: step.phase };
  });
}
