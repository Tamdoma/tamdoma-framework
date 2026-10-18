# Brief 2: U-FAIL one failure path

## 1. Goal
A failed dispatch record blocks phase close on the ordinary, gate and manifest paths alike. It stops blocking only when a later clean dispatch of the same skill supersedes it, or when the operator accepts it. Plan decision D13. The `pending-halt` removal (D14) is a later unit. Here, only make the close rule and the acceptance path correct.

## 2. Numbered acceptance criteria
1. One helper in `advance-phase.ts`, `recordSuperseded(record, records): boolean`, is used by all three branches. It returns true when a later record meets all of these:
   - same skill, same blueprint and same phase;
   - opened after the failed record closed (use the timestamps the records already carry);
   - completed;
   - carries no `failure_evidence`.
2. The ordinary branch (`decide`, about 750-764) accepts (a) the supersede rule or (b) `recordExcusedByAcceptance`.
3. The gate branch (`checkGateRule`, about 421-501) checks every failed record in the phase, not only the latest one. Each failed record needs (a) or (b).
4. The manifest branch (`checkManifestRule` 349-414 and `recordExcusedByProof` 297-328) limits two things to the same skill:
   - the "later clean completion" excuse for records with no units (396-402);
   - the hard-failure proof (297-311).

   A different skill's success never supersedes.
5. Acceptance is reachable for a HALT or a loader-stop failure. Whenever `skill-completion.ts` writes `failure_evidence` for a dispatch (`recordDispatchSkillFailure`, about 437-442) and no triage problem is attributed to that dispatch, it records one non-hard-break triage problem keyed by the dispatch, with the failure text as evidence. Use the existing `residue-triage.ts` save and build functions (`buildTriageProblems` and `saveTriageProblems`, or the closest existing writer). The existing `applyAnswerToState` answer and `recordExcusedByAcceptance` must then excuse the record.
6. The `pending_halt` setter is not removed here. The T2 case C13 stays red until U-HALT runs. Every other T2 case goes green: C1 to C12 and C14.
7. Existing tests stay green: `phase-advance-decisions`, `phase-close-obligations`, `phase-advance-replays`, `retirement-signals`, `residue-disposition-branches`, `foundation-split-acceptance`, `manual-gate-entry`, `session-lease-replay`, `step-commit-baseline`, `stop-excluded-worker`, `unit-outcome-spine`, `dispatch-outcome`, `residue-gate-runner`.
   - A case that goes red because it asserted the old any-skill supersede or latest-only gate check is a mismatch you return with its name and assertion. Do not edit it.

## 3. Read-first list
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/new-rules-pilot/plan.md` (D13)
- `.claude/workflow/scripts/advance-phase.ts`:
  - `blueprintPhaseRecords` 134-153, `recordExcusedByAcceptance` 216-226, `recordExcusedByProof` 297-328;
  - `checkManifestRule` 349-414, `checkGateRule` 421-501, `supersededWindows` 506-516;
  - `decide` ordinary branch 750-764.
- `.claude/hooks/posttool/skill-completion.ts` 296-350, 437-442
- `.claude/hooks/infrastructure/residue-triage.ts` 145-260, 433-463
- `.claude/hooks/infrastructure/hook-state-tracking.ts` 102-127, 545-560
- `.claude/hooks/tests/failure-path-close.test.ts` (the planned test, read only)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces
- `advance-phase.ts`: add `recordSuperseded` and use it in the three branches. Do not touch the `pending_halt` refusal at about 600-602 (U-HALT owns it).
- `skill-completion.ts`: in the failure-recording path only, add the triage-problem write (criterion 5). Do not touch `recordSkillHalt`, the gate runner or the notice.
- Owned paths:
  - `.claude/workflow/scripts/advance-phase.ts` (except 600-602);
  - `.claude/hooks/posttool/skill-completion.ts` (failure-recording path only);
  - `.claude/hooks/infrastructure/residue-triage.ts`, only if a small export is needed.
- Prerequisites: none. Shared test resource: none.

## 5. Do-not, reasons and exceptions
- Do not edit any test file. Tests are locked after planning. Return a mismatch with evidence instead. Exception: none.
- Do not remove `pending-halt` code. U-HALT removes it only after these close cases pass (admission 3.3).
- Do not touch `validate-handoff-schema.ts` or satellite skill scripts. Other units own them in this wave.
- Do not make a different skill's success supersede anything. The brief forbids it.
- Do not create a hard-break problem for a HALT. A hard break cannot be accepted as "good enough", so the operator could never accept the failure.

Reasons and exceptions restated: tests are A's. The removal ordering is locked. The paths belong to other units. The same-skill rule is a done-criterion. A hard-break problem would make acceptance impossible.

## 6. Ordered steps
1. `recordSuperseded` plus the ordinary branch (criteria 1, 2). Run T2.
2. The gate branch checks every failed record (criterion 3). Run T2.
3. The manifest branch is limited to the same skill (criterion 4). Run T2.
4. The triage problem on failure (criterion 5). Run T2: everything green except C13.
5. Run the existing tests (criterion 7) and `bun run hooks:typecheck`.
6. Commit.

Advisory size: about 3 files and under 25 turns.

## 7. Commands
Through `akrogon run-check --name <label> -- <cmd>` from the worktree root:
- `bun test ./.claude/hooks/tests/failure-path-close.test.ts`
- `bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts ./.claude/hooks/tests/phase-close-obligations.test.ts ./.claude/hooks/tests/phase-advance-replays.test.ts ./.claude/hooks/tests/retirement-signals.test.ts ./.claude/hooks/tests/residue-disposition-branches.test.ts ./.claude/hooks/tests/foundation-split-acceptance.test.ts ./.claude/hooks/tests/manual-gate-entry.test.ts ./.claude/hooks/tests/session-lease-replay.test.ts ./.claude/hooks/tests/step-commit-baseline.test.ts ./.claude/hooks/tests/stop-excluded-worker.test.ts ./.claude/hooks/tests/unit-outcome-spine.test.ts ./.claude/hooks/tests/dispatch-outcome.test.ts ./.claude/hooks/tests/residue-gate-runner.test.ts`
- `bun run hooks:typecheck`

Install first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 8. Done-when, evidence and report
Done when T2 is green except C13, the existing tests and the typecheck are green with cited check lines, and your commits sit on the detached HEAD.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
