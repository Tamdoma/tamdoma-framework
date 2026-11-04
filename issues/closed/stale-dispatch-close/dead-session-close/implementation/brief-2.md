# Worker brief 2 — session-ended close CLI (plan U2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/dead-session-close-u2`

## 1. Goal

Implement plan decisions D1–D4 and D10: the `--session-ended` flag on `stop-excluded-worker.ts`, the harness task-directory and launched-shell holder proofs, per-sample directory re-listing, and the attempt-aware already-confirmed early return.

## 2. Acceptance criteria

1. `stop-excluded-worker.ts <task-id> --session-ended` on an unfinished record runs the proof-gated close instead of the exit-3 TaskStop instruction; on a completed record the flag is a no-op (existing attestation path and exit codes unchanged).
2. `--session-ended` proofs in order: worker resolution (`isNeverForked` → no shells; else `agent_id` → `unbound_agent_id` → `recoverForkedReceipt`; failure → `STOP_EXCLUDED_WORKER_UNRESOLVED`), task dir exists (`STOP_EXCLUDED_TASK_DIR_MISSING`), task dir unheld (`STOP_EXCLUDED_SESSION_HELD` naming pids), each `agent_lifecycle[session:agent].launched_shells` `<id>.output` exists (`STOP_EXCLUDED_SHELL_OUTPUT_MISSING` naming the id) and unheld (`STOP_EXCLUDED_SHELL_OUTPUT_HELD` naming id + pids), stillness (`STOP_EXCLUDED_STILL_WRITING`), then `closeSessionEndedAttempt` (`rejected` → exit 1 `STOP_EXCLUDED_ATTEMPT_REPLACED: <reason>`).
3. Task dir = `<tmpRoot>/<slug>/<record.session_id>/tasks` with `tmpRoot = process.env.CLAUDE_CODE_TMPDIR ?? path.join(os.tmpdir(), 'claude-' + uid)` and `slug` = basename of dirname of the resolved calling transcript (`caller_transcript_path` else `transcript_path`), falling back to `repoRoot().replace(/[/.]/g, '-')`. Shell outputs at `<dir>/<shellId>.output`.
4. Holder read is a `/proc` scan (Linux only): real pids other than `process.pid`/`process.ppid` whose `/proc/<pid>/cwd`, `/proc/<pid>/root`, or a `/proc/<pid>/fd/*` link resolves to the target or a path containing it. Refusals name the pids.
5. `StillDeps` gains `list?: () => string[]` (default `() => targets`) called once per sample; `confirmDispatchTermination` passes `list: () => windowTargets(dispatch, handoff)`; the session path's lister adds the task dir's `*.output` files. A new file under a declared directory at the second sample fails stillness.
6. The already-confirmed early return is attempt-aware: `getTerminationRecord(key)` matched through `terminationForAttempt` against the live record — a bound termination for another attempt does not print "already confirmed"; a repeated close of the same attempt does, and writes nothing.
7. Success prints `session <id> ended; record closed as killed run` (exact wording may vary but must name session and killed run) and exits 0.
8. Every refusal writes nothing: the hook-state file is byte-identical afterwards.
9. The eleven new session-close tests in `stop-excluded-worker.test.ts` pass; all pre-existing tests in that file stay green.

## 3. Read-first list

- `.claude/workflow/scripts/stop-excluded-worker.ts` — the whole file; you own it.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `closeSessionEndedAttempt`, `terminationForAttempt`, `recoverForkedReceipt`, `isNeverForked`, `lifecycleKey`, `readHookState` (lands via cherry-pick of U1's commit; in your worktree they exist already if you started after wave 1 — verify imports resolve before coding).
- `.claude/hooks/infrastructure/hook-state.ts` — the export list you import from.
- `.claude/hooks/tests/stop-excluded-worker.test.ts` — the session-close fixture (`seedCloseFixture`, `sessionTasksDir`) and the eleven new tests you must satisfy.
- `.claude/workflow/scripts/run-excluded-worker-proof.ts:158` and `scripts/lib/blueprint-run.ts:313` — the cwd-slug convention.
- `ponytail.md` in `/home/ivan/.pi/agent/skills/implement-issue/`.

## 4. Change list and needed interfaces

One file: `.claude/workflow/scripts/stop-excluded-worker.ts`.

- `parseArgs`: accept `--session-ended` (boolean flag, no value). Update `USAGE` and the header comment to describe the session-ended close.
- `StillDeps`: add `list?: () => string[]`; `confirmStill` resolves `const list = deps.list ?? (() => targets)` and calls `list()` at each sample (before and after the sleep).
- `confirmDispatchTermination`: `confirmStill(targets, stillMs, { list: () => windowTargets(dispatch, handoff) })` — keep `targets` argument as the first sample's fallback (pass the same lister result).
- `main()`: after the exclusion gate, when `args.sessionEnded && dispatch.completed_at === undefined` run the session-close path (see steps); when `dispatch.completed_at === undefined` without the flag keep exit 3.
- Already-confirmed early return: `existing !== null && terminationForAttempt(readHookState(true), windowKey, dispatch) !== null`.
- Session-close path (export nothing new unless the test imports it; keep helpers file-local):
  - worker id: `dispatch.agent_id ?? dispatch.unbound_agent_id ?? recoverForkedReceipt(dispatch)`'s `receipt.agentId` (a `refused` result → `STOP_EXCLUDED_WORKER_UNRESOLVED` with the reason). `isNeverForked(dispatch)` → `launched_shells: []` with no ledger read.
  - shells: `readHookState(true).agent_lifecycle?.[lifecycleKey(session_id, agentId)]?.launched_shells ?? []`.
  - `sessionTasksDir(record)` per criterion 3.
  - `holderPids(absTarget)` per criterion 4; refuse when non-empty naming the pids.
  - per shell `id`: `fs.existsSync(<dir>/<id>.output)` else `STOP_EXCLUDED_SHELL_OUTPUT_MISSING`; `holderPids(output)` else `STOP_EXCLUDED_SHELL_OUTPUT_HELD`.
  - stillness: `confirmStill([], opts.stillMs, { list: () => [...windowTargets(dispatch, handoff), ...taskDirOutputs(dir)] })` where `taskDirOutputs` re-reads the dir each call (files only).
  - write: `closeSessionEndedAttempt(windowKey, { session_id, opened_at, tool_use_id, claimed_at, completed_at: undefined } snapshot taken pre-stillness, { task_id, terminal_snapshot: captureTerminalSnapshot(recordDeclaredRoots(dispatch)) })`. Import `captureTerminalSnapshot` from `../../hooks/infrastructure/step-baseline`.
  - on `closed`: print the success line, exit 0.

## 5. Do-not, reasons and exceptions

- Do not touch hook-state files, `advance-phase.ts`, `recheck-completion.ts` or test files — U1/U3/A own them; a red test that needs those changes returns a mismatch.
- Do not spawn `fuser`, `lsof` or any external process for the holder read — /proc only, Linux only (the repo already is Linux-only here per the design; a missing `/proc` makes proofs fail closed, never silent).
- Do not relax a refusal to "skip" a shell: missing output files refuse, they are not tolerated.
- Do not change the exit-3 TaskStop text or the existing attestation kinds; criterion 4 tests lock them.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`.
2. `parseArgs` + `USAGE` + header comment (criteria 1, flag parsing).
3. `StillDeps.list` + `confirmStill` + `confirmDispatchTermination` call site (criterion 5).
4. `sessionTasksDir`, `holderPids`, `taskDirOutputs` helpers (criteria 3–4).
5. Session-close path in `main()` (criteria 2, 7–8).
6. Attempt-aware early return (criterion 6).
7. Run section-7 command; all eleven new tests + every old test green.
8. Commit.

Advisory size: 1 file, under 30 turns.

## 7. Commands

```bash
akrogon run-check --name u2-session-close -- bun test --isolate ./.claude/hooks/tests/stop-excluded-worker.test.ts ./.claude/workflow/scripts/dispatch-costs-route.test.ts
akrogon run-check --name u2-typecheck -- bun run hooks:typecheck
```

Every test in `stop-excluded-worker.test.ts` must pass, including the pre-existing attestation suite; `dispatch-costs-route.test.ts` proves `findAttestation` is untouched.

## 8. Done-when, evidence and report

- `stop-excluded-worker.test.ts` fully green (25 tests), `dispatch-costs-route.test.ts` green, typecheck green.
- Commit on detached HEAD touching only `stop-excluded-worker.ts`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
