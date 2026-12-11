#!/usr/bin/env python3
"""Look for unlinked section citations, quoted terms and section amendment notes.

These are leads for human review. Source lines refer to the original revision.
"""
import collections
import csv
import json
import re
from pathlib import Path

from parse import COMMENT, HEADING, LINK, SECTION
from refs import Index, norm

ROOT = Path(__file__).resolve().parents[1]
PAGES = ROOT / "source/wikisource/pages"
RESULTS = ROOT / "results"
BUILD = ROOT / "build"

# Manually indexed body labels from the Knesset-hosted English editions
# through 1 May 2022. Compare structure only, accounting for edition drift.
EDITIONS = {273327: ("TheJudiciary", 24), 273911: ("Occupation", 11)}

# Require quote boundaries: the gershayim in a Hebrew acronym is internal.
QUOTED = re.compile(r'(?<![א-ת])["“”״]([^"“”״\n]{1,65})["“”״](?![א-ת])')
DEFINITION = re.compile(r'^\s*:*\s*[-–—־]?\s*(?:\([^)]+\)\s*)?$')
SEPARATOR = re.compile(r'^\s*(?:,.*?\s)?[-–—־](?:\s|$)')
ALIAS = re.compile(r'להלן\s*[-–—־:]\s*$')
INTRO = re.compile(r'(?:הגדר[הת]|המונח|הביטוי|משמעות|פירוש|כהגדרת[הו]?)\s*$')
AMENDMENT = re.compile(r'\(תיקו(?:ן|נים)\s*:\s*([^()]+)\)')
HEAD = re.compile(r'^(\d+[א-ת\d]*|[א-ת]{1,3})\s*\.')
PLAIN = re.compile(
    r'(?<![א-ת])[ושלבמכה]{0,3}(?:סעיף|תקנה|כלל)\s+(\d+[א-ת\d]*)'
    r'(?:\s?\([^()\s]{1,5}\))*\s+ל((?:חוק|פקודת|תקנות|צו|כללי)(?:[-־ ]יסוד)?'
    r'(?=[\s:])[^.;\n\[\]|]{1,140})'
)


def quoted_terms(line):
    """Yield (normalized label, declaration, explicit mention of a definition)."""
    quotes = list(QUOTED.finditer(line))
    if not quotes:
        return
    declarations = set()
    if DEFINITION.fullmatch(line[:quotes[0].start()]):
        for n, quote in enumerate(quotes):
            if n and line[quotes[n - 1].end():quote.start()].strip() not in ("או", "ו", ","):
                break
            if SEPARATOR.match(line[quote.end():]):
                declarations.update(range(n + 1))
                break
    for n, quote in enumerate(quotes):
        name = norm(quote[1])
        if not re.search("[א-ת]", name) or any(c in name for c in "[]{}|=<>"):
            continue
        prefix = line[:quote.start()]
        yield name, n in declarations or bool(ALIAS.search(prefix)), bool(INTRO.search(prefix))


def plain_target(text, index):
    # Only shorten at a punctuation boundary. Avoid matching the first few
    # words of a different act (and stripping a year from a dated citation).
    text = text.split("  ")[0].strip()
    candidates = [text]
    for m in re.finditer(r'[,)](?=\s|$)', text):
        if re.match(r'\s*(?:ה?תש|[0-9]{4})', text[m.end():]):
            continue
        candidates.append(text[:m.start() + (m[0] == ")")])
    for candidate in sorted(set(candidates), key=len, reverse=True):
        status, target = index.lookup(candidate)
        if status == "ok":
            return target
        if status in ("year", "ambiguous"):
            break
    return None


def scan(text, index):
    definitions = set()
    uses = collections.defaultdict(list)
    citations, history = [], []
    section = ""
    text = COMMENT.sub(lambda m: "\n" * m[0].count("\n"), text)
    for number, line in enumerate(text.splitlines(), 1):
        if not line or line.startswith(("<", "((ס", "__")):
            continue
        if HEADING.match(line):
            section = ""
            continue
        header = SECTION.match(line)
        if header:
            match = HEAD.match(header[1])
            section = match[1] if match else ""
            for change in AMENDMENT.finditer(header[1]):
                if section:
                    history.append((section, change[1].strip(), number))
        if not line.startswith((":", "@")):
            continue
        # Editors' notes and existing links are outside plain-text matching.
        body = re.sub(r"\(\(.*?\)\)", "  ", line)
        plain = LINK.sub("  ", body)
        for citation in PLAIN.finditer(plain):
            target = plain_target(citation[2], index)
            if target is not None:
                citations.append((section, target, citation[1], number))
        visible = LINK.sub(lambda m: m[2] or m[1], body)
        for name, declaration, explicit in quoted_terms(visible):
            if declaration:
                definitions.add(name)
            else:
                uses[name].append((section, number, explicit))
    return definitions, uses, citations, history


def missing_terms(uses, reachable):
    for term, mentions in uses.items():
        if term in reachable:
            continue
        # Quoted titles and one-off quotations are noisy. Retain explicit
        # definition lookups and terms quoted on at least two distinct lines.
        explicit = next((m for m in mentions if m[2]), None)
        if explicit or len({m[1] for m in mentions}) >= 2:
            section, line, _ = explicit or mentions[0]
            yield section, term, len(mentions), line


def write(name, header, rows):
    with (RESULTS / name).open("w", encoding="utf-8", newline="") as out:
        writer = csv.writer(out, lineterminator="\n")
        writer.writerow(header)
        writer.writerows(rows)


def main():
    instruments = json.loads((BUILD / "instruments.json").read_text(encoding="utf-8"))
    refs = json.loads((BUILD / "refs.json").read_text(encoding="utf-8"))
    index = Index(instruments, {})
    if index.titles != refs["titles"] or len(instruments) != len(refs["refs"]):
        raise ValueError("Run parse.py and refs.py on the same snapshot")
    scans = [scan((PAGES / f"{i['pageid']}.txt").read_text(encoding="utf-8"), index)
             for i in instruments]
    terms, plain, history, editions = [], [], [], []
    for k, (_, uses, citations, notes) in enumerate(scans):
        title = index.titles[k]
        instrument = instruments[k]
        if instrument["pageid"] in EDITIONS:
            name, last = EDITIONS[instrument["pageid"]]
            english = [str(n) for n in range(1, last + 1)]
            hebrew = [s["label"] for s in instrument["sections"] if s["ctx"] == "body" and s["label"]]
            pdf = f"https://main.knesset.gov.il/EN/activity/Documents/BasicLawsPDF/BasicLaw{name}.pdf"
            editions.append((title, "2022-05-01", pdf, " ".join(s for s in hebrew if s not in english),
                             " ".join(s for s in english if s not in hebrew)))
        reachable = set(scans[k][0])
        direct = {r["to"] for r in refs["refs"][k]["external"] if r["to"] is not None}
        direct.update(t for _, t, _, _ in citations)
        for t in direct:
            reachable.update(scans[t][0])
        terms.extend((title, *row) for row in missing_terms(uses, reachable))
        plain.extend((title, section, index.titles[t], target, line)
                     for section, t, target, line in citations)
        history.extend((title, *row) for row in notes)
    RESULTS.mkdir(exist_ok=True)
    write("quoted-terms.csv", ["instrument", "section", "term", "mentions", "source_line"], terms)
    write("plain-references.csv",
          ["instrument", "section", "cited_instrument", "cited_section", "source_line"], plain)
    write("section-history.csv", ["instrument", "section", "amendments", "source_line"], history)
    write("edition-comparison.csv",
          ["instrument", "english_through", "translation", "hebrew_only", "english_only"], editions)
    print(f"{sum(len(s[0]) for s in scans)} local definitions, {len(terms)} term candidates, "
          f"{len(plain)} plain citations, {len(history)} section notes")


if __name__ == "__main__":
    main()
