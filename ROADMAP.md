# Roadmap

The [live site](https://matanpaul.github.io/lean-israel-law/) includes a
searchable corpus, reference reports and four 2026 calculators. The next
priority is to make findings easier to verify against their sources.

## Citation checks

The [decoder](tools/refs.py) now carries item labels and law names over
connected numbers. On the December 2026 snapshot this moved 13 flagged
labels to item lists and eight to other instruments. The count of
unmatched internal labels fell from 106 to 85, excluding the separate
report for texts without numbered sections. Each change is a correction
to how this project reads the source.

[CI](.github/workflows/ci.yml) runs the tests, rebuilds the site and
checks both languages. The [proof workflow](.github/workflows/proofs.yml)
replays the entire set of generated reference proofs when their inputs change.

## Before the next corpus release

1. **Distinguish the body from schedules.** [Basic.lean](IlLaw/Basic.lean)
   stores the context but flattens section labels for the check.
   [checks.py](tools/checks.py) takes the first section with a given
   number. Add fixtures with the same number in both places, then carry
   an explicit target context when known and report ambiguity otherwise.

2. **Make a snapshot reproducible.** Record dump identifiers, checksums,
   registry capture dates and Wikisource revision IDs. Link each finding
   to the source revision that produced it. The current fetcher uses
   the latest available dump or a local cached copy.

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
