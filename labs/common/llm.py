"""Model client with a default mock and optional live providers.

Set FDE_LLM_PROVIDER=mock (default), anthropic, or openai.
Keys are read from ANTHROPIC_API_KEY or OPENAI_API_KEY. Never pass a key on the command line.
"""

from __future__ import annotations

import json
import os
import urllib.request
from dataclasses import dataclass, field


@dataclass
class ToolCall:
    id: str
    name: str
    arguments: dict


@dataclass
class Completion:
    text: str | None = None
    tool_calls: list[ToolCall] = field(default_factory=list)


def complete(system: str, messages: list[dict], tools: list[dict], provider: str | None = None) -> Completion:
    provider = provider or os.environ.get("FDE_LLM_PROVIDER", "mock")
    if provider == "mock":
        return mock_complete(system, messages, tools)
    if provider == "anthropic":
        return anthropic_complete(system, messages, tools)
    if provider == "openai":
        return openai_complete(system, messages, tools)
    raise SystemExit(f"Unknown FDE_LLM_PROVIDER={provider!r}. Use mock, anthropic, or openai.")


def mock_complete(system: str, messages: list[dict], tools: list[dict]) -> Completion:
    """Deterministic policy: call unused tools whose names appear to be needed, else answer from tool results."""
    called = _called_tools(messages)
    names = [t["name"] for t in tools]
    user = _last_user(messages).lower()
    if "get_policy" in names and "get_policy" not in called and any(w in user for w in ("policy", "reset", "access")):
        return Completion(tool_calls=[ToolCall("call_policy", "get_policy", {"topic": "access-reset"})])
    if "create_ticket" in names and "create_ticket" not in called and "get_policy" in called:
        return Completion(tool_calls=[ToolCall("call_ticket", "create_ticket", {"summary": "Access reset request", "priority": "normal"})])
    if "lookup_doc" in names and "lookup_doc" not in called:
        return Completion(tool_calls=[ToolCall("call_doc", "lookup_doc", {"query": _last_user(messages)})])
    ticket = _tool_payload(messages, "create_ticket")
    policy = _tool_payload(messages, "get_policy")
    doc = _tool_payload(messages, "lookup_doc")
    if ticket:
        tid = ticket.get("ticket_id", "unknown")
        return Completion(text=f"Opened {tid} for a human to approve. I did not change the account. Policy says: {policy.get('rule', 'a person approves resets')}.")
    if doc:
        if doc.get("found"):
            return Completion(text=f"{doc.get('text')} Citation: {doc.get('citation')}.")
        return Completion(text="Not found in the provided sources.")
    if policy:
        return Completion(text=policy.get("rule", "No rule text."))
    return Completion(text="Not found in the provided sources.")


def _called_tools(messages: list[dict]) -> set[str]:
    names = set()
    for msg in messages:
        if msg.get("role") == "assistant":
            for call in msg.get("tool_calls") or []:
                names.add(call["name"])
    return names


def _tool_payload(messages: list[dict], name: str) -> dict | None:
    for msg in messages:
        if msg.get("role") == "tool" and msg.get("name") == name:
            try:
                return json.loads(msg.get("content") or "{}")
            except json.JSONDecodeError:
                return {"raw": msg.get("content")}
    return None


def _last_user(messages: list[dict]) -> str:
    for msg in reversed(messages):
        if msg.get("role") == "user":
            return str(msg.get("content") or "")
    return ""


def anthropic_complete(system: str, messages: list[dict], tools: list[dict]) -> Completion:
    key = os.environ.get("ANTHROPIC_API_KEY")
    if not key:
        raise SystemExit("ANTHROPIC_API_KEY is not set. Use FDE_LLM_PROVIDER=mock to run offline.")
    model = os.environ.get("FDE_LLM_MODEL", "claude-sonnet-4-5")
    payload = {
        "model": model,
        "max_tokens": 800,
        "system": system,
        "messages": _anthropic_messages(messages),
        "tools": [
            {"name": t["name"], "description": t["description"], "input_schema": t["parameters"]}
            for t in tools
        ],
    }
    data = _post(
        "https://api.anthropic.com/v1/messages",
        payload,
        {"x-api-key": key, "anthropic-version": "2023-06-01"},
    )
    text_parts = []
    calls = []
    for i, block in enumerate(data.get("content") or []):
        if block.get("type") == "text":
            text_parts.append(block.get("text") or "")
        elif block.get("type") == "tool_use":
            calls.append(ToolCall(block.get("id") or f"tool_{i}", block["name"], block.get("input") or {}))
    return Completion(text="\n".join(text_parts) or None, tool_calls=calls)


def openai_complete(system: str, messages: list[dict], tools: list[dict]) -> Completion:
    key = os.environ.get("OPENAI_API_KEY")
    if not key:
        raise SystemExit("OPENAI_API_KEY is not set. Use FDE_LLM_PROVIDER=mock to run offline.")
    model = os.environ.get("FDE_LLM_MODEL", "gpt-4o-mini")
    base = os.environ.get("OPENAI_BASE_URL", "https://api.openai.com/v1").rstrip("/")
    payload = {
        "model": model,
        "messages": [{"role": "system", "content": system}, *_openai_messages(messages)],
        "tools": [
            {"type": "function", "function": {"name": t["name"], "description": t["description"], "parameters": t["parameters"]}}
            for t in tools
        ],
    }
    data = _post(f"{base}/chat/completions", payload, {"authorization": f"Bearer {key}"})
    message = (data.get("choices") or [{}])[0].get("message") or {}
    calls = []
    for i, call in enumerate(message.get("tool_calls") or []):
        fn = call.get("function") or {}
        try:
            args = json.loads(fn.get("arguments") or "{}")
        except json.JSONDecodeError:
            args = {}
        calls.append(ToolCall(call.get("id") or f"tool_{i}", fn.get("name") or "", args))
    return Completion(text=message.get("content"), tool_calls=calls)


def _anthropic_messages(messages: list[dict]) -> list[dict]:
    out = []
    for msg in messages:
        if msg["role"] == "user":
            out.append({"role": "user", "content": msg["content"]})
        elif msg["role"] == "assistant":
            blocks = []
            if msg.get("content"):
                blocks.append({"type": "text", "text": msg["content"]})
            for call in msg.get("tool_calls") or []:
                blocks.append({"type": "tool_use", "id": call["id"], "name": call["name"], "input": call["arguments"]})
            if blocks:
                out.append({"role": "assistant", "content": blocks})
        elif msg["role"] == "tool":
            out.append({"role": "user", "content": [{"type": "tool_result", "tool_use_id": msg["tool_call_id"], "content": msg["content"]}]})
    return out


def _openai_messages(messages: list[dict]) -> list[dict]:
    out = []
    for msg in messages:
        if msg["role"] == "tool":
            out.append({"role": "tool", "tool_call_id": msg["tool_call_id"], "content": msg["content"]})
        elif msg["role"] == "assistant" and msg.get("tool_calls"):
            out.append({
                "role": "assistant",
                "content": msg.get("content") or "",
                "tool_calls": [
                    {"id": c["id"], "type": "function", "function": {"name": c["name"], "arguments": json.dumps(c["arguments"])}}
                    for c in msg["tool_calls"]
                ],
            })
        else:
            out.append({"role": msg["role"], "content": msg.get("content") or ""})
    return out


def _post(url: str, payload: dict, headers: dict) -> dict:
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode(),
        headers={"content-type": "application/json", **headers},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=60) as res:
        return json.loads(res.read().decode())
