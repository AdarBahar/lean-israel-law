# Block: old-age pension, monthly amount

Lean: [IlLaw/OldAge.lean](../IlLaw/OldAge.lean). Status: **agent draft, two agent second readings, no human check.**

## What it answers

For a person already entitled to the pension: the monthly amount under the law in force and under private
bill 2246035, and statements that hold for every such person.

## Sources

| What | Where | Note |
| --- | --- | --- |
| National Insurance Law §244, §247א, §248, §249 | Hebrew Wikisource consolidation, as held in this corpus | Unofficial text. Not compared with the official consolidated version. |
| Bill 2246035, הגדלת קצבת אזרח ותיק ותוספת התלויים והצמדתן לשכר הממוצע | Knesset bill file `26_lst_16768234.docx` | Private bill as tabled. One operative clause. |
| Pension rates from 1.1.2026 | National Insurance Institute, English "Pension rates" page | Eight household rates, spouse 924, child 581. |
| Basic amounts from 1.1.2026 | Institute, "הסכום הבסיסי לחישוב קצבאות" | Basic amount 3 = 10,382. The page does not say which amount old-age pensions use. |
| Average wage from 1.1.2026 | Institute, "שכר ממוצע" | Two figures for benefits: 13,566 and 13,769. |
| Seniority and deferral increments | Institute English pages | 2% a year to 50%; 5% a year on the pension including seniority, example 2,000 to 2,200. |

Figures were read from the Institute's pages by a fetching agent on 2026-12-10 and not re-read by a person.

## Inputs

`age80`, `spouse` (dependent within §247(1) or (3)), `children` (dependent within §247(2)),
`insuredYears` (§248), `deferralYears` (§249). The block does not decide any of these facts.

## Rules as modelled

- Own pension: 17.7% of the basic amount (§244(a)); bill: 20% of the average wage.
- At 80: a supplement up to 18.7% (§247א), that is 1% of the basic amount.
- Spouse 8.9%, each of the first two children 5.6% (§244(b)); bill: 10% and 7% of the average wage.
- Seniority: 2% per insurance year, at most 50% (§248, the rule from 2019).
- Deferral: 5% per year counted, applied to the pension as increased by seniority (§249).

## Open questions for a human check

The model exposes switches for seniority and deferral, numeric inputs for the basic amount and wage,
and two rounding examples. A reviewer still needs to check the source text and decide which choices apply.

1. **Does seniority increase the dependants' supplement?** Modelled: no. §248 names "הקצבה, והתוספת כאמור
   בסעיף 247א", and §244(b) pays the dependants' supplement "בנוסף לקצבה שלו". A couple with 25 years gets
   3,680.42 on this reading and 4,142.42 on the other. One published "couple with seniority" figure would settle it.
2. **Does deferral reach the age-80 supplement, and the dependants' supplement?** Modelled: yes and no.
   §249 says "הקצבה שהוא זכאי לה לפי הסעיפים הקודמים". One reviewer points out that this mix follows neither
   the narrow nor the broad reading of "הקצבה". Aged 80 with 30 years and 3 deferral years: 3,348.97 or 3,325.61.
3. **Which basic amount?** Basic amount 3 is used because it alone reproduces the published rates. The
   definition in §1 of the Law was not read.
4. **Which "השכר הממוצע" does the bill mean?** Both published figures are carried. 13,769 instead of 13,566
   adds 40.60 to the own pension, 20.30 to the spouse supplement and 14.21 per child.
5. **Rounding.** Not published. Rounding the total once and rounding each part separately both reproduce
   all eight 2026 rates and disagree elsewhere by one shekel. Exact amounts are the block's output.
6. **Is the Wikisource text of these sections current?** Not checked against the official text.

## Candidate finding: the bill leaves §247א without a meaning

§247א pays "ההפרש שבין 18.7% לבין השיעור האמור בסעיף 244(א)". The bill makes that rate 20% of the average
wage and does not touch §247א. Four readings are modelled: nothing is paid; the supplement keeps 1% of the
basic amount; each percentage keeps its own base; the unsigned 1.3% of the wage. On the first, proved in
`bill_age80_adds_nothing`, reaching 80 no longer changes the amount, where today it adds 103.82 a month
before increments. A person aged 80 still gains from the bill overall on the 2026 figures.
Both second readers found the gap independently. It is a candidate until a lawyer reads the bill.

Also noted, outside the model: the bill has no commencement or transitional clause and no floor if the
average wage falls relative to the basic amount; it moves the §245(b) floor and the §251 comparison amount.

## What is proved

- `nobodyLoses`: if 187 × basic ≤ 200 × wage, no person in scope gets less under the bill, under every
  reading above. `someoneLoses`: if not, a single person aged 80 does, when §247א pays nothing.
- `nobodyLosesRounded`: the same after rounding the total.
- `nobodyLoses2026`: the condition holds for both 2026 wage figures.
- `law_age80_adds`, `bill_age80_adds_nothing`, `thirdChild`, `seniorityCap`, `readingsAgree`.

The kernel checks that these follow from the definitions. It does not check that the definitions match the law.

## Test cases

- The eight published 2026 rates, under both rounding rules.
- Ten exact amounts computed by a second reader from the statute without seeing the Lean; all agree.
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
