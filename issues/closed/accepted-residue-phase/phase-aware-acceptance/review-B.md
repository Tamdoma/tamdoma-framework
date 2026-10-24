# Review B: phase-aware-acceptance

Date: 2026-10-21
Base: `5ccdda904cb41179a619325d85014d653f77c198`
Reviewed head: `efa5dab61dd53ab6854bcb4470c992f47370ecd1`
Verdict: **ready**

## Findings

No blocking defects or actionable Nits found. Reviewed the whole initial diff against the brief, locked design and plan. No debate artifacts were present. No peer review was read.

The shared disposition applies entry-time mismatch only to the current slot's phases, retaining the time-only rule when the slot cannot be derived or callers supply only `phaseEnteredAt`. Artifact revision, bindings hash and current bindings still invalidate acceptance across phases. The existing slot helpers include cohort siblings. The phase snapshot, resolution, index and name checks match plan D2.

The real acceptance CLI, real advance decision and Skill rule tests cover all seven criteria. Existing own-phase re-entry assertions remain unchanged. Callers in Skill admission, completion, effort reconciliation, deliverable verification, intake validation and report generation inherit the shared freshness context. Closing-phase callers retain their literal freshness context. No unrelated source changes, dependency changes, runner changes, test filtering or lesson removals are present.

Opened the affected behavior documentation at `.claude/workflow/orchestrator/residue-triage.md`, plus the reference index and hooks/workflow area entry points. The documentation records acceptance surviving advance and becoming void on own-slot re-entry. No `AREA.md` changed.

## Verification

The following kept logs were read with `akrogon log`. Paths below are relative to this leaf.

- `check phase-aware-residue-red: 1 implementation/check-phase-aware-residue-red-1792570812206-2277131.log`: tests committed before the product fix. Criteria 1 and 7 fail at the real admission/report boundary, with 7 other cases passing.
- `check phase-aware-residue: 0 implementation/check-phase-aware-residue-1792570915674-2293388.log`: all 9 tests pass after the fix. Neither the test file nor its helpers changed after this run.
- `check hooks-typecheck: 0 implementation/check-hooks-typecheck-1792570958674-2307569.log`: planned hook typecheck passes.
- `check cheap: 0 implementation/check-cheap-1792570997692-2308163.log`: configured checks pass on the reviewed head. `akrogon verify --known-red` exits 0 and reuses receipt `f1643ed2-774d-4644-8c7e-9a8bcf3f651f`, tree `9124a67522f1b45348be53ed7c59bd8cbb575aef`. This receipt covers configured checks, not the ad-hoc shared-process regression command.
- `check residue-verdicts-solo: 0 implementation/check-residue-verdicts-solo-1792570939779-2302786.log`: all 12 verdict cases pass alone, as the plan permits when shared-process ordering interferes.
- `check residue-siblings-isolate: 0 implementation/check-residue-siblings-isolate-1792570947018-2304145.log`: all 121 cases across 7 files pass using the repository's isolated-file runner semantics. This retains the planned regression files and all new cases.

### Shared-process regression disposition

The implementation's six-file run failed four `residue-verdicts.test.ts` cases because deliverable verification could not find the seeded logs. Its original log is `check residue-siblings: 1 implementation/check-residue-siblings-1792570923289-2294746.log`.

I retried the same six-file command: `check review-B-regression-retry: 1 implementation/check-review-B-regression-retry-1792571149670-2336027.log`, with the same four named failures and 108 passes. The exact four-file regression command printed in the plan likewise produced 63 passes and the same four failures, then failed identically on its same-command retry:

- `check review-B-planned-regression: 1 implementation/check-review-B-planned-regression-1792571183867-2342455.log`
- `check review-B-planned-regression-retry: 1 implementation/check-review-B-planned-regression-retry-1792571228475-2346958.log`

To check causality, I created a temporary detached worktree at the reviewed base, ran the configured locked setup, and ran the identical six-file command. `check review-B-base-regression: 1 implementation/check-review-B-base-regression-1792571208440-2343931.log` records 108 passes and exactly the same four named failures, with the same missing-log cause. Both head and base logs contain actual test execution, not runner startup failures. The failing cases are recheck replay, failing rerun replacement, identical sibling failures, and a passing unit leaving its sibling finding live. None of the failing tests, fixture helpers or log-resolution code changed in this leaf. The temporary worktree was removed after the run.

Judgment: these shared-process failures are known red on the base, not defects introduced here. They are deterministic in these combined invocations, so I do not label them inconsistent. The plan explicitly permits solo execution for this ordering problem, and the solo/isolated green evidence above proves the planned regression cases without dropping tests. No proof-command correction is needed for the plan's permitted solo route. The reused green configured-check receipt and independently compared base/head logs support accepting this disposition.

## Test-Change trailers

No `Test-Change:` trailers appear in `5ccdda904cb41179a619325d85014d653f77c198..HEAD`. Checked the path rule in akrogon's `src/test-files.ts`: the only changed test file is newly added by `cb0c5fb9d9434531f8b6697da58b3530c45df14f`, so no trailer for a changed old test file is required. No existing expectation, fixture or recorded output was changed or deleted.

## Operator actions

None. No live or paid operations were needed. No source edits or commits were made during review. The reviewed head and clean worktree were confirmed at the end.

## 2026-10-21 check.repair

Prior reviewed head: `efa5dab61dd53ab6854bcb4470c992f47370ecd1`.
Repair head: `c728340954df7800d0bf7b3c240661b8f2cd9dd3`.

### F1 repaired

Read both initial reviews. A's F1 correctly identifies an overstatement in the rewritten documentation that B missed in initial review. The locked design explicitly limits the entry-time void to the problem's current slot, including the binding consequence that null-stamped acceptance stays void for its own phase. Plan D1 likewise gates the whole entry-time mismatch check on slot membership. Adding an unconditional null-stamp refusal would change that locked behavior. F1 explicitly allows rescoping the documentation instead, so this repair takes that route without changing the design or product code.

Commit `c728340954df7800d0bf7b3c240661b8f2cd9dd3` changes only `.claude/workflow/orchestrator/residue-triage.md`. Before: “an acceptance without an entry stamp never excuses a finding.” After: with a known current entry time, missing or different stamps void acceptance only for problems in the current phase/cohort slot; an underivable slot applies the entry-time check to every problem. The paragraph also retains advance and re-entry behavior. This matches the shared disposition and avoids making the unconditional guarantee that F1 traced from the real acceptance CLI's null-stamp producer.

Evidence, read back with `akrogon log`:

- `check repair-B-doc-diff: 0 implementation/check-repair-B-doc-diff-1792571454137-2522552.log`: exact before/after paragraph and clean `git diff --check`.
- `check repair-B-commit: 0 implementation/check-repair-B-commit-1792571464393-2535254.log`: single-file documentation repair commit.

No tests, proof commands, product inputs, helpers, fixtures, config or lockfiles changed. Earlier green done-criterion evidence remains current, so no criterion proof rerun is required. No new wording test was added. A's N1 remains optional coverage of the same non-resolved guard, not a remaining Fix or a reusable Nit held by B. No operator action or handoff to A is needed.

`akrogon verify` on committed repair head `c728340954df7800d0bf7b3c240661b8f2cd9dd3` is green: `verify cheap: 0 implementation/check-cheap-1792571504730-2540493.log`, read back with `akrogon log`. No merge checks were run. F1 is closed and this pass requests `merge`.
