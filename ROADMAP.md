# Roadmap

The [live site](https://matanpaul.github.io/lean-israel-law/) includes a
searchable corpus, reference reports and four 2026 calculators. The next
priority is to make findings easier to verify against their sources.

## Citation checks

The [decoder](tools/refs.py) carries item labels and law names across
connected numbers. [Lean](IlLaw/Basic.lean) checks internal section
numbers in their target body or schedule. The [Python checks](tools/checks.py)
use the same distinction for other instruments and subdivisions.
[Ambiguous section references](results/ambiguous-sections.csv) go to
human review. The reports include the schedule headings from the text.

[CI](.github/workflows/ci.yml) runs the tests, rebuilds the site and
checks both languages. The [proof workflow](.github/workflows/proofs.yml)
replays the entire set of generated reference proofs when their inputs change.

## Before the next corpus release

1. **Review ambiguous schedule citations.** Sample the references from
   schedule headings, check the intended targets in the source and
   add regression cases for any reliable disambiguation rules.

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
