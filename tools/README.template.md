# Lean Israel Law

Explore Israeli legislation, inspect cross-references and try four
2026 calculations in Hebrew or English. The committed site works with
Python 3.9 or later. From this checkout, run

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Open the [calculators](http://127.0.0.1:8000/rules.html),
[instrument browser](http://127.0.0.1:8000/laws.html),
[findings](http://127.0.0.1:8000/findings.html) or
[claim desk](http://127.0.0.1:8000/contribute.html).

## 2026 calculations

The calculators assume eligibility. Each result includes the arithmetic
for your inputs and a summary of what [Lean](IlLaw/Rules.lean) proved.
At build time the Lean kernel checks every exported answer against the
corresponding rule. The pension cap theorem covers all years from 25 onward.
The browser computes the displayed steps locally and compares the total
with the checked answer. A mismatch hides the result and shows an error.

| Calculation | Scope | Published source |
| --- | --- | --- |
| Child allowance | Eligible children, monthly amount and optional third/fourth child supplement, §68 | [National Insurance](https://www.btl.gov.il/English%20Homepage/Benefits/Children/Pages/Rates%20of%20child%20allowance.aspx) |
| Old-age pension | Seniority percentage for full qualifying insurance years, §248 | [National Insurance](https://www.btl.gov.il/English%20Homepage/Benefits/Old%20Age%20Insurance/Pages/tosefetVetek.aspx) |
| Income support | Standard couple rates from age 25 to retirement, before means tests and adjustments, §§5–6 | [National Insurance](https://www.btl.gov.il/English%20Homepage/Benefits/Income%20Support%20Benefit/Pages/Rates%20of%20Income%20Support%20Benefit.aspx) |
| Income tax | Full-year basic resident credits and the additional half point for women, §§33א, 34, 36 and 36א | [Tax Authority](https://www.gov.il/he/pages/tax-return-application-guide?chapterIndex=6) |

To check the rules and rebuild the interface from the committed snapshot,
install [elan](https://github.com/leanprover/elan) and run
`python3 tools/make-site.py --ui-only`. See [Contributing](CONTRIBUTING.md)
for assignments, credit and in-kind sponsorship.

## Corpus

The Hebrew Wikisource open law book is converted to structural data.
Lean checks the positions supplied by the citation decoder. The resulting
lookup failures are candidates for investigation in [results/](results/).

This is the Israeli counterpart of
[Lean Canadian Law](https://github.com/richardsondx/lean-canadian-law),
which did the same for Canadian federal law and credits Lexifina's
[lean-us-law](https://github.com/lexifina/lean-us-law) for the method.
This repository is independent work from the Israeli sources.

**This is not an official text of any law, and it is not legal advice.**
The source is a volunteer consolidation. A fault listed here may be an
error in the law, an error in the transcription, or a limit of this
project's reference decoder. Every finding is a candidate until a
person reads the official text.

## What was formalized

The counts below are filled in by `tools/make-site.py` from
[results/counts.json](results/counts.json). They are not typed by hand.

- Instruments: {{instruments}}
  - {{by_kind.law}} laws, {{by_kind.basic law}} Basic Laws and {{by_kind.ordinance}} ordinances
  - {{by_kind.regulations}} sets of regulations, {{by_kind.order}} orders, {{by_kind.rules}} sets of rules
  - {{by_kind.other}} others (notices, declarations, decisions, guidelines)
- Numbered sections: {{sections}}
  - A further {{unnumbered_items}} unnumbered items, most of them
    entries in schedules, are counted here and left out of the Lean data.
- Subdivisions (subsections, paragraphs, sub-paragraphs): {{subdivisions}}
- Headings (parts, chapters, signs, schedules): {{headings}}
- References marked in the source: {{references_marked}}
- References checked by the Lean kernel: {{refs_checked}}
  - {{kernel_proved.internal_refs_checked}} to a section of the same instrument
  - {{kernel_proved.external_refs_checked}} naming another instrument

## How the checking works

Three layers, in order.

1. **Structure.** `tools/parse.py` reads each instrument's source
   markup. `tools/refs.py` decodes each marked reference into what it
   claims to point at. `tools/generate.py` writes one Lean value per
   instrument. A section's identity is its context (body or the Nth
   schedule) plus its number.
2. **Reference proofs.** For each instrument, two theorems state the
   exact fault list for that instrument:
   - internal references whose label fails at the supplied position
   - references to another instrument whose title is not at its
     claimed position in the title index (`IlLaw/Index.lean`)

   Each reference carries the position of its target in the list it
   must be found in. The kernel does one list lookup and one string
   comparison per reference. Each theorem is closed by
   `decide +kernel`: the Lean kernel evaluates the check on the data
   and accepts the theorem only if the stated fault list is exactly
   right. There are {{kernel_proved.theorems}} such theorems in {{shards}} shards under
   `Gen/`.

   What the proof covers and what it does not: the kernel proves
   that, given the decoded data, the fault list is right. The decoding
   itself (reading "בסעיף 12(א) לחוק העונשין" as section 12 of the
   Penal Law) is code, not proof.
3. **Executable checks.** `tools/checks.py` runs further checks as
   ordinary code. Their numbers are labelled as such wherever they
   appear:
   - a section cited in another instrument that has no such section
   - a cited subdivision that the cited section does not have
   - the same section number twice under one heading
   - references to laws that the Knesset registry marks as repealed,
     expired or obsolete
   - coverage: laws in the Knesset registry with no text here

## Results

### Proved by the Lean kernel

- **Internal section lookup failures: {{kernel_proved.internal_faults}}**
  of {{kernel_proved.internal_refs_checked}} checked
  ([results/internal-faults.csv](results/internal-faults.csv)).
  This is an upper bound. The check is flat: a reference written as
  a bare number inside a table is read as a section of the same
  instrument, and some of those cite another law.
  A further {{kernel_proved.internal_refs_in_instruments_without_numbered_sections}} references sit in instruments where the parser
  found no numbered sections at all (four instruments, two of them
  in Arabic); they are
  proved faults in the formal sense and are filed separately in
  [results/internal-unchecked.csv](results/internal-unchecked.csv).
- **External title lookup failures:
  {{kernel_proved.external_faults}}** of {{kernel_proved.external_refs_checked}} checked
  ([results/external-faults.csv](results/external-faults.csv)).
  A failed position lookup can occur even when the title exists elsewhere
  in the index. Ambiguous and unresolved names receive an out-of-range
  position. The decoder groups these rows as follows.
{{external_classes_md}}

  The corpus holds {{instruments}} instruments. Israel has made far more
  secondary legislation than that, so a correct citation of an
  instrument nobody has transcribed fails this check. A citation of
  an earlier law of the same name (the National Insurance Law of 1953,
  replaced by the consolidated version of 1995) fails it too: the
  cited instrument is a different one and is not in the index.

### Found by executable checks

- **A section cited in another instrument that has no such section:
  {{executable.cross_section_faults}}** of {{executable.cross_section_refs}} checked
  ([results/cross-faults.csv](results/cross-faults.csv)).
  These are the most interesting rows to read. Some are sections the
  consolidation has not yet integrated; some are citations that went
  stale when the cited law was renumbered; at least one carries the
  editors' own note that the official text is wrong.
- **A cited subdivision that the cited section does not have:
  {{executable.subdivision_faults}}** of {{executable.subdivision_refs_checked}} checked
  ([results/subdivision-faults.csv](results/subdivision-faults.csv)).
  Only the first level is tested, and it passes if the label appears
  anywhere in the section.
- **The same section number twice under one heading:
  {{executable.duplicate_sections_same_heading}}**
  ([results/duplicates.csv](results/duplicates.csv)). The open law book
  prints a section twice when an amendment has a future start date,
  so many of these are two versions of one section. The file also
  lists {{executable.duplicate_sections_numbering_restarts}} cases where numbering restarts under a different
  heading and {{executable.duplicate_sections_schedules}} inside schedules; those are normal drafting and
  are not counted here.
- **References from instruments of current or unknown status to laws the Knesset registry
  marks as not in force: {{executable.refs_to_laws_not_in_force}}**, across {{executable.pairs_citing_law_not_in_force}} pairs of
  instruments
  ([results/not-in-force-refs.csv](results/not-in-force-refs.csv)).
  Not every one is wrong: transitional and saving provisions cite
  repealed laws on purpose.

### Additional source reports

- [Quoted terms](results/quoted-terms.csv) lists {{terms}} candidates.
  The scanner recognizes quoted definitions and aliases, then checks
  repeated uses or explicit definition lookups against the local instrument
  and directly cited instruments. It treats the whole instrument as one
  scope. A quotation can be ordinary language.
- [Plain-text citations](results/plain-references.csv) lists {{plain}}
  unlinked citations with a recognized target name. The scan looks for a
  section, regulation or rule number followed by a named instrument.
- [Section history](results/section-history.csv) lists {{history}} amendment
  annotations from Wikisource headings. The instrument browser links to
  the original revisions and to selected Knesset-hosted English translations.
  A [gazette pilot](results/gazette-index.csv) connects {{linked_sections}}
  section notes to Knesset publication records for the civil procedure and
  consumer cancellation regulations. The join uses the editorial amendment
  marker, gazette issue, page, series and instrument title. Each match is
  a lead to the publication. Refresh with `python3 tools/amendments.py`
  and rebuild the site. Use `--page PAGE_ID` to include another regulation.
- [Edition comparison](results/edition-comparison.csv) compares the body
  section numbers of the Judiciary and Freedom of Occupation Basic Laws
  with the Knesset's unofficial English editions through May 1, 2022.
  Differences can reflect later amendments. The CSV links both PDFs.

These reports run as Python checks. Their line numbers preserve
multiline comments in the source. Run `python3 tools/discover.py` after
reference decoding to regenerate them independently.

### Coverage against the Knesset registry

- Laws in the registry: {{knesset_registry.laws}}, of which {{knesset_registry.by_status.תקף}} are marked in force.
- In force, with text in this corpus: {{knesset_registry.in_force_with_text_here}}.
- In force, with no text in this corpus: {{knesset_registry.in_force_without_text_here}}
  ([results/registry-in-force-without-text.csv](results/registry-in-force-without-text.csv)).

## Limits

- **The source is unofficial.** The open law book is maintained by
  volunteers. It is careful work, and it is not the gazette
  (Reshumot). Nothing here has been compared with the official text.
- **The decoder is this project's own.** The open law book has its
  own renderer that decodes its reference markup. `tools/refs.py` is
  an independent decoder of the same convention, written from the
  book's syntax guide and from the data. Where the two would
  disagree, a row here can be wrong.
- **Not every reference is checked.** Of {{references_marked}} marked references:
  {{reference_classes.struct}} point at a part, chapter, schedule, form or item and are
  counted but not checked; {{reference_classes.unattributed}} name a law only by a shorthand
  ("the Law", "the Ordinance") that the decoder could not tie to an
  instrument; {{reference_classes.local}} point back at "the said section"; {{reference_classes.other}} were
  not decoded; {{reference_classes.skip}} are links to Wikipedia, web addresses, images
  and gazette documents.
- **The reference theorems cover marked links.** Plain-text citations
  appear in the separate exploratory report above.
- **Drafts are in the corpus.** A few dozen pages are sub-pages of a
  law (a bill memorandum, a variant view). They are counted as
  instruments.
- **Status comes from the registry as it is.** The Knesset registry
  covers primary legislation only. Regulations have no status here.

## Sources

- Text and structure: the open law book (ספר החוקים הפתוח) on Hebrew
  Wikisource, read from the official Wikimedia dump. The newest
  page revision in the snapshot used is dated {{dump_date}}.
  `source/wikisource/manifest.json` (written by `tools/fetch.py`,
  not committed) records the revision id of every page.
- Registry and status: the Knesset's
  [national legislation database](https://main.knesset.gov.il/apps/legislation/main/laws),
  through its open data API (`KNS_IsraelLaw` and related tables).

## Reproduce

Needs Python 3.9 or later and [elan](https://github.com/leanprover/elan)
(the Lean toolchain manager). No Python packages, no Mathlib.

```sh
python3 tools/fetch.py        # Knesset registry + Wikimedia dump (470 MB) into source/
python3 tools/parse.py        # structure -> build/instruments.json
python3 tools/refs.py         # decode references -> build/refs.json
python3 tools/generate.py     # IlLaw/Index.lean and Gen/shard-*.lean
sh tools/build-all.sh 3 > build/proof-run.txt && cp build/proof-run.txt results/build-log.txt
python3 tools/checks.py       # executable checks -> results/
python3 tools/make-site.py    # docs/ (the site) and this README
```

The [reference proof log](results/build-log.txt) records the shard run.
The site checks its input fingerprint before displaying the pass badge. A shard takes about 90 seconds and 5 to 6 GB of
memory on its own (some have reached 9 GB), so choose the job count by
RAM, not by cores.

Fetching the sources again will give a newer snapshot, so counts can
move. The reference proof fingerprint covers the shards, their imports,
the Lake configuration and the pinned toolchain.

## Layout

- `IlLaw/Basic.lean`: the model and the two checks. Hand-written, short.
- `IlLaw/Index.lean`: the title index. Generated.
- `Gen/`: one `Instr` value and two theorems per instrument. Generated.
- `tools/`: the pipeline.
- `results/`: counts, fault lists, the build log.
- `site-src/`, `docs/`: the site's source and its built form.

## Roadmap

See [ROADMAP.md](ROADMAP.md) for the implemented features and remaining work.

## Licence

The software is [MIT licensed](LICENSE). The adapted Wikisource corpus
is shared under [CC BY-SA 4.0](LICENSES/CC-BY-SA-4.0.txt).
See [sources and attribution](NOTICE.md) for reuse instructions.
