# Contributing

Run the site from a checkout with Python 3.9 or later.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Open the [claim desk](http://127.0.0.1:8000/contribute.html).
Check for an open claim, then use **Claim block** to prepare an issue.
Include a section, a primary source and two boundary cases. Submit it on
GitHub and wait for the maintainer to assign the issue before starting.

## Claims and credit

The issue assignment records who is working on a block. Maintainers keep
[the desk](site-src/contributions.json) in sync on each site build.

- For an available block, set a stable `id` and descriptions in `he` and `en`.
- When assigning a block, add the GitHub handle as `owner` and the issue
  number as `issue`. Remove both fields to release it.
- After merging, record the full 40-character commit hash as `merged`.
  The leaderboard counts one accepted block per entry and links its commit.
- To offer support, choose source review, rule development or build resources
  on the desk. The links prepare an issue describing an in-kind offer.

## Develop and check a change

Install [elan](https://github.com/leanprover/elan) for the pinned Lean version.
From the repository root, run the following for a rule or website change.

```sh
lake build IlLaw
python3 -m unittest discover -s tools -p 'test_*.py'
python3 tools/make-site.py --ui-only
```

The fast site build uses the committed snapshot. It evaluates
[the Lean rules](IlLaw/Rules.lean) through [the table exporter](tools/ExportRules.lean).
Edit pages in `site-src/` and the README in `tools/README.template.md`.
Commit the rebuilt website with the change. Check both Hebrew and English,
including a narrow screen.

For a rule, specify who qualifies as an input, identify the section and
effective date, link the agency table and document exclusions. Prove at least
one meaningful property and give examples at each boundary. The browser
should display the values exported by Lean. For corpus changes, follow the
[full build](README.md#reproduce) and provide a small regression example
with the original source line or revision.

Contributions follow the [repository licences](NOTICE.md). Include
attribution and permission information for any additional source material.
