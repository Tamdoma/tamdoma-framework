# Brief-1: locked mutation conversion (code only)

## 1. Goal

Move every production hook-state read-modify-write behind `mutateHookStateStrict` (plan D1–D5). No test changes in this unit — brief-2 adds tests.

## 2. Acceptance criteria

1. `grep -rn "writeHookState" .claude/hooks/infrastructure .claude/workflow/scripts` (tests excluded) shows only hook-state-core.ts: the definition, the `readHookState` recovery call (~:245), and `persistHookStateUnlocked` internals. `withState` absent from hook-state-core.ts and hook-state.ts.
2. `reconcilePendingLogReads` performs at most one `active_declared_output_windows` read per call, keeps expiry pruning, and deletes only entries whose `read_id`+`set_at` still match the observation under the lock.
3. `bun test ./.claude/hooks/tests/hook-state.test.ts ./.claude/hooks/tests/pending-log-read.test.ts ./.claude/hooks/tests/declared-output-window.test.ts ./.claude/hooks/tests/git-signals.test.ts ./.claude/hooks/tests/git-executor.test.ts ./.claude/hooks/tests/verification-gates.test.ts ./.claude/hooks/tests/posttool-skill.test.ts` passes with no test edits.
4. `bun run hooks:parity && bun run contracts:verify` pass.

## 3. Read-first list

- `.claude/hooks/infrastructure/hook-state-core.ts` — lock, `writeHookState`, `mutateHookStateStrict`, `withState`, `updateToolCallCount`, `shouldEmitNotice`, recovery write at :245
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — all pending-log, cohort, verification-gate writers; `matchDeclaredOutputWindow`
- `.claude/hooks/infrastructure/hook-state-gates.ts`, `hook-state-checkpoint.ts`, `git-signals.ts`, `hook-state.ts`
- `.claude/workflow/scripts/git-executor.ts` (write at :320)
- `.claude/hooks/infrastructure/enforcement/rules/pending-log-read.ts`
- Pattern to copy: `openDeclaredOutputWindow`/`pruneExpiredDeclaredOutputWindows` already use `mutateHookStateStrict`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

**hook-state-core.ts**
- `PendingLogReadState` gains `read_id?: string`.
- Delete `withState`.
- `updateToolCallCount`: `mutateHookStateStrict((state) => { ...increment all entries, return max })`; returns 0 early when no entries (early return may stay outside the mutation since it only reads).
- `shouldEmitNotice`: strict mutation returning boolean; mutate `state.notices[code]` inside.
- Keep `writeHookState`, `preserveStrictOwnedState`, and the recovery write at :245 exactly as they are.

**hook-state-tracking.ts**
- `setPendingLogRead`: strict mutation; entry gains `read_id: crypto.randomUUID()` (add `import * as crypto from 'crypto'`).
- `clearPendingLogRead`, `initCohortTracker`, `setPendingVerificationGate`, `resolveVerificationGate`: strict mutations.
- `recordCohortPhaseCompletion`: strict mutation returning a discriminated result (e.g. `{status:'missing'} | {status:'recorded', allDone:boolean}`); emit the WARN after the mutation returns, only on `missing`.
- Extract a pure matcher `windowCoversPath(window: DeclaredOutputWindow, normalizedPath: string): boolean` (exact_paths includes, or directory_roots prefix) used by `matchDeclaredOutputWindow` and reconcile.
- `reconcilePendingLogReads(now = Date.now())`: read state once via `readHookState(true)`; `fs.existsSync(resolveRepoPathField(entry.path))` per entry; only if at least one log is missing, scan `state.active_declared_output_windows` once collecting expired keys and classifying missing entries (live window → in-flight, else dead with observation `{key, read_id, set_at}`); call `commitPendingLogReadDeletions(deadObservations)`; then prune expired windows in a second strict mutation only when a missing-log entry was evaluated. Return reported entries.
- New export `commitPendingLogReadDeletions(observed: Array<{ key: string; read_id?: string; set_at: number }>): void`: one strict mutation; delete `state.pending_log_reads[key]` only when the locked entry exists and `entry.read_id === observed.read_id && entry.set_at === observed.set_at`; drop empty map. No-op on empty input.

**hook-state-gates.ts** — `setPendingHalt`, `clearPendingHalt`, `clearParallelOverride`: strict mutations. `setParallelOverride`: build the override object inside the mutation and return it.

**hook-state-checkpoint.ts** — all 6 writes become strict mutations; `syncPendingCheckpointToStateMd` and git signals run after the mutation returns:
- `setCheckpointGate`: build gate object, mutation assigns it, then sync with the built object.
- `clearResolvedCheckpoint` → fold into `approveCheckpoint`: mutation deletes `state.checkpoint_gate` only if still present (re-validate under lock; return whether cleared); sync(null) after; emit `emitGitCommitSignal` + `enqueueGitSignal` only when cleared and preparation was `advanced`.
- `resolveCheckpointGate` non-approve path: mutation re-reads `state.checkpoint_gate`, applies status/resolvedAt, returns the gate; sync after.
- `clearCheckpointGate`: mutation deletes; sync(null) after.
- `setCheckpointOverride`: mutation sets override fields on the locked gate, returns it.
- `resumeCheckpoint`: mutation re-checks `status === 'stopped'`, deletes, returns `{resumed:true}` or null; sync(null) only on resume.

**git-signals.ts** — `enqueueGitSignal` (build `id`/`createdAt` inside mutation), `dequeueGitSignal` (return shifted signal), `removeGitSignal` (return boolean), `setGitState`, `clearGitState`: strict mutations.

**git-executor.ts** — replace `readHookState(true)` + `writeHookState` at ~:320 with `mutateHookStateStrict((hookState) => { hookState.notices = ... })`; change the hook-state import to `mutateHookStateStrict` (drop `readHookState`/`writeHookState` if unused after).

**hook-state.ts facade** — remove `withState` from the re-export, add `mutateHookStateStrict`.

**pending-log-read.ts rule** — after `const callsSince = updateToolCallCount()`, re-read via `getAllPendingLogReads()`, build a set of reported keys (`normalizePath(entry.path)` over `allPending`), filter the fresh entries to those keys, then compute `blockingEntries`/`warnEntries` from the filtered fresh entries. Keep message literals byte-identical.

## 5. Do-not, reasons and exceptions

- Do not nest `mutateHookStateStrict` inside another `mutateHookStateStrict` — the lock is not reentrant and the design forbids it; signals/sync run after return.
- Do not change pending-log policy or message literals — sibling leaves own them.
- Do not edit tests in this unit — brief-2 owns test changes; existing tests must pass unmodified.
- Do not touch files outside the list above.
- Return a mismatch with evidence instead of changing scope or an interface; exception is a revised brief from B. Restated: nesting, policy, literals, tests and file scope are fixed; only a revised brief changes them.

## 6. Ordered steps

1. hook-state-core.ts (criterion 1): `read_id` field, delete `withState`, strict `updateToolCallCount`/`shouldEmitNotice`.
2. hook-state-tracking.ts (criteria 1–2): convert writers, extract matcher, restructure reconcile, add `commitPendingLogReadDeletions`.
3. hook-state-gates.ts, hook-state-checkpoint.ts, git-signals.ts, git-executor.ts (criterion 1).
4. hook-state.ts facade, pending-log-read.ts rule (criterion 1, count contract).
5. Run the targeted test files (criterion 3) then parity/contracts (criterion 4).

Advisory: ~9 files, under 40 turns.

## 7. Commands

`AKROGON_BASE=e29d584ffbb395ad83ed6921bfbd87a60024363c bun run hooks:parity && bun run contracts:verify`

Targeted: `bun test ./.claude/hooks/tests/hook-state.test.ts ./.claude/hooks/tests/pending-log-read.test.ts ./.claude/hooks/tests/declared-output-window.test.ts ./.claude/hooks/tests/git-signals.test.ts ./.claude/hooks/tests/git-executor.test.ts ./.claude/hooks/tests/verification-gates.test.ts ./.claude/hooks/tests/posttool-skill.test.ts`

## 8. Done-when, evidence and report

Grep output proving the write boundary; targeted tests green; parity/contracts green. Report names any deviation.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
