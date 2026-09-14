# Plan: locked-state-mutations

Synthesis (debate: no). Sources: brief.md, design.md, live code at base e29d584.

## Decisions

- **D1 — Write boundary.** Every production read-modify-write moves to `mutateHookStateStrict`. `writeHookState` stays exported: it is called only by the `readHookState` backup-recovery path (hook-state-core.ts:245, already inside `writeHookState`'s own lock — satisfies "under the lock") and by tests. `withState` is deleted from hook-state-core.ts and from the hook-state.ts facade re-export. `mutateHookStateStrict` is added to the facade re-export (git-executor needs it). `preserveStrictOwnedState` stays unchanged inside `writeHookState` for the recovery path and legacy tests.
- **D2 — Entry identity.** Add optional `read_id?: string` to `PendingLogReadState`; `setPendingLogRead` populates it with `crypto.randomUUID()` inside the strict mutation. Reconciliation's delete decision compares `read_id` and `set_at`. Justification required by brief-4: path + millisecond `set_at` + counter cannot distinguish two renewals in one millisecond; a UUID token can. Legacy entries (no `read_id`) still delete when `set_at` matches.
- **D3 — Reconcile restructure.** `reconcilePendingLogReads` reads state once (`readHookState(true)`), runs `fs.existsSync` per entry, and only when at least one log is missing scans `state.active_declared_output_windows` once — collecting expired keys and classifying each missing entry against that snapshot via a shared pure matcher (extracted from `matchDeclaredOutputWindow`, which stays exported and keeps its signature). Deletions commit through a new exported function `commitPendingLogReadDeletions(observed: {key, read_id, set_at}[])` in hook-state-tracking.ts: one strict mutation that deletes a key only when the locked entry's `read_id` and `set_at` equal the observed values. Expired-window pruning runs as a second strict mutation after deletions, triggered only when a missing-log entry was evaluated — same trigger as today.
- **D4 — Count contract.** `updateToolCallCount` becomes a strict mutation returning max `tool_calls_since` (signature unchanged). The cached-object aliasing the rule relies on today breaks: the rule re-reads entries after the increment via `getAllPendingLogReads()` (post-mutation disk read) and filters to the reported keys (`normalizePath(entry.path)`), preserving warn/block decisions for reported-only, in-flight and dead-worker entries. `callsSince` for messages stays the returned max.
- **D5 — Checkpoint writers.** Gate mutations run under the lock; `state.md` sync and git signals run after the mutation returns (design: no nested mutations). `approveCheckpoint` re-validates the gate under the lock and emits `emitGitCommitSignal`/`enqueueGitSignal` only when a gate was actually cleared. `resolveCheckpointGate` non-approve path re-reads the gate inside the mutation. `resumeCheckpoint` re-checks `status === 'stopped'` inside the mutation and syncs only on resume.
- **D6 — Lost-update test.** New helper `.claude/hooks/tests/_locked-mutation-helper.ts` dispatches on a family arg: `pending` → `setPendingLogRead`, `halt` → `setPendingHalt`. New test in hook-state.test.ts: parent creates the lock file (foreign PID), spawns both children with `TAMDOMA_TEST_SPEC_ROOT`, waits for both stdout `ready` markers plus a short hold, then deletes the lock. On pre-change code both children read empty state before the barrier and the second `writeHookState` drops `pending_log_reads` via `preserveStrictOwnedState` — deterministic fail. Post-change both fields survive.
- **D7 — Renewal regression test.** New test in hook-state.test.ts: seed a dead entry, capture its observation `{key, read_id, set_at}`, renew via `setPendingLogRead` (new `read_id`), call `commitPendingLogReadDeletions` with the stale observation, assert the renewed entry survives. Control: same call without renewal deletes the entry. The decomposed call is the deterministic model of the observe→renew→delete race.
- **D8 — Baseline recordings.** Before editing, run pending-log-read.test.ts cases on the base commit recording the rule decision at `tool_calls_since` = 4, 5, 6 for reported-only, in-flight and dead-worker entries; the changed code must reproduce every recorded decision. Recordings go in the implementation report.

## Read-first paths

- `.claude/hooks/infrastructure/hook-state-core.ts` — lock, `writeHookState`, `mutateHookStateStrict`, `withState`, `updateToolCallCount`, `shouldEmitNotice`, recovery write at :245
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — pending-log writers, `reconcilePendingLogReads`, `matchDeclaredOutputWindow`, cohort + verification-gate writers
- `.claude/hooks/infrastructure/hook-state-gates.ts` — 4 writes (halt, override)
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — 6 writes, `approveCheckpoint` signal ordering
- `.claude/hooks/infrastructure/git-signals.ts` — 5 writes (queue + git_state)
- `.claude/workflow/scripts/git-executor.ts` — merge-conflict notice write at :320
- `.claude/hooks/infrastructure/enforcement/rules/pending-log-read.ts` — count consumption
- `.claude/hooks/infrastructure/hook-state.ts` — facade exports
- `.claude/hooks/tests/hook-state.test.ts` (lock-ownership describe ~:410, pending-log-reconcile ~:1279), `.claude/hooks/tests/pending-log-read.test.ts`, `.claude/hooks/tests/_concurrent-writer-helper.ts`, `.claude/hooks/tests/harness/temp-project-root.ts`, `.claude/hooks/tests/harness/index.ts`

## Interfaces

- `mutateHookStateStrict<Result>(fn: (state: HookStateData) => Result): Result` — unchanged signature; new facade re-export.
- `commitPendingLogReadDeletions(observed: Array<{ key: string; read_id?: string; set_at: number }>): void` — new export from hook-state-tracking.ts (not re-exported through the facade).
- `PendingLogReadState` gains `read_id?: string`.
- `updateToolCallCount(): number` — unchanged signature, strict internals.
- `matchDeclaredOutputWindow(normalizedPath, now?): boolean` — unchanged.

## Ordered checklist

1. Record baseline rule decisions on base commit (D8): counts 4/5/6 × reported-only, in-flight, dead-worker.
2. hook-state-core.ts: delete `withState`; convert `updateToolCallCount` and `shouldEmitNotice` to `mutateHookStateStrict`; keep recovery write and `writeHookState` as-is.
3. hook-state-tracking.ts: convert `setPendingLogRead` (add `read_id`), `clearPendingLogRead`, `initCohortTracker`, `recordCohortPhaseCompletion` (emit WARN after mutation on missing-tracker result), `setPendingVerificationGate`, `resolveVerificationGate` to strict mutations; restructure `reconcilePendingLogReads` per D3; add `commitPendingLogReadDeletions`; extract shared window matcher.
4. hook-state-gates.ts: convert `setPendingHalt`, `clearPendingHalt`, `setParallelOverride` (return override built inside mutation), `clearParallelOverride`.
5. hook-state-checkpoint.ts: convert all 6 writes per D5; keep sync/signals after mutation return.
6. git-signals.ts: convert `enqueueGitSignal` (build id/createdAt inside mutation), `dequeueGitSignal`, `removeGitSignal`, `setGitState`, `clearGitState`.
7. git-executor.ts: replace read+write at :320 with `mutateHookStateStrict`; update import to use `mutateHookStateStrict` from the facade.
8. hook-state.ts facade: drop `withState`, add `mutateHookStateStrict`.
9. pending-log-read.ts rule: re-read entries post-increment and filter to reported keys (D4).
10. Tests: add `_locked-mutation-helper.ts`, lost-update test (D6), renewal + control tests (D7), baseline-decision cases in pending-log-read.test.ts (D8).
11. Run named suites; fix only what the recorded outputs require.
12. `bun .claude/hooks/scripts/generate-checksums.ts` as the last write before the final commit; rerun after any rebase.

## Verification

- `grep -rn "writeHookState" .claude/hooks/infrastructure .claude/workflow/scripts` → only hook-state-core.ts (definition, recovery call at :245, `persistHookStateUnlocked` internals); `withState` absent from hook-state-core.ts and hook-state.ts.
- `bun test ./.claude/hooks/tests/hook-state.test.ts` — new lost-update and renewal tests pass; existing cases pass.
- `bun test ./.claude/hooks/tests/pending-log-read.test.ts` — recorded decisions reproduced.
- `bun test ./.claude/hooks/tests/declared-output-window.test.ts ./.claude/hooks/tests/git-signals.test.ts ./.claude/hooks/tests/git-executor.test.ts ./.claude/hooks/tests/verification-gates.test.ts ./.claude/hooks/tests/posttool-skill.test.ts`
- `bun run hooks:parity` and `bun run contracts:verify` exit 0.
- `.claude/hooks/checksums.json` regenerated from committed bytes after the last code edit.

## Open limitation

The `readHookState` backup-recovery write remains a full-state `writeHookState`: if it races a strict mutation while recovering from a corrupted main file, `preserveStrictOwnedState` can still drop a concurrent `pending_log_reads` update. Accepted — recovery only runs on corruption, and the brief sanctions this write.
