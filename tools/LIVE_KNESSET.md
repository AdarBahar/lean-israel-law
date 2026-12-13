# Live Knesset bill checks

[Open the workflow](https://github.com/matanpaul/lean-israel-law/actions/workflows/live-knesset.yml)
and choose a run. The summary contains one row per affected law, or one
incomplete row if there is no law text. Download **live-knesset-impact**
for `summary.md` and `report.json`. GitHub retains the artifact for 30 days.

The schedule requests open [Live Knesset proposals](https://github.com/sefer-hachukim/laws/pulls)
targeting main twice a day at 05:17 and 17:17 UTC. For an immediate check,
choose **Run workflow** and enter the upstream pull request numbers separated
by spaces. Leave the field blank to scan all open proposals. Changes to
the checker run the two pilot cases on development branches and the full scan on main.

## Run from a checkout

Use Git, Python 3.9+ and the repository's Lean toolchain.

```sh
lake build IlLaw.Basic
python3 tools/live_knesset.py --lean --pulls "779 781"
```

Use `--out DIRECTORY` to change the output folder from `impact/`. Omit
`--pulls` for all open bills. Omitting `--lean` limits the run to Python
comparisons, without incoming references or independent Lean replay.

## Read a result

- **Compared** means upstream reports complete application and the checker
  could identify changes in the numbered body. The comparison uses the
  merge base of that proposal with upstream main. The JSON stores both Git
  revisions. Independent proposals do not accumulate into a new statute.
- **Incomplete** means at least one instruction or section could not be
  checked confidently. Examples include a manual application flag, partial
  counts, missing or stale text and changes to schedules. Partial data in
  JSON is diagnostic only. Treat the proposal's overall effect as unknown.
- **Error** indicates malformed input. The workflow fails on processing
  errors, failed downloads or a disagreement between Python and Lean.
  A successful run can still contain incomplete bills and new missing targets.
- **New missing** and **cleared** compare sets of unique citing and target
  section numbers within one law. The checker uses the existing Hebrew
  section-word pattern on Markdown. A candidate may still refer elsewhere.
  A removed or reclassified citation can clear a warning. Subsection validity and schedules
  remain outside this comparison. A matching number says nothing about the
  legal effect of a repeal.
- **New skipped** counts distinct new combinations of site, first label
  and exclusion reason. The JSON preserves these as `new_skipped`. Lists,
  ranges, some imported rules and references to another law or an indirect
  target are left unresolved. The checker does not expand each list or
  infer unstated section numbers. Rows with no extracted pairs on either
  side show unknown lookup counts.
- **Recheck** lists modeled provisions touched by the proposal. Section
  links come from `blocks/validation/` and a small map of calculator inputs.
  A change to a definition elsewhere can affect an unlisted model.
  An amendment never changes the published text or a human decision here.

The JSON `totals` count changed site-target pairs per proposal and law.
Within each proposal and law, each distinct mapped calculator or theorem counts
once as a model recheck. Each touched section with a known mapping counts
once, even if it feeds multiple models. The totals exclude incomplete
proposals and errors. They measure review workload, not verified defects.

Lean evaluates `IlLaw.internalFaults` on the extracted section pairs in
both snapshots. Incoming references come from the local generated corpus
and point to a law as a whole. Consult the source section before inferring a
dependency. The script reads the upstream repository as Git data in a
temporary bare repository. It never checks out bill code, posts comments,
or updates branches upstream.

## Pension snapshots

The scanner compares upstream heads with the source revisions in the
[pension catalog](../docs/api/v1/pensions.json). Changed revisions appear
in `pension_rechecks` and at the top of the summary. A full scan also
flags listed proposals missing from the open set. A targeted scan ignores
unselected proposals. These warnings request review of the pinned model
and do not change the [API](../PENSION_API.md) or the citation results.

## Baseline proofs

For an unambiguous title match, the checker reads previously resolved body
citations from the generated Lean files. It keeps citations whose source section
remains unchanged between the proposed edit and its merge base. Lean tests
their target numbers against the proposed body, excluding duplicate labels.
A lost target flags the corresponding baseline theorem for review. The original
proof still holds for its own snapshot. See `lean.baseline` in each compared
law and `baseline_totals` for coverage across proposals.

## Pilot evidence

The [pilot run](https://github.com/matanpaul/lean-israel-law/actions/runs/49005644210)
compared [#781](https://github.com/sefer-hachukim/laws/pull/781) at
`8f37d91` with `3a12074`. It detected changes in sections 1 and 6לז of
law 2000002 and the addition of 52ב. The initial run had 257 candidate pairs and no newly missing targets.
The narrower rules now retain 208 candidate pairs on that same proposal,
including the new 1 → 51א and 6לז → 52ב links. The 745 incoming title
references are leads for review. [#779](https://github.com/sefer-hachukim/laws/pull/779)
at `f423059` applied zero of three instructions, so the result is incomplete.

An example of an unresolved reference is [#263](https://github.com/sefer-hachukim/laws/pull/263).
Labor Courts Law §39 imports provisions of another statute, then uses §75א
without repeating the statute name in the numbered paragraphs. This goes
into the artifact as an incorporated provision for manual review.

Upstream text and data come from [Live Knesset](https://github.com/sefer-hachukim/laws)
under CC BY-SA 4.0, including Wikisource text and official Knesset records.
Use the linked original publications for any legal conclusion.
