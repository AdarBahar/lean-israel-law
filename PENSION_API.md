# Live Knesset pension API v1

This read-only pilot covers three specific amendments to section 244. After deployment
the base URL is `https://matanpaul.github.io/lean-israel-law/api/v1/`.
Use the local preview during review. Serve `docs/` over HTTP, e.g.
`python3 -m http.server 8000 --directory docs`, then open
`http://localhost:8000/api/v1/pensions.json`.

## Read the JSON

GET `pensions.json` and resolve each href against the catalog URL.
Match on Knesset bill ID. 2245935, 2246155 and 2246035 correspond to
Live Knesset PRs 359, 402 and 601 respectively. GET `2246035.json` for example.
Each response includes a pinned sourceHead, both sets of rates, the scope of the
Lean result and 12 example households at zero insurance and deferral years.
The examples use the §2 wage (₪13,769) and keep=false. Two additional
`seniorityExamples` show a spouse and one child separately at 25 years.
Rates are thousandths (200 = 20%).
The seniority cap is a percentage. The examples assume full eligibility.

Use `billNumber` within `knesset` for display and `billId` for joins. The catalog
and reports include the original PDF and a dated scan. `scan.tested` and
`lostTargets` describe replay of previously resolved citations. `proposedPairs`
and `missing` describe extraction and lookup in the proposed text.
To refresh, review the source heads in `blocks/pension-sources.json`, then run
`node tools/pin-pension-scan.mjs path/to/report.json RUN_ID YYYY-MM-DD` on
the corresponding Live Knesset artifact, followed by `node tools/pension-api.mjs --write`
and `python3 tools/make-site.py --ui-only`. A changed head stops the import.

## Interpretation and revision checks

**Seniority on dependants is an assumption.** Section 248 does not explicitly
name spouse or child supplements. The model includes both. [Kol Zchut](https://www.kolzchut.org.il/he/תוספת_ותק_לקצבת_זיקנה)
supports both, while the [official example](https://www.btl.gov.il/Publications/booklet/hebrew_booklet/Documents/EzrahVatik.pdf#page=2)
covers a spouse. We found no equivalent official child example. Deferral
includes seniority and the age-80 supplement but provisionally excludes
dependants. The age-80 treatment under each draft also remains open.

Read `assumptions` on the report or `compare()` result. Keep this context
with any example you extract. For households with dependants and seniority,
`alternatives.withoutSeniorityOnDependants` gives both monthly totals under
the narrower interpretation. For age 80+, `alternatives.otherAge80Reading`
shows the other keep value and proposed total. Each alternative changes one
assumption. The Lean guarantee covers the primary seniority reading only.

Match `modelRevision` across the catalog, report and local results. The model
date identifies the rate period, while the revision identifies the calculation.
Compare `sourceHead` with the proposal revision you display.
Hide stale or absent comparisons and handle non-200 or non-JSON responses.
Show the pending review label, assumptions and source with every estimate.
The twice-daily scanner flags changed or missing proposals in its report.
It leaves the pinned snapshots intact pending review.

## Calculate locally

Use the browser module below for a specific household. The static endpoint ignores
query parameters. No account, server-side execution or household data transfer is needed.

```js
import { compare } from "./api/v1/pension.js"; // from the root of the preview
const result = compare(2246035, {
  older: true, partner: true, kids: 2, years: 10, delay: 1
}, 13769, false);
console.log(result.todayILS, result.proposedILS, result.deltaILS); // 4949 7436 2487
```

Use integer bill IDs. Supply exactly five fields. older means age 80 or above,
partner means an eligible dependent spouse, kids is 0, 1 or 2 (2 includes more),
years is 0–60 insurance years, delay is 0–10 credited deferral years. Both flags
are booleans and counts are integers. The optional wage defaults to 13769 ILS. The alternative is 13566 ILS.
The fourth argument preserves the existing age supplement if true. By default
the bill's age supplement is floored at zero. Invalid shapes raise TypeError,
unsupported ranges or IDs raise RangeError.

Money values ending in ILS are whole monthly shekels. deltaILS compares rounded
totals. First round the combined personal and age amount, spouse amount and
each child amount separately to whole shekels, halves up. Then apply the
increments. `exact` uses integers in ten-millionths of a shekel after these
steps and before final display rounding.
See [model limits](blocks/old-age-pension.md) and [proof](IlLaw/PensionImpact.lean).
The proof concerns formulas under explicit assumptions. Human source review is pending.
Run `node tools/pension-api.mjs --write` to regenerate and
`node tools/pension-api.mjs` to test with Node 22.18+.
