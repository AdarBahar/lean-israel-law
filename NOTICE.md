# Notice on sources and licences

- **Code** in this repository (`IlLaw/Basic.lean`, `tools/`, `site-src/`)
  is under the MIT licence, see `LICENSE`.
- **Generated data** (`IlLaw/Index.lean`, `Gen/`, `results/`, `docs/data/`)
  is derived from the source markup of the open law book
  (ספר החוקים הפתוח) on Hebrew Wikisource, which its editors publish under
  CC BY-SA 4.0. The generated data is offered under the same licence.
  Attribution: the editors of the open law book, he.wikisource.org.
- **Registry data** (law names, ids and validity status) comes from the
  Knesset's national legislation database through its open data API.
- **Method** follows richardsondx/lean-canadian-law (MIT) and Lexifina's
  lean-us-law. `IlLaw/Basic.lean` keeps the shape of `CaLaw/Basic.lean`.

This project is not affiliated with the Knesset, the Ministry of Justice,
Wikimedia, or the projects named above. It is not legal advice and it is
not an official text of any law.
