#!/usr/bin/env bash
# usage: step.sh <logfile> <command description> -- cmd args...
LOG="$1"; DESC="$2"; shift 3
{ echo "command: $DESC"; echo "started: $(date -u +%FT%TZ)"; echo "----"; } > "$LOG"
START=$EPOCHREALTIME
"$@" >> "$LOG" 2>&1
CODE=$?
END=$EPOCHREALTIME
{ echo "----"; echo "exit: $CODE"; awk -v a="$START" -v b="$END" 'BEGIN{printf "wall_seconds: %.1f\n", b-a}'; } >> "$LOG"
exit $CODE
