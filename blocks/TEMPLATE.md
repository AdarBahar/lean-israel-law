# How to draft a rules block

A block is one benefit or charge, written as Lean definitions that compute an amount from stated facts,
for the law in force and, where there is one, for a bill. [old-age-pension.md](old-age-pension.md) is the worked example.

An agent may write the first draft. A block is not done until a person who knows the field has answered its open questions.

## Steps

1. **Claim it**: open an issue naming the block, so two people do not draft the same one.
2. **Collect the sources into one file**: the sections as this corpus holds them, the full operative text of
   any bill, and the agency's published figures with the page and date for each.
3. **Fix the scope in one sentence** and list what is left out. Facts the block does not decide are inputs.
4. **Draft the Lean.**
   - Exact arithmetic in a small unit. No rounding inside a rule.
   - One definition per statutory element, with the section and the words it rests on in its comment.
   - Every point the text does not settle becomes a switch (see `Reading` and `Age80`), never a silent choice.
   - Law and bill are two values of one `Version` type, so they are compared on the same facts.
5. **Prove something about every person**, not only examples: nobody loses, a cap, a boundary, a monotone
   input. State the condition and prove a witness when it fails.
6. **Test against published figures.** Every published rate in scope is an `example`. Say which figures have no published counterpart.
7. **Blind second reading.** A fresh agent gets only the source file and the input list, writes the formula
   and computes at least ten cases. Put the cases that agree into the Lean as tests; investigate each that does not.
8. **Adversarial review.** Another fresh agent gets the Lean and the sources and is told to find where they
   differ: rates, unstated choices, comments that claim more than the theorem, missing exclusions.
9. **Write `blocks/<id>.md`** with the same headings as the worked example. "Open questions for a human check" is the part reviewers read.
10. **Human check.** A named person answers the open questions against the official text. Record who and when in the block file.

## What a block must not do

- Present whole-shekel amounts as official where the rounding rule is not published.
- Say "nobody" without saying who is in scope.
- Call a drafting gap a finding before a lawyer has read it.
