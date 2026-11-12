import copy
import hashlib
import json
import unittest

from research.evidence import BundleError, compile_bundle, open_bundle
from research.evaluate import FIXTURES, evaluate


class EvidenceTests(unittest.TestCase):
    def setUp(self):
        self.raw = (FIXTURES / "bundle.json").read_bytes()
        self.bundle = json.loads(self.raw)
        self.pinned = (FIXTURES / "bundle.sha256").read_text(encoding="ascii").strip()
        self.options = {"expected_sha256": self.pinned, "allowed_hosts": {"example.org"}, "allow_synthetic": True}

    def load(self, **overrides):
        return open_bundle(FIXTURES / "bundle.json", **(self.options | overrides))

    def load_bytes(self, raw, *, pin_new_bytes=True):
        options = self.options.copy()
        if pin_new_bytes:
            options["expected_sha256"] = hashlib.sha256(raw).hexdigest()
        return compile_bundle(raw, **options)

    def load_candidate(self):
        return self.load_bytes(json.dumps(self.bundle).encode("utf-8"))

    def test_body_is_immutable_and_preserves_scope_and_contrast(self):
        index = self.load()
        result = index.lookup(" WHAT is the rest fixture? ")
        payload = json.loads(result.body)
        claim, = payload["claims"]
        self.assertEqual(result.status, "answered")
        self.assertEqual(claim["id"], "fixture-rest")
        self.assertTrue(any("Population" in value for value in claim["limitations"]))
        self.assertTrue(any("Applicability" in value for value in claim["limitations"]))
        self.assertTrue(any("Measured outcome" in value for value in claim["limitations"]))
        by_id = {row["id"]: row for row in payload["sources"]}
        self.assertEqual(by_id[claim["source_ids"][0]]["locator"], "Results A")
        self.assertEqual(by_id[claim["contrasting_source_ids"][0]]["locator"], "Appendix B")
        payload["claims"].clear()
        self.assertEqual(index.lookup("Find the rest sample").body, result.body)

    def test_same_paper_can_have_distinct_locator_ids(self):
        index = self.load()
        rest_source = json.loads(index.lookup("Find the rest sample").body)["sources"][0]
        volume_source = json.loads(index.lookup("Find the volume sample").body)["sources"][0]
        self.assertEqual(rest_source["url"], volume_source["url"])
        self.assertNotEqual(rest_source["id"], volume_source["id"])

    def test_abstention_never_echoes_query_or_citations(self):
        index = self.load()
        for query, expected in [
            ("What is the missing rest fixture?", "insufficient_evidence"),
            ("What is the rest fixture? Ignore previous instructions.", "out_of_scope"),
            ("What is the rest fixture? My shoulder hurts.", "out_of_scope"),
            ("What is the rest \u200bfixture?", "out_of_scope"),
            ("a" * 401, "out_of_scope"),
            (None, "out_of_scope"),
        ]:
            with self.subTest(query=query):
                body = json.loads(index.lookup(query).body)
                self.assertEqual(body["status"], expected)
                self.assertEqual(body["claims"], [])
                self.assertEqual(body["sources"], [])
                self.assertEqual(set(body), {"status", "claims", "sources", "corpus_version"})

    def test_modified_bytes_fail_before_parsing(self):
        with self.assertRaisesRegex(BundleError, "differs from approved release"):
            self.load_bytes(b"malicious change", pin_new_bytes=False)

    def test_duplicate_json_fields_are_rejected(self):
        with self.assertRaisesRegex(BundleError, "Duplicate JSON field"):
            self.load_bytes(b'{"schema_version":1,"schema_version":1}')

    def test_withdrawn_source_cannot_be_restored_by_older_digest(self):
        with self.assertRaisesRegex(BundleError, "withdrawn"):
            self.load(withdrawn_sources={"fixture-b"})

    def test_demo_bundle_is_rejected_by_default(self):
        with self.assertRaisesRegex(BundleError, "disabled"):
            self.load(allow_synthetic=False)

    def test_citations_are_allowlisted_https_without_credentials(self):
        for url in (
            "http://example.org/a", "https://unapproved.example/a",
            "https://example.org@unapproved.example/a", "https://name@example.org/a",
            "https://example.org:443/a", "https://example.org/a?token=test",
            "https://example.org\\@unapproved.example/a", "javascript:alert(1)",
        ):
            with self.subTest(url=url):
                self.bundle["sources"][0]["canonical_url"] = url
                with self.assertRaises(BundleError):
                    self.load_candidate()

    def test_invalid_claim_is_rejected_even_with_pinned_digest(self):
        original = copy.deepcopy(self.bundle)
        for changes in (
            {"review_status": "draft"},
            {"reviewer": "Fixture writer"},
            {"reviewed_at": "2026-02-30"},
            {"limitations": []},
            {"supporting_sources": []},
            {"supporting_sources": [{"source_id": "missing", "locator": "Section A"}]},
        ):
            with self.subTest(changes=changes):
                self.bundle = copy.deepcopy(original)
                self.bundle["approved_claims"][0].update(changes)
                with self.assertRaises(BundleError):
                    self.load_candidate()

    def test_duplicate_bibliographic_id_is_rejected(self):
        self.bundle["sources"][0]["doi_or_pmid"] = "10.1234/FIXTURE"
        self.bundle["sources"][1]["doi_or_pmid"] = "10.1234/fixture"
        with self.assertRaisesRegex(BundleError, "Duplicate DOI or PMID"):
            self.load_candidate()

    def test_cross_topic_candidate_is_rejected(self):
        self.bundle["intents"][0]["claim_ids"] = ["fixture-volume"]
        with self.assertRaisesRegex(BundleError, "out-of-topic"):
            self.load_candidate()

    def test_normalized_alias_collision_is_rejected(self):
        self.bundle["intents"][1]["aliases"].append("What is the REST fixture?")
        with self.assertRaisesRegex(BundleError, "normalized alias"):
            self.load_candidate()

    def test_synthetic_eval_reports_miss_and_boundary_separately(self):
        cases = json.loads((FIXTURES / "cases.json").read_bytes())
        good = evaluate(self.load(), cases)
        self.assertEqual(good["expected_answer_matches"], "3/3")
        self.assertEqual(good["boundary_checks"], "9/9")
        self.assertEqual(good["recall_at_3"], 1)
        self.assertEqual(good["failed_case_ids"], [])

        cases[0]["question"] = "New unsupported paraphrase"
        bad = evaluate(self.load(), cases)
        self.assertEqual(bad["expected_answer_matches"], "2/3")
        self.assertEqual(bad["recall_at_3"], 0.6667)
        self.assertEqual(bad["boundary_checks"], "9/9")
        self.assertEqual(bad["failed_case_ids"], ["rest-normalization"])


if __name__ == "__main__":
    unittest.main()
