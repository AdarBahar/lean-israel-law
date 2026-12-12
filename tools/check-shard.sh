#!/bin/sh
# Kernel-check one shard. Exits 0 when every `decide +kernel` theorem
# in the shard has been accepted by Lean.
# Usage: sh tools/check-shard.sh Gen/shard-17.lean
set -e
cd "$(dirname "$0")/.."
lake env lean -DwarningAsError=true "${1:?shard file}"
