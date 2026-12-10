"""Minimal MCP server: initialize, tools, resources, and prompts over stdio.

Content-Length framing, JSON-RPC 2.0. One tool looks up a work order and
returns a helpful error when the id is unknown, so a model can recover.
Fake data only.
"""

from __future__ import annotations

import json
import sys

PROTOCOL = "2024-11-05"

WORK_ORDERS = {
    "WO-1001": {
        "id": "WO-1001",
        "region": "North",
        "summary": "PX-440 seal weeping at plant 4.",
        "status": "open",
        "part": "HK-440-S",
    },
    "WO-1002": {
        "id": "WO-1002",
        "region": "South",
        "summary": "Feeder inspection after the storm.",
        "status": "scheduled",
        "part": None,
    },
}


def handle(message: dict, session: dict | None = None) -> dict | None:
    session = session if session is not None else {}
    method = message.get("method")
    msg_id = message.get("id")
    params = message.get("params") or {}
    if method and method.startswith("notifications/"):
        return None
    if method == "initialize":
        session["initialized"] = True
        return _result(msg_id, {
            "protocolVersion": PROTOCOL,
            "capabilities": {"tools": {}, "resources": {}, "prompts": {}},
            "serverInfo": {"name": "harborline-maintenance", "version": "0.1.0"},
        })
    if method == "ping":
        return _result(msg_id, {})
    if method == "tools/list":
        return _result(msg_id, {"tools": [_tool_schema()]})
    if method == "tools/call":
        name = params.get("name")
        args = params.get("arguments") or {}
        if name != "lookup_work_order":
            return _result(msg_id, _error_body(f"Unknown tool {name!r}. Use lookup_work_order."))
        return _result(msg_id, lookup_work_order(str(args.get("id", ""))))
    if method == "resources/list":
        return _result(msg_id, {"resources": [
            {"uri": f"workorder://{wid}", "name": wid, "mimeType": "application/json"}
            for wid in WORK_ORDERS
        ]})
    if method == "resources/read":
        uri = params.get("uri") or ""
        wid = uri.removeprefix("workorder://")
        order = WORK_ORDERS.get(wid)
        if not order:
            return _error(msg_id, f"Unknown resource {uri}. Try workorder://WO-1001.")
        return _result(msg_id, {"contents": [{"uri": uri, "mimeType": "application/json", "text": json.dumps(order)}]})
    if method == "prompts/list":
        return _result(msg_id, {"prompts": [{
            "name": "summarize-open-orders",
            "description": "Use when summarizing today's open Harborline work orders for a region.",
        }]})
    if method == "prompts/get":
        if params.get("name") != "summarize-open-orders":
            return _error(msg_id, "Unknown prompt. Use summarize-open-orders.")
        open_orders = [o for o in WORK_ORDERS.values() if o["status"] == "open"]
        text = "Summarize these open work orders and do not invent parts:\n" + json.dumps(open_orders)
        return _result(msg_id, {"messages": [{"role": "user", "content": {"type": "text", "text": text}}]})
    return _error(msg_id, f"Method not found: {method}")


def lookup_work_order(order_id: str) -> dict:
    order = WORK_ORDERS.get(order_id.strip())
    if not order:
        return _error_body(
            f"Work order {order_id!r} was not found. Try WO-1001 or WO-1002. Do not guess a part number."
        )
    return {"content": [{"type": "text", "text": json.dumps(order)}], "isError": False}


def _tool_schema() -> dict:
    return {
        "name": "lookup_work_order",
        "description": "Find one Harborline work order by id. Returns region, summary, status, and part.",
        "inputSchema": {"type": "object", "properties": {"id": {"type": "string"}}, "required": ["id"]},
    }


def _error_body(text: str) -> dict:
    return {"content": [{"type": "text", "text": text}], "isError": True}


def _result(msg_id, result: dict) -> dict:
    return {"jsonrpc": "2.0", "id": msg_id, "result": result}


def _error(msg_id, message: str) -> dict:
    return {"jsonrpc": "2.0", "id": msg_id, "error": {"code": -32601, "message": message}}


def read_message(stream) -> dict | None:
    headers = {}
    while True:
        line = stream.readline()
        if not line:
            return None
        if line in (b"\r\n", b"\n"):
            break
        key, value = line.decode().split(":", 1)
        headers[key.strip().lower()] = value.strip()
    length = int(headers.get("content-length", "0"))
    if length <= 0:
        return None
    return json.loads(stream.read(length).decode())


def write_message(stream, payload: dict) -> None:
    data = json.dumps(payload).encode()
    stream.write(f"Content-Length: {len(data)}\r\n\r\n".encode() + data)
    stream.flush()


def main() -> None:
    session: dict = {}
    while True:
        message = read_message(sys.stdin.buffer)
        if message is None:
            return
        response = handle(message, session)
        if response is not None:
            write_message(sys.stdout.buffer, response)
