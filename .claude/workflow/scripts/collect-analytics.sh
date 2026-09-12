#!/usr/bin/env bash
# Pure run analytics for the Tamdoma workspace. Re-run any time; overwrites the outputs.
# Sources: every subagent transcript under the Claude scratch task dirs, plus the orchestrator session JSONL.
# Outputs (this directory):
#   agent-runs.tsv   one row per agent run
#   tool-calls.tsv   one row per (agent, tool) with counts and result bytes
#   big-results.tsv  every tool result over 8 KB (what fills context)
#   summary.md       totals and derived ratios
set -u

OUT="${TAMDOMA_ANALYTICS_OUT:-$(cd "$(dirname "$0")" && pwd)}"
PROJ_SLUG="${TAMDOMA_ANALYTICS_PROJECT:-$(pwd | sed 's/[^a-zA-Z0-9]/-/g')}"
TASK_GLOB="/tmp/claude-1000/$PROJ_SLUG/*/tasks/*.output"
SESSION_DIR="$HOME/.claude/projects/$PROJ_SLUG"
REPO="$(cd "$OUT/../../.." && pwd)"
PAGES_DIR="$REPO/.spec/workspaces/website/deliverables/writing/write-content/dr-maintenance"

printf 'agent_id\tlabel\tstarted\tended\tminutes\tturns\ttool_calls\tinput_tokens\tcache_read\tcache_create\toutput_tokens\tmax_context\tfiles_written\tresult_bytes\tsubroutines_read\thandoff\n' > "$OUT/agent-runs.tsv"
printf 'agent_id\ttool\tcalls\tresult_bytes\n' > "$OUT/tool-calls.tsv"
printf 'agent_id\tbytes\ttool\ttarget\n' > "$OUT/big-results.tsv"

for f in $TASK_GLOB "$SESSION_DIR"/*/subagents/*.jsonl; do
  [ -f "$f" ] || continue
  head -c1 "$f" | grep -q '{' || continue   # skip background Bash outputs, only agent JSONL transcripts
  id="$(basename "$f" .output)"; id="${id%.jsonl}"; id="${id#agent-}"
  # The same run can appear as tasks/<id>.output and subagents/agent-<id>.jsonl; count it once.
  grep -q "^$id	" "$OUT/agent-runs.tsv" && continue
  label="$(jq -r 'select(.type=="user") | .message.content | if type=="string" then . else (map(.text // "") | join("")) end' "$f" 2>/dev/null | { grep -o 'handoffs/[^ ]*\.json' || true; } | head -1 | sed 's#handoffs/##; s#\.json##')"
  [ -n "$label" ] || label="(no handoff)"
  sub_read="$(jq -r 'select(.type=="assistant") | .message.content[]? | select(.type=="tool_use" and .name=="Read") | .input.file_path // empty' "$f" 2>/dev/null | grep -c '/subroutines/')"
  handoff="$label"
  if [ "$handoff" = "(no handoff)" ]; then
    handoff="$(grep -o 'handoffs/[^ "\\]*\.json' "$f" | head -1 | sed 's#handoffs/##; s#\.json##')"
    [ -n "$handoff" ] || handoff="(no handoff)"
  fi
  # Pair each tool_use with its tool_result by id to attribute result bytes to tools.
  jq -r '
    if .type=="assistant" then
      (.message.content[]? | select(.type=="tool_use") | "USE\t\(.id)\t\(.name)\t\((.input.file_path // .input.command // .input.pattern // "") | tostring | .[0:120] | gsub("\t";" ") | gsub("\n";" "))")
    elif .type=="user" then
      (.message.content[]? | select(.type=="tool_result") | "RES\t\(.tool_use_id)\t\((.content | if type=="string" then length else (map(.text // "") | join("") | length) end))")
    else empty end' "$f" 2>/dev/null > "$OUT/.pairs.$id"
  awk -F'\t' -v id="$id" -v out="$OUT" '
    $1=="USE" { tool[$2]=$3; target[$2]=$4; calls[$3]++ }
    $1=="RES" { bytes[tool[$2]]+=$3; total+=$3; if ($3>8192) printf "%s\t%d\t%s\t%s\n", id, $3, tool[$2], target[$2] >> (out "/big-results.tsv") }
    END { for (t in calls) printf "%s\t%s\t%d\t%d\n", id, t, calls[t], bytes[t] >> (out "/tool-calls.tsv") }' "$OUT/.pairs.$id"
  rm -f "$OUT/.pairs.$id"
  # One row per API request: the transcript repeats the usage object for every streamed chunk, so key by message id.
  jq -r 'select(.type=="assistant") | "\(.message.id) \(.message.usage.input_tokens // 0) \(.message.usage.cache_read_input_tokens // 0) \(.message.usage.cache_creation_input_tokens // 0) \(.message.usage.output_tokens // 0)"' "$f" 2>/dev/null \
    | awk -v id="$id" -v label="$label" -v f="$f" -v out="$OUT" -v sr="$sub_read" -v ho="$handoff" '
      { if (!($1 in ri)) n++; ri[$1]=$2; rc[$1]=$3; rw[$1]=$4; if ($5>ro[$1]) ro[$1]=$5 }
      END {
        for (k in ri) { i+=ri[k]; cr+=rc[k]; cc+=rw[k]; o+=ro[k]; ctx=ri[k]+rc[k]+rw[k]; if (ctx>mx) mx=ctx }
        cmd="jq -r \"select(.timestamp) | .timestamp\" \"" f "\" | sort | sed -n \"1p;\\$p\""; cmd | getline s; cmd | getline e; close(cmd)
        cmd2="jq -r \"select(.type==\\\"assistant\\\") | .message.content[]? | select(.type==\\\"tool_use\\\") | .name\" \"" f "\" | wc -l"; cmd2 | getline tc; close(cmd2)
        cmd3="jq -r \"select(.type==\\\"assistant\\\") | .message.content[]? | select(.type==\\\"tool_use\\\" and .name==\\\"Write\\\") | .input.file_path\" \"" f "\" | grep -c deliverables"; cmd3 | getline fw; close(cmd3)
        cmd4="awk -F\"\\t\" -v a=" id " \"\\$1==a {b+=\\$4} END {print b+0}\" \"" out "/tool-calls.tsv\""; cmd4 | getline rb; close(cmd4)
        cmd5="date -d \"" e "\" +%s"; cmd5 | getline es; close(cmd5)
        cmd6="date -d \"" s "\" +%s"; cmd6 | getline ss; close(cmd6)
        printf "%s\t%s\t%s\t%s\t%.1f\t%d\t%d\t%d\t%d\t%d\t%d\t%d\t%d\t%d\t%d\t%s\n", id, label, s, e, (es-ss)/60, n, tc, i, cr, cc, o, mx, fw, rb, sr, ho >> (out "/agent-runs.tsv")
      }'
done

# Orchestrator session usage (the main conversation).
ORCH="$(ls -t "$SESSION_DIR"/*.jsonl 2>/dev/null | head -1)"
if [ -n "$ORCH" ]; then
  jq -r 'select(.type=="assistant") | "\(.message.id) \(.message.usage.input_tokens // 0) \(.message.usage.cache_read_input_tokens // 0) \(.message.usage.cache_creation_input_tokens // 0) \(.message.usage.output_tokens // 0)"' "$ORCH" \
    | awk -v out="$OUT" '{ if (!($1 in ri)) n++; ri[$1]=$2; rc[$1]=$3; rw[$1]=$4; if ($5>ro[$1]) ro[$1]=$5 } END { for (k in ri) { i+=ri[k]; cr+=rc[k]; cc+=rw[k]; o+=ro[k]; ctx=ri[k]+rc[k]+rw[k]; if (ctx>mx) mx=ctx }; printf "orchestrator\t(main session)\t\t\t\t%d\t\t%d\t%d\t%d\t%d\t%d\t\t\t\t\n", n, i, cr, cc, o, mx >> (out "/agent-runs.tsv") }'
fi

{
  echo "# Run analytics (generated $(date -u +%Y-%m-%dT%H:%M:%SZ))"
  echo
  echo "Pages on disk: $(find "$PAGES_DIR" -name '*.md' 2>/dev/null | grep -v manifest | wc -l), words: $(find "$PAGES_DIR" -name '*.md' -not -name '*manifest*' -print0 2>/dev/null | xargs -0 -r cat | wc -w)"
  echo
  echo "## Per run"
  echo
  echo '| label | min | turns | tools | cache_read | cache_create | output | max ctx | files | result KB | subroutines_read |'
  echo '|---|---|---|---|---|---|---|---|---|---|---|'
  tail -n +2 "$OUT/agent-runs.tsv" | awk -F'\t' '{ printf "| %s | %s | %s | %s | %s | %s | %s | %s | %s | %d | %d |\n", $2, $5, $6, $7, $9, $10, $11, $12, $13, $14/1024, $15 }'
  echo
  echo "## Totals (agents only)"
  tail -n +2 "$OUT/agent-runs.tsv" | awk -F'\t' '$1!="orchestrator" { cr+=$9; cc+=$10; o+=$11; fw+=$13; n++ } END { printf "\nruns=%d cache_read=%d cache_create=%d output=%d files_written=%d\n", n, cr, cc, o, fw; if (fw>0) printf "per file: cache_read=%d cache_create=%d output=%d\n", cr/fw, cc/fw, o/fw }'
  echo
  echo "## Tool result bytes by tool (all agents)"
  echo
  tail -n +2 "$OUT/tool-calls.tsv" | awk -F'\t' '{ c[$2]+=$3; b[$2]+=$4 } END { for (t in c) printf "%s calls=%d bytes=%d\n", t, c[t], b[t] }' | sort -t= -k3 -rn
  echo
  echo "## Largest tool results (top 25)"
  echo
  tail -n +2 "$OUT/big-results.tsv" | sort -t$'\t' -k2 -rn | head -25 | awk -F'\t' '{ printf "%7d KB  %-6s %s\n", $2/1024, $3, $4 }'
} > "$OUT/summary.md"

echo "wrote $OUT/{agent-runs.tsv,tool-calls.tsv,big-results.tsv,summary.md}"
