# Implementation brief: locked-state-mutations

## 1. Goal

Move every production hook-state read-modify-write behind `mutateHookStateStrict` so concurrent hooks stop losing `pending_log_reads` entries, bound `reconcilePendingLogReads` to one windows read per call, and make its delete decision under the lock. Plan decisions D1–D8. Two delegated units: brief-1 (code), brief-2 (tests).

## 2. Acceptance criteria

1. No production `writeHookState` call outside hook-state-core.ts; inside it only the `readHookState` recovery path and `persistHookStateUnlocked` write. `withState` gone from hook-state-core.ts and hook-state.ts. Grep over `.claude/hooks/infrastructure` and `.claude/workflow/scripts`, tests excluded.
2. New lost-update test in hook-state.test.ts: two spawned children run competing mutation families (pending-log set vs pending-halt set) concurrently; both fields survive. Fails on pre-change code.
3. pending-log-read.test.ts reproduces recorded baseline decisions (see brief-2 for the table) at counts 4/5/6 for reported-only, in-flight, dead-worker entries.
4. Deterministic renewal test: a pending-log entry renewed between observation and deletion survives; control case deletes a genuinely dead entry.
5. Existing hook-state.test.ts, declared-output-window.test.ts, pending-log-read.test.ts cases pass; any case changed to keep recorded outputs is named in the report.
6. `bun run hooks:parity` and `bun run contracts:verify` pass.
7. `bun .claude/hooks/scripts/generate-checksums.ts` is the last write before the final commit; `.claude/hooks/checksums.json` matches committed bytes.

## 3. Read-first list

- `.claude/hooks/infrastructure/hook-state-core.ts`, `hook-state-tracking.ts`, `hook-state-gates.ts`, `hook-state-checkpoint.ts`, `git-signals.ts`, `hook-state.ts`
- `.claude/workflow/scripts/git-executor.ts` (write at :320)
- `.claude/hooks/infrastructure/enforcement/rules/pending-log-read.ts`
- `.claude/hooks/tests/hook-state.test.ts`, `pending-log-read.test.ts`, `_concurrent-writer-helper.ts`, `harness/temp-project-root.ts`, `harness/index.ts`
- Pattern to copy: `openDeclaredOutputWindow`/`pruneExpiredDeclaredOutputWindows` in hook-state-tracking.ts already use `mutateHookStateStrict`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

- hook-state-core.ts: delete `withState`; `updateToolCallCount` and `shouldEmitNotice` become strict mutations (signatures unchanged); `PendingLogReadState` gains `read_id?: string`; recovery write and `writeHookState`/`preserveStrictOwnedState` unchanged.
- hook-state-tracking.ts: convert `setPendingLogRead` (sets `read_id: crypto.randomUUID()` inside mutation), `clearPendingLogRead`, `initCohortTracker`, `recordCohortPhaseCompletion` (WARN emitted after mutation returns), `setPendingVerificationGate`, `resolveVerificationGate`; restructure `reconcilePendingLogReads` (one windows scan, only when a log is missing); add exported `commitPendingLogReadDeletions(observed: Array<{key: string; read_id?: string; set_at: number}>): void`; extract shared pure window matcher used by both `matchDeclaredOutputWindow` and reconcile.
- hook-state-gates.ts: convert 4 writers; `setParallelOverride` returns the override built inside the mutation.
- hook-state-checkpoint.ts: convert 6 writes; state.md sync and git signals run after the mutation returns; `approveCheckpoint` re-validates the gate under the lock and signals only on an actual clear.
- git-signals.ts: convert 5 writers; `enqueueGitSignal` builds id/createdAt inside the mutation.
- git-executor.ts: replace read+write at :320 with `mutateHookStateStrict`; import it from `../../hooks/infrastructure/hook-state`.
- hook-state.ts facade: drop `withState`, add `mutateHookStateStrict`.
- pending-log-read.ts rule: after `updateToolCallCount()`, re-read entries via `getAllPendingLogReads()` and filter to reported keys via `normalizePath(entry.path)`; `callsSince` stays the returned max.

## 5. Do-not, reasons and exceptions

- Do not nest a mutation inside another mutation — the lock is not reentrant; checkpoint git signals run after the mutation returns.
- Do not change pending-log policy: killed workers clear, live forks stay exempt, partial reads do not clear.
- Do not edit pending-log-read.ts message literals — sibling leaf rule-path-helper owns them.
- Do not touch files outside the owned list; sibling leaves edit hook-state-core.ts too.
- Return a mismatch with evidence instead of changing scope or an interface; exception is a revised brief from B.

## 6. Ordered steps

brief-1: steps 2–9 of the plan (all code). brief-2: tests (steps 1, 10) then checksums (step 12). Advisory: ~9 files, under 40 turns for brief-1; ~3 files, under 20 turns for brief-2.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=e29d584ffbb395ad83ed6921bfbd87a60024363c`. Targeted red/green evidence: `bun test ./.claude/hooks/tests/<file>.test.ts` for each touched test file.

## 8. Done-when, evidence and report

All criteria verified with pasted command output; checksums regenerated last; report names any test edits needed to keep recorded outputs.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
