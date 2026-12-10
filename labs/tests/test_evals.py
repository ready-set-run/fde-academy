import unittest

from evals.harness import diff_runs, grounded_system, run_suite, summarize, ungrounded_system


class EvalTests(unittest.TestCase):
    def test_grounded_beats_ungrounded_and_diff_shows_fixes(self):
        bad = run_suite(ungrounded_system)
        good = run_suite(grounded_system)
        self.assertGreater(summarize(good)["passed"], summarize(bad)["passed"])
        self.assertEqual(summarize(good)["passed"], summarize(good)["total"])
        changes = diff_runs(bad, good)
        self.assertTrue(any(change["kind"] == "fixed" for change in changes))

    def test_regression_when_the_better_run_is_second_to_worse(self):
        good = run_suite(grounded_system)
        bad = run_suite(ungrounded_system)
        changes = diff_runs(good, bad)
        self.assertTrue(any(change["kind"] == "regression" for change in changes))
