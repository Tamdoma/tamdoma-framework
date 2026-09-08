#!/usr/bin/env bash
# Sync manifest unit statuses from files on disk. Orchestrator-run after each execution round.
# Usage: sync-manifest.sh <manifest.yaml> <output_dir>
# A unit whose <output_dir>/<path> exists becomes complete; any other unit becomes pending.
set -eu
manifest="$1"
outdir="$2"
tmp="${manifest}.sync"
awk -v outdir="$outdir" '
  /^- unit_id:/ { inunit=1; unitpath="" }
  inunit && /^  path:/ { unitpath=$2 }
  inunit && /^  status:/ {
    exists = (system("test -f \"" outdir "/" unitpath "\"") == 0)
    print "  status: " (exists ? "complete" : "pending"); next
  }
  /^updated:/ { print "updated: \x27" strftime("%Y-%m-%dT%H:%M:%SZ", systime(), 1) "\x27"; next }
  { print }
' "$manifest" > "$tmp"
cat "$tmp" > "$manifest"
rm -f "$tmp"
grep -E '^  status:' "$manifest" | sort | uniq -c
