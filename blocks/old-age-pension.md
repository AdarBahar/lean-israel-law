# Block: old-age pension, monthly amount

**Pilot assumptions, legal review pending.** The [simulator](../site-src/impact.html)
and its [Lean proof](../IlLaw/PensionImpact.lean) compare the January 2026 gross
monthly amount for a person who already qualifies for a full pension.
The [reference model](../IlLaw/OldAge.lean) also tests alternative interpretations
without rounding intermediate amounts for bill 2246035.

## How the simulator treats dependants

**We apply seniority to both the spouse supplement and each eligible child supplement.**
Section 248 names the pension and the age-80 supplement. It does not explicitly name
the §244(b) supplements. Whether the pension includes these is still open to review.

- [Kol Zchut, שיעורי תוספת הוותק](https://www.kolzchut.org.il/he/תוספת_ותק_לקצבת_זיקנה)
  explicitly includes both. This is secondary guidance.
- [National Insurance, p. 2](https://www.btl.gov.il/Publications/booklet/hebrew_booklet/Documents/EzrahVatik.pdf#page=2)
  gives ₪4,143 for a pensioner with a dependent spouse and maximum seniority.
  We found no equivalent official worked example for children. The same booklet's
  individual row conflicts with the [2026 announcement](https://www.btl.gov.il/English%20Homepage/About/PressReleases/Pages/idkonkitzvaot2025.aspx),
  which gives ₪2,757 at maximum seniority. We use the announcement for that case.
- At 25 years, under 80, no children or deferral, the [published components](https://www.btl.gov.il/benefits/old_age/Shum/Pages/Shum.aspx)
  give (₪1,838 + ₪924) × 1.5 = **₪4,143**. Applying seniority only to the
  personal amount gives ₪1,838 × 1.5 + ₪924 = **₪3,681**. Both use the same rounding.
  The alternative shown beneath each affected estimate changes only this assumption.

## Sources

| What | Where | Note |
| --- | --- | --- |
| National Insurance Law §244, §247א, §248, §249 | Hebrew Wikisource consolidation, as held in this corpus | Unofficial text. Not compared with the official consolidated version. |
| Bill 2246035, הגדלת קצבת אזרח ותיק ותוספת התלויים והצמדתן לשכר הממוצע | Knesset bill file `26_lst_16768234.docx` | Private bill as tabled. One operative clause. |
| Pension rates from 1.1.2026 | National Insurance Institute, English "Pension rates" page | Eight household rates, spouse 924, child 581. |
| Basic amounts from 1.1.2026 | Institute, "הסכום הבסיסי לחישוב קצבאות" | Basic amount 3 = 10,382. The page does not say which amount old-age pensions use. |
| Average wage from 1.1.2026 | Institute, "שכר ממוצע" | Two figures for benefits: 13,566 and 13,769. |
| Seniority and deferral increments | Institute English pages | 2% a year to 50%; 5% a year on the pension including seniority, example 2,000 to 2,200. |

See the [statute, pp. 161–165](https://www.btl.gov.il/Laws1/00_0001_000000.pdf#page=161)
and the [January circular, pp. 2–3](https://www.btl.gov.il/Publications/benefits_update/Documents/hozerkizba2026.pdf#page=2).
The original source checks were automated. The pilot choices below do not constitute a legal sign-off.

## Inputs

`age80`, `spouse` (dependent within §247(1) or (3)), `children` (dependent within §247(2)),
`insuredYears` (§248), `deferralYears` (§249). The block does not decide any of these facts.

## Rules as modelled

| Section 244 | Basis | Pensioner | Dependent spouse | Each of first two eligible children |
| --- | --- | ---: | ---: | ---: |
| Current | Basic amount | 17.7% | 8.9% | 5.6% |
| [2245935](https://fs.knesset.gov.il/26/law/26_lst_16561917.docx) | Average wage | 25% | 8.9% | 5.6% |
| [2246155](https://fs.knesset.gov.il/26/law/26_lst_16562148.docx) | Average wage | 25% | 13% | 12% |
| [2246035](https://fs.knesset.gov.il/26/law/26_lst_16768234.docx) | Average wage | 20% | 10% | 7% |

1. At 80 the current personal rate rises to 18.7%. All three drafts raise
   §244(a) above this threshold without revising §247א. Show both zero extra
   (initial scenario) and keeping 1% of the basic amount. Neither is settled.
2. Round the personal component including age, the spouse amount and each child's
   amount separately to the nearest shekel, halves up. One child rounds to ₪581.
3. Apply 2% per credited insurance year up to 50% to all these components.
4. Add 5% per credited deferral year to the personal amount including age and seniority.
   The pilot provisionally excludes dependant supplements from deferral.
5. Keep the resulting amounts in ten-millionths of a shekel. Displayed changes
   subtract whole-shekel totals. The sandbox grid compares before final rounding.

## Open questions for a human check

1. **Seniority.** Check the interpretation above against §248 and operational
   guidance for dependent children. Keep the spouse and child evidence distinct.
2. **Deferral.** [National Insurance](https://www.btl.gov.il/benefits/old_age/Pages/t-dchiyatkitsba.aspx)
   includes seniority. Check the treatment of age and dependants separately under §249.
3. **Basic amount.** We use category 3, ₪10,382. Check the catch-all in §1.
4. **Wage.** The [§2(b) adjustment for benefits](https://www.btl.gov.il/Laws1/00_0001_000000.pdf#page=7)
   supports the ₪13,769 default. ₪13,566 under §1 remains selectable.
   Confirm how each bill would apply the definition.
5. **Rounding.** Review [regulations 2–3](https://www.btl.gov.il/Laws1/02_0001_110690.pdf).
   The order above matches the published couple example. With final rounding only,
   the same couple would receive ₪4,142.418 before rounding, or ₪4,142.
6. **Currency.** Check effective dates and amendments against the official publications.

## Candidate finding for bill 2246035 and §247א

§247א pays "ההפרש שבין 18.7% לבין השיעור האמור בסעיף 244(א)". The bill makes that rate 20% of the average
wage and does not touch §247א. Four readings are modelled: nothing is paid; the supplement keeps 1% of the
basic amount; each percentage keeps its own base; the unsigned 1.3% of the wage. On the first, proved in
`bill_age80_adds_nothing`, reaching 80 no longer changes the amount, where today it adds 103.82 a month
before increments. A person aged 80 still gains from the bill overall on the 2026 figures.
Both second readers found the gap independently. It is a candidate until a lawyer reads the bill.

Also noted, outside the model: the bill has no commencement or transitional clause and no floor if the
average wage falls relative to the basic amount; it moves the §245(b) floor and the §251 comparison amount.

## What is proved

`Impact.bills2026` proves non-decrease for the three drafts under the pilot
rules after component rounding, with either wage and either age treatment.
Only primary estimates are covered. Run `node tools/check-pension-parity.mjs`
after `lake build` to compare all 96,624 supported bill scenarios with Lean.

The separate unrounded reference model for 2246035 proves the following.

- `nobodyLoses`: if 187 × basic ≤ 200 × wage, no person in scope gets less under the bill, under every
  reading above. `someoneLoses`: if not, a single person aged 80 does, when §247א pays nothing.
- `nobodyLosesRounded`: the same after rounding the total.
- `nobodyLoses2026`: the condition holds for both 2026 wage figures.
- `law_age80_adds`, `bill_age80_adds_nothing`, `thirdChild`, `seniorityCap`, `readingsAgree`.

The kernel checks that these follow from the definitions. It does not check that the definitions match the law.

## Test cases

- The eight published 2026 rates, under both rounding rules.
- Ten exact examples from the original personal-only reference reading, retained separately.
- Four amounts showing what open questions 1 and 2 are worth.

## Second readings

- Blind reader: derived the same formula and the same numbers from the sources alone; listed nine gaps the bill creates.
- Adversarial reviewer: confirmed every rate, cap and unit; found overstated comments, unstated choices
  and missing exclusions in the first draft. All were taken into the current file except where listed above as open.

## Not modelled

Entitlement and the qualifying period (§245, §246); the reduced pension and its floor (§245(b)); the resident
treated as insured (§244(ג)); §244(ג1); ministerial increases (§244(ד)); pre-2019 seniority thresholds; how
deferral years are counted (§249(a)–(c), §250); the disabled person's top-up (§251); a spouse with a pension
of their own; anything outside §244–§251.
