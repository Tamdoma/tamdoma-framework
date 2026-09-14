# Implementation report: locked-state-mutations

Commit: 6cab10f52 on branch locked-state-mutations (rebased onto origin/main c9f6b5673; pre-repair head c2f1bd27b on base e29d584).

## Repair round 1 (check.fix)

Before: c2f1bd27b. After: 6cab10f52 (A's rebase resolution, verified by B).

- Rebase conflicts resolved by A: hook-state-gates.ts kept `gates.getTiming` (upstream) + `mutateHookStateStrict` import; facade dropped both `withState` (ours) and `STATE_PATH` (upstream); checksums regenerated post-rebase. Verified: upstream's pending-log-read.ts message literal and hook-state-core.ts lock changes merged cleanly with our filter logic.
- A's nit N1 (unconditional `syncPendingCheckpointToStateMd(null)` in `approveCheckpoint`): no change — the sync is idempotent and clears a stale `pending_checkpoint` section even when the gate vanished concurrently; conditioning it on `cleared` would leave stale state.md content.
- Post-rebase verification: 7-file targeted 141 pass; `hooks:parity` 13 pass; `contracts:verify` ok; `hooks:selftest` 1409 pass, 0 fail; checksums match committed bytes (only `_generated` differs on regen).

## Changed files and reasons

- `.claude/hooks/infrastructure/hook-state-core.ts` — `PendingLogReadState.read_id?` added; `withState` deleted; `updateToolCallCount`/`shouldEmitNotice` converted to `mutateHookStateStrict`. Recovery write at :245 and `writeHookState`/`preserveStrictOwnedState` unchanged.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — all writers strict; `setPendingLogRead` sets `read_id: crypto.randomUUID()`; `reconcilePendingLogReads` reads windows once (only when a log is missing), classifies against a snapshot via extracted `windowCoversPath`, commits deletions through new `commitPendingLogReadDeletions` (deletes only when locked `read_id`+`set_at` match the observation), prunes expired windows in a second mutation under the same trigger as before.
- `.claude/hooks/infrastructure/hook-state-gates.ts` — 4 writers strict; `setParallelOverride` returns the object built inside the mutation.
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — 6 writes strict; `clearResolvedCheckpoint` folded into `approveCheckpoint`; state.md sync and git signals run after the mutation returns; signals emit only when a gate was actually cleared.
- `.claude/hooks/infrastructure/git-signals.ts` — 5 writers strict; `enqueueGitSignal` builds id/createdAt inside the mutation.
- `.claude/workflow/scripts/git-executor.ts` — merge-conflict notice write via `mutateHookStateStrict`.
- `.claude/hooks/infrastructure/hook-state.ts` — facade drops `withState`, adds `mutateHookStateStrict`.
- `.claude/hooks/infrastructure/enforcement/rules/pending-log-read.ts` — after `updateToolCallCount()`, re-reads entries via `getAllPendingLogReads()` and filters to reported keys (`normalizePath(entry.path)`); message literals unchanged.
- `.claude/hooks/tests/_locked-mutation-helper.ts` — new spawned child printing `ready` before running `pending` or `halt` mutation.
- `.claude/hooks/tests/hook-state.test.ts` — lost-update test (parent-held lock barrier, two spawned children, both fields asserted) and renewal/control tests via `commitPendingLogReadDeletions`.
- `.claude/hooks/tests/pending-log-read.test.ts` — 9 baseline-decision cases (counts 4/5/6 × reported/in-flight/dead).
- `.claude/hooks/checksums.json` — regenerated as the last write.

## Baseline decisions recorded on base commit e29d584

| entry kind | seed | decision | calls_since | kept |
|---|---|---|---|---|
| reported | 3 | WARN | 4 | 1 |
| reported | 4 | BLOCK | 5 | 1 |
| reported | 5 | BLOCK | 6 | 1 |
| in-flight | 3/4/5 | silent | — | 1 |
| dead | 3/4/5 | silent | — | 0 |

All nine reproduced by the new tests. No existing test needed editing to keep recorded outputs.

## Tests run

- `bun test --isolate` 7-file targeted list: 141 pass, 0 fail.
- `bun run hooks:selftest` (full suite): 1362 pass, 0 fail, 91 files.
- `AKROGON_BASE=e29d584… bun run hooks:parity`: 13 pass.
- `AKROGON_BASE=e29d584… bun run contracts:verify`: ok (pre-existing warnings only).
- `bun run hooks:typecheck`: clean.
- Write-boundary grep: `writeHookState` appears only at hook-state-core.ts (definition, recovery call, persist internals) and the facade re-export; `withState` absent.
- Checksums: `find .claude/hooks -newer checksums.json` empty after generation.

## Known limitations

- `readHookState` backup-recovery write remains a full-state `writeHookState`; if it races a strict mutation while recovering from a corrupted file, `preserveStrictOwnedState` can still drop a concurrent `pending_log_reads` update. Sanctioned by the brief (recovery-only path).
- `bun test` without `--isolate` fails at baseline (pre-existing file-isolation issue, unrelated).

## Unverified criteria

None.
