# Worker brief 1 — ledger machinery (plan U1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/dead-session-close-u1`

## 1. Goal

Implement plan decisions D5, D7, D8 (tracking side) and D9: attempt-bound termination records, the bound readers, the guarded `closeSessionEndedAttempt` mutation, and the `recoverForkedReceipt` move into `hook-state-tracking.ts`.

## 2. Acceptance criteria

1. `ConfirmedTermination` carries an optional `attempt?: { session_id: string; opened_at: number; tool_use_id?: string }`.
2. `terminationForAttempt(state, windowKey, record)` returns the stored termination only when its `attempt` equals the record's `{session_id, opened_at, tool_use_id}`, or when `attempt` is absent AND `record.opened_at <= Date.parse(termination.stopped_at)`; otherwise null.
3. `recordTermination` stamps `attempt` from the live `skill_dispatches[key]` when the caller left it unset.
4. `terminationBlocking`, `terminationBlockForPath` skip a dispatch only when `terminationForAttempt` returns a record (not the bare key); `preserveAttemptRecord` copies `terminationForAttempt(state, key, record)` so a bound termination never lands on a later attempt's preserved record.
5. `closeSessionEndedAttempt(windowKey, expected, extras)` inside `mutateHookStateStrict` rejects (`{ status: 'rejected', reason }`) when the live record's `session_id`/`opened_at`/`tool_use_id`/`claimed_at`/`completed_at` differ from `expected`; on match it writes `completed_at`, `completion_outcome: 'blocked'`, `failure_evidence: 'killed run: session <session_id> ended'`, `verified_units: []`, `terminal_snapshot` when `extras.terminal_snapshot` is set, the execution hard-break fact + `hardBreakProblem` triage problem (same shape `recordDispatchFailure` writes), and `termination_records[key]` bound to the attempt, returning `{ status: 'closed', record }`.
6. `recoverForkedReceipt` is exported from `hook-state.ts` (living in `hook-state-tracking.ts`); `recheck-completion.ts` imports it and compiles identically.
7. The red tests for this unit pass: `a termination bound to an earlier attempt never lands on a later attempt's history`, `recordTermination stamps the attempt binding from the live record` (close-attempt-records.test.ts), `closeSessionEndedAttempt rejects a record replaced since the proofs ran` (stop-excluded-worker.test.ts). Other new tests in those files depend on U2/U3 and stay red — do not touch them.

## 3. Read-first list

- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `bindAndClaimDispatchAttempt` (identity-guard pattern to copy), `recordTermination`/`getTerminationRecord`/`terminationBlocking`/`terminationBlockForPath` (~line 1474), `preserveAttemptRecord` (~line 431), `recordDispatchFailure` (~line 1033), `lifecycleKey`, `recordTranscriptPath`.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `SkillDispatch`, `ConfirmedTermination` (~line 607), `AttemptRecord` (~line 617), `writeHardBreakFact`, `hardBreakProblem`.
- `.claude/hooks/scripts/recheck-completion.ts` — `recoverForkedReceipt` (~line 558) and its imports (`recordTranscriptPath`, `positionHolds`, `readTranscriptTail`, `parseTranscriptLine`, `hasToolResultFor`).
- `.claude/hooks/posttool/skill-completion.ts` — the killed-run stamp the close mirrors (lines ~285–302, `finalizeDispatchRecord` ~740).
- `.claude/hooks/infrastructure/step-baseline.ts` — `captureTerminalSnapshot` (consumed by the caller, not by U1).
- `ponytail.md` in the skill folder `/home/ivan/.pi/agent/skills/implement-issue/`.

## 4. Change list and needed interfaces

- `hook-state-core.ts`: add `attempt?: { session_id: string; opened_at: number; tool_use_id?: string }` to `ConfirmedTermination`.
- `hook-state-tracking.ts`:
  - new exported `terminationForAttempt(state: HookStateData, windowKey: string, record: SkillDispatch): ConfirmedTermination | null`.
  - `recordTermination`: inside its mutation stamp `attempt` from `state.skill_dispatches[windowKey]` when `record.attempt` is undefined (`{ session_id, opened_at, tool_use_id? }`).
  - `terminationBlocking` / `terminationBlockForPath`: replace `state.termination_records?.[key] !== undefined` with `terminationForAttempt(state, key, dispatch) !== null`.
  - `preserveAttemptRecord`: `termination: terminationForAttempt(state, key, record)`.
  - `closeSessionEndedAttempt(windowKey, expected, extras)` where `expected: { session_id: string; opened_at: number; tool_use_id?: string; claimed_at?: number; completed_at?: number }` and `extras: { task_id: string; terminal_snapshot?: TerminalOutputSnapshot }`: inside `mutateHookStateStrict` — record missing → rejected; any of `session_id`/`opened_at`/`tool_use_id` unequal → rejected; `(record.claimed_at ?? null) !== (expected.claimed_at ?? null)` or `(record.completed_at ?? null) !== (expected.completed_at ?? null)` → rejected; else write the D5 fields: `record.completed_at = now`, `record.completion_outcome = 'blocked'`, `record.failure_evidence = 'killed run: session ' + record.session_id + ' ended'`, `record.verified_units = []`, `record.terminal_snapshot = extras.terminal_snapshot` when defined; hard-break fact `{ category: 'execution-failure', detail: <evidence>, phase: <handoff phase or 'unknown'>, dispatch: windowKey }` via `writeHardBreakFact` + `hardBreakProblem` into `state.triage_problems` (same as `recordDispatchFailure`); `state.termination_records[windowKey] = { dispatch_id: windowKey, task_id: extras.task_id, stopped_at: new Date(now).toISOString(), confirmed: true, attempt: { session_id, opened_at, tool_use_id? } }`; then `pruneSkillDispatches(state, now)`; return `{ status: 'closed', record }`.
  - move `recoverForkedReceipt` verbatim from `recheck-completion.ts` (it needs `recordTranscriptPath`, `positionHolds`, `readTranscriptTail`, `parseTranscriptLine`, `hasToolResultFor` — the last two already live in this file; add the transcript-position import).
- `hook-state.ts`: export `terminationForAttempt`, `closeSessionEndedAttempt`, `recoverForkedReceipt`.
- `recheck-completion.ts`: delete the local function, add `recoverForkedReceipt` to the hook-state import block.

Owned paths: the four files above. No shared test resource. Lands first — U2/U3 consume its exports.

## 5. Do-not, reasons and exceptions

- Do not touch `advance-phase.ts` (U3) or `stop-excluded-worker.ts` (U2): wave 2 owns them; touching them collides with parallel workers. Exception: none — return a mismatch instead.
- Do not edit any test file: planned tests are locked; a red or wrong test returns a mismatch with evidence.
- Do not change `getTerminationRecord`'s signature or delete it; the CLI reads the raw record for its already-confirmed line.
- Do not weaken the identity guard to a subset: `claimed_at`/`completed_at` participate so a completion mid-window never gets overwritten. Exception: none — the test `closeSessionEndedAttempt rejects a record replaced since the proofs ran` fails otherwise.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. `hook-state-core.ts`: add the `attempt` field (criterion 1).
3. `hook-state-tracking.ts`: `terminationForAttempt` + `recordTermination` stamp + bound readers in `terminationBlocking`/`terminationBlockForPath`/`preserveAttemptRecord` (criteria 2–4).
4. `hook-state-tracking.ts`: `closeSessionEndedAttempt` (criterion 5).
5. Move `recoverForkedReceipt`; update `recheck-completion.ts` imports and `hook-state.ts` exports (criterion 6).
6. Run the targeted command (section 7); expect the three named tests green and the U2/U3-dependent tests still red.
7. Commit only your changes.

Advisory size: 4 files, under 25 turns.

## 7. Commands

```bash
akrogon run-check --name u1-machinery -- bun test --isolate ./.claude/hooks/tests/close-attempt-records.test.ts ./.claude/hooks/tests/stop-excluded-worker.test.ts ./.claude/hooks/tests/unit-outcome-spine.test.ts
```

The first file must be fully green; in stop-excluded-worker.test.ts only `closeSessionEndedAttempt rejects a record replaced since the proofs ran` turns green — the session-close CLI tests still fail (U2); unit-outcome-spine proves the legacy `attempt`-absent fallback did not regress.

## 8. Done-when, evidence and report

- `close-attempt-records.test.ts` green; named stop-excluded test green; no existing test newly red.
- `bun run hooks:typecheck` clean on your files (run `akrogon run-check --name u1-typecheck -- bun run hooks:typecheck`).
- Commit(s) on detached HEAD with the changed files.
- Any commit touching an existing `*.test.ts` file carries a `Test-Change:` trailer (you should have none).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
