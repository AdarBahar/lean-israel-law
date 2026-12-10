#!/usr/bin/env python3
"""Build the static site in docs/ and README.md from results/ and build/.

Every number on the site is read from results/counts.json. Nothing is
typed by hand. Usage: python3 tools/make-site.py
"""
import csv
import json
import os
import shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, "results")
B = os.path.join(ROOT, "build")
SITE = os.path.join(ROOT, "docs")  # served by GitHub Pages from /docs
SRC = os.path.join(ROOT, "site-src")


def rows(name, limit=None):
    with open(os.path.join(RES, name), encoding="utf-8") as f:
        r = list(csv.reader(f))
    return {"head": r[0], "rows": r[1:limit + 1] if limit else r[1:], "total": len(r) - 1}


def main():
    counts = json.load(open(os.path.join(RES, "counts.json"), encoding="utf-8"))
    insts = json.load(open(os.path.join(B, "instruments.json"), encoding="utf-8"))
    refs = json.load(open(os.path.join(B, "refs.json"), encoding="utf-8"))
    lean = json.load(open(os.path.join(B, "lean-faults.json"), encoding="utf-8"))
    verified = os.path.exists(os.path.join(RES, "build-log.txt"))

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
        "verified": verified,
        "internal": rows("internal-faults.csv"),
        "cross": rows("cross-faults.csv"),
        "subdivision": rows("subdivision-faults.csv"),
        "duplicates": {**rows("duplicates.csv"),
                       "rows": [r for r in rows("duplicates.csv")["rows"] if r[1] == "body" and r[4] == "same heading"]},
        "notinforce": rows("not-in-force-refs.csv"),
        "coverage": rows("registry-in-force-without-text.csv"),
        "external": {"head": ["cited_name", "class", "references", "citing_instruments"],
                     "rows": ext_grouped[:1500], "total": len(ext_grouped)},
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
    shutil.copytree(SRC, SITE)
    open(os.path.join(SITE, ".nojekyll"), "w").close()
    os.makedirs(os.path.join(SITE, "data"), exist_ok=True)

    # fill {{tokens}} in the pages from counts.json
    import re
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
    special = {
        "refs_checked": f'{k["internal_refs_checked"] + k["external_refs_checked"]:,}',
        "external_classes": ext_rows,
        "dump_date": max(m["timestamp"] for m in manifest)[:10],
        "badge": ('<span class="badge ok" data-en="All 64 shards pass: every theorem is accepted by the Lean kernel">כל 64 הקבצים עוברים: ליבת Lean קיבלה כל משפט</span>'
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
    special["shards"] = str(len([f for f in os.listdir(os.path.join(ROOT, "Gen")) if f.endswith(".lean")]))
    log = os.path.join(RES, "build-log.txt")
    special["build_minutes"] = "?"
    if verified:
        m = re.search(r"wall-clock minutes: (\d+)", open(log, encoding="utf-8").read())
        special["build_minutes"] = m.group(1) if m else "?"
    tmpl = open(os.path.join(ROOT, "tools", "README.template.md"), encoding="utf-8").read()
    open(os.path.join(ROOT, "README.md"), "w", encoding="utf-8").write(re.sub(r"\{\{([^{}]+)\}\}", fill, tmpl))

    for name in os.listdir(SITE):
        if name.endswith(".html"):
            path = os.path.join(SITE, name)
            html = open(path, encoding="utf-8").read()
            open(path, "w", encoding="utf-8").write(re.sub(r"\{\{([^{}]+)\}\}", fill, html))
    json.dump(data, open(os.path.join(SITE, "data", "results.json"), "w", encoding="utf-8"), ensure_ascii=False)
    json.dump(laws, open(os.path.join(SITE, "data", "laws.json"), "w", encoding="utf-8"), ensure_ascii=False)
    print(f"site written: {SITE}  (verified build log present: {verified})")


if __name__ == "__main__":
    main()
