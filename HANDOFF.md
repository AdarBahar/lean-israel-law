# Handoff: where this stands (paused 2026-12-09)

Delete this file once the work below is done.

## Done

- Pipeline: `tools/fetch.py`, `parse.py`, `refs.py`, `generate.py`,
  `checks.py`, `make-site.py`. All run end to end.
- Lean model (`IlLaw/Basic.lean`), title index, 64 generated shards in `Gen/`.
- Executable checks and `results/` (counts and fault CSVs).
- Site in `docs/` (Hebrew and English), README rendered from
  `tools/README.template.md`.

## Not done

1. **The full proof run has not completed.** 4 of 64 shards were
   kernel-checked with no errors (shards 4 to 7 or thereabouts; the
   `.ok` markers live in the uncommitted `build/` folder, so treat it as
   0 of 64 on a new machine). No shard has failed.
2. `results/build-log.txt` does not exist yet. Until it does, the site
   shows "Proof run not recorded" and the README shows `?` minutes.
3. Nothing has been pushed to GitHub. Target: the `matanpaul` account,
   repository `lean-israel-law`.

## The memory problem to solve first

Each `lean` process on a shard uses several GB (one reached 9 GB) and
about 190 threads. `ps` RSS under-reports this on macOS because the
memory is compressed; use `top -o mem` or `/usr/bin/time -l`. Ten at
once thrashed a 24 GB laptop. Six at once finished the first shards
in about 4 minutes each.

Next steps, in order:

1. Measure one shard: `/usr/bin/time -l lake env lean -j 1 Gen/shard-07.lean`
   (peak memory footprint and wall time).
2. Pick a job count that fits the machine's RAM. If memory is still
   high, the likely cause is the external check walking the title
   index (`titles` is 16 chunks joined with `++`, about 6,200 strings,
   looked up once per reference). Options: more shards (raise `SHARDS`
   in `tools/generate.py`), or add `-j 1` / `-M` to the `lean` call in
   `tools/build-all.sh`.
3. `sh tools/build-all.sh <jobs>` until it prints
   `BUILD-ALL DONE: 64 of 64 shards passed`.
4. Write `results/build-log.txt` from `build/build-all.out`, including
   a line `wall-clock minutes: N` (make-site.py reads it), and correct
   the sentence in `tools/README.template.md` that says "ten shards at
   a time on a 12-core laptop" to what was actually run.
5. `python3 tools/make-site.py`, commit, push.

## Setting up on another machine

```sh
brew install elan-init          # Lean toolchain manager
python3 tools/fetch.py          # sources into source/ (470 MB dump)
python3 tools/parse.py && python3 tools/refs.py
python3 tools/generate.py       # only if the dump is newer; this rewrites Gen/
python3 tools/checks.py
```

If the Wikimedia dump has rolled forward since 2026-12-01, the
regenerated `Gen/` and the counts will differ slightly from what is
committed. That is fine; commit the new ones together.

## Follow-ups after v1 (see ROADMAP.md)

Rules layer, contributor tools, definition-reference checks.
