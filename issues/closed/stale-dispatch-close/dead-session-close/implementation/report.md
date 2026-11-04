# Implementation report: dead-session-close

Base `77206757568c265027fca044f970fc0e40d700df` (unchanged at end; refresh found no new main). Head `ab2c97db02`.

## Changed files and reasons

Plan files (brief-1/2/3 → waves U1 then U2/U3, delegated, three worker commits cherry-picked):

- `.claude/hooks/infrastructure/hook-state-core.ts` — `ConfirmedTermination.attempt?` binds a termination to `{session_id, opened_at, tool_use_id}` (D7).
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `terminationForAttempt` (bound match; legacy `attempt`-absent records match only attempts opened before `stopped_at`), `recordTermination` stamps the binding from the live record, `terminationBlocking`/`terminationBlockForPath`/`preserveAttemptRecord` read bound, `closeSessionEndedAttempt` (one guarded mutation: `completed_at`, `blocked`, `killed run:` evidence, `verified_units: []`, optional `terminal_snapshot`, execution hard-break fact + triage problem, bound termination), `recoverForkedReceipt` moved in verbatim, `finalizeDispatch` journals a completion into `attempt_records` when the window already carries a termination.
- `.claude/hooks/infrastructure/hook-state.ts` — export `terminationForAttempt`, `closeSessionEndedAttempt`, `recoverForkedReceipt`, `SessionEndedCloseResult`.
- `.claude/hooks/scripts/recheck-completion.ts` — local `recoverForkedReceipt` deleted, now imported.
- `.claude/workflow/scripts/stop-excluded-worker.ts` — `--session-ended` flag; per-sample `StillDeps.list` (new files under declared dirs fail stillness, both paths); `/proc` fd/cwd/root holder scan; `sessionTasksDir` via `CLAUDE_CODE_TMPDIR`/`/tmp/claude-<uid>` + cwd slug; proof order worker-resolution → dir → shells → stillness → guarded write; `STOP_EXCLUDED_{WORKER_UNRESOLVED,TASK_DIR_MISSING,SESSION_HELD,SHELL_OUTPUT_MISSING,SHELL_OUTPUT_HELD,STILL_WRITING,ATTEMPT_REPLACED}`; attempt-aware already-confirmed early return.
- `.claude/workflow/scripts/advance-phase.ts` — `recordExcusedByProof` and `checkManifestRule`'s zero-unit branch read `terminationForAttempt` (D8).
- `.claude/hooks/AREA.md` — one Key-files bullet on the binding (U4).
- Tests (committed red first, commit `3b41a38d7`): new cases in `stop-excluded-worker.test.ts` (12), `close-attempt-records.test.ts` (2), `phase-advance-decisions.test.ts` (2).

## Commands run

- Plan-pass red: `akrogon run-check --name dead-close-red` — 16 new tests red, 144 green, log `check-dead-close-red-1793712964886-3565191.log`.
- U1 worker: `check u1-machinery: 1` (named tests green, U2/U3 tests still red as planned), `check u1-typecheck: 0`, `check u1-regress: 0` (122/122 across 8 related suites). Report `implementation/worker-report-u1.md`.
- U2 worker: `check u2-session-close: 0` (40 pass), `check u2-typecheck: 0`. Report `implementation/worker-report-u2.md`.
- U3 worker: `check u3-bound-reads: 0` (119 pass, both new tests green), `check u3-typecheck: 0`. Report `implementation/worker-report-u3.md`.
- Merged-head proof: `akrogon run-check --name dead-close-proof` — **172 pass / 0 fail** across all four criterion test files, log `check-dead-close-proof-1793714398781-3812074.log`, head `ab2c97db02`.
- `akrogon verify` — **green**, `verify leaf ab2c97db02...: green` (~10 min wall time).

## Done-criteria evidence

1. Claimed-suspended and unclaimed-suspended records close (CLI tests exit 0, `killed run:` evidence, bound termination); `openDeclaredOutputWindow` re-admits the same handoff preserving the bound termination; `decide` advances after a later dispatch's units prove while the killed attempt's units stay non-complete — `dead-close-proof` cases in stop-excluded-worker + phase-advance-decisions.
2. Refusals name the missing proof and write nothing (state byte-identical assertions): dir held (`SESSION_HELD`), output held (`SHELL_OUTPUT_HELD`), dir/output missing, stillness, idempotent repeat, no-shells close, unresolvable worker.
3. Attempt identity: `closeSessionEndedAttempt` rejected case, same-handoff retry not confirmed/excused (CLI exit 3 + `unfinished dispatch records` + bound-preservation cases).
4. Unchanged paths: all pre-existing stop-excluded-worker tests and `dispatch-costs-route.test.ts` green.

## Known limitations

- `/proc` scan misses an fd on a deleted file (` (deleted)` links skipped) and a descendant that closed every inherited descriptor can still write after the stillness window — the design's stated residual risk.
- A stale `transcript_path` stamp pointing at a different cwd slug makes the task-dir lookup fail closed as `TASK_DIR_MISSING`.
- `finalizeDispatch` journaling adds an attempt record for any completion whose window already carries a termination; T3c "one attempt record so far" stays green (worker-verified, u1-regress).
- Unknown task id under `--session-ended` reports `WORKER_UNRESOLVED` instead of `UNKNOWN_TASK` (deliberate: the close's first proof is naming the worker).

## Unverified criteria

None — all four done-criteria proven by `dead-close-proof` on `ab2c97db02` plus `akrogon verify` green.

## 2026-11-03 check.repair

Repair head `b2cbd2232d3e3119a949a77802e57a58a08b2f7c`, base unchanged. All initial Fixes repaired by B. Full commit and red/green log references are in `review-B.md`.

- A-F1: project task-directory lookup accepts nested-agent transcript paths.
- B-F1: normal confirmation carries the checked attempt identity and the ledger writer rejects a replaced attempt under its mutation lock.
- B-F2: lifecycle pruning retains unbound worker references, and the session-ended path refuses an already missing lifecycle ledger instead of assuming zero launched shells.

Three reproduction tests were added, one per Fix, each shown failing before its fix. Current-head planned proofs pass: `dead-close-c1` 150/150, `dead-close-c3` 163/163, `dead-close-c4` 43/43. Hooks typecheck passes and the related lifecycle/unit-outcome/retirement suites pass 52/52. All tests and existing expectations remain enabled. No proof-command correction, widened live action or branch refresh occurred.

The merge request required an explicit receipt. `akrogon verify` then completed with exit 0: `verify leaf b2cbd2232d3e3119a949a77802e57a58a08b2f7c: green`. Configured leaf checks passed on the committed repair head. No merge checks were run.
