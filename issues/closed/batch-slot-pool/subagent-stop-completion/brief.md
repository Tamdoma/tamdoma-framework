# Brief: subagent-stop-completion

## What
A `background: true` forked skill dispatched through the Skill lane keeps its declared-output window open after the Skill tool returns its `forked` receipt, and the window closes, the log is read, and HALT, gates and progression run when that worker's SubagentStop fires. A failed launch closes its own window through the failure event. Synchronous returns keep today's terminal path. A round has a deadline below the grant lifetime, after which the orchestrator admits no new batch and stops stragglers. The operator sees one line per completed batch.

## Why
`posttool-skill.ts:489` closes the window unconditionally on every PostToolUse:Skill. For a background fork that fires within a second of launch, so workers write against a closed window and are blocked (GitHub Tamdoma/tamdoma-framework#15). The 2026-09-13 lock "every Skill return is terminal" produced this; the operator keeps background batch forks, so completion must come from the worker's own end event.

## Done-criteria
1. PreToolUse:Skill records a dispatch identity (session id, tool_use_id, canonical skill, handoff path, expected log path) beside the window it opens.
2. PostToolUse:Skill on a receipt `{status:"forked", agentId, background:true}` binds `agentId` to that dispatch, leaves the window open and runs no gates or progression; a synchronous result runs the existing terminal path.
3. `.claude/settings.json` registers a SubagentStop hook. It resolves `(session_id, agent_id)` to the dispatch, closes only that window, and runs the shared completion path. A stop for an agent id it does not own does nothing.
4. A SubagentStop that arrives before the receipt binding is held by agent id and drained when the binding lands. Completion is idempotent per dispatch: a duplicated stop or a re-run after interruption cannot progress twice.
5. (B) Terminal outcome is derived from the existing log contract: a missing, incomplete, failed-unit or HALT log is non-success and never advances the phase; the pending-stop record carries the terminal evidence the synchronous path reads today (`posttool-skill.ts:505-516`) as a failure veto.
6. (B) A Skill launch that fails before an agent exists (injection or tool failure) is completed through PostToolUseFailure or the measured equivalent terminal event: only that dispatch's window closes and the shared release path runs. Tested with failure before agentId binding.
7. The orchestrator round contract in `parallel.md` carries a deadline below `DECLARED_OUTPUT_WINDOW_TTL_MS`: no new batch admitted past it, running workers stopped with TaskStop using the recorded host task identity, unfinished units left pending for the next round. (B) Tested with a short deadline: late admission rejected, the real fork stopped, terminal cleanup observed before grant expiry, units left pending. The TTL stays as the crash backstop.
8. (B) One operator-visible line per completed run is delivered through the measured task-notification path (`userprompt-controls.ts:194-218`) or an implemented queued notice; the formatter module is owned here.
9. Tests under `.claude/hooks/tests/` cover: forked receipt keeps window open, stop closes only its own window while a sibling keeps writing, reversed order, duplicated stop, stop without log, partial log plus HALT, failed-unit log, launch failure, synchronous path unchanged. `bun run hooks:parity && bun run contracts:verify` pass.
