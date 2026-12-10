import json
import tempfile
import unittest
from pathlib import Path

from customer_deployment.pipeline import DiscoveryError, build, parse_notes


ROOT = Path(__file__).resolve().parents[1] / "customer_deployment"


class DeploymentTests(unittest.TestCase):
    def test_pack_includes_baseline_champion_and_computed_eval(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp)
            result = build(ROOT / "discovery_notes.md", ROOT / "docs", out)
            architecture = (out / "architecture.md").read_text(encoding="utf-8")
            handoff = (out / "handoff.md").read_text(encoding="utf-8")
            report = json.loads((out / "eval_report.json").read_text(encoding="utf-8"))
            self.assertIn("## Baseline", architecture)
            self.assertIn("## Decisions", architecture)
            self.assertIn("## Risks", architecture)
            self.assertIn("6 minutes", architecture)
            self.assertIn("Priya Shah", handoff)
            self.assertIn("## How to run", handoff)
            self.assertIn("## Known failures", handoff)
            self.assertEqual(report["passed"], report["total"])
            self.assertEqual(result["report"]["passed"], 3)
            self.assertIn("18:00", report["cases"][0]["text"])

    def test_missing_baseline_stops_the_plan(self):
        notes = "# Notes\n\n## Job to be done\nDraft replies.\n"
        with self.assertRaises(DiscoveryError):
            parse_notes(notes)
