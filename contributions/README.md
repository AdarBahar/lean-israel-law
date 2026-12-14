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

## Testing how sections interact

The same check command also runs [the interaction tests](../tools/RuleInteractions.lean)
when checking a linked draft or the whole queue. CI runs them through the existing
test suite. Read the combined Lean input in `build/RuleInteractions.lean`.

- Sick Pay §§2, 3 and 10 can support the day-four condition and an exclusion
  at the same time. The test gives the modeled exclusions priority. It checks
  paid work during the same illness and a qualifying alternative-work offer,
  with controls for an unrelated illness and missing consultation.
- Hours of Work and Rest §§9ג and 9ו test how the hotel-hospitality exception
  changes a refusal-to-hire case. Other exemptions and a void notice are separate.
- Annual Leave §§13 and 17 keep the redemption obligation separate from
  whether payment has actually been made and how it is classified.

These are explicit test scenarios using the submitted predicates. They do not
resolve every interaction, determine legal entitlement or change the calculators.
For another interaction, register the draft keys and fact names in
[rule_interactions.py](../tools/rule_interactions.py), then add the shared facts,
a positive example, an exception and a control to the Lean tests. The binder
looks up arguments by name. A changed interface must be reconciled explicitly.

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
drafts. The first six laws cover 172 numbered sections. The second wave adds
557 across 16 employment laws. Only staged sources enter automatic selection.
All other legislation remains searchable. No separate download is needed.

### Second wave · December 2026

The queue offers 530 new tasks after skipping 27 notices. These numbers describe
selection at staging, before reservations and contributions. A selectable section
still needs a reader to check its scope, applicable dates and related provisions.

| Law | Page ID | Revision | Numbered | Selectable |
| --- | ---: | ---: | ---: | ---: |
| [חוק דמי מחלה (היעדרות בשל מחלת בן זוג)](sources/2933982.txt) | 313080 | [2933982](https://he.wikisource.org/w/index.php?oldid=2933982) | 8 | 8 |
| [חוק הזכות לעבודה בישיבה ובתנאים הולמים](sources/2934197.txt) | 9330 | [2934197](https://he.wikisource.org/w/index.php?oldid=2934197) | 14 | 13 |
| [חוק דמי מחלה (היעדרות עקב הריון ולידה של בת זוג)](sources/2934232.txt) | 313086 | [2934232](https://he.wikisource.org/w/index.php?oldid=2934232) | 5 | 5 |
| [חוק דמי מחלה (היעדרות בשל מחלת הורה)](sources/2935448.txt) | 313085 | [2935448](https://he.wikisource.org/w/index.php?oldid=2935448) | 7 | 7 |
| [חוק עבודת הנוער](sources/2963236.txt) | 282955 | [2963236](https://he.wikisource.org/w/index.php?oldid=2963236) | 74 | 69 |
| [חוק הגנת השכר](sources/2966242.txt) | 161930 | [2966242](https://he.wikisource.org/w/index.php?oldid=2966242) | 60 | 54 |
| [חוק דמי מחלה (היעדרות בשל מחלת ילד)](sources/2967511.txt) | 313099 | [2967511](https://he.wikisource.org/w/index.php?oldid=2967511) | 9 | 9 |
| [חוק שכר שווה לעובדת ולעובד](sources/2967518.txt) | 279360 | [2967518](https://he.wikisource.org/w/index.php?oldid=2967518) | 24 | 23 |
| [חוק הגנה על עובדים (חשיפת עבירות ופגיעה בטוהר המידות או במנהל התקין)](sources/2973093.txt) | 317626 | [2973093](https://he.wikisource.org/w/index.php?oldid=2973093) | 11 | 11 |
| [חוק הסכמים קיבוציים](sources/3001693.txt) | 294860 | [3001693](https://he.wikisource.org/w/index.php?oldid=3001693) | 56 | 56 |
| [חוק פיצויי פיטורים](sources/3008074.txt) | 6713 | [3008074](https://he.wikisource.org/w/index.php?oldid=3008074) | 39 | 38 |
| [חוק להגברת האכיפה של דיני העבודה](sources/3011349.txt) | 312237 | [3011349](https://he.wikisource.org/w/index.php?oldid=3011349) | 58 | 55 |
| [חוק שוויון ההזדמנויות בעבודה](sources/3023928.txt) | 6714 | [3023928](https://he.wikisource.org/w/index.php?oldid=3023928) | 57 | 52 |
| [חוק שכר מינימום](sources/3079166.txt) | 279655 | [3079166](https://he.wikisource.org/w/index.php?oldid=3079166) | 32 | 31 |
| [חוק עבודת נשים](sources/3084928.txt) | 294914 | [3084928](https://he.wikisource.org/w/index.php?oldid=3084928) | 44 | 40 |
| [חוק יישוב סכסוכי עבודה](sources/3099032.txt) | 286205 | [3099032](https://he.wikisource.org/w/index.php?oldid=3099032) | 59 | 59 |

### Adding another wave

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
