"""Include the cross-language check in the existing calculator test suite."""
from pathlib import Path
import shutil
import subprocess
import unittest


class PensionTests(unittest.TestCase):
    @unittest.skipUnless(shutil.which("lake") and shutil.which("node"), "Requires Lean and Node.js")
    def test_all_supported_pension_comparisons(self):
        subprocess.run(["node", "tools/check-pension-parity.mjs"],
                       cwd=Path(__file__).resolve().parents[1], check=True)
