# Chart: declared-output-window-scope

## Destination
A declared-output window admits only its own worker's writes, and a finished background skill leaves no window behind.

## Forks taken
- [window-admission](forks/window-admission.md): a window admits only writes carrying an agent_id; main-session writes into skill output trees always refused, live CLI capture first (operator A, 2026-09-19)

## Fog
None.

## Off route
- Seed #30 (gates and phase never run after a background launch): already delivered by leaf `subagent-stop-completion` (issues/closed/batch-slot-pool, source #15). The report names `isAsyncSkillLaunch`, removed in 1865e8bd3 on 2026-09-13; today `posttool-skill.ts` binds the forked receipt and `subagentstop-skill.ts` runs `completeDispatch` (window close, log record, gates, progression). Live evidence: the reporting consumer's current bundle carries the SubagentStop hook, and its hook state shows three dispatches claimed by agent id and zero open windows. Closed at intake, no leaf.
- Seed #16: already in chart hooks-test-isolation (closed at intake there).

## Territory map
- `validate-orchestrator-work.ts:306-317`: a Write into a skill output tree is admitted when any live window covers the path; no caller identity is consulted.
- `hook-state-tracking.ts:334-339`: a window covers `exact_paths` (log) and every descendant of `directory_roots` (`outputs.deliverable_dir`).
- `declared-output-window.ts:22-32`: authority is built from the handoff only; batch handoffs also carry per-unit `output_path` (`make-batch-handoffs.sh:106,140`) which the window ignores.
- Lock from chart output-path-guards: the window grants only `log_path` and `deliverable_dir`; `run_root` grants nothing. A stricter window was named there as new intake, which is this chart.
- Host: hook input carries `agent_id`/`agent_type` only inside a subagent (Agent SDK hooks doc, read 2026-09-19); the dispatch record already stores the bound agent id, but binding lands on the PostToolUse receipt, which in `-p` mode can arrive after the worker's first writes (learnings/history/2026-09-18-forked-receipt-background-optional-taskstop-no-subagentstop.md).

Handed off 2026-09-19
