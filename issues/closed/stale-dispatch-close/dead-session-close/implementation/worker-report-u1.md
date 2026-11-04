# U1 ledger machinery — worker report

Commit: b733a6d4ab (detached HEAD, conventional commit, no Test-Change trailer — no test files touched)

## Changed files and reasons

- `.claude/hooks/infrastructure/hook-state-core.ts` — `ConfirmedTermination.attempt?: { session_id, opened_at, tool_use_id? }` (criterion 1, D7).
- `.claude/hooks/infrastructure/hook-state-tracking.ts` —
  - `terminationForAttempt(state, windowKey, record)`: returns the stored termination when `attempt` equals the record's identity, or when `attempt` is absent and `record.opened_at <= Date.parse(stopped_at)`; else null (criterion 2, D7).
  - `recordTermination` stamps `attempt` from the live `skill_dispatches[key]` when unset (criterion 3, D7).
  - `terminationBlocking` / `terminationBlockForPath` / `preserveAttemptRecord` read through `terminationForAttempt` (criterion 4, D8).
  - `closeSessionEndedAttempt(windowKey, expected, extras, now)` inside `mutateHookStateStrict`: rejects on missing record, identity mismatch, or `claimed_at`/`completed_at` drift; on match writes `completed_at`, `completion_outcome: 'blocked'`, `failure_evidence: 'killed run: session <id> ended'`, `verified_units: []`, optional `terminal_snapshot`, the execution hard-break fact + `hardBreakProblem` triage problem (same shape as `recordDispatchFailure`), the attempt-bound `termination_records[key]`, then prunes; returns `{ status: 'closed', record }` (criterion 5, D5).
  - `recoverForkedReceipt` moved verbatim from `recheck-completion.ts` (criterion 6, D9).
  - `finalizeDispatch`: when the window already carries a termination record, the completed record is journaled into `attempt_records` immediately. Required by the locked test `a termination bound to an earlier attempt never lands on a later attempt's history`, which asserts `attempt_records[key:3000].termination === null` for a still-live retry (its record is blueprint/phase-exempt and nowhere near its TTL horizon, so departure-preserve alone can never produce the entry). Chose the `termination_records[key] !== undefined` guard over unconditional preserve because unconditional preserve breaks `step-commit-retry-ownership.test.ts` T3c ('one attempt record so far') — under the guard T3c keeps count 1 while the bound test gets its journal entry.
- `.claude/hooks/infrastructure/hook-state.ts` — exports `terminationForAttempt`, `closeSessionEndedAttempt`, `recoverForkedReceipt`, `SessionEndedCloseResult` (criteria 2/5/6).
- `.claude/hooks/scripts/recheck-completion.ts` — local `recoverForkedReceipt` deleted; imported from `hook-state`. Now-dead imports (`hasToolResultFor`, `parseTranscriptLine`, `positionHolds`, `readTranscriptTail`) removed (criterion 6, D9).

## Tests run

- `akrogon run-check --name u1-typecheck -- bun run hooks:typecheck` → `check u1-typecheck: 0 .../check-u1-typecheck-1793713318283-3577048.log` (clean)
- `akrogon run-check --name u1-machinery -- bun test --isolate close-attempt-records.test.ts stop-excluded-worker.test.ts unit-outcome-spine.test.ts` → `check u1-machinery: 1 .../check-u1-machinery-1793713782434-3613040.log` — exit 1 only from the 11 U2 CLI tests; the required set is green:
  - close-attempt-records.test.ts: 13/13 pass (incl. `a termination bound to an earlier attempt never lands on a later attempt's history`, `recordTermination stamps the attempt binding from the live record`)
  - stop-excluded-worker.test.ts: `closeSessionEndedAttempt rejects a record replaced since the proofs ran` pass; 11 session-ended CLI tests still red (U2-owned stop-excluded-worker.ts, untouched)
  - unit-outcome-spine.test.ts: all pass — legacy attemptless fallback unregressed
- `akrogon run-check --name u1-regress -- bun test --isolate lifecycle-prune lost-receipt-replay transcript-positions admission-tail-reads slot-dispatch record-design-step-timing phase-close-obligations admission-scratch-479` → `check u1-regress: 0 .../check-u1-regress-1793713797629-3613647.log` (122/122 pass)
- `step-commit-retry-ownership.test.ts`: 13/13 pass (verified directly — T3c's attempt-record count forbade unconditional finalize-preserve)
- `phase-advance-decisions.test.ts -t session-ended`: `a session-ended close lets the phase advance once a later dispatch's units prove` pass.

## Known limitations

- `a retry admitted at the killed attempt's handoff is not excused by its termination` (phase-advance-decisions) still fails: `decide` refuses with the live hard-break problem `closeSessionEndedAttempt` writes (shape mandated by criterion 5) before reaching the 'unfinished dispatch records' check the test expects first. Ordering of refuse reasons lives in `advance-phase.ts` — U3's surface; my close writes the mandated state and stops there.
- `preserveAttemptRecord` remains first-writer-wins per `key:opened_at`; the finalize journal only adds entries for windows carrying a termination, and the departure copy hits the same idempotent key.

## Unverified criteria

- None. All criteria 1–7 verified by the named green tests or by clean typecheck/regression sweeps.
