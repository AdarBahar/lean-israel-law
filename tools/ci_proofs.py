"""Join successful GitHub Actions batches into a replayable proof record."""
import os
from pathlib import Path

from proof_inputs import ROOT, fingerprint, record_matches, shards


def combine(parts, root=ROOT):
    digest = "proof inputs sha256: " + fingerprint(root)
    passed = []
    for part in parts:
        lines = part.splitlines()
        if len(lines) < 2 or lines[0] != digest or not all(line.startswith("PASS Gen/") for line in lines[1:]):
            raise ValueError("A batch is empty, incomplete or from a different Lean build")
        passed.extend(lines[1:])
    n = len(shards(root))
    expected = ["PASS Gen/" + p.name for p in shards(root)]
    if not expected or sorted(passed) != expected:
        raise ValueError("Need exactly one successful check for each generated shard")
    report = "\n".join([digest, *sorted(passed), f"BUILD-ALL DONE: {n} of {n} shards passed", "exit status: 0"]) + "\n"
    if not record_matches(report, root):
        raise ValueError("Combined record does not match the reference inputs")
    return report


if __name__ == "__main__":
    parts = (path.read_text(encoding="utf-8") for path in Path("batches").glob("batch-*.txt"))
    record = combine(parts)
    run = "{GITHUB_SERVER_URL}/{GITHUB_REPOSITORY}/actions/runs/{GITHUB_RUN_ID}".format_map(os.environ)
    print(f"Proof run: {run}")
    print("toolchain:", (ROOT / "lean-toolchain").read_text().strip())
    print("commit of Gen/:", os.environ["GITHUB_SHA"])
    print(record, end="")
