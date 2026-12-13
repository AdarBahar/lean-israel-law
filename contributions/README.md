# One rule at a time

[Copy a task for your assistant](https://matanpaul.github.io/lean-israel-law/#contribute)
or use the [message in the README](../README.md#help-with-one-section).
[AGENTS.md](../AGENTS.md) is the common entry point for coding assistants.

## Draft format

[This majority example](drafts/R2934042L109.json) covers one sufficient condition.
The number at the end of the filename is the starting line in
[the pinned Hebrew source](sources/2934042.txt#L109), not the section label.
The revision and line distinguish numbered items even when numbering restarts.

- Leave `source` unchanged. It binds the line and the hash of the normalized source.
- Copy `quote` exactly from the selected passage. Explain the narrow conclusion in
  `effect` and state external judgments, assumptions, omitted rules and unresolved
  readings in `limits`. Use fictional examples only.
- `facts` maps short descriptive identifiers to `Bool` or `Nat` (whole numbers
  starting at zero). All inputs must be supplied. Leave unanswered questions open.
- `when` describes when this passage supports the effect. False means that
  this rule alone does not establish it. Another rule may still apply.
- `requires` names a separate necessary condition that Lean must prove whenever
  the rule supports the effect. Choose a useful restriction, such as a deadline.
- Use `and`, `or`, `not`, parentheses and natural-number comparisons
  (`== != < > <= >=`). Addition and multiplication by a constant on the right
  are supported. No function calls, user Lean or arbitrary Python are executed.
- Each `examples` entry contains a complete `input` object and a boolean
  `supports`. Include both outcomes. Try equality, just over the boundary,
  an exception and a plausible competing reading.

Run `python3 tools/contribute.py check R2934042L109` or omit the key for all drafts.
The command emits inspectable Lean under `build/`. Lean checks the implication and
replays the examples. It cannot establish correspondence with the Hebrew, the
completeness of a section or whether a law applies today. Every draft is provisional.
The separate [human review process](../CONTRIBUTING.md) remains unchanged.

## Coordinating contributions

Python 3.9+ handles the queue. GitHub CLI reads open reservations by default.
Use `start --offline` without GitHub. No AI service, API key or account is
needed for local drafting or checking. Lean uses the repository’s pinned toolchain.

A public `[Lean] KEY` issue reserves a task for seven days from creation.
The earliest open claim wins on collision. Close an abandoned reservation to
release it early. Recheck your reservation before publishing. Local drafts are
never overwritten. Drafts merged at the same path leave the queue automatically.
These reservations are advisory. Multiple offline volunteers can pick the same
task. Review overlapping approaches together rather than counting both.

## Maintaining the queue

`python3 tools/contribute.py status` counts staged numbered sections and local
drafts. Empty consolidation notices are skipped at selection. This first wave
includes six statutes, selected to keep a fresh clone useful offline. Only the
staged files are available for automatic selection. The other laws remain searchable.

For another wave use the [matching corpus snapshot](../CONTRIBUTING.md#refresh-the-corpus)
and run `python3 tools/contribute.py stage 313885` with one or more Wikisource page IDs.
Review and commit the new source files separately from volunteer drafts. Staging
checks the revision, page title, size, parsed title, registry ID and section count.
Whitespace at line ends is normalized. File names use Wikisource revision IDs.
Inspect provenance independently when accepting a new source. If the site snapshot
advances, reconcile the replaced revision and its drafts before publishing.
Do not copy old approvals or blindly update source hashes.

## Sources and rights

The Hebrew texts in `sources/` come from contributors to the
[Open Law Book on Hebrew Wikisource](https://he.wikisource.org/wiki/ספר_החוקים_הפתוח).
Open a specific version using `https://he.wikisource.org/w/index.php?oldid=REVISION`
with the filename’s number. Texts and derived draft data are shared under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
See the project [notices](../NOTICE.md). The tools are MIT licensed.
