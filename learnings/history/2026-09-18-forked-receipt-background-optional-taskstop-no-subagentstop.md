# Forked Skill receipts omit `background` in `-p` mode; TaskStop fires no SubagentStop

## Case

subagent-stop-completion binds a forked Skill dispatch to its worker via the PostToolUse receipt. The plan specified `{status:"forked", background:true, agentId}` from an interactive-session measurement. The mandated live run in a scratch consumer (claude 2.1.276) measured two receipt shapes: interactive emits `background: true`, but `claude -p` emits `{status:"forked", agentId, result}` with no `background` field — and in `-p` the worker's SubagentStop can arrive ~25ms before the receipt. Separately, TaskStop on a running fork kills the worker but fires no SubagentStop at all in 2.1.276, so a stop-driven completion path alone leaks the dispatch to TTL; a `PostToolUse` matcher `TaskStop` hook is required, matching on `tool_response.task_id` because `tool_input.task_id` is an unreliable model label.

## Evidence

`implementation/live-run/run-a/posttool-*.json` (no `background`, stop-first order), `run-c/hook-state-final.json` (dispatch bound, never claimed — no SubagentStop captured in 30s or at `/exit`), `run-d/taskstop-*.json` (`tool_input.task_id: "test-live-slow"` vs `tool_response.task_id: "adb933afa7ff0fc87"`).

## Learning

Match forked Skill receipts on `status:"forked"` + `agentId`, never on `background`. Treat TaskStop as a separate terminal event: it does not produce SubagentStop, and its trustworthy task identity lives in `tool_response`, not `tool_input`. Any host-behavior assumption in a plan needs a live capture before it becomes a matcher.

Applied 2026-12-01 by .claude/hooks/posttool/posttool-skill.ts:47-51 and .claude/hooks/infrastructure/hook-state-tracking.ts:1169 accept a receipt on status forked plus agentId only; .claude/hooks/posttool/posttool-taskstop-skill.ts:111-128 handles TaskStop from tool_response; fork-terminal-stop.test.ts runs in hooks:selftest
