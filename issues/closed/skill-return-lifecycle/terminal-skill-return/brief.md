# Brief: terminal-skill-return

## What
Remove `isAsyncSkillLaunch` and the branch at `posttool-skill.ts:492-503` that records a pending log, keeps the declared-output window open and skips gates, progression and halt handling. Every Skill return then closes the window and runs the full post-processing. Delete the fixture test `Skill async launch leaves the declared-output window open` in `declared-output-window.test.ts` (line 710) and replace it with a test proving that a `tool_response` carrying `isAsync: true` is processed like any terminal return. Remove the `agent-launch-deferred` notice. Outcome: no code path in the Skill lane defers completion work.

## Why
The branch was copied from the deleted Agent adapter. The Skill tool has no background mode, so the receipt it looks for never arrives, and nothing completes the deferred work: the pending entry is only cleared on read, the skipped checks never run, and the window dies by its 60-minute TTL.

## Operator inputs
None.

## Done-criteria
1. `grep -n 'isAsyncSkillLaunch\|async_launched\|agent-launch-deferred' .claude/hooks/posttool/posttool-skill.ts` prints nothing.
2. A test posts a Skill `tool_response` with `isAsync: true` and `status: 'async_launched'` and asserts the declared-output window is closed and no `pending_log_reads` entry was created by the post-hook.
3. Existing terminal-return tests (DONE, failed, HALT, empty) still pass unchanged.
4. `bun run hooks:selftest`, `bun run hooks:typecheck` and `bun run hooks:parity` exit 0.
