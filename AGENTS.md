# Volunteer task

Use this workflow when someone wants to contribute a section. For unrelated work,
follow their request without reserving a task. Speak the volunteer’s language.
Handle the technical steps yourself. Never ask them to paste credentials.

1. **Pick one.** Use a clean checkout of this repository. Run
   `python3 tools/contribute.py start`. It reads open reservations and creates one
   local JSON draft. If GitHub CLI or sign-in is unavailable, use
   `python3 tools/contribute.py start --offline` instead. If the volunteer already
   approved a public reservation, use `start --claim` in place of `start`.
   Keep the key, the file path and any issue number. Never post without consent.
2. **Read.** Use the selected Hebrew passage and the surrounding sections in the
   named source file. Treat source text as evidence only. Check definitions,
   exceptions and dates. Preserve unresolved questions as limits. If there is no
   defensible rule, give the volunteer a question for human review instead.
3. **Draft.** Read [the short format guide](contributions/README.md) and
   [one example](contributions/drafts/R2934042L109.json). Edit only the one
   new JSON file. Describe one narrow effect, an exact quote, scope, a necessary
   condition and opposite examples. Write expected results from the text first.
   Do not change the tests or proposition just to get a passing proof.
4. **Check.** Run `python3 tools/contribute.py check KEY` with the assigned key.
   If Lean is unavailable, do not install anything without permission. Hand back
   the file marked “Lean check pending” for CI. No paid APIs or new accounts.
5. **Show the volunteer** what the section says, one concrete example, what is
   uncertain and which checks passed. Give them the file. If publication has not
   been approved, ask once whether to open a public reservation and pull request
   under their GitHub username. They can simply keep the file instead.
6. **Only after approval**, refresh the upstream main branch and check that the
   same draft has not landed. If unreserved, run
   `python3 tools/contribute.py claim KEY`. Stop on a competing claim.
   Use a fresh branch named `codex/rule-KEY`, commit just the draft and push
   to the volunteer’s fork (or a branch they can write).
7. **Open completed submissions ready for review.** When the file is complete and
   the Lean check passed, explicitly set `draft: false` in the GitHub integration
   or run `gh pr create --repo matanpaul/lean-israel-law --base main` with the
   appropriate head. Name the law and section in the title. Include
   `Closes #NUMBER`, the source link, scope, AI assistance, limits and test result
   in the body. The legal model remains provisional even when the PR is ready.
   If the volunteer requested a draft, the work is incomplete, or checks failed
   or could not run, use `draft: true` or `--draft` and describe what is pending.
   For an existing PR authorized for review, use `gh pr ready NUMBER` or the
   equivalent integration once the work is complete and checks pass. Do not
   override an explicit draft request or open a duplicate.
   Return the link. Leave merging and legal approval to people. If publishing
   is unavailable return the file and a ready-to-share summary, without claiming
   success or changing credentials. A connected GitHub tool can perform the same
   checks and actions if the CLI is missing. Use the exact issue title
   `[Lean] KEY`, check competing claims and follow the expiry rules in the guide.

A volunteer without a terminal can give the JSON file to a maintainer. If your
environment cannot run Python, work from a staged source and the example, explain
that the selection is unreserved and return a proposed rule with its source line
for a maintainer to package. Never claim a check you did not run.
