"""Small regression tests for the parser, recorded proofs and committed snapshot."""
import csv
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

from parse import parse_page
from proof_inputs import ROOT, fingerprint, record_matches
from refs import check_alignment, parse_anchor


class Parsing(unittest.TestCase):
    def test_source_lines_survive_multiline_comments(self):
        text = "@ 1. Title\n<!--\n[[hidden]]\n-->\n: (א) [[סעיף 2]]\n@ 2. End"
        page = parse_page(1, "מקור:Example", text)
        self.assertEqual([(link["line"], link["text"]) for link in page["links"]], [(5, "סעיף 2")])
        self.assertEqual(page["sections"][1]["line"], 6)

    def test_structural_anchor_takes_precedence(self):
        self.assertEqual(parse_anchor("סעיף 3 לתוספת הראשונה")[0], "struct")
        self.assertEqual(parse_anchor("סעיף 3(א)"), ("section", ["3"], "(א)"))

    def test_reject_partial_or_misordered_inputs(self):
        pages = [{"page": "מקור:A"}, {"page": "מקור:B"}]
        check_alignment(pages, {"titles": ["A", "B"], "refs": [{}, {}]})
        for titles, refs in [(["B", "A"], [{}, {}]), (["A", "B"], [{}])]:
            with self.assertRaises(ValueError):
                check_alignment(pages, {"titles": titles, "refs": refs})


class ProofRecords(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        for name in ("lean-toolchain", "lakefile.toml", "lake-manifest.json", "IlLaw/Basic.lean",
                     "tools/proof_inputs.py", "tools/build-all.sh"):
            dest = self.root / name
            dest.parent.mkdir(exist_ok=True)
            shutil.copy(ROOT / name, dest)
        (self.root / "Gen").mkdir()
        (self.root / "IlLaw.lean").write_text("import IlLaw.Basic\nimport IlLaw.Index\n")
        self.index = self.root / "IlLaw/Index.lean"
        self.index.write_text("def answer : Nat := 1\n")
        (self.root / "Gen/shard-01.lean").write_text(
            "import IlLaw.Index\nexample : answer = 1 := by decide +kernel\n")
        self.report = (f"proof inputs sha256: {fingerprint(self.root)}\n"
                       "PASS Gen/shard-01.lean\nBUILD-ALL DONE: 1 of 1 shards passed\nexit status: 0\n")

    def test_only_a_complete_matching_run_is_accepted(self):
        self.assertTrue(record_matches(self.report, self.root))
        for broken in (self.report.replace("shard-01", "shard-02"),
                       self.report.replace("exit status: 0", "exit status: 1"),
                       self.report + "PASS Gen/shard-01.lean\n",
                       self.report + "FAIL Gen/shard-01.lean\n",
                       self.report.split("\n", 1)[1]):
            self.assertFalse(record_matches(broken, self.root))
        for name in ("Gen/shard-01.lean", "IlLaw/Basic.lean", "IlLaw/Index.lean", "lean-toolchain"):
            path = self.root / name
            old = path.read_bytes()
            path.write_bytes(old + b"\n")
            self.assertFalse(record_matches(self.report, self.root), name)
            path.write_bytes(old)

    @unittest.skipUnless(shutil.which("lake"), "requires Lean")
    def test_real_lean_cache_rechecks_an_unchanged_shard_when_index_changes(self):
        def build():
            return subprocess.run(["sh", "tools/build-all.sh", "1"], cwd=self.root,
                                  capture_output=True, text=True)
        first = build()
        self.assertEqual(first.returncode, 0, first.stdout + first.stderr)
        self.assertTrue(record_matches(first.stdout, self.root))
        cached = build()
        self.assertIn("(already checked)", cached.stdout)
        self.assertTrue(record_matches(cached.stdout, self.root))
        self.index.write_text("def answer : Nat := 2\n")
        stale = build()
        self.assertNotEqual(stale.returncode, 0)
        self.assertIn("FAIL Gen/shard-01.lean", stale.stdout)
        self.assertFalse(record_matches(stale.stdout, self.root))


class Snapshot(unittest.TestCase):
    def test_readme_only_uses_tracked_inputs_and_reports_a_stale_record(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            for folder in ("Gen", "IlLaw", "tools", "results"):
                shutil.copytree(ROOT / folder, root / folder)
            for name in ("lean-toolchain", "lakefile.toml", "lake-manifest.json"):
                shutil.copy(ROOT / name, root)
            cmd = [sys.executable, "tools/make-site.py", "--readme-only"]
            subprocess.run(cmd, check=True, cwd=root, capture_output=True)
            self.assertEqual((root / "README.md").read_bytes(), (ROOT / "README.md").read_bytes())
            self.assertFalse((root / "docs").exists())
            self.assertFalse((root / ".lake").exists())
            (root / "IlLaw/Index.lean").write_text("-- changed index")
            subprocess.run(cmd, check=True, cwd=root, capture_output=True)
            self.assertIn("No matching proof record", (root / "README.md").read_text(encoding="utf-8"))

    def test_findings_and_status_totals(self):
        counts = json.loads((ROOT / "results/counts.json").read_text(encoding="utf-8"))
        data = json.loads((ROOT / "docs/data/results.json").read_text(encoding="utf-8"))
        self.assertEqual(data["counts"], counts)
        report = (ROOT / "results/build-log.txt").read_text(encoding="utf-8")
        self.assertEqual(data["verified"], record_matches(report))
        k, e = counts["kernel_proved"], counts["executable"]
        for report, expected in [
            ("internal-faults", k["internal_faults"]),
            ("internal-unchecked", k["internal_refs_in_instruments_without_numbered_sections"]),
            ("external-faults", k["external_faults"]),
            ("cross-faults", e["cross_section_faults"]),
            ("subdivision-faults", e["subdivision_faults"]),
        ]:
            with (ROOT / f"results/{report}.csv").open(encoding="utf-8", newline="") as f:
                self.assertEqual(sum(1 for _ in csv.DictReader(f)), expected, report)
        with (ROOT / "results/not-in-force-refs.csv").open(encoding="utf-8", newline="") as f:
            total = sum(int(row["references"]) for row in csv.DictReader(f))
        self.assertEqual(total, sum(e["refs_to_laws_not_in_force_by_source"].values()))
        self.assertEqual(total, e["refs_to_laws_not_in_force"])
