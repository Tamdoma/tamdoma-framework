# Brief: selftest-skill-return

## What
Give `.claude/hooks/tests/posttool-skill.test.ts:113` (killed run clears the pending entry and closes the declared-output window) and `:125` (async receipt is processed as a terminal return) and `.claude/hooks/tests/declared-output-window.test.ts:710` (Skill async launch receipt is processed as a terminal return) a current-HEAD verdict and fix. `posttool-skill.ts:420` closes windows and `:440` clears missing logs, so first trace the call path each test drives and whether it reaches those lines within the same hook call. Classify as product defect (the path does not reach the cleanup in that call), stale test (the test drives a lifecycle shape that no longer exists), or environment. Fix where the verdict names. Every Skill return is terminal; a stale-test verdict may not reintroduce async deferral (B).

## Why
The three cases assert behavior the source already expresses. Either the tests drive a dead path or the cleanup is unreachable in the real call sequence, and only a traced run at HEAD tells which.

## Done-criteria
1. The leaf report contains the traced call path from each test entry to `posttool-skill.ts:420` and `:440` or the point where it diverges.
2. All three cases pass in `bun run hooks:selftest` on the leaf worktree with the verdict recorded.
3. If the verdict is product defect, a negative test pins the killed-return case as `posttool-skill.test.ts:117-121` already states it: the pending entry is cleared and the window closed during the killed return's own hook call, not a later pass (B). The async case at :125-135 is retained as a terminal return.
4. `bun run hooks:parity && bun run contracts:verify` exit 0.
