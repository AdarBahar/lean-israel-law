"""Regression cases for the source reports and the independent proof cache."""
import tempfile
import unittest
from pathlib import Path

from amendments import gazette_entries, matching_record
from discover import missing_terms, scan
from proof_inputs import fingerprint
from refs import Index


class SourceReports(unittest.TestCase):
    def setUp(self):
        self.index = Index([{"page": "מקור:חוק העונשין",
                             "title": 'חוק העונשין, התשל"ז-1977'}], {})

    def test_definitions_and_uses(self):
        text = '''@ 1. הגדרות
:- "מיטלטלין" או "טובין" - נכסים;
:- ”ילד” – מי שטרם מלאו לו 18;
: חוק אחר (להלן – "החוק").
@ 2. בדיקה
: "טובין" או "ילד" או "החוק" או "כינוי".
: "טובין" או "ילד" או "החוק" או "כינוי".
: לפי הגדרת "מוסד".
: "פעם אחת".'''
        definitions, uses, _, _ = scan(text, self.index)
        self.assertEqual(definitions, {"מיטלטלין", "טובין", "ילד", "החוק"})
        self.assertEqual(list(missing_terms(uses, definitions)),
                         [("2", "כינוי", 2, 6), ("2", "מוסד", 1, 8)])
        self.assertEqual(list(missing_terms(uses, definitions | {"כינוי", "מוסד"})), [])

    def test_unlinked_citation_preserves_source_lines_and_full_labels(self):
        text = '''<!-- hide
: סעיף 77 לחוק העונשין. -->
@ 64א7ג. תחולה (תיקון: תשפ"ו)
: [[סעיף 7 לחוק העונשין]] וראו בסעיף 12(א) לחוק העונשין.
: בסעיף 2 לחוק העונשין, התשס"א-2001.
: בסעיף 2 לחוק העונשין החדש.
: ((סעיף 18 לחוק העונשין.))'''
        _, _, citations, history = scan(text, self.index)
        self.assertEqual(citations, [("64א7ג", 0, "12", 4)])
        self.assertEqual(history, [("64א7ג", 'תשפ"ו', 3)])


class AmendmentHistory(unittest.TestCase):
    def test_page_collision_and_repeated_marker(self):
        source = """<מקור> ((ק"ת תשע"א, 16|נוסח|6927)), ((942|תיקון|6998)), ((1172|תיקון מס' 2|7016))."""
        self.assertEqual(gazette_entries(source), {'תשע"א': ("6998", "942"), 'תשע"א-2': ("7016", "1172")})
        self.assertEqual(gazette_entries(source + "\n" + source), {})
        record = {"PageNumber": "942", "Name": "תקנות א (תיקון)", "PublicationSeriesDesc": "קובץ תקנות"}
        other = dict(record, Name="תקנות ב (תיקון)")
        self.assertEqual(matching_record([record, other], "תקנות א", "942"), record)
        self.assertIsNone(matching_record([record, record], "תקנות א", "942"))


class ProofInputs(unittest.TestCase):
    def test_invalidate_imports_and_shard_changes(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            files = ["IlLaw/Basic.lean", "IlLaw/Index.lean", "Gen/shard-01.lean",
                     "lean-toolchain", "lakefile.toml", "lake-manifest.json"]
            for name in files:
                (root / name).parent.mkdir(exist_ok=True)
                (root / name).write_text("original")
            initial = fingerprint(root)
            for name in files:
                (root / name).write_text("edited")
                self.assertNotEqual(initial, fingerprint(root), name)
                (root / name).write_text("original")
            (root / "IlLaw/Rules.lean").write_text("separate rule proofs")
            self.assertEqual(initial, fingerprint(root))


if __name__ == "__main__":
    unittest.main()
