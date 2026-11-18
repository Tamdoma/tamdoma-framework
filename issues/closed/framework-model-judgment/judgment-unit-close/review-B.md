# Review B: judgment-unit-close

Phase: initial check.review, 2026-11-17.
Base: `7aa04d702ba1dedc95d59c649c7784e724982570`.
Reviewed head: `c2f329c47563335d9527da8f2e5fc5a6015a927a`.
Verdict: **fix**.

## Findings

### F1 — State the clean-findings exception in the runbook's close instructions

Locations: `.claude/workflow/orchestrator/parallel.md:85` and `:125`.

Actual source: a phase designer following this runbook for a completed review unit with findings. This is the review-unit outcome explicitly retained by criterion 1, and the clean dispatch exercised by criterion 2.

The new paragraph says review units retain their findings but never explains that their findings do not require an operator answer when the dispatch has no failure. Round Dispatch Protocol step 8 still says close refuses until open triage problems are accepted or resolved. That instruction contradicts this leaf's demonstrated outcome: `completeDispatch` opens a leftover problem for the done unit, the problem remains unaccepted, and `advance-phase.ts` advances anyway.

Consequence today: following the documented close protocol sends that valid completed review into operator triage, despite the close accepting it without an answer. The report establishes the exception, but the phase designer reads `parallel.md`, where the exception is absent and the contrary instruction remains.

Evidence: `skill-completion.ts:548` records findings as leftovers. `advance-phase.ts:636` checks whether any live failed dispatch references their log, and `:763` skips the leftover when none does. The saved criterion-2 run passes both new cases and proves a problem exists with disposition other than accepted before successful close. `residue-triage.md` allows only the operator to record acceptance. The report's criterion-3 answer correctly describes this behavior and acknowledges that the passage omits the nonblocking-problem distinction.

Requirement: brief criterion 3 requires the passage to match the proven answer. The design's open question explicitly requires the passage to state that answer. This is a contradiction with recorded runtime evidence, not a different preference about the model's prose.

Repair: state in `parallel.md` that findings on a clean done dispatch can create a leftover record without blocking close or requiring an operator answer. Qualify step 8's triage statement accordingly, while retaining refusal for live gate findings. No runtime change or wording test is needed.

## Verification and scope

Reviewed the whole two-file diff against the brief, design, plan and report. The remaining criterion-1 content is present: done plus written output, written nothing-applies outcome, choice/reason/evidence outside findings, no quality-call failure/gate/residue, and preservation of real gate refusals. Criterion 2 drives real `completeDispatch` and spawned `advance-phase.ts` in both the successful and missing-output variants. Its fixture records the choice and reason in u2's declared output and asserts the opened leftover is unaccepted. The report's criterion-3 code trace is correct.

Read the workflow/hooks area entries, the affected runbook, residue-triage instructions, evaluator domain checks, completion recording, and close checks. No AREA.md changed. No excluded runtime or lesson file changed. The executable references to parallel.md are validator messages, the existing batch-script path lint, and test comments, consistent with the report's no-checksum answer.

Reused current saved evidence. No code changed after these runs, no proof command was corrected, no planned case or runner configuration was skipped or disabled, and no rerun was needed:

- `check phase-close-obligations: 0 implementation/check-phase-close-obligations-1794936238036-1590022.log` — read back with `akrogon log`: 12 pass, 0 fail, including both new cases.
- `check batch-scripts: 0 implementation/check-batch-scripts-1794936246534-1592476.log` — read back with `akrogon log`: 47 pass, 0 fail.
- Configured `checks.cheap`, through reported `akrogon verify`: `implementation/check-cheap-1794936270646-1596583.log`, read back with `akrogon log`; timings.jsonl records exit 0 for run `0d8d39d8-1fdc-41a0-adc9-e8b41448513e`. The report records green verification for the reviewed full head. Merge checks were not run in this review.

The criterion proof ran after the final test-file change and after the docs commit. This leaf changes existing documentation and adds coverage of existing mechanics, without introducing new runtime behavior. Earlier fixture-development failures are followed by the current complete green run. No paid or live proof was launched or required, and no grant/count bound applies.

## Test-Change trailers

`918b9ec3625bda3fec6f7ae63c3feaf38cd12fd2`:

> Test-Change: .claude/hooks/tests/phase-close-obligations.test.ts plan of judgment-unit-close: two new cases prove criterion 2's fixture close and refusal

The path matches the installed akrogon `src/test-files.ts` rule. The cited source is brief criterion 2 as mapped by plan D3: a real completion/close with done-unit findings and refusal for the missing output. The diff adds those cases and imports their readers. It changes no existing expectation or fixture. The docs commit has no test-file change and needs no trailer.

## Operator actions

None. No additional Nits.

## check.repair — 2026-11-17

Input head remains `c2f329c47563335d9527da8f2e5fc5a6015a927a`; worktree is clean. Read both initial reviews: B F1 is the only Fix. A records no Fixes; its N1 concerns the same recorded-versus-blocking distinction.

### Handed to A

- **F1:** meets the recorded-model-choice exception. The design explicitly identifies the criterion-1 passage as a model-choice record. A must have its writer reconsider that passage using F1's named harm: step 8 tells a designer that the unaccepted leftover blocks close, while the criterion-2 run and `isStaleLeftover` prove that no live failed dispatch means no close blocker or operator answer. State the proven exception in the passage and reconcile step 8, preserving real gate refusals. Update the report's passage-match statement and limitation to describe the resulting text. This is a prose correction, with no expected-wording test or paid call.

No independent mechanical or command Fix remains for B. No code, test, plan, design or runtime file was changed, and no commit was made. Existing proof inputs and commands are unchanged, so prior green evidence remains applicable; a check.fix handoff runs no verification suite. There are no operator actions. Requested destination: `check.fix`, slot A.

## check.review re-check — 2026-11-17

Base remains `7aa04d702ba1dedc95d59c649c7784e724982570`.
Prior reviewed head: `c2f329c47563335d9527da8f2e5fc5a6015a927a`.
Reviewed repair head: `0934d4911a203ca5154f2e5b2377a3e10986c3ed`.
Verdict: **ready**.

Reviewed only the repair: commit `0934d4911` changes two passages in `parallel.md`. No check.fix branch refresh occurred, so no range-diff is needed. Worktree is clean.

**F1 resolved.** The model-choice passage explicitly distinguishes a recorded leftover from a close blocker and says a clean dispatch's done-unit findings need no operator answer. Step 8 states the same exception alongside its existing acceptance/proof rules. The text preserves real gate refusals, review findings, and the choice/reason/evidence recording instructions. It now matches the criterion-3 result and the `recordLeftoverProblems` → `isStaleLeftover` → `triageRefusals` trace. The report updates its consistency statement and removes the prior limitation. A's N1 distinction is also explicit now. No new defect, outstanding Fix, Nit or operator action remains.

Evidence:

- Read `check batch-scripts: 0 implementation/check-batch-scripts-1794936590848-1775788.log` with `akrogon log`: 47 pass, 0 fail on the repair head, including the existing runbook path lint.
- Read `implementation/check-cheap-1794936635092-1794721.log` with `akrogon log`. The report records `verify leaf 0934d4911a203ca5154f2e5b2377a3e10986c3ed: green`; timings.jsonl independently records configured cheap run `63fea559-dc4c-4623-a539-fc4a54c71aac` exiting 0 after the repair commit.
- Retained criterion 2's previously reviewed 12-pass proof: the repair changes no test, helper, fixture, runtime file, configuration or lockfile. No proof command changed or case was disabled. Criteria 1 and 3 were read against the repaired passage and updated report, without a wording test.

The repair commit changes no test path and has no `Test-Change` trailer requirement. The original test trailer and source judgment remain recorded above. No AREA.md changed, no lessons were edited, no paid/live activity occurred, and this review needed no rerun or merge check.
