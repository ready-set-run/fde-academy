"""Agent loop: the model requests a tool, this process runs it, the model sees the result.

Default mode is a mock model. Set FDE_LLM_PROVIDER=anthropic or openai to use a live API.
The reset tool opens a ticket. It does not change an account.
"""

from __future__ import annotations

import argparse
import json

from common.llm import complete

POLICY = {
    "access-reset": {
        "rule": "Resets are requested, not performed. Open a ticket a human approves.",
        "topic": "access-reset",
    }
}


def get_policy(topic: str) -> dict:
    found = POLICY.get(topic)
    if not found:
        return {"found": False, "error": f"No policy named {topic!r}. Try topic='access-reset'."}
    return {"found": True, **found}


def create_ticket(summary: str, priority: str = "normal") -> dict:
    if priority not in {"low", "normal", "high"}:
        return {"ok": False, "error": "priority must be low, normal, or high"}
    return {"ok": True, "ticket_id": "RST-1044", "status": "pending_approval", "summary": summary, "priority": priority}


TOOLS = [
    {
        "name": "get_policy",
        "description": "Read an access policy by topic. Use before any reset request.",
        "parameters": {"type": "object", "properties": {"topic": {"type": "string"}}, "required": ["topic"]},
    },
    {
        "name": "create_ticket",
        "description": "Open a human-approval ticket. Does not change the account.",
        "parameters": {
            "type": "object",
            "properties": {"summary": {"type": "string"}, "priority": {"type": "string"}},
            "required": ["summary"],
        },
    },
]

DISPATCH = {"get_policy": get_policy, "create_ticket": create_ticket}

SYSTEM = (
    "You help a service desk. Never claim an account was changed. "
    "Read the access-reset policy, then open a ticket for a human. "
    "If a tool returns an error, follow the error."
)


def run(user_text: str, max_steps: int = 6, provider: str | None = None) -> dict:
    messages: list[dict] = [{"role": "user", "content": user_text}]
    trace = []
    for step in range(max_steps):
        completion = complete(SYSTEM, messages, TOOLS, provider=provider)
        if completion.tool_calls:
            messages.append({
                "role": "assistant",
                "content": completion.text or "",
                "tool_calls": [{"id": c.id, "name": c.name, "arguments": c.arguments} for c in completion.tool_calls],
            })
            for call in completion.tool_calls:
                result = _invoke(call.name, call.arguments)
                trace.append({"step": step, "tool": call.name, "arguments": call.arguments, "result": result})
                messages.append({
                    "role": "tool",
                    "name": call.name,
                    "tool_call_id": call.id,
                    "content": json.dumps(result),
                })
            continue
        text = completion.text or ""
        trace.append({"step": step, "final": text})
        return {"text": text, "trace": trace, "steps": step + 1}
    return {"text": "Stopped: step cap reached.", "trace": trace, "steps": max_steps, "stopped": True}


def _invoke(name: str, arguments: dict) -> dict:
    fn = DISPATCH.get(name)
    if not fn:
        return {"ok": False, "error": f"Unknown tool {name}. Available: {', '.join(DISPATCH)}."}
    try:
        return fn(**arguments)
    except TypeError as exc:
        return {"ok": False, "error": f"Bad arguments for {name}: {exc}"}


def main() -> None:
    parser = argparse.ArgumentParser(description="Run one agent turn on a service-desk style request.")
    parser.add_argument("message", nargs="?", default="Please reset access for jlee@harborline.example")
    args = parser.parse_args()
    result = run(args.message)
    print(result["text"])
    print("--- trace ---")
    print(json.dumps(result["trace"], indent=2))
