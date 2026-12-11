#!/bin/sh
# Build the library (Basic, Index), then kernel-check every shard.
# A shard passes when `lake env lean <shard>` exits 0 with no output:
# every `decide +kernel` theorem in it has been accepted by the kernel.
# Usage: sh tools/build-all.sh [jobs]   (default 4)
# Each pass marker records the exact reference inputs for this run.
# Exit status: 0 only if every shard passed.
cd "$(dirname "$0")/.."
JOBS="${1:-4}"
mkdir -p build
PROOF_INPUTS=$(python3 tools/proof_inputs.py) || exit 1
export PROOF_INPUTS
echo "proof inputs sha256: $PROOF_INPUTS"
lake build IlLaw || exit 1
ls Gen/shard-*.lean | xargs -P "$JOBS" -I{} sh -c '
  b="build/$(basename "$1")"
  if [ -f "$b.ok" ] && [ "$(cat "$b.ok")" = "$PROOF_INPUTS" ]; then
    echo "PASS $1 (already checked)"
  elif lake env lean "$1" >"$b.log" 2>&1 && [ ! -s "$b.log" ]; then
    echo "$PROOF_INPUTS" >"$b.ok"
    echo "PASS $1"
  else
    echo "FAIL $1"
    exit 1
  fi' _ {} || exit 1
TOTAL=$(ls Gen/shard-*.lean | wc -l | tr -d " ")
OK=0
for f in Gen/shard-*.lean; do
  b="build/$(basename "$f")"
  if [ -f "$b.ok" ] && [ "$(cat "$b.ok")" = "$PROOF_INPUTS" ]; then OK=$((OK + 1)); fi
done
echo "BUILD-ALL DONE: $OK of $TOTAL shards passed"
[ "$TOTAL" -gt 0 ] && [ "$OK" -eq "$TOTAL" ] || exit 1
[ "$PROOF_INPUTS" = "$(python3 tools/proof_inputs.py)" ] || exit 1
echo "exit status: 0"
