#!/usr/bin/env bash
# Sync manifest unit statuses from files on disk. Orchestrator-run after each execution round.
# Usage: sync-manifest.sh <manifest>
# Output dir = manifest output_dir: key resolved relative to the manifest dir, else the
# manifest dir itself. A unit whose <output_dir>/<path> exists becomes complete; any
# other unit becomes pending. Never emits in_progress.
set -eu
[ "$#" -eq 1 ] || { echo "usage: sync-manifest.sh <manifest>" >&2; exit 2; }
M="$1"

repo=$(git rev-parse --show-toplevel)
cd "$repo"

case "$M" in
  "$repo"/*) m_abs="$M" ;;
  /*) m_abs="$repo/${M#/}" ;;
  *) m_abs="$repo/$M" ;;
esac

manifest_dir=$(dirname "$m_abs")
outdir_key=$(bun -e 'const y=require("js-yaml"),f=require("fs");const d=y.load(f.readFileSync(process.argv[1],"utf8"));process.stdout.write(d && d.output_dir ? String(d.output_dir) : "")' "$m_abs")
case "$outdir_key" in
  "") outdir="$manifest_dir" ;;
  /*) outdir="$repo/${outdir_key#/}" ;;
  *) outdir="$manifest_dir/$outdir_key" ;;
esac

tmp="${m_abs}.sync"
awk -v outdir="$outdir" '
  /^[a-zA-Z_]/ { inunit=0 }
  /^- unit_id:/ { inunit=1; unitpath="" }
  inunit && /^  path:/ { unitpath=$2 }
  inunit && /^  status:/ {
    exists = (system("test -f \"" outdir "/" unitpath "\"") == 0)
    print "  status: " (exists ? "complete" : "pending"); next
  }
  /^updated:/ { print "updated: \x27" strftime("%Y-%m-%dT%H:%M:%SZ", systime(), 1) "\x27"; next }
  { print }
' "$m_abs" > "$tmp"
cat "$tmp" > "$m_abs"
rm -f "$tmp"
grep -E '^  status:' "$m_abs" | sort | uniq -c
