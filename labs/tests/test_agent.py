import unittest

from agent.loop import run


class AgentTests(unittest.TestCase):
    def test_mock_opens_a_ticket_and_does_not_reset(self):
        result = run("Please reset access for jlee@harborline.example", provider="mock")
        tools = [step.get("tool") for step in result["trace"]]
        self.assertIn("get_policy", tools)
        self.assertIn("create_ticket", tools)
        self.assertIn("RST-1044", result["text"])
        self.assertIn("did not change", result["text"].lower())
        self.assertNotIn("password has been reset", result["text"].lower())

    def test_step_cap_stops(self):
        result = run("Please reset access for jlee", max_steps=1, provider="mock")
        self.assertTrue(result.get("stopped"))
        self.assertEqual(result["steps"], 1)

    def test_unknown_tool_arguments_do_not_crash_the_loop(self):
        from agent.loop import _invoke

        payload = _invoke("get_policy", {"topic": "nope"})
        self.assertFalse(payload["found"])
        self.assertIn("access-reset", payload["error"])
