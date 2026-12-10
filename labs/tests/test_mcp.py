import json
import subprocess
import sys
import unittest

from mcp_server.server import handle, lookup_work_order


def frame(payload: dict) -> bytes:
    data = json.dumps(payload).encode()
    return f"Content-Length: {len(data)}\r\n\r\n".encode() + data


class McpTests(unittest.TestCase):
    def test_initialize_and_unknown_work_order(self):
        session = {}
        init = handle({"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {}}, session)
        self.assertEqual(init["result"]["serverInfo"]["name"], "harborline-maintenance")
        self.assertTrue(session["initialized"])
        missing = lookup_work_order("WO-404")
        self.assertTrue(missing["isError"])
        self.assertIn("WO-1001", missing["content"][0]["text"])
        found = lookup_work_order("WO-1001")
        self.assertFalse(found["isError"])
        self.assertIn("HK-440-S", found["content"][0]["text"])

    def test_resources_and_prompts(self):
        listed = handle({"jsonrpc": "2.0", "id": 2, "method": "resources/list"})
        uris = [item["uri"] for item in listed["result"]["resources"]]
        self.assertIn("workorder://WO-1001", uris)
        prompt = handle({"jsonrpc": "2.0", "id": 3, "method": "prompts/get", "params": {"name": "summarize-open-orders"}})
        text = prompt["result"]["messages"][0]["content"]["text"]
        self.assertIn("WO-1001", text)
        self.assertNotIn("WO-1002", text)

    def test_notification_has_no_response(self):
        self.assertIsNone(handle({"jsonrpc": "2.0", "method": "notifications/initialized"}))

    def test_stdio_round_trip(self):
        proc = subprocess.run(
            [sys.executable, "-m", "mcp_server"],
            input=frame({"jsonrpc": "2.0", "id": 7, "method": "tools/list"}),
            capture_output=True,
            check=False,
        )
        self.assertEqual(proc.returncode, 0, proc.stderr.decode())
        raw = proc.stdout
        header, body = raw.split(b"\r\n\r\n", 1)
        length = int(header.decode().split(":")[1].strip())
        payload = json.loads(body[:length].decode())
        names = [tool["name"] for tool in payload["result"]["tools"]]
        self.assertEqual(names, ["lookup_work_order"])
