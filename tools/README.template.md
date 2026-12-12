# Lean Israel Law

Israeli legislation, written in Lean 4, so a proof checker can check
what the law says about itself and find where it fails.

Every law, ordinance, regulation and order in the Hebrew Wikisource
open law book, turned into structural data: sections, subdivisions and
cross-references. Lean then checks the references. Where a reference
points nowhere, the failure is proved, and the fault is listed in
[results/](results/).

The [2026 calculators](https://matanpaul.github.io/lean-israel-law/rules.html)
cover child allowance, the pension seniority increment, income support
for couples and basic resident tax credits. Each shows the arithmetic
and explains the scope of the proof. All four assume eligibility.

A first [rules block](#rules-blocks-the-first-one-and-review-wanted)
computes the old-age pension under the law and under a pending bill.
It is an agent draft and needs review by a person.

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

## Checking a calculator result

The site build evaluates [the formulas](IlLaw/Rules.lean) with Lean and
checks the exported answers against the same definitions using
`decide +kernel`. The browser calculates each answer independently,
displays the steps and checks for a match. The page uses the proved
50% cap for insurance periods longer than 25 years. Lean verifies the
formulas as written. People still need to check the interpretation of
the law and the published rates.

To replay the [individual checks](docs/data/CalculatorChecks.lean), run
`lake build IlLaw.Rules` followed by
`lake env lean docs/data/CalculatorChecks.lean`.

## Rules blocks: the first one, and review wanted

The corpus above is structure. A rules block goes one step further: it
writes what a provision does as Lean definitions that compute an amount
from stated facts, for the law in force and for a bill, and proves
statements about every person in scope.

The first block is the monthly old-age pension (National Insurance Law
§244, §247א, §248 and §249) set against private bill 2246035, which would
tie the pension to the average wage:
[IlLaw/OldAge.lean](IlLaw/OldAge.lean), with its sources and open
questions in [blocks/old-age-pension.md](blocks/old-age-pension.md).

- It reproduces the eight monthly rates the National Insurance Institute
  publishes for 1 January 2026.
- It proves that no person in scope is paid less under the bill while
  18.7% of the basic amount does not exceed 20% of the average wage, and
  that a single person aged 80 is the first to lose if that fails.
- Candidate finding: the bill changes the rate in §244(a) and leaves
  §247א, which defines the age-80 supplement by that rate, without a meaning.

**Status: drafted by an agent and read a second time by two other
agents, one working blind from the statute and one looking for faults.
No person has checked it.** The kernel checks that the theorems follow
from the definitions. It cannot check that the definitions match the law.

### Review wanted

The block needs someone who knows National Insurance law to answer six
questions against the official text. Each is a switch in the Lean, and
[the block notes](blocks/old-age-pension.md#open-questions-for-a-human-check)
give what each answer is worth in shekels.

1. Does the seniority increment in §248 increase the spouse and child supplements?
2. Does the deferral increment in §249 reach the age-80 supplement, or the dependants' supplement?
3. Which basic amount do old-age pensions use?
4. Which "השכר הממוצע" does the bill mean?
5. How are amounts rounded once seniority or deferral applies?
6. Is the Wikisource text of these sections the text in force?

To answer, open an issue titled "Review: old-age-pension" and cite the
official source for each answer. To draft another block, follow
[blocks/TEMPLATE.md](blocks/TEMPLATE.md).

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
   - internal references that name no section of the instrument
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

- **Internal references pointing at no section: {{kernel_proved.internal_faults}}**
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
- **References naming an instrument that is not in the title index:
  {{kernel_proved.external_faults}}** of {{kernel_proved.external_refs_checked}} checked
  ([results/external-faults.csv](results/external-faults.csv)).
  Read the breakdown before quoting this number. Most of it is not an
  error in the law:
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
- **References from live instruments to laws the Knesset registry
  marks as not in force: {{executable.refs_to_laws_not_in_force}}**, across {{executable.pairs_citing_law_not_in_force}} pairs of
  instruments
  ([results/not-in-force-refs.csv](results/not-in-force-refs.csv)).
  Not every one is wrong: transitional and saving provisions cite
  repealed laws on purpose.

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
- **Only marked references are seen.** A citation written in plain
  words with no link markup is invisible to every check here.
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
sh tools/build-all.sh 3       # kernel-check every shard (3 at a time; ~6 GB each)
python3 tools/checks.py       # executable checks -> results/
python3 tools/make-site.py    # docs/ (the site) and this README
```

The proof run recorded in [results/build-log.txt](results/build-log.txt)
took about {{build_minutes}} minutes with three shards at a time on a
12-core, 24 GB laptop. A shard takes about 90 seconds and 5 to 6 GB of
memory on its own (some have reached 9 GB), so choose the job count by
RAM, not by cores.

Fetching the sources again will give a newer snapshot, so counts can
move. The Lean files committed here are the ones the recorded run
checked.

## Layout

- `IlLaw/Basic.lean`: the model and the two checks. Hand-written, short.
- `IlLaw/Index.lean`: the title index. Generated.
- `Gen/`: one `Instr` value and two theorems per instrument. Generated.
- `tools/`: the pipeline.
- `results/`: counts, fault lists, the build log.
- `site-src/`, `docs/`: the site's source and its built form.

## Roadmap

See [ROADMAP.md](ROADMAP.md) for further rules, contributor tools and
checks on defined terms.

## Licence

Code: MIT. Generated data: CC BY-SA 4.0, following the open law book.
See [NOTICE.md](NOTICE.md).
