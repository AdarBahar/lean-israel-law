"""Join modeled topics to the law catalog without changing corpus search or proof inputs."""
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]


def models():
    return json.loads((ROOT / "blocks/models.json").read_text(encoding="utf-8"))


def dependencies(records):
    result = {}
    for m in records:
        topics = result.setdefault(m["lawId"], {})
        if m["key"] in topics or not m["sections"]:
            raise ValueError(f"Duplicate or empty model {m['key']}")
        topics[m["key"]] = m["sections"]
    return result


def search_models(laws, src, records):
    dependencies(records)
    known = {row[2] for row in laws if "/" not in row[0]}
    result = []
    for m in records:
        if m["lawId"] not in known:
            raise ValueError(f"Unknown parent law for {m['key']}")
        for label in [m["label"], m.get("calculatorLabel", m["label"])]:
            if len(label) != 2 or not all(label):
                raise ValueError(f"Missing bilingual label for {m['key']}")
        for kind, href in m["links"].items():
            if kind not in ("simulate","calculator","compare","claims","review") or not (
                    re.fullmatch(r"[\w-]+\.html(?:#[\w-]+)?", href) and (src / href.split("#")[0]).is_file()):
                raise ValueError(f"Invalid {kind} link for {m['key']}: {href}")
        entry = dict(m)
        if "catalog" in entry:
            catalog = json.loads((src / entry.pop("catalog")).read_text(encoding="utf-8"))
            entry["bills"] = [{k: b[k] for k in ("knesset","billNumber","billId")} for b in catalog["bills"]]
        result.append(entry)
    return result
