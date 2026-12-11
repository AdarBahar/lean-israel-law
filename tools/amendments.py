#!/usr/bin/env python3
"""Refresh a small gazette crosswalk. Use --page for additional source page IDs."""
import argparse
import csv
import json
import re
from pathlib import Path

from fetch import KNESSET, get
from refs import norm

ROOT = Path(__file__).resolve().parents[1]
TABLE = ROOT / "results/gazette-index.csv"
ENTRY = re.compile(r"\(\(([^|()]+)\|([^|]*)\|(\d+)\)\)")
YEAR = re.compile(r'(תש[א-ת]{0,2}"[א-ת])\s*,\s*(\d+)$')
CHANGE = re.compile(r"תיקון(?: מס' (\d+))?")


def gazette_entries(text):
    """Recognize explicit amendment numbers in the source bibliography."""
    changes = {}
    year = None
    for line in text.splitlines():
        if not line.startswith("<מקור>"):
            continue
        for citation, kind, issue in ENTRY.findall(line):
            citation = norm(citation)
            dated = YEAR.search(citation)
            if dated:
                year, page = dated.groups()
            elif citation.isdigit():
                page = citation
            else:
                year = None
                continue
            amendment = CHANGE.fullmatch(norm(kind))
            if year and amendment:
                label = year + ("-" + amendment[1] if amendment[1] else "")
                changes[label] = None if label in changes else (issue, page)
    return {key: value for key, value in changes.items() if value}


def matching_record(records, name, page):
    prefix = norm(name) + " (תיקון"
    candidates = [r for r in records if str(r["PageNumber"]) == page
                  and norm(r["Name"]).startswith(prefix)
                  and r["PublicationSeriesDesc"] == "קובץ תקנות"]
    return candidates[0] if len(candidates) == 1 else None


def section_records(pages, source_dir):
    """Recheck each cached bibliography marker against the current snapshot."""
    records = {}
    bibliography = {}
    with TABLE.open(encoding="utf-8") as f:
        for row in csv.DictReader(f):
            pid = int(row["pageid"])
            if pid not in pages:
                continue
            if pid not in bibliography:
                text = (source_dir / f"{pid}.txt").read_text(encoding="utf-8")
                bibliography[pid] = gazette_entries(text)
            key = row["marker"]
            if bibliography[pid].get(key) != (row["issue"], row["page"]):
                continue
            records[pages[pid], key] = [row["published"], int(row["issue"]),
                                        int(row["page"]), int(row["law_id"])]
    return records


def refresh(extra_pages):
    manifest = json.loads((ROOT / "source/wikisource/manifest.json").read_text(encoding="utf-8"))
    titles = {r["pageid"]: r["title"].split(":", 1)[1] for r in manifest}
    pages = {275164, 358077, *extra_pages}
    if TABLE.exists():
        with TABLE.open(encoding="utf-8") as f:
            pages.update(int(r["pageid"]) for r in csv.DictReader(f))
    issues, rows = {}, []
    for pid in sorted(pages):
        text = (ROOT / f"source/wikisource/pages/{pid}.txt").read_text(encoding="utf-8")
        for label, (issue, page) in gazette_entries(text).items():
            if issue not in issues:
                url = KNESSET + f"KNS_Law?$format=json&$filter=MagazineNumber%20eq%20%27{issue}%27"
                records = []
                while url:
                    data = get(url)
                    records.extend(data["value"])
                    nxt = data.get("odata.nextLink")
                    url = KNESSET + nxt + "&$format=json" if nxt else None
                issues[issue] = records
            record = matching_record(issues[issue], titles[pid], page)
            if record:
                rows.append([pid, label, issue, page, record["LawID"],
                             record["PublicationDate"][:10], record["Name"]])
    tmp = TABLE.with_suffix(".tmp")
    with tmp.open("w", encoding="utf-8", newline="") as f:
        out = csv.writer(f, lineterminator="\n")
        out.writerow(["pageid", "marker", "issue", "page", "law_id", "published", "name"])
        out.writerows(rows)
    tmp.replace(TABLE)
    print(f"Matched {len(rows)} amendments in {len(issues)} gazette issues")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--page", type=int, action="append", default=[])
    refresh(parser.parse_args().page)
