# Roadmap

The [live site](https://matanpaul.github.io/lean-israel-law/) includes a
searchable corpus, reference reports and four 2026 calculators. The next
priority is to make findings easier to verify against their sources.

## Before the next corpus release

1. **Fix lists of citations.** In the context pass of
   [refs.py](tools/refs.py), the previous link's `cls` is still `None`
   for ordinary links. The `chained_prev` condition therefore rejects
   the links intended to supply context. For example, in
   `[[בפרטים 4]], [[5]], [[ו-6]]` the last two labels can be read as
   sections of the current instrument instead of additional items.
   Test item lists, forward markers, ranges, skipped links and a
   change of law on the same line. Review the changed rows and rerun
   every shard before publishing a replacement snapshot.

   In an isolated run on the December 2026 snapshot, allowing an
   unclassified predecessor reduced internal flags from 106 to 85,
   excluding texts with no numbered sections. The trial treated 13 of
   the 21 as list items and eight as citations to other instruments.
   All 21 need review. The published tables retain the recorded run.

2. **Distinguish the body from schedules.** [Basic.lean](IlLaw/Basic.lean)
   stores the context but flattens section labels for the check.
   [checks.py](tools/checks.py) takes the first section with a given
   number. Add fixtures with the same number in both places, then carry
   an explicit target context when known and report ambiguity otherwise.

3. **Make a snapshot reproducible.** Record dump identifiers, checksums,
   registry capture dates and Wikisource revision IDs. Link each finding
   to the source revision that produced it. The current fetcher uses
   the latest available dump or a local cached copy.

4. **Automate the checks.** Run the [fast build and tests](CONTRIBUTING.md#edit-the-readme-or-site)
   on pull requests. Compare generated files with the checkout, exercise
   the calculators in both languages and run all reference proofs when
   their inputs change.

## Rules and review

- Resolve the [six open pension questions](blocks/old-age-pension.md#open-questions-for-a-human-check)
  with a subject specialist. Keep the separate bill comparison labelled
  as a draft until the review is recorded.
- Record sources and effective dates for each rate, preserve previous
  editions and test boundary cases when a new year's rates arrive.
- Provide a way to claim a rules block and credit reviewers. Evaluate
  sponsorship and contributor rankings after there is a review workflow.

## Further research

- Detect quoted terms without a reachable definition and plain-text
  citations without link markup.
- Compare a second text source with Wikisource and connect amendment
  history to affected sections.
- Link official translations where available, starting with Basic Laws.
