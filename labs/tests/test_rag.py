import unittest

from rag.pipeline import answer, load_chunks
from common.retrieve import retrieve


class RagTests(unittest.TestCase):
    def test_part_number_and_torque_are_retrieved(self):
        torque = answer("What is the torque spec for the PX-440 seal?")
        self.assertTrue(torque["found"])
        self.assertIn("18", torque["text"])
        self.assertIn("PX-440", torque["citation"])
        part = answer("Which part number is the PX-440 seal kit?")
        self.assertIn("HK-440-S", part["text"])

    def test_international_refund_not_domestic(self):
        result = answer("What is the refund window for international orders?")
        self.assertIn("14 days", result["text"])
        self.assertNotIn("30 days", result["text"])

    def test_unknown_question_abstains(self):
        result = answer("What is the employee hoodie discount?")
        self.assertFalse(result["found"])
        self.assertIn("Not found", result["text"])

    def test_keyword_heavy_query_hits_the_safety_card(self):
        chunks = load_chunks()
        hits = retrieve(chunks, "downed wire emergency desk", k=2, alpha=0.1)
        self.assertTrue(hits)
        self.assertIn("emergency desk", hits[0][0].text)
