# Brief: selection-writer-message

## What

The hook `.claude/hooks/pretool/pretool-bash-lease.ts` keeps refusing every Bash call from a helper agent (hook input with `agent_id`) whose command names `select-mockup.ts`, exactly as today. Only its message changes: it tells the helper to read the file with the Read or Grep tool, which this hook does not watch. The match, the exit, the code `selection-writer` and the block-ledger row stay; the ledger diagnostic carries the new message text.

## Why

All 7 refusals on record were helpers reading the file with `grep`, `cat` or `sed`, and the message gives no way forward: two sessions retried a Bash read within 6 and 22 seconds of the refusal. No text rule was found that lets reads through while keeping every known launch refused (issues/chart/framework-check-review/forks/named-removals.md, Final-shape check), so the operator chose to keep the refusal and fix the message (forks/selection-guard.md, Taken 1a).

## Done-criteria

1. A Bash call with `agent_id` whose command names `select-mockup.ts` is still refused with code `selection-writer` and the `[tamdoma][BLOCK][selection-writer]` prefix, and its message names the Read and Grep tools as the way to read the file and names no way to copy, rename, move or run the script.
2. The same command without `agent_id` still passes, and a helper Bash call that does not name the script still passes.
