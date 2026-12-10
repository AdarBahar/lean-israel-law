# Roadmap

## Done in v1

- Structure: every law, ordinance, regulation and order in the Hebrew
  Wikisource open law book, as Lean 4 data.
- Kernel-proved reference checks: internal references and
  references to other instruments.
- Executable checks: duplicate section numbers, subdivision-level
  references, references to laws the Knesset registry marks as no
  longer in force, and coverage of the Knesset registry.
- A static site built from the results.

## Follow-ups, deliberately left out of v1

1. **Rules layer.** Executable rules written from the text of
   specific laws, with properties proved about them. Candidates:
   National Insurance benefits (old-age pension, child allowance,
   income support) and income tax credit points. This is what the
   Canadian project does for the Canada Workers Benefit and OAS/GIS.
2. **Contributor machinery.** A claim desk for blocks of rules, a
   leaderboard, and sponsor tiers, as on law.nshipyard.com.
3. **Definition-reference checks.** The Canadian XML tags each use
   of a defined term. The Wikisource markup does not, so this needs
   a pattern-based finder: collect the terms each law defines
   (`"term" - ...` in a definitions section), then find uses of
   quoted terms that no reachable definition covers.

## Other ideas

- Plain-text references: citations written in words with no link
  markup ("סעיף 12 לחוק העונשין").
- A second text source to compare against, so that a fault can be
  attributed to the law or to the transcription.
- English translations where official ones exist (Basic Laws).
- Amendment history from the Knesset registry's 61,000 amendment
  records, joined to sections.
