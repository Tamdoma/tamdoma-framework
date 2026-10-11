# Sandbox notes, slot A, 2026-10-11

## Q1
- Pick: delete `resetTestSpecRoot`. `setTestSpecRoot` returns a restore function that puts the previous value back, and every caller (11 files: 7 hooks tests, 4 satellite-network v2 tests) uses it in finally. Plus the hook refuses when TAMDOMA_TEST_MODE is set and no test spec root is set (index.ts:238, before ensureSpecExists). Reason: with no API that drops the sandbox, the bug class cannot be written again, and the refusal catches subprocess paths that never load the preload. Cost: 11 mechanical edits, and spec-sandbox-paths.test.ts:98 must probe production default with an explicit env instead.
- Rejected: sweep-only fix of callers (d78282a71 pattern). Leaves the dropping API in place, the next caller repeats it. Refusal-only: names the writers but leaves the API that causes them.
- Evidence: better-than-training · paths.ts:315-322, index.ts:237-239, spec-sandbox-preload.ts:6-7, grep of callers 2026-10-11 · C's 3 of 3 fresh-copy reproduction (plan-C.md F1).
- Pitfalls: a test that wants the real production path must say so explicitly, removed by the refusal naming the env. Does TAMDOMA_TEST_MODE reach every test subprocess? Must be checked at plan time, removed by a done-criterion that spawns the hook from a bare env with test mode and expects refusal.
- Question not asked: should d78282a71 be pushed now as a stopgap before the leaf lands? It makes main green in fresh checkouts sooner.

## Q2
- Pick: own leaf after check-scratch merges. It extends the guard to also fail on any `git status --porcelain` tracked change. Reason: check-scratch is at 3 fix rounds and in merge, adding scope reopens it. Cost: a short wait on check-scratch.
- Rejected: put it in check-scratch. Reopens a leaf about to land.
- Evidence: better-than-training · check-scratch worktree diff, run-with-root-state-guard.ts +68 lines, 2026-10-11.
- Pitfalls: tests that write tracked files today go red at once. Removed by landing their fixes in the same leaf (batch-scripts already removed in d78282a71).
