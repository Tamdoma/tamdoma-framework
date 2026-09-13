# Rebuttal B

A's `hooks:test-git` correction is right (package.json:92, called by nothing). checksums.json 126 tests/ entries, tsconfig exclude, and the leaf worktree's uncommitted test edits all verify. Three disagreements:

## D1 state-leak-reset: blanket per-case reset is wrong shape

A recommends harness-level reset of hook state per case. A silent global reset breaks files whose cases intentionally share state across `test()` calls: `test-parallel-tracker.ts:28-52` runs a sequential lifecycle (init(2) → record → false → record → true) inside one `main()`; `test-checkpoint-gate.ts:19-30` backups/restores `.hook-state.json` around a "Gate persists (no TTL)" case. Recommend: reset as an opt-in per-file helper (`resetHookState()` exported from the harness, called in setup), not automatic per case. Evidence: `.claude/hooks/tests/test-parallel-tracker.ts`, `.claude/hooks/tests/test-checkpoint-gate.ts`.

## D2 orphan-disposition: "fix the 4 git tests" overstates it

`test-git-messages` fails on `buildAgentCommitMessage`, an export that no longer exists in `infrastructure/git-messages.ts` (exports at lines 17-146: resolveBranchType, buildBranchName, buildPhase/Task/MergeCommitMessage, extractLogSummary). The fix is deleting those 2 dead cases, not repairing them. `test-git-signal-queue`'s single failure is the state leak, so its fix depends on D1. Evidence: `.claude/hooks/infrastructure/git-messages.ts`, `.claude/hooks/tests/test-git-signal-queue.ts:144`.

## D3 split-and-sequencing: prune leaf is also blocked by the leaf

The merged map blocks only handoff-schema consolidation on handoff-contract-slim, but the leaf worktree also modifies orphan `test-satellite-token-output-contract.ts` and `test-handoff-schema-delta.ts` (32 changed paths under tests/, not 30). Deleting or folding orphans before the merge creates delete/modify conflicts. The prune leaf must wait too. Evidence: `git status --porcelain -- .claude/hooks/tests/` in `issues/worktrees/handoff-contract-slim`.

Everything else in the merged map and decision findings: agreed.
