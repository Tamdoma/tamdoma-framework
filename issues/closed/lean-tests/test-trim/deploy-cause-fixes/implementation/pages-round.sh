#!/bin/bash
# Scratch driver (deploy-cause-fixes D3): runs <instances> concurrent copies
# of test:cf-pages-deploy from <copy-root> plus CPU burners, mirroring the
# retired leaf's rescue-u3-verifyrep contention shape. Prints per-instance
# exit codes, timeout-red lines and the slowest test timings to stdout.
# Usage: pages-round.sh <master-copy> <work-dir> <instances> <burners>
set -u
MASTER="$1"
WORK="$2"
INSTANCES="$3"
BURNERS="$4"
mkdir -p "$WORK"

pids=()
cleanup() {
  kill "${pids[@]}" 2>/dev/null
  wait 2>/dev/null
}
trap cleanup EXIT

for i in $(seq 1 "$INSTANCES"); do
  rsync -a --delete "$MASTER/" "$WORK/inst$i/" &
  pids+=($!)
done
wait
pids=()

for b in $(seq 1 "$BURNERS"); do
  (while :; do :; done) &
  pids+=($!)
done

declare -a lanes=()
for i in $(seq 1 "$INSTANCES"); do
  (cd "$WORK/inst$i" && env -u NODE_ENV bun run test:cf-pages-deploy > "$WORK/inst$i.out" 2>&1; echo $? > "$WORK/inst$i.exit") &
  lanes+=($!)
done
for p in "${lanes[@]}"; do wait "$p"; done

overall=0
for i in $(seq 1 "$INSTANCES"); do
  code=$(cat "$WORK/inst$i.exit" 2>/dev/null || echo missing)
  echo "instance$i exit $code"
  [ "$code" = "0" ] || overall=1
done
echo "--- timeout-red lines:"
grep -h 'timed out after [0-9]*ms' "$WORK"/inst*.out 2>/dev/null | sort | uniq -c | head -10
echo "--- slowest tests per instance:"
for i in $(seq 1 "$INSTANCES"); do
  echo "instance$i:"
  grep -oE '\[(pass|fail)\)[^\[]*\[[0-9]+\.[0-9]+ms\]' "$WORK/inst$i.out" 2>/dev/null | grep -oE '\[[0-9]+\.[0-9]+ms\]$' | sort -rn | head -3
  grep -hE '^\(pass\)|^\(fail\)' "$WORK/inst$i.out" 2>/dev/null | sed -E 's/.*\[([0-9]+\.[0-9]+ms)\]$/\1/' | sort -rn | head -3
done
echo "--- totals:"
grep -h 'Ran .* tests' "$WORK"/inst*.out 2>/dev/null | head -5
exit "$overall"
