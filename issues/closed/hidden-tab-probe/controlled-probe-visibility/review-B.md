# Review B

Date: 2026-10-25. Phase: check.review. Verdict: **fix**.

Base: `472a63edb8fa12b4fff63edf2f9a4356eea031f5`.
Reviewed head: `3eb4073a9bf38ff8c590b972a8a0b088acc18fc4`.

Reviewed the complete eight-file diff against brief, design, plan and implementation report. No product defect found in the activation, hidden-document classification or finite-animation polling changes. Shared `page-measure.mjs` remains unchanged. No AREA.md changed and no lesson removal occurred.

## Fixes

F1 — Remove the prose-token test and correct criterion 5's proof record.

Source: `bun run test:motion-probe` now executes `motion-probe-visibility.test.ts:107`, whose assertions require the literal strings `document_hidden` and `coverage gap` anywhere in the review document. This is a mechanical test of prose wording, contrary to the supplied Core Principles and check-issue's instruction to reject prose/output-wording tests. It supplies no functional evidence for criterion 5: it does not judge the required never-P1, never-design-repair or never-pass-evidence instructions. The report currently cites its green result as criterion 5 proof.

Remove this case and its test-only document path. Keep the three browser cases. Record criterion 5 as a direct review of the changed instruction, which currently satisfies it, with model compliance still unproven under the design. Update plan/report proof references as needed. This does not require a model run or stronger wording assertions. Because this changes an existing test expectation and its proof mapping, the repair split hands it to A.

## Verification evidence

Reused completed evidence rather than rerunning unchanged browser suites. Read the cited logs with `akrogon log`.

- Criterion 1 and 6 runner: `check crit16-runner: 0 implementation/check-crit16-runner-1792918907044-136024.log`. Twelve Playwright cases pass, followed by production probe records matching all five fixture pages. Before product changes, `check crit16-runner: 1 implementation/check-crit16-runner-1792918592317-48948.log` reports `MISMATCH fade/fade-panel after.visible: expected true, got false`.
- Criteria 2–4: `check crit2345-visibility: 0 implementation/check-crit2345-visibility-1792918824018-91583.log` contains the current three browser cases passing: fade visible/never target not_visible, real covered-tab hidden-to-visible activation, and forced-hidden unknown/document_hidden with load reasons. The fourth green case is F1, not functional evidence. Before implementation, `check crit2345-visibility: 1 implementation/check-crit2345-visibility-1792918527012-48796.log` fails on the missing export. The head's test edit only corrects the document path, and the green log exercises that corrected path.
- Criterion 2 no-effect: `check crit2-variant-review: 0 implementation/check-crit2-variant-review-1792918938736-242990.log`, including PASS probe-no-effect and all 22 self-test cases.
- Configured checks: implementation records `akrogon verify` green on the reviewed head, `check cheap: 0 implementation/check-cheap-1792918973162-269108.log`. Read back that log. No planned browser case or configured runner was skipped or disabled by the diff.
- Criterion 5: read the actual Step 2 instruction in `rendered-variant-review.md:137`. It explicitly names hidden-document unknowns as a harness coverage gap, never P1, never design repair, never pass evidence, and requests visible-tab remeasurement. This is reviewer judgment, not the token test's proof. Model compliance remains unproven by design.

Review command receipts (paths relative to this leaf):

- `check review-b-diff: 0 implementation/check-review-b-diff-1792919000129-296963.log` — clean worktree, complete diff, head and commit trailers.
- `check review-b-context: 0 implementation/check-review-b-context-1792919006313-299588.log` — reference index, production flow, consumers and installed `src/test-files.ts` path rule.
- `check review-b-docs: 0 implementation/check-review-b-docs-1792919014177-304100.log` — skills area entry, complete affected behavior document, final test-path change and proof-command rule. Read back the cited log.
- `check review-b-final-context: 0 implementation/check-review-b-final-context-1792919020567-306428.log` — proof-command rule and leaf status, no missing environment requirements.

No external service mutation, paid model call or fixture requiring a grant was used.

## Test-Change trailers

`64f7f60fdd70c950f7395f92d65ed4def6b210b9`:

- `.claude/skills/test-audit-design-impeccable/test/motion-probe/run.js` — “PAGES gains 'fade' — brief criteria 1+6”. Valid source, additive input.
- `.claude/skills/test-audit-design-impeccable/test/motion-probe/motion-probe.spec.ts` — “adds the fade observer case + 'fade' to PAGES/PageName — brief criteria 1+2+6”. Valid source, existing cases retained.
- `package.json` — “test:motion-probe gains the visibility bun test — brief criteria 1,3,4,5”. Additive runner change, no removed checks. package.json itself does not match the installed test-file path rule. Criterion 5's test is rejected in F1.

`3eb4073a9bf38ff8c590b972a8a0b088acc18fc4`:

- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe-visibility.test.ts` — “fix REVIEW_DOC path one level up — no expectation changed”. Confirmed against the commit diff: the prior path cannot locate the intended review document from lib/. The correction preserves assertions and fixes their input location. F1 separately rejects the prose assertion itself.

No other pre-existing file matching the installed path rule changed without a trailer. No proof-command replacement was recorded by implementation.

## Operator actions

None.

## 2026-10-25 check.repair

Read both initial reviews. A records only N1 and N2, neither a Fix. B's F1 is the only blocking finding. The reviewed head is unchanged and the worktree is clean: `check repair-b-head: 0 implementation/check-repair-b-head-1792919068093-315546.log`, read back with `akrogon log`.

No B-owned repair, code change or commit was required. Existing verification evidence remains unchanged. No operator actions are open. Checks were not rerun because this pass only routes the exception to A.

### Handed to A

- F1 — Remove the prose-token case and its test-only document path, retain all three browser cases, and correct criterion 5's plan/report proof mapping to direct review of the instruction. Exception: correction/deletion of an existing test expectation and correction of its proof mapping belong to A under check.repair. Preserve the design's no-model-run limitation and rerun the affected browser test file after its edit.

## 2026-10-25 check.review after repair

Verdict: **ready**. F1 resolved. No new findings, open Fixes or operator actions.

Prior reviewed base: `472a63edb8fa12b4fff63edf2f9a4356eea031f5`.
Prior reviewed head: `3eb4073a9bf38ff8c590b972a8a0b088acc18fc4`.
Repair/reviewed head: `d8ef1e58539614935cfcded82667762f98b3310c`.

Reviewed only the repair from the prior head. No branch refresh is recorded or present, so range-diff is unnecessary. The sole repair commit removes the prose-token case and REVIEW_DOC constant and updates the test header. All three browser cases, product code, fixtures and runner configuration are unchanged. Worktree clean. No documented product behavior changed during repair.

The repair's Test-Change trailer names `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe-visibility.test.ts` and cites check.review F1 for removing non-functional prose evidence. This matches the actual deletion and preserves all browser assertions.

Plan criterion 5 and implementation report now use direct review of the actual Step 2 instruction. Re-read that instruction: it requires a harness coverage gap, never P1, never design repair, never pass evidence, and visible-tab remeasurement. Accept this correction as the F1-requested rejection of non-functional proof, with the same criterion result and no change to the surviving functional cases. No model compliance is claimed or newly required.

Evidence read back with `akrogon log`:

- `check recheck-b-repair: 0 implementation/check-recheck-b-repair-1792919198193-482665.log` — exact repair diff, commit/trailer, clean worktree and current review instruction.
- `check crit234-visibility: 0 implementation/check-crit234-visibility-1792919138222-372614.log` — current edited test file: 3 pass, 0 fail, 12 assertions. Covers visible fade, never-visible target, covered-tab activation and forced-hidden item/load reasons.
- `check cheap: 0 implementation/check-cheap-1792919180069-417300.log` — report records akrogon verify green on the repair head. Configured check evidence is current. No changed functional test/input needs another run.

B holds no reusable Nit requiring a lesson entry. Earlier evidence remains valid for unchanged product paths and fixtures. No code changes or commits made during re-check.
