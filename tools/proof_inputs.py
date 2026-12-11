"""Fingerprint the independent reference proof inputs, including the toolchain."""
import hashlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def fingerprint(root=ROOT):
    digest = hashlib.sha256()
    inputs = ["lean-toolchain", "lakefile.toml", "lake-manifest.json",
              "IlLaw/Basic.lean", "IlLaw/Index.lean"]
    files = [root / name for name in inputs] + sorted((root / "Gen").glob("shard-*.lean"))
    for path in files:
        digest.update(path.relative_to(root).as_posix().encode())
        digest.update(b"\0")
        digest.update(hashlib.sha256(path.read_bytes()).digest())
    return digest.hexdigest()


if __name__ == "__main__":
    print(fingerprint())
