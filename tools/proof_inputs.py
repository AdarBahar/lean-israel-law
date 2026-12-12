"""Identify the inputs used by the generated reference proofs."""
import hashlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INPUTS = ("lean-toolchain", "lakefile.toml", "lake-manifest.json",
          "IlLaw/Basic.lean", "IlLaw/Index.lean")


def shards(root=ROOT):
    return sorted((root / "Gen").glob("shard-*.lean"))


def fingerprint(root=ROOT):
    digest = hashlib.sha256()
    for path in [root / name for name in INPUTS] + shards(root):
        digest.update(path.relative_to(root).as_posix().encode())
        digest.update(b"\0")
        digest.update(hashlib.sha256(path.read_bytes()).digest())
    return digest.hexdigest()


def record_matches(report, root=ROOT):
    """A matching record is evidence of a past run. This does not execute Lean."""
    expected = ["PASS Gen/" + path.name for path in shards(root)]
    n = len(expected)
    lines = report.splitlines()
    passes = sorted(line.removesuffix(" (already checked)") for line in lines
                    if line.startswith("PASS "))
    markers = [line for line in lines if line.startswith(
        ("proof inputs sha256:", "BUILD-ALL DONE:", "exit status:", "FAIL "))]
    return bool(n) and passes == expected and markers == [
        "proof inputs sha256: " + fingerprint(root),
        f"BUILD-ALL DONE: {n} of {n} shards passed",
        "exit status: 0",
    ]


if __name__ == "__main__":
    print(fingerprint())
