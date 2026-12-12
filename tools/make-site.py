#!/usr/bin/env python3
"""Build the static site in docs/ and README.md from results/ and build/.

Corpus totals come from results/counts.json. Calculator results are exported
from Lean and verified against the definitions. Usage: python3 tools/make-site.py
"""
import csv
import hashlib
import json
import os
import re
import shutil
import subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, "results")
B = os.path.join(ROOT, "build")
SITE = os.path.join(ROOT, "docs")  # served by GitHub Pages from /docs
SRC = os.path.join(ROOT, "site-src")


def rows(name):
    with open(os.path.join(RES, name), encoding="utf-8") as f:
        r = list(csv.reader(f))
    return {"head": r[0], "rows": r[1:], "total": len(r) - 1}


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
    proof = "\n".join(statements) + "\n"
    subprocess.run(["lake", "env", "lean", "--stdin"], cwd=ROOT,
                   input=proof, text=True, check=True)
    return proof


def rule_data():
    subprocess.run(["lake", "build", "IlLaw.Rules"], cwd=ROOT, check=True)
    raw = subprocess.check_output(["lake", "env", "lean", "--run", "tools/ExportRules.lean"],
                                  cwd=ROOT, text=True)
    tables = json.loads(raw)
    return json.dumps(tables, separators=(",", ":")), verify_rule_tables(tables)


def main():
    rules, proofs = rule_data()
    counts = json.load(open(os.path.join(RES, "counts.json"), encoding="utf-8"))
    insts = json.load(open(os.path.join(B, "instruments.json"), encoding="utf-8"))
    refs = json.load(open(os.path.join(B, "refs.json"), encoding="utf-8"))
    lean = json.load(open(os.path.join(B, "lean-faults.json"), encoding="utf-8"))
    shards = len([f for f in os.listdir(os.path.join(ROOT, "Gen")) if f.endswith(".lean")])
    log = os.path.join(RES, "build-log.txt")
    report = ""
    if os.path.exists(log):
        with open(log, encoding="utf-8") as f:
            report = f.read()
    verified = (shards > 0 and f"BUILD-ALL DONE: {shards} of {shards} shards passed" in report
                and "exit status: 0" in report)

    # external faults, grouped by the cited name
    ext = rows("external-faults.csv")
    grouped = {}
    for r in ext["rows"]:
        g = grouped.setdefault((r[2], r[3]), [0, set()])
        g[0] += 1
        g[1].add(r[0])
    ext_grouped = sorted(([n, c, v[0], len(v[1])] for (n, c), v in grouped.items()), key=lambda x: -x[2])

    duplicates = rows("duplicates.csv")
    duplicates["rows"] = [r for r in duplicates["rows"] if r[1] == "body" and r[4] == "same heading"]
    duplicates["total"] = len(duplicates["rows"])
    data = {
        "counts": counts,
        "verified": verified,
        "internal": rows("internal-faults.csv"),
        "cross": rows("cross-faults.csv"),
        "subdivision": rows("subdivision-faults.csv"),
        "duplicates": duplicates,
        "notinforce": rows("not-in-force-refs.csv"),
        "coverage": rows("registry-in-force-without-text.csv"),
        "external": {"head": ["cited_name", "class", "references", "citing_instruments"],
                     "rows": ext_grouped, "total": len(ext_grouped)},
    }
    laws = []
    for k, (i, rec) in enumerate(zip(insts, refs["refs"])):
        f = lean[str(i["pageid"])]
        laws.append([refs["titles"][k], i["title"], i["knesset_id"] or 0,
                     sum(1 for s in i["sections"] if s["label"]),
                     len(rec["internal"]) + len(rec["external"]),
                     len(f["internal"]), len(f["external"])])

    if os.path.exists(SITE):
        shutil.rmtree(SITE)
    shutil.copytree(SRC, SITE, ignore=shutil.ignore_patterns("layout.html"))
    open(os.path.join(SITE, ".nojekyll"), "w").close()
    os.makedirs(os.path.join(SITE, "data"), exist_ok=True)

    with open(os.path.join(SITE, "data", "CalculatorChecks.lean"), "w", encoding="utf-8") as f:
        f.write(proofs)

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
    manifest = json.load(open(os.path.join(ROOT, "source", "wikisource", "manifest.json"), encoding="utf-8"))
    registry = counts["knesset_registry"]
    coverage = 100 * registry["in_force_with_text_here"] / registry["by_status"]["תקף"]
    assets = hashlib.sha256()
    for name in ("style.css", "app.js", "browse.js", "rules.css", "rules.js"):
        with open(os.path.join(SRC, name), "rb") as f:
            assets.update(f.read())
    special = {
        "rules_data": rules,
        "assets": assets.hexdigest()[:10],
        "coverage": f"{coverage:.1f}%",
        "shards": str(shards),
        "refs_checked": f'{k["internal_refs_checked"] + k["external_refs_checked"]:,}',
        "external_classes": ext_rows,
        "dump_date": max(m["timestamp"] for m in manifest)[:10],
        "badge": (
            '<a class="verification" href="https://github.com/matanpaul/lean-israel-law/blob/main/results/build-log.txt">'
            f'<span class="badge" data-en="All {shards} proof files passed">כל {shards} קובצי ההוכחות עברו את הבדיקה</span>'
            '<svg class="small" aria-hidden="true"><use href="#out"/></svg></a>'
            if verified else
            '<span class="badge warn" data-en="Proof run unconfirmed">ריצת ההוכחות טרם אומתה</span>'
        ),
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
    minutes = re.search(r"wall-clock minutes: (\d+)", report)
    special["build_minutes"] = minutes.group(1) if verified and minutes else "?"
    tmpl = open(os.path.join(ROOT, "tools", "README.template.md"), encoding="utf-8").read()
    open(os.path.join(ROOT, "README.md"), "w", encoding="utf-8").write(re.sub(r"\{\{([^{}]+)\}\}", fill, tmpl))

    layout_path = os.path.join(SRC, "layout.html")
    with open(layout_path, encoding="utf-8") as f:
        layout = f.read()
    for name in os.listdir(SITE):
        if name.endswith(".html"):
            path = os.path.join(SITE, name)
            with open(path, encoding="utf-8") as f:
                content = f.read()
            page = os.path.splitext(name)[0]
            special["title"] = {"index": "", "findings": "Findings · ", "laws": "Legislation · ",
                                "rules": "Calculators · "}[page] + "Lean Israel Law"
            special["page_css"] = (f'<link rel="stylesheet" href="rules.css?v={special["assets"]}">'
                                   if page == "rules" else "")
            html = layout.replace("{{content}}", content).replace("{{page}}", page)
            html = html.replace(f'<a href="{name}" data-nav', f'<a href="{name}" aria-current="page" data-nav')
            open(path, "w", encoding="utf-8").write(re.sub(r"\{\{([^{}]+)\}\}", fill, html))
    json.dump(data, open(os.path.join(SITE, "data", "results.json"), "w", encoding="utf-8"), ensure_ascii=False)
    json.dump(laws, open(os.path.join(SITE, "data", "laws.json"), "w", encoding="utf-8"), ensure_ascii=False)
    print(f"site written: {SITE}  (proof run confirmed: {verified})")


if __name__ == "__main__":
    main()
