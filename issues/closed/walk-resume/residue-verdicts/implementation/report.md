# Implementation report: residue-verdicts

Head: `f78a293cc` (implementation `c466b49e1`, repair commits through `a32a1da12`/`1e00f673b`, merge-test-fix `f78a293cc` applied onto base `916a0e59b`). Original base: `b800b5792`.

## What changed

- `hook-state-core.ts`: `FindingGate.unit_ids`, `GateRun.entered_at`/`unit_ids` + unit-scoped `gateRunKey`, `TriageProblem.retired_at`, `AttemptRecord.skill`/`log_path`, `RetiredSignal` gate/finding fields.
- `residue-triage.ts`: one shared verdict — `findingUnitIds`, `checkerProblemGate`, `runCoversFinding` (entry + time bound after repair), `attemptEvidenceClear`, `hardBreakReplaced` (blueprint-scoped after repair), `problemBlocking`; `residueDisposition` voids null-stamped acceptances under a known entry.
- `hook-state-tracking.ts`: `recordGateRun` retires same-work findings inside its mutation (pending gone, problem stamped, acceptance dropped, `retired_signals` appended); `setPendingVerificationGate` stamps scope; `clearGateFindings` deleted; `preserveAttemptRecord` stamps `skill`/`log_path`.
- `skill-completion.ts`: `failGate` returns the finding key; `runVerificationGates` returns produced keys; completion passes when every produced finding is accepted-current while `failure_evidence` stays as evidence. Finding ids now hash skill+phase+entry+unit-scope+output (B-F1).
- `advance-phase.ts`: `isStaleHardBreak` → `hardBreakReplaced` + proof-superseded windows; `recordSuperseded` scans `attempt_records`; `recordExcusedByAcceptance` delegates to `attemptEvidenceClear`; retired problems skipped; `uncoveredRequiredGates` tests every matching receipt against the full currency predicate; coverage comment aligned with `acceptedCoverageUnits`.
- `verification-gate-failure.ts`: retired checker problems skipped in the orphan scan.
- `record-residue-acceptance.ts --print-report`: blocking problems only.
- `residue-triage.md`: retirement/history line + null-entry acceptance rule.

## Test evidence

Red→green: leaf fixture committed red at `22995a305` (log `check-residue-verdicts-red3-…47375.log`), green after implementation and repairs:

- `bun test ./.claude/hooks/tests/residue-verdicts.test.ts` → 12/12 (9 criterion cases + 3 repair reproductions). `check repair-final-criteria: 0 check-repair-final-criteria-1792265855703-2852806.log`
- `bun test ./.claude/hooks/tests/residue-disposition-branches.test.ts` → 13/13. `check repair-final-disposition: 0 check-repair-final-disposition-1792265855587-2852805.log`
- `bun test --isolate ./.claude/hooks/tests/residue-gate-runner.test.ts ./.claude/hooks/tests/residue-hard-break.test.ts` → 26/26. `check repair-final-gate-regression: 0 check-repair-final-gate-regression-1792265855859-2852812.log`
- `bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts` → 56/56. `check repair-final-close: 0 check-repair-final-close-1792265855700-2852813.log`
- `bun test ./.claude/workflow/scripts/check-residue-acceptance.test.ts` → 9/9. `check repair-final-acceptance: 0 check-repair-final-acceptance-1792265855765-2852811.log`
- Ten adjacent files (repair, triage, phase-close obligations, unit outcomes, user-prompt admission, attempt records, dispatch outcomes, failure-path close, signal retirement) → 109/109. `check repair-adjacent: 0 check-repair-adjacent-1792265856982-2852810.log`
- `akrogon verify` → `verify leaf 1e00f673bf388f49e95d48cf2c42dab40c037893: green`; `verify cheap: 0 check-cheap-1792265888390-2855350.log`.

Plan-command note: the planned two-file `bun test` invocation fails on cross-file temp-root env pollution (pre-existing on base); the dated Implementation note in `plan.md` records the isolated invocation, which the runner supports and the suite passes.

## Merge-fix round (check.fix)

B's merge attempt `6620562b-9aa4-4ea8-8c68-afa6af247761` rebased onto `916a0e59b` (applied head `18730b9250`) and ran the configured merge command; `framework:verify` exited 1 on two obsolete literal source assertions in `verification-gates.test.ts` (`check verify: 1 check-verify-1792266980819-4019119.log`, reproducer `check merge-B-red-reproduce: 1 check-merge-B-red-reproduce-1792267019995-272407.log`).

A's repair: `f78a293cc` updated M1 to assert the completion-leg guard `if (logPath && (failureEvidence === null || gateExcused)) {` and M2 to assert the outer catch returns `{ failed: true, produced };` — the fail-closed outcome, not the old `return true` literal.

Evidence after repair on head `f78a293cc` (rejected base `916a0e59b`):

- Smaller reproducer `bun test ./.claude/hooks/tests/verification-gates.test.ts` → 34/34. `check fix-M-red-recheck: 0 check-fix-M-red-recheck-1792267099084-355310.log`
- Full configured merge command → exit 0. `check fix-M-verify-rerun: 0 check-fix-M-verify-rerun-1792269818032-3493368.log`
- First rerun exited 1 on `test:emdash-kit` (`beforeEach/afterEach hook timed out`, `check fix-M-verify: 1 check-fix-M-verify-1792268923299-2290404.log`) — a contention flake under three concurrent `framework:verify` pipelines; unrelated to this leaf (emdash-kit is an Astro-skill suite). The same command passed at machine idle in the rerun above.

## Criterion mapping

1. Accepted finding blocks nothing — residue-verdicts criterion-1 test (`completeDispatch` recheck → `passed`, evidence kept; foreign-skill admission clean) plus `residue-disposition-branches` legs.
2. Finished rerun replaces, history kept — criterion-2 test (failing then passing rerun retires earlier findings, `retired_at` + `retired_signals`, problems readable).
3. Cross-unit/entry/walk isolation — criterion-3 test (u1 finding survives u2's passing run), B-F1 reproduction (identical cross-unit output no longer overwrites), B-F2 reproduction (no retirement across phase entries), A-F2 reproduction (no cross-blueprint break replacement).
4. Hard break replaced by completed attempt — criteria 4/5 tests (same-window accepted residue; newer same-phase/skill/unit handoff; unfinished/failed/missing replacement keeps blocking) plus `phase-close-obligations` unit-proof path.
5. Break blocks while replacement unresolved — criterion-5 test (a) live unfinished, (b) failed unaccepted, (c) replaced window with no completed attempt in `attempt_records`.
6. Null-stamped acceptance — criterion-6 test (`void` under a real entry, `accepted` under `phaseEnteredAt: null`), plus `unit-outcome-spine`/`userprompt-deliverable-gate` fixtures updated to stamp the live entry.
7. Active report lists blocking only — criterion-7 test (`--print-report` omits accepted, retired, replaced).
8. Legacy records attribute from own fields — criterion-8 test (old-shape finding retires under finished same-work run; unit-missing record stays live).

## Known limitations

- `GateRun.entered_at` distinguishes null vs absent: null means a direct-mode run under no entry; absent means a pre-leaf receipt that counts by `at > enteredAt` only.
- Orphan checker problems with no pending entry and no evaluator binding stay live under unit-scoped runs (attribution fails closed).
- Cross-file `bun test` batches of temp-root suites are not reliable proof (pre-existing env pollution); per-file or `--isolate` runs are.

## Unverified criteria

None.
