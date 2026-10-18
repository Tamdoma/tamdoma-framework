# Review B: gate-anchors-labels

Verdict: fix

Base: `bfa6c4fbb5d696d7949f5aa4cef5da0a4332d1d7`
Reviewed head: `08cabd87af33456671168d34baf968f772bdb07f`
Phase: initial check.review, slot B. No peer review read. No positions-B.md or rebuttal-B.md exists in this leaf. Worktree clean throughout review. No commits or code edits made.

## F1 — Fix: exempt labels hide their required child copy

Locations: `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js:1108` and `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js:428`, together with the subsequent container-suppression conditions at lines 1111 and 430 respectively.

Source and trace: the recorded `write-draft-landing-copy` output at `.claude/hooks/tests/fixtures/client-voice-spine/landing/happy/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/landing-page.md` has its visible heading under `### Headline`, CTA bridge under `### Primary CTA`, and note under `### Founder Note`. These become paragraph units with those headings as their containers. The leaf's landing fixture preserves that real content and supplies a synthetic composition/mockup, as the design specifies. A composer omitting a field slice, or an extractor substituting copy, reaches these loops through the real CLIs.

The new label skip removes the finding on the unclaimed heading. Existing container suppression then skips its unclaimed paragraphs because the heading is also unclaimed. Neither the label nor its required body reports. This turns the former label finding into a false green for omitted visible copy.

Boundary reproduction on the reviewed head, keeping the writer file unchanged:

- Baseline `landing-anchors-labels`: exit 0, no findings.
- Remove `hero#headline` and `hero#paragraph-2` from the composition's body refs: exit 0, no findings despite omitting the real display heading.
- Remove `hero#primary-cta` and `hero#paragraph-4`: exit 0, no findings despite omitting the CTA bridge.
- Remove `social-proof#founder-note`, `social-proof#paragraph-6`, and `social-proof#paragraph-7`: exit 0, no findings despite omitting the note.
- In the extracted-entries `landing-labels` fixture, replace `sections.hero.heading` with `Replacement heading`, preserving the real writer and every other input: exit 0, no findings.

Evidence, read back with `akrogon log`:

`check review-label-coverage: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/gate-anchors-labels/gate-anchors-labels/implementation/check-review-label-coverage-1792271148020-1005983.log`

`check review-extracted-coverage: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/gate-anchors-labels/gate-anchors-labels/implementation/check-review-extracted-coverage-1792271158505-1009927.log`

Both probe commands completed successfully, logging the incorrect product exit 0 explicitly. Temporary copies were removed in finally blocks. Dependency setup used the configured setup under the install lock before these dependency-using probes.

Consequence today: an incomplete landing composition or extracted page is certified as complete. This violates the brief's required display-heading, bridge and note preservation (criteria 3–4), the design's “display heading, bridge and note bodies stay required,” and criterion 6's shared role-aware inventory. The unchanged extraction finalize/coverage doc also explicitly requires a dropped block to fail.

Repair: retain label roles and label-container refs, but make container suppression account for labels that no longer report their own coverage gap. Apply the correction to both coverage consumers. Add boundary regression proof using unchanged real writer content and omitted downstream copy. The existing negative fixtures delete writer paragraphs while retaining positional paragraph refs, so they turn red on dangling final refs after paragraph renumbering. They do not catch this downstream omission.

## Verification and scope

Read the brief, design, plan, report, skill references, producer template, changed docs, unchanged page-planner manifest contract and extraction finalize/coverage doc. Reviewed the complete initial diff and test runner changes. No AREA.md or lesson removal occurs in the diff. Manifest mockup binding and Gate 12/13 documentation agree with the producer's repo-rooted units[].mockup_path contract.

Read implementation logs with `akrogon log`:

- `check criterion-1: 0 implementation/check-criterion-1-1792270961461-825130.log`: action fixtures pass, including the positive anchor case and missing-anchor negative.
- `check criterion-5: 0 implementation/check-criterion-5-1792271046305-937982.log`: recorded composition spine, 71 pass / 0 fail.
- `check criterion-6: 0 implementation/check-criterion-6-1792270964270-828482.log`: extracted-entry fixtures pass, including landing-labels.
- `check cheap: 0 implementation/check-cheap-1792271082030-946070.log`: required checks from the green verify receipt pass.

These runs follow the latest test/helper changes on the reviewed head. The planned commands were used. No package script, runner configuration, existing spine test, filter or skip was changed. Existing green evidence was reused, and specific missing-copy concerns were probed separately. Passing fixtures do not resolve F1.

## Test-Change trailers

Rule reviewed: `/home/ivan/Work/infra/akrogon/src/test-files.ts`. Trailers in base..HEAD:

1. `6439017a8`: `.claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` — plan synthesis for this leaf, forwarding mockup paths. Supported by planned CLI binding and criterion 1. Existing flag behavior is preserved.
2. `08cabd87a`: `.../cases/landing-dropped-bridge/case.json` — correct page token to home for composition page `/`.
3. `08cabd87a`: `.../cases/landing-dropped-heading/case.json` — same correction, citing actual CLI output.
4. `08cabd87a`: `.../cases/landing-dropped-note/case.json` — same correction, citing actual CLI output.
5. `08cabd87a`: `.../cases/landing-missing-anchor/case.json` — same correction, citing actual CLI output.

For entries 2–5 the common prefix is `.claude/skills/design-create-compositions/test/action-check-fixtures`. Corrections agree with the existing page-token derivation and literal `/` input, and do not remove findings. No unrelated old expectations were removed. New fixture paths have no old-test trailer requirement. No additional trailer defect found.

Nits: none. Operator actions: none.


## 2026-10-17 — check.repair

Starting reviewed head: `08cabd87af33456671168d34baf968f772bdb07f`.
Repaired head: `2622f02507d1077136b3bec1de6a85bb10b785f3`.
Read both reviews, brief, design, plan, report and skill references again. A has no Fixes. B F1 is repaired. No grants or live mutations apply.

### F1 repair

- Reproduction commit `e9584a557`: one boundary test, `.claude/hooks/tests/landing-label-coverage.test.ts`, reproduces the three composition omissions and extracted-heading substitution against the existing real-copy fixtures. Its Test-Change trailer cites F1 and the recorded writer source. No existing expectations or fixtures changed.
- Fix commit `2622f0250`: in both coverage loops, an uncovered container suppresses its child only when the container is not a structural label. Labels remain claimable containers and retain their exemption. Non-landing inventory behavior is unchanged.
- Searched both affected consumers for container-collapse conditions. Both affected loops are corrected. This is the first repair round, not a repeated repair.

Kept evidence, read back using `akrogon log` (paths below relative to this leaf):

- `check repair-f1-red: 1 implementation/check-repair-f1-red-1792271401355-1138839.log` — `bun test ./.claude/hooks/tests/landing-label-coverage.test.ts` before the fix: all four omission detections false, one test fails.
- `check repair-f1-green: 0 implementation/check-repair-f1-green-1792271407054-1142021.log` — same test after the fix: all four detected, one test passes.
- `check repair-criterion-1: 0 implementation/check-repair-criterion-1-1792271412662-1144711.log` — planned action-fixture runner, all cases pass, including correct landing, missing anchor, dropped heading, bridge and note cases.
- `check repair-criterion-5: 0 implementation/check-repair-criterion-5-1792271412671-1144712.log` — planned recorded composition-spine proof: 71 pass, 0 fail.
- `check repair-criterion-6: 1 implementation/check-repair-criterion-6-1792271412893-1144713.log` — planned extracted-entry fixture runner: all other fixtures pass, landing-labels fails with `landing hero unbound-unit hero#paragraph-3 dev-extract-batch`.
- `verify cheap: 0 implementation/check-cheap-1792271459676-1155099.log` — `akrogon verify` on committed head: green receipt for `2622f02507d1077136b3bec1de6a85bb10b785f3`. Required checks pass. No merge_checks run.

Configured install setup ran under the install lock before dependency-using proofs. Planned proofs for criteria 1–5, which B did not write, pass on the repair. Criterion 6 remains red and prevents a merge handoff. The red is caused by restoring required-copy enforcement, so the unrelated-failure retry/known-red route does not apply. Probe/test temporary files were removed by finally blocks. Final worktree status is clean.

### Handed to A

- H1: Criterion 6 proof correction. Existing runner: `bun .claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts`. Existing fixture: `test/check-extracted-entries/landing-labels` under dev-build-astro. Its writer paragraph 3 contains `**Button:** Get my free review **Click Trigger:** ...`, but `data/page.json` drops `Button:` and `Click Trigger:`. The current matcher strips Markdown formatting but retains these field-label words, so the complete paragraph no longer matches. F1 previously hid that unmatched paragraph. Resolve the fixture's claimed positive case against the producer field-role contract and rerun criterion 6 without weakening required body coverage. This needs correction of existing fixture/test evidence, reserved to A by the check.repair exception. Do not simply change its expected status to fail, since criterion 6 still needs a valid positive case.

No operator actions or additional reusable Nits held. B's new reproduction test is the only test written during this repair. The remaining H1 is explicitly incomplete proof, not a merge-ready result.


## 2026-10-17 — check.review after check.fix

Verdict: ready.

Prior reviewed base/head: `bfa6c4fbb5d696d7949f5aa4cef5da0a4332d1d7` / `08cabd87af33456671168d34baf968f772bdb07f`.
Handed-off base/head: `fabb2d1bed3e57b2d58f9ebb597f219176c9b0e9` / `5935087d8dcc9c4602338b2a40ede646622b380b`.

Computed `git range-diff bfa6c4fbb..08cabd87a fabb2d1be..5935087d8` independently. Both original commits are patch-identical after rebase. Added repair commits are `8a4bc1eec` (F1 reproduction), `b4dd17153` (both coverage consumers), and `5935087d8` (H1 fixture correction). Reviewed those three commits only, excluding main's commits. Evidence read back: `check recheck-range: 0 implementation/check-recheck-range-1792271659944-1300129.log`.

F1 resolved: unclaimed structural label containers no longer suppress required child copy in either coverage consumer. The regression still checks the three downstream composition omissions and the extracted-heading substitution through the real CLIs. Prior red/green proof remains applicable to the unchanged repair code and test.

H1 resolved: A restored `Button:` and `Click Trigger:` in the synthetic extracted body to match the writer paragraph's complete normalized text. The existing positive expectation remains pass, no required body was dropped, and the matcher or coverage enforcement was not relaxed. Criterion 6 now passes. Re-read the unchanged Gate 12 and extraction coverage docs. No documented behavior changed beyond restoring the promised required-copy checks. No AREA.md, lesson, runner configuration, filters or skips changed in this repair.

Current evidence read using `akrogon log`, paths relative to this leaf:

- `check criterion-1: 0 implementation/check-criterion-1-1792271564284-1237142.log` — planned action fixtures pass, covering criteria 1–4.
- `check repair-proof: 0 implementation/check-repair-proof-1792271564570-1237702.log` — F1 regression passes, all four omissions detected.
- `check criterion-5: 0 implementation/check-criterion-5-1792271567961-1239030.log` — planned recorded spine: 71 pass, 0 fail.
- `check criterion-6: 0 implementation/check-criterion-6-1792271561596-1235556.log` — planned extracted-entry runner passes including landing-labels.
- `check cheap: 0 implementation/check-cheap-1792271628794-1259134.log` — green verify receipt on head `5935087d8dcc9c4602338b2a40ede646622b380b`.

The report records these runs after the latest fixture correction on the repaired head. Reused current evidence rather than repeating passing commands. This handoff did not follow a red merge, so rejected-merge rerun evidence is not applicable. Worktree is clean.

Additional Test-Change trailers assessed against the path rule in src/test-files.ts:

- `8a4bc1eec`: `.claude/hooks/tests/landing-label-coverage.test.ts`, citing review-B F1 and recorded month-end-close-review writer copy. Appropriate reproduction of the concrete omissions.
- `5935087d8`: `.claude/skills/dev-build-astro/test/check-extracted-entries/landing-labels/data/page.json`, citing H1/F1 and the writer paragraph's full text. Supports the precise fixture correction.

Original trailers remain unchanged under rebase and retain the initial assessment. No new Fixes, Nits, operator actions or outstanding handoffs. No reusable Nit held requiring a lesson entry. All six criteria now have current green evidence.


## 2026-10-18 — merge attempt a99113ef-320a-44e5-9541-a8296934c1a9 (solo)

Fetched origin and rebased from reviewed head `5935087d8dcc9c4602338b2a40ede646622b380b`, old base `fabb2d1bed3e57b2d58f9ebb597f219176c9b0e9`, onto `edf36f8068d93091b068a5da2ed46b66cbcc8ec9` (origin/main). Resolved head `162fa4a3008f6fbf2078d96b0cced4d53e7ae2e0`.

Three conflicts with the newly landed component loader: retained componentPropsFor and component-root CLI flags/documentation while adding landing detection and mockup flags/documentation. No test expectations corrected. Reviewed `git range-diff fabb2d1be..5935087d8 edf36f806..162fa4a30`; the reproduction, coverage repair and fixture correction are patch-identical. The action-fixture runner retains main's component-root argument.

Evidence: `check merge-range: 0 implementation/check-merge-range-1792274852026-3087770.log`. Retired-lesson re-removal: `check merge-retired: 0 implementation/check-merge-retired-1792274852158-3087904.log`, output `none`. No lesson commit required. No live grants apply.


Merge verification on rebased head: `verify verify: 0 implementation/check-verify-1792275600557-3088834.log`; `verify merge 162fa4a3008f6fbf2078d96b0cced4d53e7ae2e0: green`. Read the kept log with akrogon log. Full framework:verify passed. Focused regression also passed: `check merge-repair-proof: 0 implementation/check-merge-repair-proof-1792274875403-3104911.log`. No advisory failures. Gathered the issue brief, epic index and all epic leaf briefs before completion. No code changes after verification.
