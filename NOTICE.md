# Sources and licences

## Software and documentation

The original software and documentation are available under the
[MIT License](LICENSE) (SPDX `MIT`). This includes the hand-written Lean
modules, build and analysis tools, website code and contributor materials.
Retain the copyright and permission notices when redistributing the software.

## Adapted corpus

The editors of the [Hebrew Wikisource open law book](https://he.wikisource.org/wiki/ספר_החוקים_הפתוח)
maintain the source markup. This project extracts section structure, indexes
titles, decodes links, identifies quoted terms and compiles amendment notes.
The derived corpus in `IlLaw/Index.lean`, `Gen/`, the data tables in
`results/` and the corpus files in `docs/data/` is shared under
[Creative Commons Attribution-ShareAlike 4.0 International](https://creativecommons.org/licenses/by-sa/4.0/)
(SPDX `CC-BY-SA-4.0`). The [licence text](LICENSES/CC-BY-SA-4.0.txt)
is included in the repository.

When sharing adapted material, credit the editors, link the licence, describe
your changes and share your adaptation under the same or a compatible licence.
The instrument browser links to the exact source revision of each page.
A reusable credit for this snapshot follows.

> Adapted by Lean Israel Law from the Hebrew Wikisource open law book,
> by its contributing editors. Changes include structural parsing, citation
> analysis and extraction of amendment notes.
> [Source](https://he.wikisource.org/wiki/ספר_החוקים_הפתוח) ·
> [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

## Other sources

Registry names, identifiers and status come from the
[Knesset national legislation database](https://main.knesset.gov.il/apps/legislation/main/laws).
The calculators cite the National Insurance Institute and the Israel Tax Authority.
The instrument browser links to Knesset-hosted unofficial translations.
Each source retains its own terms for its original publications.

The method follows [Lean Canadian Law](https://github.com/richardsondx/lean-canadian-law)
and [lean-us-law](https://github.com/lexifina/lean-us-law).
`IlLaw/Basic.lean` follows the structure of `CaLaw/Basic.lean`.
This independent project provides research tools. Official publications and
agency decisions govern the application of the law.
