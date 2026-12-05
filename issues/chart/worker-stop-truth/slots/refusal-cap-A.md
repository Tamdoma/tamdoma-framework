# refusal-cap, slot A notes (blind)

Pick 1a, host `stop_hook_active`. The probe (ec6c3928) shows exactly the needed bit: false on the first stop, true on the stop after the block. It adds no state, no write on a refused stop (the base shape writes no stop event for it), and it caps per worker continuation, which is the unit the host blocks. Cost: depends on a host field; a semantics change shows as a red unit test on a recorded payload (stop 2 of the probe, `stop_hook_active: true`, must be allowed).

Rejected. 1b: a new field on the dispatch record written by an observer hook, plus a write path on the very stop the base shape keeps unrecorded; held (unbound) stops cannot carry it anyway. 1c: stacks 1b on 1a (operator: "No stacking code on top of code").

Evidence. better-than-training: probe ec6c3928 stops.jsonl, 2026-12-03; https://code.claude.com/docs/en/hooks, 2026-12-03 ("`stop_hook_active` ... `true` when Claude Code is already continuing as a result of a stop hook"; block + reason keeps the subagent running); hook-state-tracking.ts `evaluateAgentStopOnMap` attributes `shell-running` only to the worker's own `launched_shells`, so the parent-scoped `background_tasks` list cannot refuse a worker for a sibling's shell (the #848 parallel case).

Pitfalls. (1) The 8 s hook timeout: the refusal decision must be made before `waitForForkComplete` waits; a timed-out hook allows the stop, so the worst case is today's behaviour. Removed by the plan placing the pre-judge first, proven by a unit test. (2) A worker that ignores the refusal: stop 2 is allowed and recorded as today (NO_LOG, or suspension plus the stall notice). Kept, not new. (3) The worker must find the stop tool: the refusal text names `TaskStop` and each shell id; the probe's Haiku found it through ToolSearch unaided, naming it removes the search. (4) A held stop (dispatch not yet bound) has no declared log to check: it is not refused and ends as today.

Question the fork does not ask: none material. Whether the existing stall notice goes: no, it is the record for the capped case.
