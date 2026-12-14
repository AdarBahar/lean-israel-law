import subprocess
import unittest

from contribute import DRAFTS, ROOT, inventory
from rule_interactions import bind, interaction_code


class InteractionTests(unittest.TestCase):
    def test_argument_mapping_is_by_name(self):
        fields = {"second": "Bool", "first": "Nat"}
        code = bind("pair", "R1L2", "first second", {"facts": fields})
        self.assertIn("(a0 : Nat) (a1 : Bool)", code)
        self.assertIn(".supports a1 a0", code)
        with self.assertRaisesRegex(ValueError, "review the fact mapping"):
            bind("pair", "R1L2", "first renamed", {"facts": fields})

    def test_missing_work_exclusion_breaks_the_combined_proof(self):
        # Simulate a wiring regression without changing a single draft or its unit tests.
        code = interaction_code(inventory(), DRAFTS)
        self.assertEqual(code.count("!workExclusion s"), 1)
        broken = code.replace("!workExclusion s", "true")
        result = subprocess.run(["lake", "env", "lean", "-DwarningAsError=true", "--stdin"],
                                cwd=ROOT, input=broken, capture_output=True, text=True, timeout=90)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("sickGate paidShift", result.stdout)
