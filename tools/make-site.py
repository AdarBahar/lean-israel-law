#!/usr/bin/env python3
"""Build the static site in docs/ and README.md from results/ and build/.

Pass --ui-only to reuse the committed snapshot and recompute the Lean rule tables.
"""
import argparse
import collections
import csv
from html import escape
import json
import os
import re
import shutil
import subprocess
from pathlib import Path

import amendments
import discover
from refs import norm
from proof_inputs import fingerprint

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, "results")
B = os.path.join(ROOT, "build")
SITE = os.path.join(ROOT, "docs")  # served by GitHub Pages from /docs
SRC = os.path.join(ROOT, "site-src")


def rows(name):
    with open(os.path.join(RES, name), encoding="utf-8") as f:
        r = list(csv.reader(f))
    return {"head": r[0], "rows": r[1:], "total": len(r) - 1}


def contribution_data():
    blocks = json.loads(Path(SRC, "contributions.json").read_text(encoding="utf-8"))
    seen = set()
    for block in blocks:
        key = block["id"]
        if not re.fullmatch(r"[a-z0-9-]+", key) or key in seen:
            raise ValueError(f"Invalid or duplicate block id: {key}")
        seen.add(key)
        if not all(block.get(lang) for lang in ("he", "en")):
            raise ValueError(f"Missing translation for {key}")
        if "owner" in block and not re.fullmatch(r"[A-Za-z0-9-]+", block["owner"]):
            raise ValueError(f"Invalid GitHub username for {key}")
        if "merged" in block:
            if "owner" not in block or not re.fullmatch(r"[0-9a-f]{40}", block["merged"]):
                raise ValueError(f"Expected an owner and full commit hash for {key}")
        elif "owner" in block and not (isinstance(block.get("issue"), int) and block["issue"] > 0):
            raise ValueError(f"Missing claim issue for {key}")
    return json.dumps(blocks, ensure_ascii=False).replace("<", r"\u003c")


def verify_rule_tables(tables):
    """Check the serialized answers against the functions, including their input ordering."""
    statements = ["import IlLaw.Rules", "open IlLaw.Rules"]

    def check(expression, value):
        if type(value) is not int or value < 0:
            raise ValueError(f"Expected a natural number for {expression}")
        statements.append(f"example : {expression} = {value} := by decide +kernel")

    flags = ("false", "true")
    for n in range(31):
        for option, flag in enumerate(flags):
            check(f"childAllowance {n} {flag}", tables["children"][n][option])
    for years in range(26):
        check(f"seniorityPct {years}", tables["pension"][years])
    for i, first in enumerate(flags):
        quarters, credit = tables["tax"][i]
        check(f"residentQuarters {first}", quarters)
        check(f"annualCredit {first}", credit)
        for j, second in enumerate(flags):
            for n in range(3):
                amount = tables["support"][i][j][n]
                check(f"coupleSupport {first} {second} {n}", amount)
                if first == second:
                    check(f"coupleRate {first} {n}", amount)
    subprocess.run(["lake", "env", "lean", "--stdin"], cwd=ROOT,
                   input="\n".join(statements) + "\n", text=True, check=True)


def rule_data():
    subprocess.run(["lake", "build", "IlLaw.Rules"], cwd=ROOT, check=True)
    raw = subprocess.check_output(["lake", "env", "lean", "--run", "tools/ExportRules.lean"],
                                  cwd=ROOT, text=True)
    tables = json.loads(raw)
    verify_rule_tables(tables)
    return json.dumps(tables, separators=(",", ":"))


def corpus_data():
    discover.main()
    counts = json.load(open(os.path.join(RES, "counts.json"), encoding="utf-8"))
    insts = json.load(open(os.path.join(B, "instruments.json"), encoding="utf-8"))
    refs = json.load(open(os.path.join(B, "refs.json"), encoding="utf-8"))
    lean = json.load(open(os.path.join(B, "lean-faults.json"), encoding="utf-8"))
    manifest = json.loads(Path(ROOT, "source/wikisource/manifest.json").read_text(encoding="utf-8"))
    revisions = {m["pageid"]: m["revid"] for m in manifest}
    pages = {i["pageid"]: title for i, title in zip(insts, refs["titles"])}
    registry = amendments.section_records(pages, discover.PAGES)
    history = collections.defaultdict(list)
    linked = 0
    for title, section, changes, line in rows("section-history.csv")["rows"]:
        entry = [section, changes, int(line)]
        links = [registry[title, key] for key in re.split(r",\s*", norm(changes))
                 if (title, key) in registry]
        if links:
            entry.append(links)
            linked += 1
        history[title].append(entry)
    comparisons = {row[0]: row[1:] for row in rows("edition-comparison.csv")["rows"]}

    # external faults, grouped by the cited name
    ext = rows("external-faults.csv")
    grouped = {}
    for r in ext["rows"]:
        g = grouped.setdefault((r[2], r[3]), [0, set()])
        g[0] += 1
        g[1].add(r[0])
    ext_grouped = sorted(([n, c, v[0], len(v[1])] for (n, c), v in grouped.items()), key=lambda x: -x[2])

    data = {
        "counts": counts,
        "dump_date": max(m["timestamp"] for m in manifest)[:10],
        "history_count": sum(map(len, history.values())),
        "linked_sections": linked,
        "internal": rows("internal-faults.csv"),
        "cross": rows("cross-faults.csv"),
        "subdivision": rows("subdivision-faults.csv"),
        "duplicates": {**rows("duplicates.csv"),
                       "rows": [r for r in rows("duplicates.csv")["rows"] if r[1] == "body" and r[4] == "same heading"]},
        "notinforce": rows("not-in-force-refs.csv"),
        "coverage": rows("registry-in-force-without-text.csv"),
        "terms": rows("quoted-terms.csv"),
        "plain": rows("plain-references.csv"),
        "external": {"head": ["cited_name", "class", "references", "citing_instruments"],
                     "rows": ext_grouped, "total": len(ext_grouped)},
    }
    by_title = {title: revisions[inst["pageid"]] for title, inst in zip(refs["titles"], insts)}
    for key in ("terms", "plain"):
        data[key]["head"].append("revision")
        for row in data[key]["rows"]:
            row.append(by_title[row[0]])
    laws = []
    for k, (i, rec) in enumerate(zip(insts, refs["refs"])):
        f = lean[str(i["pageid"])]
        laws.append([refs["titles"][k], i["title"], i["knesset_id"] or 0,
                     sum(1 for s in i["sections"] if s["label"]),
                     len(rec["internal"]) + len(rec["external"]),
                     len(f["internal"]), len(f["external"]), revisions[i["pageid"]],
                     len(history.get(refs["titles"][k], ())), i["pageid"]])
        if refs["titles"][k] in comparisons:
            laws[-1].append(comparisons[refs["titles"][k]])

    return data, laws, history


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ui-only", action="store_true", help="use the checked-in data files")
    args = parser.parse_args()
    contributions = contribution_data()
    rules = rule_data()
    snapshot = Path(SITE, "data")
    if args.ui_only:
        data = json.loads((snapshot / "results.json").read_text(encoding="utf-8"))
    else:
        data, laws, history = corpus_data()
    counts = data["counts"]
    log = Path(RES, "build-log.txt")
    log_text = log.read_text(encoding="utf-8") if log.exists() else ""
    shards = sorted(Path(ROOT, "Gen").glob("shard-*.lean"))
    passes = re.findall(r"^PASS Gen/(shard-\d+\.lean)(?: \(already checked\))?$", log_text, re.M)
    verified = (bool(shards) and sorted(passes) == [s.name for s in shards]
                and f"BUILD-ALL DONE: {len(shards)} of {len(shards)} shards passed" in log_text
                and "exit status: 0" in log_text and "FAIL " not in log_text
                and f"proof inputs sha256: {fingerprint()}" in log_text.splitlines())
    data["verified"] = verified

    # fill {{tokens}} in the pages from counts.json
    k = counts["kernel_proved"]
    he = {"same name as a corpus instrument, different year": "אותו שם כמו דבר חקיקה במאגר, שנה אחרת",
          "short name, not resolved": "שם מקוצר שלא פוענח",
          "full citation, instrument not in the corpus": "ציטוט מלא, דבר החקיקה אינו במאגר",
          "name fits more than one corpus instrument": "השם מתאים ליותר מדבר חקיקה אחד",
          "in the Knesset registry, no text in the corpus": "מופיע במאגר הכנסת, ללא נוסח במאגר זה"}
    ext_rows = "\n  ".join(
        f'<tr class="sub"><td data-en="{c}">{he.get(c, c)}</td><td class="n">{n:,}</td></tr>'
        for c, n in k["external_fault_classes"].items())
    special = {
        "contributions": contributions,
        "rules_data": rules,
        "rules_source": escape(Path(ROOT, "IlLaw", "Rules.lean").read_text(encoding="utf-8")),
        "terms": f'{data["terms"]["total"]:,}',
        "plain": f'{data["plain"]["total"]:,}',
        "history": f'{data["history_count"]:,}',
        "linked_sections": f'{data["linked_sections"]:,}',
        "refs_checked": f'{k["internal_refs_checked"] + k["external_refs_checked"]:,}',
        "external_classes": ext_rows,
        "dump_date": data["dump_date"],
        "badge": (f'<span class="badge ok" data-en="Recorded proof run · {len(shards)} shards passed">ריצת הוכחות מתועדת · {len(shards)} קבצים עברו</span>'
                  if verified else
                  '<span class="badge warn" data-en="Proof run not recorded for this build">ריצת ההוכחות לא תועדה בגרסה זו</span>'),
    }

    def fill(m):
        key = m.group(1)
        if key in special:
            return special[key]
        v = counts
        for part in key.split("."):
            v = v[part]
        return f"{v:,}"
    special["external_classes_md"] = "\n".join(f"  - {c}: {n:,}" for c, n in k["external_fault_classes"].items())
    special["shards"] = str(len(shards))

    def render(path):
        return re.sub(r"\{\{([^{}]+)\}\}", fill, path.read_text(encoding="utf-8"))

    readme = render(Path(ROOT, "tools", "README.template.md"))
    pages = {p.name: render(p) for p in Path(SRC).glob("*.html")}
    snapshot.mkdir(parents=True, exist_ok=True)
    Path(SITE, ".nojekyll").touch()
    for asset in Path(SRC).iterdir():
        if asset.suffix in (".css", ".js"):
            shutil.copyfile(asset, Path(SITE, asset.name))
    for name, html in pages.items():
        Path(SITE, name).write_text(html, encoding="utf-8")
    Path(ROOT, "README.md").write_text(readme, encoding="utf-8")
    (snapshot / "results.json").write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    if not args.ui_only:
        (snapshot / "laws.json").write_text(json.dumps(laws, ensure_ascii=False), encoding="utf-8")
        (snapshot / "history.json").write_text(
            json.dumps(history, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Site written to {SITE}. Matching proof record: {verified}")


if __name__ == "__main__":
    main()
