# Review B: go-live-email-gate

Date: 2026-10-22
Base: `c0d1796ddbef8b1ab4a5a68156ad58add408bfec`
Reviewed head: `bcf6837da41709130307f8eee81c26bb7f42bcad`
Verdict: **fix**

Initial blind review. Debate is off, so no positions/rebuttal artifacts are expected. No peer review was read. The worktree was clean. No code was changed or committed.

## Findings

### F1 — Criterion 1 uses an edited success recording

Source: the chart's real POST capture, `issues/chart/emdash-admin-login/forks/email-proof/post.json` in the registered checkout, records `Test email sent to hello@tamdoma.ai`. The new `EMAIL_READY_POST_BODY` in `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts:1103` instead reconstructs the envelope with `Test email sent to admin@u4-sequence.invalid`. That reconstructed body is served to `cliMain` at line 1122.

Consequence today: the green criterion-1 run does not exercise the response recorded at charting, despite the report claiming that proof. The envelope happens to have the same shape, but the locked design explicitly requires the recorded success body as fixture input and standing design forbids hand-patching recordings. This is a proof-contract defect, not evidence that the request implementation fails.

Fix: commit the captured response body unchanged as fixture input and use it in the existing case. Keep the independent assertion that the outgoing recipient comes from the fixture registry's admin email. Rerun the affected planned proofs after the test changes.

Trace: `check review-b-sources: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-admin-login/go-live-email-gate/implementation/check-review-b-sources-1792656049128-3592337.log` contains the actual capture and EmDash POST source. `check review-b-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-admin-login/go-live-email-gate/implementation/check-review-b-diff-1792656010413-3590145.log` contains the reconstructed input and consumer.

### F2 — Criterion-3 proof mechanically judges prose wording

Source: the added documentation case at `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts:1183` checks literal phrases at lines 1190–1192. The real `test:emdash-launch` runner executes this case.

Consequence today: correct instructions such as “Confirm receipt of the test email” fail the test even though they satisfy criterion 3. Conversely, substring presence cannot establish the instruction's meaning or ordering. This introduces exactly the prose-format gate prohibited by the supplied AGENTS instructions and the check-issue review rule. Commands and fixed input names can be checked mechanically, while receipt and passkey instructions require a thinking review.

Fix: remove the exact-prose assertions and record a human/agent assessment of criterion 3's meaning. Preserve useful checks of executable commands and declared fixed references. Because this changes a planned test expectation, route its correction to A under the repair exceptions and update the proof record as needed.

Trace: `check review-b-proof-mapping: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-admin-login/go-live-email-gate/implementation/check-review-b-proof-mapping-1792656066359-3593155.log` records these assertions and the real runner entry.

## Verification and documentation

Read the brief, design, full plan, implementation report, ponytail guidance, standing design, reference index and skills area entry. Reviewed the whole four-file diff, CLI argument/dispatch flow, shared launch helpers, envelope parser, saved-token reader, secret registration/output handling, and the installed EmDash POST implementation. No AREA.md changed and no lesson removal occurred.

The checkpoint instructions satisfy criterion 3 by inspection: required `registry_path`, the prescribed command before callback confirmation, halt on failure or missing receipt, workers.dev passkey cutover warning, and domain passkey registration after `go-live-checks`. The latter route retains domain GitHub sign-in. The SKILL.md row carries the new input. No additional documentation defect found.

Read back the following kept evidence with `akrogon log`:

- Criterion 1: `check email-ready-ok: 0 implementation/check-email-ready-ok-1792655926225-3576826.log` — one test passes with nine assertions, subject to F1. The plan-time red log `implementation/check-email-ready-ok-1792655636655-3560047.log` shows unknown `--email-ready` before implementation.
- Criterion 2: `check email-ready-fail: 0 implementation/check-email-ready-fail-1792655926576-3576914.log` — 503, non-2xx success and thrown fetch cases pass with 22 assertions.
- Criterion 3: `check email-ready-doc: 0 implementation/check-email-ready-doc-1792655926871-3577000.log` — current test passes, subject to F2.
- Whole changed test file: `check launch-sequence-u2: 0 implementation/check-launch-sequence-u2-1792655912719-3575126.log` — 36 pass, zero fail.
- Required `akrogon verify`: `check cheap: 0 implementation/check-cheap-1792655963551-3579646.log` — existing final-head receipt and report agree. No runner or config changed, no planned test was skipped or disabled, and the final proofs postdate the last test/helper changes. No proof-command correction was recorded.

No rerun was needed to judge these unchanged-head results. The early U1 doc-test failure was resolved by the U2 documentation commit and the final whole-file green run. Two exploratory read commands used nonexistent paths; corrected reads succeeded in `review-b-sources`. These were inspection errors, not failing product checks.

## Test-Change trailers

`791950ef0344e79653f40650dc3c2403bf9ac1a0`:

> Test-Change: .claude/skills/dev-build-emdash/test/launch-sequence.test.ts plan.synthesis — new --email-ready mode and doc cases are intentionally red; the mode and doc text do not exist at base.

The file matches `src/test-files.ts` by its `test` segment and `.test.ts` basename. The diff adds cases and imports without changing or deleting old expectations. New tests need no real-source citation under the review rule. The trailer explains their planned source, but does not resolve F1 or F2. No other commit changes a test file.

## Operator actions

None. No live operation, credential access, fixture creation or grant use was needed. No Nits remain.

## 2026-10-22 check.repair

Read both initial reviews against their common reviewed head. A has no Fixes. B's F1 and F2 remain at unchanged head `bcf6837da41709130307f8eee81c26bb7f42bcad`; the worktree is clean. No product repair belongs to B in this pass, and no operator action is open.

The [check-issue skill](/home/ivan/.codex/skills/check-issue/SKILL.md) excludes “any correction of a test expectation” from B's repairs and says a criterion whose proof lacks only a recording goes under `Handed to A`. Both findings fall within those exceptions. No code, test, fixture, plan or design was changed, and no commit was made. Existing green checks remain applicable to the unchanged head, subject to the recorded proof findings. No tests or full verification were repeated because there was no repair. A must run current proofs after correcting their inputs/expectations.

Evidence read back with `akrogon log`: `check repair-b-scope: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-admin-login/go-live-email-gate/implementation/check-repair-b-scope-1792656158892-3666395.log` confirms the unchanged head, clean status, reconstructed success body and exact-prose assertions.

### Handed to A

- **F1:** Criterion 1 lacks the unchanged captured success recording as committed input to the existing `cliMain`/`LaunchCliDeps.fetch` case in `launch-sequence.test.ts`, runnable with the planned `email-ready-ok` command. Exception: missing recording using existing runner/helpers, plus correction of an existing fixture. Use the preserved chart recording without editing its body, retain the independent outgoing-recipient assertion and rerun affected proofs.
- **F2:** Correct the existing criterion-3 test expectations by removing exact-prose checks while retaining useful fixed-reference/command checks and recording an assessment of the instructions' meaning. Exception: correction of a test expectation. Update the proof record and rerun affected proofs.

No reusable Nit is held by B. A's descriptive-summary Nit is not promoted or included in repair scope. Requested next phase: `check.fix`, slot A.

## 2026-10-22 re-check after check.fix

Verdict: **ready**. F1 and F2 are resolved. No new Fix, Nit or operator action remains.

Prior reviewed base/head: `c0d1796ddbef8b1ab4a5a68156ad58add408bfec` / `bcf6837da41709130307f8eee81c26bb7f42bcad`.
Current base/head: `c0d1796ddbef8b1ab4a5a68156ad58add408bfec` / `7abf14c02690484c390f8ed2b88d2e95e08b72b8`.

Computed the required range-diff independently against both the report's handed-off head `09f2a259f61306c36616c3a560eda51163ef5c4d` and actual HEAD. All three initial commits are unchanged. The repair adds `46e4cc6ae` (recordings), `09f2a259f` (prose assertions) and `7abf14c02` (empty commit containing additional trailers). `git diff --exit-code 09f2a259f HEAD` passes, so the report's final proof runs exercise the exact current tree. Clean worktree. Reviewed only this repair scope.

- **F1 resolved:** `readRecordingBody` reads the committed response body unchanged and feeds the existing fake fetch. `cmp` proves the committed success recording is byte-identical to the chart capture. The outgoing admin-recipient assertion remains independent. The literal 503 body is preserved in its own fixture with EmDash source provenance.
- **F2 resolved:** the three prose assertions were removed, with their reason cited in the commit and report. Fixed-reference assertions remain. Read the unchanged checkpoint instructions and SKILL.md row again: required registry input, prescribed command before callback confirmation, halt on failure or absent receipt, workers.dev passkey cutover warning and domain passkey registration after go-live-checks are all present. A's criterion-3 assessment agrees. No documented behavior changed in repair.

The plan records the corrected proof responsibilities. All three planned commands and cases still run, with no skips, filters or runner-config changes introduced by repair. No proof-command substitution occurred. The fixture correction and removal of prohibited prose expectations are justified by F1/F2 and the locked design/instructions. No product implementation changed, so the earlier new-behavior red evidence remains applicable.

### Re-check evidence

Read each cited log back with `akrogon log`:

- `check review-b-repair-diff: 2 implementation/check-review-b-repair-diff-1792656403938-3804346.log` captured the full repair diff and trailers. Its final `cmp` used an incorrectly shortened path. This was an inspection-command error, corrected below, not a product test failure.
- `check review-b-repair-confirm: 0 implementation/check-review-b-repair-confirm-1792656412071-3804778.log` proves the full range-diff, identical final trees and unchanged chart recording using the actual fixture path, and records the checkpoint instructions and SKILL.md row.
- `check email-ready-ok: 0 implementation/check-email-ready-ok-1792656317020-3794228.log` — one pass, nine assertions.
- `check email-ready-fail: 0 implementation/check-email-ready-fail-1792656317403-3794314.log` — one pass, 22 assertions.
- `check email-ready-doc: 0 implementation/check-email-ready-doc-1792656317738-3794394.log` — one pass, five fixed-reference assertions.
- `check launch-sequence-full: 0 implementation/check-launch-sequence-full-1792656320171-3794592.log` — 36 pass, zero fail, 176 assertions.
- `check cheap: 0 implementation/check-cheap-1792656350727-3794963.log` — required verification green after all test/fixture edits. Invoked `akrogon verify` on actual HEAD, exit 0: it reused receipt `777c843a-8a06-44b0-a5bc-50f19efb1cb5` for identical tree `da85fe8c9d8090cbd34f0a3540ffd4e10dde2940`. No repeated test execution was needed.

### Repair Test-Change trailers

- `46e4cc6ae`: `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts`, citing review-B F1 and replacement of reconstructed bodies by verbatim recordings. Accepted against the actual capture and design, with behavioral assertions unchanged.
- `09f2a259f`: the same test path, citing review-B F2 and removal of three prose assertions with fixed-reference assertions preserved. Accepted against the instructions and recorded criterion-3 assessment.
- `7abf14c02`: `.claude/skills/dev-build-emdash/test/recordings/emdash-launch/email-ready-post.json` and `email-ready-503.json`, citing F1 and each fixture's source. These are new test inputs, not edits to prior expectations. This commit changes no files. Accepted as metadata only.

The original trailer remains assessed above. No AREA.md or lesson file changed. No live operation or credential access was needed. No code was edited or committed during re-check. Requested next phase: merge.
