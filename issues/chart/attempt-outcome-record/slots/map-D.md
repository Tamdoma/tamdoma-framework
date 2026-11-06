# Territory Map — Seat D (`attempt-outcome-record` / #563)

## Systems Lens (Stocks, Flows, Broken Loop)
- **Stocks**: `skill_dispatches[windowKey]` and `attempt_records[attemptKey]` in `.hook-state.json` holding both `completion_outcome` (`'passed' | 'blocked'`) and `failure_evidence` (`string`); `hard_breaks` (`execution` / `context-delivery` records with `recorded_at`); `triage_problems` (`unknown` for unrun gates, `leftover` for `dispatch-failure`).
- **Flows**: `completeDispatchResult` writes `failure_evidence` (via `recordDispatchSkillFailure` -> `recordDispatchFailure`) and `completion_outcome` (via `finalizeDispatch`). On `recheck-completion`, `consumeGateRunSideEffects` deletes the `unknown` triage problem and `finalizeDispatch` sets `completion_outcome = 'passed'`, but `recordDispatchSkillFailure(dispatch, null)` no-ops, leaving `failure_evidence` populated.
- **Broken loop**: One attempt's outcome lives in two fields updated unevenly. `attemptEvidenceClear` and phase-close readers test `failure_evidence !== undefined`; with the `unknown` problem deleted on recheck, `evidence.length === 0` forces `attemptEvidenceClear` to `false`. Attempt 2 (`completion_outcome: 'passed'`) cannot replace Attempt 1's `execution-failure` break (`hardBreakReplaced` -> `false`), while `recheck-completion` refuses re-entry (`completion already passed`), trapping the workflow in a permanent block.

## 1. Material Forks

### Fork A: Single Outcome Authority vs Clearing `failure_evidence` on Recheck
- **Option A1 (Pick)**: Define one shared outcome predicate (e.g. `attemptFailed(attempt)`: `attempt.completion_outcome !== undefined ? attempt.completion_outcome === 'blocked' : attempt.failure_evidence !== undefined`) in `residue-triage.ts` and route all outcome readers through it; `attemptEvidenceClear` returns `true` immediately when `attempt.completion_outcome === 'passed'`. Do not clear `failure_evidence` in `finalizeDispatch`.
  - *Reason*: Satisfies signpost `1a` (one field decides, deletes the second derivation), reconciles with `halt-prose-match` `3a` (never clear stored `failure_evidence`), and satisfies signpost `7a` (in `dr-v-wellness`, the stuck record already has `completion_outcome: 'passed'` and `recheck-completion` refuses a second run; `advance-phase` alone repairs it on rerun).
  - *Cost*: `failure_evidence` remains visible as historical diagnostic text on rechecked-passed records in `.hook-state.json`.
- **Option A2**: Delete `dispatch.failure_evidence` inside `finalizeDispatch` when `outcome === 'passed'`.
  - *Reason*: Keeps `failure_evidence === undefined` equivalent to passed for new rechecks.
  - *Cost*: Fails signpost `7a` on existing stuck records (because `recheck-completion` `eligibility()` already rejects `completion_outcome === 'passed'` before `finalizeDispatch` runs), violates `halt-prose-match` `3a`, and leaves two fields encoding one outcome.
- **Option A3**: Both `A1` (readers use `completion_outcome`) and `A2` (`finalizeDispatch` clears `failure_evidence` on `'passed'`).
  - *Reason*: Removes historical `failure_evidence` text on future rechecks while fixing existing state.
  - *Cost*: Erases diagnostic audit history of initial completion blocks (`GATE_UNRUN` / `killed run`) and conflicts with `halt-prose-match` `3a`.

### Fork B: Scope of Readers Switched to the Outcome Predicate
- **Option B1 (Pick)**: Switch every reader that derives attempt failure from `failure_evidence !== undefined`:
  1. `residue-triage.ts`: `attemptEvidenceClear` and `hardBreakReplaced` (line 793 breaking-record guard).
  2. `advance-phase.ts`: `recordExcusedByAcceptance`, `isKilledRecord` (require failed outcome + `killed run:` prefix), `unitsProvenComplete` (line 404), `checkManifestRule` (line 497), `checkGateRule` (line 559), `supersededWindows` (line 624), `isStaleLeftover` (line 638), `triageRefusals` (line 742), and `decide` plain-close loop (line 871).
  3. `recheck-completion.ts`: `stillWaiting` (line 802) and `replayKind` (line 216).
  4. `hook-state-checkpoint.ts`: `deleteBlueprintPhaseRecords` (line 770).
  - *Reason*: Eliminates every split-brain site where a rechecked-passed attempt is still treated as failed/blocking even without an earlier hard break.
  - *Cost*: Touches 4 infrastructure/workflow files instead of 1.
- **Option B2**: Patch only `attemptEvidenceClear` in `residue-triage.ts`.
  - *Reason*: Minimal diff for `hardBreakReplaced`.
  - *Cost*: Fails when a single attempt (no prior hard break) hits `GATE_UNRUN` and passes recheck in a manifest or gate phase: `unitsProvenComplete` (line 404) still returns `false` (`entry.record.failure_evidence !== undefined` with no newer rerun), `isStaleLeftover` treats the dispatch as failed, and `stillWaiting` in `recheck-completion.ts` still reports the dispatch as waiting.

### Fork C: Archived `attempt_records` Sync on Recheck (`preserveAttemptRecord`)
- **Option C1 (Pick)**: In `hook-state-tracking.ts` `preserveAttemptRecord`, if `state.attempt_records[attemptKey]` already exists when `finalizeDispatch` runs again (on recheck), update `completed_at` and `completion_outcome` on the archived entry instead of returning early.
  - *Reason*: If `termination_records[windowKey]` was present on the initial blocked finalize, `preserveAttemptRecord` cached `completion_outcome: 'blocked'`; its current early-return (`if (state.attempt_records[attemptKey] !== undefined) return;`) leaves the archived record permanently `'blocked'` after recheck passes.
  - *Cost*: Small mutation to `preserveAttemptRecord` semantics (updates outcome on re-finalization of the same `window_key:opened_at`).
- **Option C2**: Leave `preserveAttemptRecord` untouched.
  - *Reason*: Live `skill_dispatches[windowKey]` holds the updated record until overwritten.
  - *Cost*: If a later dispatch reuses `windowKey` or phase close reads `attempt_records`, the stale `'blocked'` snapshot resurfaces.

## 2. What Each Option Could Break or Invite Later
- **A1**: Any future reader that inspects `record.failure_evidence !== undefined` directly instead of calling the shared predicate will re-introduce the split-brain bug; exporting `attemptFailed` / `attemptEvidenceClear` and removing raw `failure_evidence !== undefined` checks across close/recheck prevents copy-paste regressions.
- **A2 / A3**: Clearing `failure_evidence` destroys the audit trail of why an attempt first blocked and invites future code to keep treating `failure_evidence` as an outcome boolean rather than diagnostic detail.
- **B2**: Leaves latent phase-close refusals whenever an un-superseded attempt recovers via `recheck-completion` in `unitsProvenComplete` (`advance-phase.ts:404`) or when another dispatch in the same phase runs `recheck-completion` (`stillWaiting` at `recheck-completion.ts:802`).
- **C2**: Invites a delayed ghost block if a subsequent dispatch on the same `window_key` archives the live record and readers fall back to the stale `'blocked'` entry in `attempt_records`.

## 3. Practitioner Questions, Pitfalls & External Operations
- **Pitfall — `killed run` (`NO_LOG`) later rechecked without a new dispatch**: When `skill-completion.ts:290` marks an attempt `killed run: no log on disk`, `recordDispatchSkillFailure(..., true)` writes an `execution-failure` hard break with `recorded_at >= dispatch.opened_at`. If the log lands later and `recheck-completion` (`replayKind === 'killed'`) passes the *same* attempt (`completed_at > fact.recorded_at`, same `opened_at`), `hardBreakReplaced` currently requires a candidate with `opened_at > fact.recorded_at` (`residue-triage.ts:793,803`). Practitioner question: should a recheck-passed `killed` attempt replace its own `NO_LOG` execution break (`completed_at > fact.recorded_at && completion_outcome === 'passed'`), or stay out of scope per signpost `3a` unless a separate attempt runs?
- **Pitfall — `isKilledRecord` (`advance-phase.ts:379`)**: Checks `record.failure_evidence.startsWith('killed run:')` without checking `completion_outcome !== 'passed'`. A killed run recovered via `recheck-completion` is still classified as a killed record in `unitsProvenComplete` (`advance-phase.ts:413`) unless gated by `attemptFailed(record)`.
- **External operations**: None. All reads/writes are local `.hook-state.json` and filesystem operations; no external network/service proof call is needed.

## 4. Evidence
- `[operator]` `issues/chart/attempt-outcome-record/INTAKE.md` & `forks/signposts.md` (read `2026-11-05`): `dr-v-wellness` reproduction where Attempt 1 recorded `execution-failure` (`1793875739811`), Attempt 2 (`1793875742015`) hit `GATE_UNRUN` then passed `recheck-completion`, and `advance-phase` still refused; signposts `1a, 3a, 4a, 7a`.
- `[practitioner]` `issues/chart/halt-prose-match/forks/halt-signal.md` `Taken` `3a` (read `2026-11-05`): `completion_outcome` (`'passed' | 'blocked'`) is the authoritative outcome field; stored `failure_evidence` is not cleared.
- `[better-than-training]` `.claude/hooks/posttool/skill-completion.ts` `completeDispatchResult`, `recordDispatchSkillFailure`, `finalizeDispatchRecord`, `recordUnattributedFailureProblem` (read `2026-11-05`): writes `failure_evidence` and `completion_outcome`; on recheck with `failureEvidence === null`, `recordDispatchSkillFailure` no-ops while `consumeGateRunSideEffects` deletes the `unknown` problem.
- `[better-than-training]` `.claude/hooks/infrastructure/hook-state-tracking.ts` `recordDispatchFailure`, `finalizeDispatch`, `preserveAttemptRecord` (read `2026-11-05`): `finalizeDispatch` updates `completion_outcome` without touching `failure_evidence`; `preserveAttemptRecord` returns early if `attempt_records[attemptKey]` exists.
- `[better-than-training]` `.claude/hooks/infrastructure/residue-triage.ts` `attemptEvidenceClear`, `candidateClear`, `hardBreakReplaced` (read `2026-11-05`): `attemptEvidenceClear` returns `false` when `failure_evidence !== undefined` and `attributedProblems` is empty (`evidence.length === 0`).
- `[better-than-training]` `.claude/workflow/scripts/advance-phase.ts` `recordExcusedByAcceptance`, `isKilledRecord`, `unitsProvenComplete`, `checkManifestRule`, `checkGateRule`, `supersededWindows`, `isStaleLeftover`, `triageRefusals`, `decide` (read `2026-11-05`): 9 sites test `failure_evidence !== undefined` directly.
- `[better-than-training]` `.claude/hooks/scripts/recheck-completion.ts` `replayKind`, `eligibility`, `stillWaiting` & `.claude/hooks/infrastructure/hook-state-checkpoint.ts` `deleteBlueprintPhaseRecords` (read `2026-11-05`): `eligibility` blocks re-running when `completion_outcome === 'passed'`; `stillWaiting` and `deleteBlueprintPhaseRecords` check `failure_evidence !== undefined`.

## 5. Fog
- Whether any live consumer workspace holds a single-dispatch `killed run: no log on disk` record that was later recovered via `recheck-completion` without a second dispatch (where the attempt's own `NO_LOG` hard break has `recorded_at >= opened_at`).
