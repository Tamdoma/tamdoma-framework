#!/usr/bin/env bash
# Probe observed fork concurrency. A bash script cannot invoke the Skill tool, so
# this splits into prepare (prints the dispatch block an agent executes) and
# report (sweeps the timestamp logs the probe skill writes).
# Usage:
#   probe-fork-concurrency.sh prepare <run-dir> [N=6]
#   probe-fork-concurrency.sh report <run-dir>
# Result line: fork-concurrency <YYYY-MM-DD> <claude-code-version> flat=<n> nested=<n>
# The operator appends that line to learnings/LESSONS.md.
set -eu

repo=$(git rev-parse --show-toplevel)
fixture_dir="$repo/.claude/skills/_shared/test-fork-probe"

usage() {
  echo "usage: probe-fork-concurrency.sh prepare <run-dir> [N] | report <run-dir>" >&2
  exit 2
}

prepare() {
  run_dir="$1"
  n="${2:-6}"
  mkdir -p "$run_dir"
  run_dir_abs=$(cd "$run_dir" && pwd)
  printf '%s\n' "$run_dir_abs" > "$fixture_dir/run-dir"
  cat <<EOF
Dispatch block for the agent to execute. The probe skill reads its run directory
from .claude/skills/_shared/test-fork-probe/run-dir (written above) and writes
<run-dir>/<name>.log holding start/end epoch-ns lines.

Message 1 (flat fan-out): send these $n Skill calls in ONE message.
EOF
  i=1
  while [ "$i" -le "$n" ]; do
    printf '  Skill(skill="test-fork-probe", args="flat-%s")\n' "$i"
    i=$((i + 1))
  done
  cat <<'EOF'

Message 2 (nested fan-out): send these 2 Skill calls in ONE message. Each
dispatcher fork invokes Skill(test-fork-probe) twice with the listed args.
EOF
  j=1
  while [ "$j" -le 2 ]; do
    printf '  Skill(skill="test-fork-probe", args="dispatcher-d%s") -> invokes:\n' "$j"
    i=1
    while [ "$i" -le 2 ]; do
      printf '    Skill(skill="test-fork-probe", args="nested-d%s-%s")\n' "$j" "$i"
      i=$((i + 1))
    done
    j=$((j + 1))
  done
  cat <<EOF

After both messages complete, run:
  probe-fork-concurrency.sh report $run_dir_abs
EOF
}

# Sweep-line max overlap over <dir>/<pattern> logs holding "start <ns>" and
# "end <ns>" lines. Ends sort before starts at equal timestamps (half-open).
max_overlap() {
  dir="$1"
  pattern="$2"
  shopt -s nullglob
  files=("$dir"/$pattern)
  shopt -u nullglob
  if [ "${#files[@]}" -eq 0 ]; then
    echo 0
    return
  fi
  awk '/^start / { print $2, 1 } /^end / { print $2, -1 }' "${files[@]}" \
    | sort -k1,1n -k2,2n \
    | awk '{ c += $2; if (c > m) m = c } END { print m + 0 }'
}

report() {
  run_dir="$1"
  flat=$(max_overlap "$run_dir" 'flat-*.log')
  nested=$(max_overlap "$run_dir" 'nested-*.log')
  version=$(claude --version 2>/dev/null | head -1 || true)
  version=${version:-unknown}
  printf 'fork-concurrency %s %s flat=%s nested=%s\n' "$(date +%F)" "$version" "$flat" "$nested"
}

case "${1:-}" in
  prepare) [ "$#" -ge 2 ] && [ "$#" -le 3 ] || usage; prepare "$2" "${3:-}" ;;
  report) [ "$#" -eq 2 ] || usage; report "$2" ;;
  *) usage ;;
esac
