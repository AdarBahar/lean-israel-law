#!/usr/bin/env python3
"""Fetch the two sources into source/ (not committed; see source/wikisource/manifest.json).

1. Knesset national legislation database, OData API:
   the registry of laws, their validity status, and replacement links.
2. Hebrew Wikisource "open law book" (ספר החוקים הפתוח): the consolidated
   text of each law and regulation in its "מקור:" (source) namespace,
   read from the official Wikimedia dump.

Usage: python3 tools/fetch.py [--knesset] [--wikisource]
"""
import json
import os
import sys
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "source")
UA = "lean-israel-law-fetcher/0.1 (research; structural analysis of legislation)"
KNESSET = "https://knesset.gov.il/Odata/ParliamentInfo.svc/"


def get(url, tries=8):
    for n in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=90) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception as e:  # network errors and rate limits: back off and retry
            if n == tries - 1:
                raise
            wait = 5 * (n + 1)
            if getattr(e, "code", None) == 429:
                ra = e.headers.get("Retry-After", "")
                wait = max(int(ra) if ra.isdigit() else 0, 30 * (n + 1))
            print(f"  retry {n + 1} in {wait}s: {e}", file=sys.stderr)
            time.sleep(wait)


def fetch_knesset():
    out = os.path.join(SRC, "knesset")
    os.makedirs(out, exist_ok=True)
    for table in ["KNS_IsraelLaw", "KNS_IsraelLawBinding", "KNS_IsraelLawName",
                  "KNS_IsraelLawClassificiation"]:
        rows = []
        url = KNESSET + table + "?$format=json"
        while url:
            d = get(url)
            rows.extend(d["value"])
            nxt = d.get("odata.nextLink")
            url = (KNESSET + nxt) if nxt else None
            if url and "$format" not in url:
                url += "&$format=json"
        with open(os.path.join(out, table + ".json"), "w", encoding="utf-8") as f:
            json.dump(rows, f, ensure_ascii=False)
        print(f"{table}: {len(rows)} rows")


DUMP_URL = "https://dumps.wikimedia.org/hewikisource/latest/hewikisource-latest-pages-articles.xml.bz2"
SOURCE_PREFIX = "מקור:"  # the namespace holding the open law book's source markup


def fetch_wikisource():
    """Download the official dump once, then extract every page of the
    source namespace. The dump is used rather than the live API: it is
    one request, and it pins the whole corpus to one dated snapshot."""
    import bz2
    import xml.etree.ElementTree as ET
    out = os.path.join(SRC, "wikisource")
    pages = os.path.join(out, "pages")
    os.makedirs(pages, exist_ok=True)
    dump = os.path.join(out, "hewikisource-pages-articles.xml.bz2")
    if not os.path.exists(dump):
        print("downloading dump ...")
        req = urllib.request.Request(DUMP_URL, headers={"User-Agent": UA})
        with urllib.request.urlopen(req) as r, open(dump + ".part", "wb") as f:
            while True:
                chunk = r.read(1 << 20)
                if not chunk:
                    break
                f.write(chunk)
        os.rename(dump + ".part", dump)
    manifest, redirects = [], {}
    with bz2.open(dump, "rb") as f:
        for _, el in ET.iterparse(f):
            tag = el.tag.rsplit("}", 1)[-1]
            if tag != "page":
                continue
            ns = "{" + el.tag.split("}")[0].strip("{") + "}"
            title = el.findtext(ns + "title") or ""
            redir = el.find(ns + "redirect")
            if redir is not None:
                if el.findtext(ns + "ns") == "0" or title.startswith(SOURCE_PREFIX):
                    redirects[title] = redir.get("title")
            elif title.startswith(SOURCE_PREFIX):
                pid = int(el.findtext(ns + "id"))
                rev = el.find(ns + "revision")
                text = rev.findtext(ns + "text") or ""
                with open(os.path.join(pages, f"{pid}.txt"), "w", encoding="utf-8") as g:
                    g.write(text)
                manifest.append({"pageid": pid, "title": title,
                                 "revid": int(rev.findtext(ns + "id")),
                                 "timestamp": rev.findtext(ns + "timestamp"),
                                 "bytes": len(text.encode("utf-8"))})
            el.clear()
    manifest.sort(key=lambda m: m["pageid"])
    with open(os.path.join(out, "manifest.json"), "w", encoding="utf-8") as g:
        json.dump(manifest, g, ensure_ascii=False, indent=0)
    with open(os.path.join(out, "redirects.json"), "w", encoding="utf-8") as g:
        json.dump(redirects, g, ensure_ascii=False, indent=0)
    print(f"source pages: {len(manifest)}; redirects kept: {len(redirects)}")


if __name__ == "__main__":
    args = sys.argv[1:]
    if not args or "--knesset" in args:
        fetch_knesset()
    if not args or "--wikisource" in args:
        fetch_wikisource()
