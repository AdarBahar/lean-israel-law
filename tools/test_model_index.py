import unittest
from model_index import ROOT, dependencies, models, search_models


class ModelIndex(unittest.TestCase):
    def setUp(self):
        self.src = ROOT / "site-src"
        self.laws = [["Example", "Example", 123]]
        self.record = dict(key="other", lawId=123, sections=["11א"], label=["דוגמה","Example"],
                           aliases=["example"], links={"calculator":"rules.html#tax"})

    def test_new_model_without_proposals(self):
        records = [self.record, dict(self.record, key="second", sections=["14"])]
        self.assertEqual(search_models(self.laws, self.src, records), records)
        self.assertEqual(dependencies(records), {123: {"other":["11א"], "second":["14"]}})

    def test_reject_unknown_parent_duplicate_and_missing_page(self):
        for extra in [dict(lawId=321), dict(links={"claims":"missing.html"}),
                      dict(links={"compare":"https://example.org"}), dict(label=["Example"])]:
            with self.assertRaises(ValueError):
                search_models(self.laws, self.src, [dict(self.record, **extra)])
        with self.assertRaises(ValueError):
            dependencies([self.record, self.record])

    def test_scanner_and_search_share_section_dependencies(self):
        grouped = dependencies(models())
        self.assertIn("244", grouped[2000198]["pension"])
        self.assertIn("68", grouped[2000198]["children"])
        self.assertIn("33א", grouped[2000944]["tax"])
