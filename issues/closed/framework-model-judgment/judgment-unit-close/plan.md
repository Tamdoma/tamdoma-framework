# Plan: judgment-unit-close

Slot A plan.synthesis, 2026-11-17. Sources: leaf `brief.md`, leaf `design.md`, live code in this worktree.

## Decisions

- **D1** (placement): the model-choice close rule lands inside `### The Batch Model`, appended to the **Finalize** bullet — the bullet that names the three signals and the close semantics a phase designer reads. The parallel "batch authoring order" candidate (onboarding checklist item 4) is rejected: onboarding is for adding batch support, not for authoring a phase's unit close semantics. State runtime mechanics only.
- **D2** (passage content): the added text says, in batch-model vocabulary: a unit whose work is a model choice reports `done` and writes its declared output; "nothing applies" is a written output (an empty artifact fails the declared-output check, never a `done` close); the choice, its reason and the evidence weighed sit in an artifact the unit already writes — the declared output when its format holds them, else the log body outside `findings` — never only in log `findings` and never through `failed`, a gate finding or residue; review units report findings as today; and a `done` unit's findings never excuse a live gate finding, which still refuses the close.
- **D3** (criterion 2 coverage): no existing case covers the criterion — `unit-outcomes.test.ts` exercises only the evaluator, and `phase-close-obligations.test.ts` AC1–AC8 seed `evaluateAttempt` or a failed `completeDispatch` but never a clean dispatch carrying `done`-with-findings followed by a manifest close. Add two cases to `.claude/hooks/tests/phase-close-obligations.test.ts`, driven through `completeDispatch` so `recordLeftoverProblems` runs (the completion path that opens leftover problems).
- **D4** (criterion 3 answer — evidence read): a `done` unit with non-empty `findings` in a dispatch with no failed unit records a `kind: leftover` triage problem (`recordLeftoverProblems`, `skill-completion.ts`) that the close never refuses on: `triageRefusals` skips any leftover whose log no live *failed* dispatch references (`isStaleLeftover`, `advance-phase.ts`). No operator stop. `residue-triage.md` confirms acceptance only ever comes from an operator answer on listed problems — the clean-dispatch leftover is simply not a close blocker. The report states this and the criterion-1 passage matches.
- **D5** (recording/checksum answer): no recording or checksum pins `parallel.md`. The only references are `validate-parallel-execution.ts` (block messages naming the path), `batch-scripts.test.ts` (`every doc log-path example` — spec-path lint of `/.spec/...` examples in a doc list, no content pin) and `finished-site-review.test.ts` comments. No `record-*` or checksum consumer exists. Named in the report.
- **D6** (proof commands): criterion proofs use the repo runner `bun test --isolate ./.claude/hooks/tests/phase-close-obligations.test.ts`, wrapped in `akrogon run-check`. Criterion 1's model-choice record gets no wording test (standing-design model-choice line): the reviewing seat reads the `parallel.md` passage and the report's criterion-3 statement.

## Read-first

- `.claude/workflow/orchestrator/parallel.md` — `### The Batch Model` **Finalize** bullet and Round Dispatch Protocol step 7 (three-signals sentence, twice).
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `evaluateUnits` (`result === 'done'` + `domainCheck` → `complete`; missing/empty declared artifact → `unresolved`), `unitStatus`, `unfinishedUnits`.
- `.claude/hooks/posttool/skill-completion.ts` — `recordLeftoverProblems` (one leftover per unit with findings), `completeDispatch` failure classes.
- `.claude/workflow/scripts/advance-phase.ts` — `checkManifestRule`, `triageRefusals`, `isStaleLeftover` (leftover skipped unless a live failed dispatch references its log).
- `.claude/workflow/orchestrator/residue-triage.md` — acceptance comes only from an operator answer.
- `.claude/hooks/tests/phase-close-obligations.test.ts` — harness: `seedManifest`, `blueprintHandoff`, `factsLog`, `seedRecord`, spawned `advance`, in-process `completeDispatch`.
- `.claude/skills/_shared/log-facts-contract.md` — `units[]` `{unit_id, result, outputs?, findings?}`; `done` includes "a review with a negative judgment".

## Interfaces

- `completeDispatch(record, { skillName, argsPath, handoff })` — drives the real completion path; returns a notice string on pass. Record seeded via `seedRecord` (opened_at > enteredAt, no `completed_at`).
- `readTriageProblems()` from `.claude/hooks/infrastructure/residue-triage` — reads `triage_problems`; a unit's findings open `{ kind: 'leftover', obligation: <unit_id> }`.
- `residueDisposition(state, problem_id, { phaseEnteredAt })` — `.status`; 'accepted' would mean an operator answer was recorded (none is).
- `evaluateAttempt(handoffRef, logRef)` — seeds outcomes for the refusal variant without a second `completeDispatch`.
- `factsLog(skill, units, obligations?)` — writes `result: DONE` + `coverage: complete` when all units are `done`; the findings unit needs a hand-built frontmatter block since `factsLog` hardcodes `findings: []`.

## Waves

Serial-solo: one unit lands per wave because each later wave depends on the previous.

### Wave 1 — U1: criterion-2 tests (owns `.claude/hooks/tests/phase-close-obligations.test.ts`)

Two cases, each `resetSpec()` + `setState('units', 0, enteredAt)`:

1. "a clean dispatch with a done unit carrying findings closes without an operator answer": `seedManifest` two units (`u1`, `u2`); overwrite `u2.txt` with the choice record (`choice: …`, `reason: …`, `evidence weighed: …`); handoff h1 carries both items + `inputs.manifest_path`; log `result: DONE`, `coverage: complete`, `u1 done` empty findings, `u2 done` `outputs: [u2.txt]`, `findings: ["choice recorded in the declared output"]`; seed record; in-process `completeDispatch` returns a passed notice; assert a `kind: 'leftover'` problem with `obligation === 'u2'` exists (proves the completion path opened it) and its `residueDisposition` status is not `accepted` (no residue acceptance recorded); `advance --from units --manifest <ref>` exits 0, stdout contains `units -> review`.
2. "a done unit whose declared output is missing refuses the close": same fixture, `writeFiles` path of `seedManifest` skipped for `u2`'s declared output (manifest seeded via the existing helper minus one file, or file deleted before evaluation); `completeDispatch` (or `evaluateAttempt`) records `u2` unresolved; `advance` exits 1, stderr names `u2`.

No shared test resource; prerequisite for U3's claim.

### Wave 2 — U2: parallel.md passage (owns `.claude/workflow/orchestrator/parallel.md`)

Append to the **Finalize** bullet under `### The Batch Model` a short paragraph implementing D2 — runtime mechanics only, no restated akrogon standing line. Drafted wording (implementer may tighten, semantics fixed):

> A unit whose work is a model's choice closes the same way: the unit reports `done` and writes its declared output — "nothing applies" is still a written output (an empty artifact fails the declared-output check, never a `done` close) — and the choice, its reason and the evidence weighed sit in an artifact the unit already writes: the declared output when its format holds them, else the log body outside `findings`. The choice is never the close signal: a quality call never makes a unit `failed`, creates a gate finding or records residue, and a `done` unit's own findings never excuse a live gate finding, which still refuses the close. Review units keep reporting their findings as today.

### Wave 3 — U3: leaf report (owns `implementation/report.md` in the leaf folder)

Writes the criterion-3 statement from D4 (no operator stop; `recordLeftoverProblems` + `isStaleLeftover` trace + `residue-triage.md` cite), the criterion-1 passage match, and the D5 recording/checksum answer. Depends on wave 1's result (criterion 2 must show close passed with no acceptance).

## Acceptance criteria → observations

- **AC1** (criterion 1 — model-choice record): the `parallel.md` passage states the D2 semantics and the report's criterion-3 statement matches it. Observation: reviewing seat reads `git diff` of `parallel.md` plus `implementation/report.md`; no command asserts the text (model-choice reading per standing-design). Unproven by machine: the passage's truth to a phase designer's reading. Rerun trigger: any further `parallel.md` diff in this leaf.
- **AC2** (criterion 2 — function check): `bun test --isolate ./.claude/hooks/tests/phase-close-obligations.test.ts` green. Boundary: real spawned `advance-phase.ts --from units --manifest` + real `completeDispatch`. Before: no case covered a clean `done`-with-findings close; after: close advances with the recorded leftover problem unaccepted, and a missing declared output refuses naming the unit. Size: seconds. Rerun trigger: any edit to the touched code paths.

  Run record (plan.synthesis): tests "a clean dispatch with a done unit carrying findings closes without an operator answer" and "a done unit whose declared output is missing refuses the close" added and committed on the leaf branch (bdd4c16c66) before product edits. `akrogon run-check --name phase-close-obligations -- bun test --isolate ./.claude/hooks/tests/phase-close-obligations.test.ts` → exit 0, 12 pass, log `implementation/check-phase-close-obligations-1794936182381-1564153.log`. The new cases pass green at planning: the behavior they prove already exists in `advance-phase.ts`/`skill-completion.ts`, so no missing-behavior red applies (shown-red covers missing or intentionally broken behavior only). Fixture note: the log-declared output carries the repo-spelled `/.spec/testing/manifests/u2.txt`; a bare `u2.txt` resolves repo-root-relative and fails both the outcome evaluator and the deliverable-verification obligation rebase.
- **AC3** (criterion 3 — record + consistency): `implementation/report.md` names the answer, cites `recordLeftoverProblems`/`isStaleLeftover`/`residue-triage.md`, and states the criterion-1 passage agrees. Function check: AC2's green (the close passed without acceptance) plus the report existing non-blank — B reads the statements against the trace. Rerun trigger: any change to the answer or passage.

## Condition check (decisions vs. done-criteria conditions)

- D2 could break "a `done` unit never covers a real gate finding": traced — the passage says findings never *excuse* gate findings; the fixture has no gate at all, so it cannot reach that branch (no `verification-gates.json` on `test-pa-worker`). Covered by existing `triageRefusals`/`checkGateRule` behavior, named in the passage text.
- D3 could break "no residue acceptance recorded" if `completeDispatch` stamps one itself: case 1 asserts the leftover problem's disposition is not `accepted` at close time. Red-check at planning: a temporary edit asserting `status === 'accepted'` was not run — the assertion is an expectation over live behavior verified green in the planned run; the violation condition is that `residueDisposition` returns `accepted` without an operator answer, which the assertion fails on directly.
- D4's claim "leftover is non-blocking" could be wrong if `isStaleLeftover` read the failed set differently: case 1's exit-0 assertion is itself the counter-case (a live leftover problem exists and the close still advances).

## Docs

- `.claude/workflow/orchestrator/parallel.md` — edited (the passage).
- `implementation/report.md` — written (criterion 3 answer, recording answer, passage match).
- No agent doc or other skill doc affected.

## Implementation notes

- 2026-11-17 (check.fix, B F1 handed to A): the criterion-1 passage and Round Dispatch Protocol step 8 now state the proven exception — a `done` unit's findings open a leftover problem record that is unblocking at close when the dispatch has no failed unit (no operator answer needed), while a dispatch carrying a failed unit keeps it as a close-refusing obligation. Refines D2's sentence set, no locked decision changed.
