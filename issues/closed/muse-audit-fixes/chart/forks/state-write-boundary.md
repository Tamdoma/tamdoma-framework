# State write boundary

## Question
Q1 How wide is the atomic hook-state write boundary for B1, and does P9 share that contract?

### Carries
L4 pending-log semantics (issues/closed/hook-ergonomics/pending-log-semantics/design.md). R1 concurrency test asserts valid JSON only. R2 reconciliation deletes previously observed keys after re-read. R3 mutateHookStateStrict persists on no-op and skips the wrapped diagnostic.

## Findings
(both) Race confirmed: hook-state-tracking.ts:93/:107 read then write, hook-state-core.ts:346-357 preserves only active_declared_output_windows. (A) Audit omits hook-state-gates.ts:40,68,87,116, hook-state-checkpoint.ts:133,188,245,255,271,286 and .claude/workflow/scripts/git-executor.ts:326. (B, RB1) P9 is PARTIAL: one snapshot can miss a window opened mid-loop and delete the entry at :188; updateToolCallCount mutates the cached object that pending-log-read.ts:45 filters, so read placement changes what the filter sees. (both) S11 withState has no callers and carries the same race.

## Taken
Operator 2026-09-14: "1a". Every writeHookState caller moves to the locked mutation, including gates, checkpoint and git-executor. A lost-update test uses competing mutation families and asserts retained fields. P9 is designed against the same observation, deletion and counter contract: expiry prune kept, matchDeclaredOutputWindow stays exported, no deletion of a key renewed after observation. withState deleted. Foreclosed: the three-file migration that leaves the race open.
