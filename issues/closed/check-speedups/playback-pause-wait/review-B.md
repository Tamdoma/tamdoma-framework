# Review B

2026-10-25, initial check.review. Verdict: **fix**.

Base: `f0fdc4bc0f9766cfefd5f7ac68d88be743300cfc`
Reviewed head: `ad7d46c9eae2c64b816c18340b38e5c774678221`

Reviewed the brief, design, complete plan and implementation notes, report, full diff, fixture handlers, probe consumer documentation and kept evidence. No peer review was read. Only `playback-probe.test.ts` changed. No documented behavior changed. No AREA.md changed. Fixture, probe implementation, script flags and post-pause assertions remain unchanged.

## Fixes

### F1 — The promised shared 60-second deadline does not exist

Location: `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts:171`, calls at lines 209, 219 and 221.

Source: the never-pausing-toggle scenario explicitly required by brief criterion 2 and plan D5. Its failed short polls enter both retries and then the final poll. Each call computes a fresh `Date.now() + deadlineMs`, so this path gets three 2.5-second budgets followed by another full 60 seconds, plus click/evaluation overhead. There is no deadline shared by the click-to-paused phase. The implementation therefore exceeds plan D3's single 60-second overall deadline, while its comments, commit and report claim that deadline is unchanged. This is a functional deadline mismatch, not a wording finding.

Evidence: `check review-final-context: 0 implementation/check-review-final-context-1792961238025-490479.log` records the complete numbered path. The report itself describes the no-op failure taking 70.56 seconds, consistent with the accumulated budgets, although its raw proof is missing (F2).

Repair: keep one absolute deadline across the click-to-paused phase and use only its remaining budget. Preserve the diagnosed instant-scroll fix and all post-pause assertions. Re-run the affected planned proofs. No new test framework or broader refactor is needed.

### F2 — Criterion 2's deliberate-break proof is unavailable

Location: `implementation/report.md`, criterion 2, citing `implementation/diag/break.log`.

Criterion: brief criterion 2 requires rejection of a toggle that never pauses. Design standing interpretation and plan D5 require a deliberate no-op on the served copy, a failed named test, recorded output and restoration. The report claims that run failed, but the cited file does not exist. The diagnostic directory contains only `run1.log` through `run6.log`. The available green suites cannot establish this negative outcome. This is material missing verification evidence for an explicit done-criterion.

Evidence: `check review-evidence-inventory: 0 implementation/check-review-evidence-inventory-1792961189870-487488.log` lists the directory. The attempted read also reports `No such file or directory` in `check review-doc-and-break: 0 implementation/check-review-doc-and-break-1792961184408-487066.log` (that aggregate inspection exited zero because its later setup command succeeded, not because the file existed).

Repair: recover valid kept output if available, otherwise repeat D5 through the existing runner, retain its failing output, restore the test and retain the subsequent green run. Do this on the repaired code after F1. This needs only the existing tool and missing recording, so it belongs with A under the repair split for missing criterion captures.

## Verification

- Read back the implementation's `suite-head` log through `akrogon log`: 7 pass, 0 fail, 40 assertions, 39.99 seconds. Read back the configured cheap-check log, which contains the completed cheap suite. No changed test is skipped or disabled by this diff. These green runs do not cover F2's negative scenario.
- Read back all six timing logs through `akrogon log`. All run the complete planned command and show 7 pass, 0 fail. Base walls: 98.597, 98.333, 98.891 seconds. Head walls: 39.219, 40.348, 38.914 seconds. Median ratio: 0.398. The report records alternating pinned trees, quiet-host checks, load averages and both Bun versions. Criterion 4's measured reduction is supported for the reviewed head, subject to refreshing affected proofs after repair.
- Diagnosis `run6.log` records ongoing smooth scrolling, a first click outside the toggle, the 60-second miss and a landed retry. This supports the test-local instant-scroll fix. The product probe is untouched, so criterion 3's conditional branch does not apply.
- To investigate witness ordering, temporarily added one diagnostic print to the owned test and restored the exact original bytes in `finally`. Real Chrome passed the named test with all 8 assertions. `check review-witness-order-live: 0 implementation/check-review-witness-order-live-1792961205183-487856.log`, read back through `akrogon log`. The observed marker followed the click but preceded its queued pause event. This run does not establish a pause-then-resume misclassification, so that concern is not promoted to a Fix.
- Setup was replayed under the repository install lock before that dependency-using proof. Final `git status --short` was empty. No code changes or commits remain from review. No configured check was rerun because current green evidence already exists and the review found no check failure needing reproduction.

## Test-Change trailers

Target `f0fdc4bc0f9766cfefd5f7ac68d88be743300cfc` through reviewed HEAD contains one trailer, on `ad7d46c9e`:

> Test-Change: .claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts adds the __ev pause witness and bounded re-click windows; no existing expectation changed (diagnosed cause: smooth-scroll race vs click_xy hit-test, see implementation/diag/run6.log)

The path matches the installed akrogon `src/test-files.ts` basename rule. The cited diagnosis exists and supports changing this test's scroll/click preparation. No existing post-pause expectation was changed or deleted. The trailer's source is valid, with F1 and F2 remaining independent blockers.

## Operator actions

None.

## 2026-10-25 check.repair

Read both initial reviews, current brief/design/plan/report and the live test. Head remains `ad7d46c9eae2c64b816c18340b38e5c774678221`; worktree is clean. A has no Fixes. Both B findings remain open and fall under the repair handoff exceptions below. No product implementation defect remains for B to repair independently.

Inspection evidence: `check repair-context: 0 implementation/check-repair-context-1792961348773-568717.log`, read back with `akrogon log`. It confirms the current relative per-call deadlines and unchanged reviewed head. No code or test edits, commits, dependency installation or check reruns were made during this pass. Existing green evidence is retained only for the unchanged head, not as proof that either finding is resolved.

### Handed to A

- F1 — Correction of the existing test's deadline expectation. The pause-precondition test currently accepts a pause during the final fresh 60-second poll after the three short windows. Enforcing plan D3's shared 60-second cutoff changes which late pauses this test accepts. The check.repair exception reserves corrections of test expectations for A. Implement the shared absolute deadline, keep the diagnosed instant scroll and all post-pause assertions, and refresh the affected planned proofs and timing evidence.
- F2 — Brief criterion 2 lacks the D5 no-op-toggle failure recording. The existing tool is `bun test --isolate --timeout=150000 ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts -t 'pause persistence observes'`, run through `akrogon run-check` with the temporary served-copy change, then restored. Missing criterion captures belong to A. Retain the failed output and subsequent green suite on the F1 repair, and replace the dead log reference in the report.

No operator action is required. Route to `check.fix`; neither finding is marked repaired.

## 2026-10-25 check.review after check.fix

Verdict: **ready**. F1 and F2 are resolved. No new Fix or Nit is held on the repair.

Prior reviewed base/head: `f0fdc4bc0f9766cfefd5f7ac68d88be743300cfc` / `ad7d46c9eae2c64b816c18340b38e5c774678221`.
Handed-off base/head: `57478074cc8e1c3daae439600427d6ef27a5d613` / `8d9d17959ff175d738886fcc161265f53d9d2cd7`.

Computed the required range-diff myself. The original implementation replays unchanged as `9d5249e6fcb7a7f3ae53d781d2a191266bf77135`; only `8d9d17959` is added. Reviewed that repair, not the sibling leaf's main-branch changes. Evidence: `check recheck-repair-diff: 0 implementation/check-recheck-repair-diff-1792962122639-1338211.log`, read back through `akrogon log`. Worktree is clean and HEAD matches the handoff.

- **F1 resolved:** one `pauseDeadline` now governs all witness windows and the final poll. The retry guard checks remaining time, each short poll draws at most the remaining budget, and the final poll consumes only the remainder. The initial playing precondition and every post-pause assertion remain unchanged. The deadline bounds polling, with the existing browser-call and setup overhead outside that budget. The old three short windows plus a new 60-second poll are gone.
- **F2 resolved:** read back `check break-noop: 1 implementation/check-break-noop-1792961506030-778301.log`. It contains the real named test failing at `click did not pause the video`, 0 pass / 1 fail, 62.38 seconds including setup and browser overhead, followed by browser cleanup. The report records the temporary served-copy no-op and its restoration. Read back `check suite-head-2: 0 implementation/check-suite-head-2-1792961563828-782648.log`: the restored complete command passes all 7 tests and 40 assertions in 37.78 seconds. The no-op failure is the deliberate break, not a configured-check failure.

Read all six refreshed timing logs with `akrogon log`: `check-timed-base-1r-1792961670245-785873.log`, `check-timed-head-1r-1792961708071-790439.log`, `check-timed-base-2r-1792961821314-793333.log`, `check-timed-head-2r-1792961858799-801063.log`, `check-timed-base-3r-1792961972034-804100.log`, `check-timed-head-3r-1792962009754-809332.log` (all under `implementation/`). Every run executes the complete planned suite with 7 pass / 0 fail. External wall medians are 98.063 seconds on base and 37.553 on head, ratio 0.383. The report records the refreshed pinned pair, alternation, quiet-host checks, load averages and unchanged Bun versions. These runs follow the repair and preserve criterion 4's proof.

Read back the refreshed configured cheap-check log `implementation/check-cheap-1792962036962-825107.log`; the report records `akrogon verify` green on the exact handed-off head. No runner, script flags, fixtures or helpers changed after the recorded proofs. No missing current run or proof-command correction was found. No configured checks needed repeating during this re-check.

Repair commit's Test-Change trailer:

> Test-Change: .claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts tightens the click-to-paused phase to the planned shared 60s deadline; no existing expectation weakened — a pause arriving after the deadline still fails the same 'click did not pause the video' expectation (check.review F1)

The path matches the installed test-file rule. F1 and plan D3 support the changed acceptance deadline. No assertion is removed or weakened. The replayed implementation trailer and its diagnosis source remain unchanged and retain the initial review's assessment.

No documented behavior changed, no AREA.md changed, no operator action is open, and no reusable Nit remains to record. No code changes or commits were made in this re-check.
