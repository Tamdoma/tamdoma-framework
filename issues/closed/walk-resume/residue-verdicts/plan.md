# Plan: residue-verdicts

## Decisions

- **D1 — One evidence verdict, every reader.** All "is this finding/hard-break still live" answers go through one evaluator: `workScopeFor`, `runCoversFinding`, `attemptEvidenceClear`, `hardBreakReplaced`, `problemBlocking` in `residue-triage.ts`. Readers today each decide their own "live" (`clearGateFindings` matches only skill+gate at `hook-state-tracking.ts:1248`, receipts key `skill::gate::phase` at `hook-state-core.ts:91`, `isStaleHardBreak` reads only the live window's `failure_evidence` at `advance-phase.ts:535-541`). No check is removed or demoted; statuses and refusal precedence stay.

- **D2 — Work identity.** A gate finding's work scope is `{phase, skill, gateId, units}` where `units` is `null` (unscoped/phase-level) or the sorted unit-id list. Attribution: `FindingGate.unit_ids` (new field, stamped from `problemRecordContext.units`/`origin.unit_id`), legacy fallback `origin.unit_id` non-empty → `[unit_id]`, else checker problem's `bindings.evaluator.unit_ids`, else `null`. A record missing a field the scope needs stays live (criterion 8). "Same walk/entry" for findings is bounded by `finding.set_at <= run.at`: a run only retires findings whose own record predates its verdict, and `gate_runs`/`attempt_records` live in the walk's own state file. Acceptances are current only for their own evidence, phase entry, bindings and artifacts (unchanged).

- **D3 — Eager finding replacement at gate-run record time.** `recordGateRun` gains a work parameter `{unit_ids, produced}`; in the same state mutation it (a) writes/overwrite the `gate_runs` entry, (b) clears same-phase `unknown` problems as today, (c) retires every same-work finding with `set_at <= at` not in `produced` — deletes the `pending_verification_gates` entry, stamps its checker problem `retired_at`, deletes its `residue_acceptances` entry, appends one `retired_signals` row per problem with `gate_id`/`finding_ids`. Same call for pass and fail branches in `runVerificationGates`; `failGate` returns the finding key and the runner collects `produced` per gate. `clearGateFindings` calls in `skill-completion.ts` are deleted (superseded); the export is removed if no caller remains.

- **D4 — Key and record shapes.** `gateRunKey` appends the unit scope: `skill::gateId::phase` plus `::<sorted-units>` when scoped (phase-level keys unchanged). `GateRun` gains `entered_at: number | null` and `unit_ids: string[] | null`. `FindingGate` gains `unit_ids?: string[] | null`. `AttemptRecord` gains `skill` and `log_path` (stamped at `preserveAttemptRecord`). `TriageProblem` gains `retired_at?: number`; `applyTriageProblems` stamps `retired_at` only on new problems (a re-recorded problem resurrects clean). `RetiredSignal` gains optional `gate_id`/`finding_ids`. `uncoveredRequiredGates` (`advance-phase.ts:559`) stops reading the raw key shape and scans `gate_runs` values matching skill/gateId/phase.

- **D5 — Hard-break replacement reads attempt history.** `hardBreakReplaced(state, fact, fresh)` is true iff a completed attempt replaced the break: for `fact.dispatch === null` today's vacuous-true stays; otherwise candidates are (a) the live `skill_dispatches[fact.dispatch]` record and `attempt_records` entries on that same window, and (b) live records plus `attempt_records` on *other* windows whose handoff parses blueprint-mode with `phase === fact.phase` and `skill === fact-skill` (fact gains `skill` via its dispatch record's `record.skill`, or the handoff's skill — stamped `skill`/`log_path` on `AttemptRecord` serves both cases). A candidate replaces when `completed_at > fact.recorded_at` (live window) or `completed_at` present for another-window record opened after `recorded_at`, and `attemptEvidenceClear`: `failure_evidence === undefined`, or every `triage_problems` entry attributed to that window (`problem.dispatch === key`, or dispatch-less naming its `log_path`) has `residueDisposition` accepted-current. An attempt carrying its own hard-break problem never clears (never acceptable). `advance-phase.ts`: `isStaleHardBreak` delegates, `recordSuperseded` gains the attempt_records scan and `attemptEvidenceClear`, `dispatchHasHardFailure`/`supersededWindows` consult live-break verdicts. An unfinished replacing attempt, a completed-but-blocked one, or a replaced window with no completed attempt leaves the break blocking (criterion 5).

- **D6 — Null acceptance stamp never excuses in a blueprint entry.** `residueDisposition`: when `fresh.phaseEnteredAt` is a real number, `acceptance.entered_at === null` or `!== fresh.phaseEnteredAt` → `{status:'void', current:false}` (`residue-triage.ts:443`). `fresh` absent or `phaseEnteredAt === null` keeps today's null handling (direct-mode acceptances with `enteredAt: null` still work).

- **D7 — The active report lists only blocking problems.** `record-residue-acceptance.ts --print-report` emits `triage_problems` filtered to `retired_at === undefined` and still blocking: `residueDisposition` not accepted-current, and hard-breaks only when `!hardBreakReplaced`. Retired findings stay readable via their stamped problem bodies and `retired_signals` rows (criterion 2 history).

- **D8 — Comment aligns with code.** `advance-phase.ts:211-215` comment is corrected: the evaluator coverage rule `coverageMissingUnits` never consults acceptance, while `acceptedCoverageUnits` subtracts accepted-covered units from `missing`.

- **D9 — Completion passes on an excused gate.** In `completeDispatch`, when the gate runner produced findings (D3's `produced` list) and *every* produced finding's checker problem reads `residueDisposition` accepted-current, the dispatch completes `passed`: `recordDispatchSkillFailure` still writes `failure_evidence` (design D5 keeps the failing gate result as evidence) but the `completion` leg runs (the `failureEvidence === null` guard reads the *blocking* verdict, not the raw evidence) and the result arm returns `{outcome:'passed'}` instead of `GATE_FAILED`. A rerun producing any unaccepted finding fails exactly as today.

## Read-first

- `.claude/hooks/infrastructure/hook-state-core.ts` — `FindingGate` (:87), `GateRun`/`gateRunKey` (:104-111), `AttemptRecord` (:330), `TriageProblem` (:142), `applyTriageProblems` (:176), `hardBreakProblem`/`writeHardBreakFact` (:196,227), `RetiredSignal`/`appendRetiredSignal` (:69,77).
- `.claude/hooks/infrastructure/residue-triage.ts` — `residueDisposition` (:431), `readResidueFreshness` (:66), `applyAnswerToState` (:172), bindings/artifact currency (:300-420).
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `preserveAttemptRecord` (:216), `recordGateRun` (:915), `setPendingVerificationGate` (:1182), `clearGateFindings` (:1248).
- `.claude/hooks/posttool/skill-completion.ts` — `failGate` (:1174), `runVerificationGates` pass/fail `recordGateRun`+`clearGateFindings` call sites (:1361,1365,1437,1440), `problemRecordContext` (:604), `withSignalOrigin` (:114).
- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts` — admission findings/problems scans (:51-92).
- `.claude/workflow/scripts/advance-phase.ts` — `recordExcusedByAcceptance` (:211), `recordSuperseded` (:239), `unitsProvenComplete`/`dispatchHasHardFailure` (:357-380), `isStaleHardBreak`/`isStaleLeftover`/`supersededWindows` (:535-560), `uncoveredRequiredGates` (:559), `pendingRefusals`/`triageRefusals` (:593,668), `blueprintPhaseRecords` (:135).
- `.claude/hooks/scripts/recheck-completion.ts` — replay leg into `completeDispatch` (no edits expected; covered by criterion-1 test through `completeDispatch recheck:true`).
- `.claude/hooks/tests/residue-disposition-branches.test.ts`, `residue-gate-runner.test.ts`, `residue-hard-break.test.ts`, `phase-advance-decisions.test.ts`, `harness/temp-project-root.ts` — fixtures and reader patterns.
- `learnings/LESSONS.md` — `bun test` needs `./` prefix on file paths; fixtures pin `CLAUDE_PROJECT_DIR`+`TAMDOMA_TEST_SPEC_ROOT` via `createTempProjectRoot`, not cwd juggling.
- `.claude/workflow/orchestrator/residue-triage.md` — operator-facing report/answer contract (doc checklist).

## Interfaces

```ts
// hook-state-core.ts
export interface GateRun {
  skill: string; gateId: string; phase: string; at: number;
  artifacts: Record<string, string>;
  build?: TriageBuildBinding;
  entered_at: number | null;
  unit_ids: string[] | null;          // null = phase-scoped run
}
export function gateRunKey(skill, gateId, phase, unitIds?: string[] | null): string
export interface FindingGate { /* + unit_ids?: string[] | null */ }
export interface AttemptRecord { /* + skill: string; + log_path: string */ }
export interface TriageProblem { /* + retired_at?: number */ }
export interface RetiredSignal { /* + gate_id?: string; + finding_ids?: string[] */ }

// residue-triage.ts
export function findingScope(state: HookStateData, finding: FindingGate): string[] | null
export function attemptEvidenceClear(
  state: HookStateData,
  attempt: { window_key: string; log_path?: string | null; failure_evidence?: string },
  fresh?: DispositionFreshness
): boolean  // no failure_evidence → true; else every attributed non-hard-break
            // problem accepted-current, and a failed attempt with zero
            // attributed problems is never clear (mirrors
            // recordExcusedByAcceptance attribution: problem.dispatch === key
            // plus dispatch-less naming the attempt log)
export function hardBreakReplaced(state: HookStateData, fact: HardBreakFact, fresh?: DispositionFreshness): boolean
export function problemBlocking(state: HookStateData, problem: TriageProblem, fresh?: DispositionFreshness): boolean
// residueDisposition: D6 null-stamp void rule; no signature change

// hook-state-tracking.ts
export function recordGateRun(
  skill: string, gateId: string, phase: string, at?: number,
  artifacts?: Record<string, string>, build?: TriageBuildBinding,
  work?: { entered_at: number | null; unit_ids: string[] | null; produced?: string[] }
): { retired: string[] }

// skill-completion.ts — failGate returns verificationGateKey(skill-independent key `gateId::finding_id`)
```

`GateRun`, `gateRunKey`, `FindingGate`, `TriageProblem`, `AttemptRecord` keep backward compatibility: every new field optional or nullable, and legacy records (no `origin`, no `unit_ids`, `set_at`-only) resolve scope per D2's fallback chain, staying live when attribution fails.

## Checklist (waves)

Every wave holds one unit: this run is serial-solo; A implements the plan directly, no workers.

### Wave 1 — U1: shared verdict and writers

Paths: `.claude/hooks/infrastructure/hook-state-core.ts`, `.claude/hooks/infrastructure/residue-triage.ts`, `.claude/hooks/infrastructure/hook-state-tracking.ts`, `.claude/hooks/posttool/skill-completion.ts`, `.claude/hooks/infrastructure/hook-state.ts` (facade exports).

- Core types per D4 (`GateRun`, `gateRunKey`, `FindingGate.unit_ids`, `AttemptRecord` `skill`/`log_path`, `TriageProblem.retired_at`, `RetiredSignal` fields, `preserveAttemptRecord` stamping).
- `residue-triage.ts`: `findingScope`, `attemptEvidenceClear`, `hardBreakReplaced`, `problemBlocking`, `residueDisposition` D6 rule.
- `hook-state-tracking.ts`: `recordGateRun` work parameter + retire loop (D3), `setPendingVerificationGate` stamps `unit_ids` from `gate.units`/`origin`.
- `skill-completion.ts`: `failGate` returns the finding key; `runVerificationGates` collects `produced` per gate and passes `work` (`unit_ids` from `problemCtx.units`/`scopedSignalOrigin`, `entered_at` from `readResidueFreshness`); `clearGateFindings` call sites removed; the D9 excusal arm in `completeDispatch` (produced findings all accepted-current → `passed` with evidence kept).
- Shared test resource: `.claude/hooks/tests/residue-verdicts.test.ts` already committed red; may extend in place. Depends on: none. → criteria 2, 3, 4, 5, 8 (writer half)

### Wave 2 — U2: readers and report

Paths: `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts`, `.claude/workflow/scripts/advance-phase.ts`, `.claude/workflow/scripts/record-residue-acceptance.ts`, `.claude/workflow/orchestrator/residue-triage.md`, `.claude/hooks/scripts/recheck-completion.ts` (verify-only; expected no diff).

- `verification-gate-failure.ts`: skip `retired_at` checker problems in the orphan scan.
- `advance-phase.ts`: `isStaleHardBreak` → `hardBreakReplaced`; `recordSuperseded` reads `attempt_records` + `attemptEvidenceClear`; `dispatchHasHardFailure`/`supersededWindows` via live-break verdicts; `triageRefusals` skips `retired_at` problems; `uncoveredRequiredGates` scans `gate_runs` values; comment fix (D8).
- `record-residue-acceptance.ts`: `--print-report` filters to blocking problems (D7); `findingKeyFor` deletion path unchanged.
- `recheck-completion.ts`: read and confirm no change needed — accepted findings block nothing the script does (replay goes through `completeDispatch`); if a change proves necessary, it lands here.
- `residue-triage.md`: one line — retired findings leave the active report and stay in history (`retired_signals` + stamped problems); one line — in a blueprint entry an acceptance with no entry stamp does not excuse.
- Depends on: U1 (shared verdict exports). → criteria 1, 4, 5, 6, 7

Docs affected (one line each): `.claude/workflow/orchestrator/residue-triage.md` — retired/history and null-stamp lines; no other agent or human doc is affected.

## Acceptance criteria (from brief) and planned tests

Each criterion gets a case in `.claude/hooks/tests/residue-verdicts.test.ts` (new file, `createTempProjectRoot` + `resetHookState` per case, fixture skill `test-rv` with a real `verification-gates.json` and gate scripts that exit 0/1 through `completeDispatch` — the smallest real boundary, mirroring `residue-gate-runner.test.ts`). Committed red at `22995a305`; `akrogon run-check --name residue-verdicts-red3 -- bun test ./.claude/hooks/tests/residue-verdicts.test.ts` → all 9 fail, log `implementation/check-residue-verdicts-red3-1792264128842-47375.log`. Per-criterion intended red:

1. **Accepted finding blocks nothing.** Seed failing gate run → finding + checker problem; `recordAnswer` `good enough` (enteredAt = current entry). Assert: `gateRule.run` for a foreign skill has no block; a claimed dispatch replayed via `completeDispatch({recheck:true})` returns `completion_outcome 'passed'` while keeping the gate-failure evidence. (Partial coverage exists in `residue-disposition-branches.test.ts`; the recheck/completion leg is new.) Red: `completion_outcome` is `'blocked'` — the completer ignores the acceptance.

2. **Rerun replaces, history kept.** Run A fails with output X (finding fX); marker changed → second `completeDispatch` fails with output Y: fX retired (pending map holds only fY, fX's problem carries `retired_at`, `retired_signals` names fX), fY blocks admission. Third run with a pass script → fY retired; problems stay readable stamped. Red: fX stays pending alongside fY; nothing is retired.

3. **Cross-unit/entry isolation.** Two same-phase dispatches with one-unit handoffs (`u1`, `u2`): u1's run fails; u2's run passes — u1's finding is still live (admission still blocked, refusal names it). Red: `clearGateFindings` wipes u1's finding on u2's pass (`findingIds()` is empty).

4. **Hard break replaced by completed attempt.** Seed `recordHardBreak` + the origin attempt's failed record on window W. Variant A: attempt 2 on W completes with residue problems, all accepted → `triageRefusals` clean of the break. Variant B: a newer-handoff record for the same phase+skill completes clean while the broken record stays live → same verdict (covers the other-window path). Red: `isStaleHardBreak` reads only `window.failure_evidence`; both refuse.

5. **Break keeps blocking.** Same seed; assert blocking persists when the replacing attempt is (a) a live record with `failure_evidence` and no `completed_at`, (b) completed with `failure_evidence` and no accepted problems, (c) the window replaced and `attempt_records` shows no completed replacement. Red: (c) — `isStaleHardBreak` treats a missing window as stale, so the break wrongly clears.

6. **Null-stamped acceptance.** Acceptance recorded with `enteredAt: null`; `residueDisposition(state, id, {phaseEnteredAt: 1000})` → `void`; `phaseEnteredAt: null` → `accepted`; `pendingRefusals` still names the finding. Red: null `entered_at` is silently excused (`accepted`).

7. **Active report.** Seed an accepted problem, a retired-stamped problem, a replaced hard break, one live finding; spawn `record-residue-acceptance.ts --print-report` in the temp root → output lists only the live finding. Red: the report dumps all four ids.

8. **Legacy record attribution.** Seed a `pending_verification_gates` + checker problem with old-shape fields (no `origin`, no `unit_ids`); a finished same-work `recordGateRun` retires it into history. A seeded record missing `origin` stays live under a unit-scoped run (shares the C3 mechanism). Red: `recordGateRun` writes the receipt but retires nothing — the legacy finding stays pending.

## Verification

| Criterion | Boundary | Command (via `akrogon run-check --name <label> --`) | Size | Rerun trigger |
|---|---|---|---|---|
| 1-8 | in-process completer/disposition + one spawned CLI | `bun test ./.claude/hooks/tests/residue-verdicts.test.ts` | seconds | any change to the owned files |
| 1 (existing legs) | admission/close/reconcile disposition | `bun test ./.claude/hooks/tests/residue-disposition-branches.test.ts` | seconds | verdict changes |
| regression | gate runner, hard-break, acceptance CLI, advance decisions | `bun test ./.claude/hooks/tests/residue-gate-runner.test.ts ./.claude/hooks/tests/residue-hard-break.test.ts` | seconds | same |
| regression | close decisions | `bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts` | seconds | `advance-phase.ts` changes |
| regression | acceptance CLI | `bun test ./.claude/workflow/scripts/check-residue-acceptance.test.ts` | seconds | `--print-report` change |
| whole check | repo gate | `akrogon run-check --name cheap -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify:cheap'"'"''` | minutes | before finishing |

No criterion needs `merge_checks` or a whole-suite run beyond the configured `cheap` check; `bun test` and the `akrogon`/`flock`/`guard` machinery all exist at `AKROGON_BASE`.

## Notes / limitations

- Brief vs design: none found; brief's "same workspace walk" maps to the walk's own hook-state file plus phase-entry times (D2).
- Leftover staleness keeps its current shape (live failed window by log path); only the hard-break and finding verdicts change identity. A leftover whose failed window is superseded by accepted residue already goes stale on `failure_evidence` removal — out of this leaf's diff unless a criterion test shows otherwise.
- Effort-boundary hard breaks keep their dedicated failure entries (`setEffortFailure`/`clearEffortFailure`); `triageRefusals` still skips effort-boundary problems for the close-side effort check.
- Exclusions per design: no check removed or demoted; dispatch-record verdicts and recheck scheduling belong to the dispatch-records chart; no change to the acceptance answer format.

## Implementation notes

- 2026-10-17: Repairs enforce brief criterion 3 at finding identity and retirement boundaries, retain blueprint identity for hard-break replacements, and use the shared attempt verdict for phase close as required by design decision 1; the planned two-file gate-runner/hard-break proof runs as `bun test --isolate ./.claude/hooks/tests/residue-gate-runner.test.ts ./.claude/hooks/tests/residue-hard-break.test.ts` so the existing temporary-project fixtures remain isolated, consistent with the design's existing-runner proof requirement.
