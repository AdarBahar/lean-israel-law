#!/bin/sh
# Build the library (Basic, Index), then kernel-check every shard.
# A shard passes when `lake env lean <shard>` exits 0 with no output:
# every `decide +kernel` theorem in it has been accepted by the kernel.
# Usage: sh tools/build-all.sh [jobs]   (default 4)
# A shard that already passed (build/<shard>.ok, newer than the shard)
# is not checked again. Delete build/*.ok to force a full run.
# Exit status: 0 only if every shard passed.
cd "$(dirname "$0")/.."
JOBS="${1:-4}"
mkdir -p build
lake build IlLaw || exit 1
ls Gen/shard-*.lean | xargs -P "$JOBS" -I{} sh -c '
  b="build/$(basename "$1")"
  if [ -f "$b.ok" ] && [ "$b.ok" -nt "$1" ]; then echo "PASS $1 (already checked)"; exit 0; fi
  if lake env lean "$1" >"$b.log" 2>&1 && [ ! -s "$b.log" ]; then touch "$b.ok"; echo "PASS $1"; else echo "FAIL $1"; fi' _ {}
TOTAL=$(ls Gen/shard-*.lean | wc -l | tr -d " ")
OK=0
for f in Gen/shard-*.lean; do
  b="build/$(basename "$f")"
  if [ -f "$b.ok" ] && [ "$b.ok" -nt "$f" ]; then OK=$((OK + 1)); fi
done
echo "BUILD-ALL DONE: $OK of $TOTAL shards passed"
[ "$OK" -eq "$TOTAL" ]
