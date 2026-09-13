# Brief: run-trace-and-advance

## What
Every worker run leaves a durable trace and the workflow moves on its own after a fork finishes: the skill log's `Route` line is required by the log contract, the analytics collector records `subroutines_read` per run, the phase-sequence hook accepts the next phase in sequence after a DONE log for the current phase so the orchestrator advances without hand-editing state, and the orchestrator posts one line per completed batch while a queue drains.

## Why
There is no framework record of which subroutines ran (F17). Forked skills produce no PostToolUse completion event, so today phase advance is manual state editing (A44). Twelve queued forks left the orchestrator silent for 23 minutes.

## Done-criteria
1. The skill log contract (`.claude/workflow/skill-shape-contract.md` or the log schema it points to) requires a `Route:` line naming executed subroutines or `local-plan: <list>`; the log validator checks the line exists and every named subroutine file exists. Tests cover present, missing and unknown-file cases.
2. `issues/history/learnings-2026-09-08/analytics/collect-analytics.sh` or its successor under `.claude/workflow/scripts/` emits a `subroutines_read` column derived from Read tool calls whose path contains `/subroutines/`, and a `handoff` column so no row shows `(no handoff)` when a handoff existed.
3. The phase-sequence hook accepts a transition to the next phase in blueprint order once a DONE log exists at the current phase's `outputs.log_path`; a fixture test replays a DONE log and asserts the transition is allowed, and asserts it is blocked without the log. No PostToolUse dependency.
4. `parallel.md` (owned by orchestrator-docs-skill-lane) is amended with the one-line-per-completed-batch rule, and `posttool-core.ts` or the notification path emits that line when a background fork's task notification arrives, verified by a test on the notification handler.
5. bun run hooks:selftest, bun run hooks:parity and bun run contracts:verify all exit 0 on the leaf branch.
