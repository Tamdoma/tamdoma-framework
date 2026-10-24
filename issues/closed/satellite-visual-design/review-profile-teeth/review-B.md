# Review B: review-profile-teeth

Verdict: **fix**. Initial blind review, 2026-10-22.
Base: `c0d1796ddbef8b1ab4a5a68156ad58add408bfec`.
Reviewed head: `25694adbb6db8370cae66e500f57d174e8699558`.

Read brief, design, plan, implementation report, readiness/grants, affected area entry points, rendered-review rubric, renderer quickref, and the product/test diff. Debate is disabled, so positions-B/rebuttal-B are absent as expected. No peer review was read. No code was changed or committed.

## Fixes

### F1: The committed look-alike case does not exercise distinct module pairs

Source: the committed fifteen-site `lookalike-15` case, built by `build-review-cases.ts:108-113`, and its real recorded review. Site-1 and site-2 both hold hero-lede/single and brand-left/single-line. Only hierarchy differs (standard/deep-nav), alongside their distinct profile IDs. The recording fails both main and chrome across all seven shared kinds.

Consequence today: the supposed proof of the new look-alike rule also satisfies the old rubric's both-shared module rules. It cannot establish that rendered likeness fails when both module-pair draws differ. Changing hierarchy does not remove either existing P2 failure ground. The fixture-source exceptions added in `variant-assignment.ts:773,789,873,884` permit this duplicate case through the pre-pass by weakening the prerequisite's protection.

Hits brief item 5 / criterion 5, design's requirement that only the judged layer can fail the distinct-profile/module case, and plan D8's explicit different hero|columns and header_nav|footer draws. Repair the case within those constraints, restore the prerequisite spread contract, capture through the existing builder/capture machinery, and record/replay the corrected case. A further paid recording is subject to A1 below.

Trace: `check b-cases-and-bound: 0 implementation/check-b-cases-and-bound-1792642305144-3271995.log`; `check b-proof-driver-context: 1 implementation/check-b-proof-driver-context-1792642405276-3278050.log` (the requested source excerpts completed; its final optional file search returned no match); `check b-review-line-refs: 0 implementation/check-b-review-line-refs-1792642433636-3282449.log`.

### F2: The spine suppresses an actual repair failure

Source: `satellite-review-spine.test.ts:394-399` invokes real `applyReviewRepair`, catches every error, and rethrows only if the assignment file is absent. That file already exists before the call. In the committed look-alike case the repair changes site-1's source to review, then `renderSites -> ensureNetworkAssignments` rejects its duplicate protected hero/columns pair with site-2.

Consequence today: the spine reports green although repair apply rejects before completing render/capture. It proceeds with a stub recapture and rebound reviews, concealing the broken pipeline. This is an observed failure using the committed case and real implementation, not a hypothetical handcrafted input.

Hits criterion 7 and plan D10's real repair-apply stage and successful second verification. Let repair failures fail the spine, resolve the invalid case/root cause, and prove the complete apply and subsequent accepted-empty verify path.

Proof: copied the unchanged spine to a unique temporary directory, resolved its imports/case path to the originals, and replaced only the conditional suppression with `throw error`. No repository files changed; the temporary directory was removed automatically. The distinct case passed. The look-alike repair failed:

> VARIANT_ASSIGNMENT_INVALID: protected sites site-1 and site-2 share the hero x columns pair hero-lede|single on renderer 1.10.2

`check b-spine-errors-visible: 1 implementation/check-b-spine-errors-visible-1792642369162-3273395.log` (4 pass, 1 fail). Read back with `akrogon log`. This red is caused by the leaf's case and error suppression, so the unrelated-red retry rule does not apply.

## Operator actions

### A1: Explicitly authorize any further look-alike recording

Owner: operator. Before another paid look-alike recording, explicitly approve a renewed G2 allowance for the corrected case, naming the number of additional attempts and preserving the model/identity/cleanup limits.

The implementation report records lookalike-15 at 2/2 attempts and says its first pass recording was discarded after rebuilding the case to obtain identical main regions. G2's stop line forbids repeating a launch only to replace an unwanted verdict and requires stopping when attempts are used up. The report's assertion that no verdict was rerun does not explain that sequence. Preserve the first attempt's evidence and reconcile the attempt history before another launch. This review did not launch a model, retry the recording, or widen G2.

Identity recorded by the implementation: operator's Claude Code login, no API key, child claude-opus-5-5/medium. Latest look-alike session: `cb50e0ce-8a45-4b78-9178-8b1acbfc2812`, source revision `53ebf76464959e8653d6e50fb8d7de04db941e85`. The observed restriction is the recorded 2/2 grant limit, not an API authorization error. This action gates criterion 5's corrected recording. Finish doable repairs before the skill's operator-only stop.

## Verification

- Current replay: `check b-cases-proof: 0 implementation/check-b-cases-proof-1792642323034-3272361.log`, 37 pass. Setup ran first under the install lock. The green replay confirms the committed result, not F1's missing distinct-pair premise.
- Current parser/measured units: `check b-bound-measured-current: 0 implementation/check-b-bound-measured-current-1792642398319-3276913.log`, 57 pass.
- Read back implementation's final planned fixture run: `implementation/check-c123-fixtures-1792641963342-3181182.log`, including measured halt, tuple repair, bound and new-cycle cases, all PASS.
- Read back implementation's planned spine run: `implementation/check-c7-spine-1792641899922-3180874.log`, 5 pass. F2 explains why that is insufficient.
- Read back the retained configured cheap-check log `implementation/check-cheap-1792642052617-3194481.log`. No code changed during review, so the full configured check set was not repeated.
- The substantive affected docs are the rendered-review rubric and renderer quickref. No AREA.md is changed or deleted, so the changed-area pointer listing rule has no applicable files.
- Green parser/fixture checks support criteria 1–4. The stub rubric pin and replay support criterion 6. Criteria 5 and 7 remain blocked by F1/F2.
- No reusable Nit is held. No lesson entry is required for this fix verdict.

## Test-Change trailers

The complete literal trailer list for base..HEAD is in `test-change-B.txt`; a commit-by-commit summary is retained by `check b-trailer-inventory: 0 implementation/check-b-trailer-inventory-1792642375508-3273712.log` and was read back.

Judgment: parser/measured/fixture additions cite the requested outcomes. Cycle SHA/profile corrections match the live ledger/pool contracts. Case enumeration and config snapshot changes match the newly committed cases and seed behavior. The expected-tuple change matches the real recording's fourteen profile findings. Bulk case/recording citations identify real renderer/capture output, but their citation does not cure F1's wrong case premise. The spine citation to staged evidence/rebinding does not justify the broad error suppression exposed in F2. No other changed old expectation was found to contradict an uncited real regression.

## 2026-10-22 check.repair — slot B

Starting reviewed head: `25694adbb6db8370cae66e500f57d174e8699558`.
Repair head: `16255b3989c76398ddf9a1ea2d51e2e4dd1ab0ce`.
Read both initial reviews. References below use A.F1/A.F2 for review-A.md and B.F1/B.F2 for this review's initial findings.

### Repairs completed

- A.F1: `dae662d5c8365ad6295678fbe14440f581c1dcfa` updates the verify subroutine's actual check order, measured-profile halt and recapture meaning, profile tuples in repair items, per-cycle bound, failed-review retention and post-envelope round writes. Before: “A fresh affected review continues to the merge regardless of result.” After: profile and bound checks precede coverage/merge, and `REVIEW_PROFILE_BOUND` explicitly prevents a second envelope and gate advance. Before/after evidence: `check b-repair-doc-context: 0 implementation/check-b-repair-doc-context-1792642621134-3306401.log` and `check b-repair-a-f1-doc: 0 implementation/check-b-repair-a-f1-doc-1792642660977-3306846.log`.
- A.F2: `16255b3989c76398ddf9a1ea2d51e2e4dd1ab0ce` adds the planned quickref line naming the measured halt, profile repair route and cycle bound, linked to the verify reference. Before: the quickref stopped at profile rendering and had no rendered-review entry. After: the route and halt reference are discoverable. Evidence: the same before log plus `check b-repair-a-f2-doc: 0 implementation/check-b-repair-a-f2-doc-1792642675174-3307237.log`; the relative link resolves to an existing file.

Both before/after logs were read with `akrogon log`. Each documentation Fix has its own commit. No code, case, recording, test, runner or model-facing rendered-review rubric changed. No reproduction test was added for these documentation fixes. Earlier criterion proofs retain unchanged inputs; the known F1/F2 proof gaps remain open. `check b-repair-final-diff: 0 implementation/check-b-repair-final-diff-1792642698609-3308685.log` confirms exactly two documentation files changed and a clean worktree.

### Handed to A

- B.F1: criterion 5 lacks the required fifteen-site look-alike case with different hero|columns and header_nav|footer draws. Existing tools are `build-review-cases.ts`, `captureSite`, `run-unit-outcome-proof.ts --kind rendered-review --case <dir>` and `check-unit-outcome-proof.test.ts`. This is the skill's missing-case/capture/recording exception, not absent proof machinery. Correct the case and its prerequisite spread-contract bypass as one coherent repair, then capture/record/replay it subject to the separate operator action A1.
- B.F2: criterion 7's spine expectation currently accepts an unsuccessful `applyReviewRepair` by suppressing its error. Correcting that test expectation belongs to A under the skill's explicit exception. Remove the suppression, use the corrected case, and demonstrate completed repair apply plus a fresh accepted-empty verification. The initial red `b-spine-errors-visible` evidence remains applicable because its case, helper and test inputs are unchanged in this pass.

### Open operator action

A1 remains open under `Operator actions` above. No operator approval renewing G2 is present in this pass. No paid launch was attempted and no allowance was widened. This action is not handed to A as a repair. Because A has pending test/case fixes, the skill routes to `check.fix`; A finishes its doable work and then applies the operator-only stop before any unauthorized recording.

### Repair verification

`akrogon verify` completed on committed head `16255b3989c76398ddf9a1ea2d51e2e4dd1ab0ce`: `verify leaf 16255b3989c76398ddf9a1ea2d51e2e4dd1ab0ce: green`. Receipt output: `verify cheap: 0 implementation/check-cheap-1792642712676-3307645.log`; log read back with `akrogon log`. Only configured `checks` ran, no `merge_checks`. The documentation diff and relative link checks pass. No changed criterion-proof inputs require another run or recording; criteria 5 and 7 remain unproven for the reasons handed to A above. Requested next phase: `check.fix`.


## Operator decision — 2026-10-22, after the renewed-G2 recording (session 3527a745)

The verdict is honest and stays committed. The case premise failed: the corrected draws do not render alike, so the judge correctly passed the main regions, and an unplanned chrome likeness with site-7 failed instead.

- D1: rebuild lookalike-15 so that site-1 and site-2 keep distinct hero|columns and header_nav|footer draws (plan D8) but render near-identically, and no other site shares chrome likeness with site-1. Pick the draws by measurement, not by expectation: capture the candidate pairs locally with the existing `captureSite` path and compare the rendered regions. This costs nothing. Commit the measurement that justifies the chosen pair in implementation/report.md.
- D2: only after D1 shows a near-identical pair, record that case once under the 2026-10-22 renewed-G2 grant in readiness.yaml (1 attempt, 1 session).
- D3: if no distinct-draw pair renders alike at renderer 1.10.2, do not launch. Report the measurement and stop with `operator action` for criterion 5's look-alike proof.

## Operator decision — 2026-10-22, after the measured recording (session 4d741643)

Paid recording ends here. No further launch is approved, and the 2026-10-22 grants are spent.

- D4, criterion 5 narrowed: the look-alike half of brief item 5 and success criterion 5 is withdrawn. Three recordings (cb50e0ce, 3527a745, 4d741643) show that the current module inventory cannot produce a distinct-draw pair the judge sees as alike. The closest measured pair (~2.5% RMSE) was judged distinct. The rubric's look-alike rule stays as written. The distinct fifteen-site case and the stub re-record remain the criterion 5 proof.
- D5: remove the lookalike-15 case, its recordings and its replay assertions from the committed proof set, together with any code added only to serve them. Do not rewrite its expectations to fit a recorded verdict. Keep its history in implementation/report.md: the three session ids, the measurement in 31901615b, each verdict, and the recurring chrome fail against a nav-minimal site. The commits stay in history.
- D6: record D4 and D5 in plan.md's decision log, and cite them in the Test-Change trailers of the removal commit.
## 2026-10-22 check.review — repair re-check B

Verdict: **fix**.
Prior reviewed base: `c0d1796ddbef8b1ab4a5a68156ad58add408bfec`.
Prior reviewed head: `25694adbb6db8370cae66e500f57d174e8699558`.
Reviewed repair head: `b06a82ec5f3d421873bebad249779d3c692e9dc6`.
Scope: only the repair diff from that prior reviewed head. No branch refresh/rebase is reported, so no range-diff is required. No code or tests were edited or committed during this re-check.

### Earlier findings and operator decisions

- A.F1/A.F2 are resolved by the two documentation commits. The verify reference describes the measured halt, profile tuple, bound and round persistence, and the quickref links to it.
- B.F1 is resolved under operator D4/D5 and plan addendum D14/D15. The look-alike proof requirement was explicitly withdrawn and its case/recordings removed, rather than changing an expected result to fit the model. The distinct fifteen-site proof and stub replay remain. The fixture-source spread bypass is fully reverted: `variant-assignment.ts` matches the prerequisite base byte-for-byte. The withdrawn model-proof target is not a new acceptance condition in this review.
- A1 no longer gates the revised scope. The attempt history is reconciled and all five listed session transcripts are retained under `implementation/lookalike-15-attempt-history/`. The intervening launches have recorded operator grants. D4 ends paid recording. This re-check made no model call and requests none.

### B.F2 remains open: criterion 7's repair-apply stage no longer runs

The broad catch was correctly removed in `7f364bfd8`. However, deletion of the only failed case in `b06a82ec5` removed the only input that could execute the repair half of the spine. The remaining profiled case is `distinct-15` with `expected.result: pass`. At `satellite-review-spine.test.ts:361`, `if (!failCase) return` exits before the real `applyReviewRepair` call at line 395. Stub has no profile/render inputs and is filtered out of this spine.

Source and consequence today: the actual `bun run hooks:selftest` spine, using the remaining committed case set, reports the repair-stage test as passed without executing verify-to-profile-repair/apply. A failure in that stage is invisible to this spine. The implementation report itself calls the stage dormant. Criterion 7 still requires the chart's repair-apply stage to run under hooks:selftest. D4 withdrew the model look-alike proof in criterion 5; it did not withdraw criterion 7.

Concrete check: copied the current spine into a unique temporary directory, resolved its imports and case path to the original files, and replaced only `await applyReviewRepair(...)` with an unconditional throw. All three tests still passed with the same 18 assertions. This demonstrates the missing stage directly, not a mutation score. The temporary directory was removed automatically and the checkout remains clean.

Evidence: `check b-recheck-apply-unreachable: 0 implementation/check-b-recheck-apply-unreachable-1792657627463-79866.log` (3 pass, 0 fail), read back with `akrogon log`; `check b-recheck-line-proof: 0 implementation/check-b-recheck-line-proof-1792657684983-81097.log`. An earlier scratch-command quoting error occurred before any test ran; the corrected proof is the cited run.

Repair needed: exercise the real profile repair/apply stage using deterministic findings on a staged copy of the existing distinct-case inputs, separately from its unchanged recorded-review replay. The existing seeder, staged audit inputs, verify and apply functions already supply the machinery. No removed lookalike-15 case or paid recording is required. Prove that breaking apply makes this stage red, then prove completed apply and the planned subsequent verification. This is the original criterion-7 finding remaining open after a repair-introduced loss of coverage.

### Verification and trailers

Read back the latest planned proof logs:
- `implementation/check-fix5-spine-1792657381900-51171.log`: 3 pass, 18 assertions, with the unreachable repair test reported green.
- `implementation/check-fix5-replay-1792657384663-51531.log`: 32 pass, retaining the distinct and stub real-session replays and rubric pin checks.
- `implementation/check-cheap-1792657500136-60772.log`: configured cheap check passed. `akrogon verify` reuses receipt `f3c81c77-a00b-4e04-ba19-56132d9d6137` for current tree `0a88c4b707bcdbf5bf7be74fa2bf73f033d7ff4c`. No full checks were redundantly rerun.
- `check b-recheck-archive: 0 implementation/check-b-recheck-archive-1792657660778-80554.log`: archive listing, exact spread-contract restoration, no changed AREA.md, clean checkout.

The literal repair-range Test-Change trailers are listed in `test-change-B-recheck.txt`; `check b-recheck-trailers: 0 implementation/check-b-recheck-trailers-1792657660603-80489.log` summarizes them and was read back. B.F2 supports removing the catch. Operator D4/D5 supports case/recording removal, builder-branch removal and case-directory expectation changes. It does not justify treating the remaining dormant repair stage as criterion-7 proof. No further test-expectation issue was found in this repair diff.

No additional documented runtime behavior changed beyond the already reviewed documentation fixes. No reusable Nit or new operator action is held. Requested next phase: `check.repair` for the remaining B.F2.

## 2026-10-22 check.repair — B.F2 proof-case handoff

Head remains `b06a82ec5f3d421873bebad249779d3c692e9dc6`. Read the latest re-check finding, brief/design, plan with the operator addendum, implementation report and skill references. No product defect, missing runner, missing prerequisite or open operator action is asserted by the remaining finding. The proof case is the missing part.

### Handed to A

- B.F2, criterion 7: add a deterministic profile-repair scenario to `satellite-review-spine.test.ts` using a staged copy of `distinct-15`, the existing `seedRenderedReviewCase`/`staged` helpers, real `verifyRenderedReview` and real `applyReviewRepair`. Keep the recorded distinct-case replay unchanged. Exercise profile repair/apply and the planned subsequent verification without the `if (!failCase) return` bypass. The skill explicitly routes a criterion whose proof lacks only a case that existing helpers can run to A; changing this proof's expectation also falls under its test-expectation exception. Demonstrate the deliberate apply break turning the case red, then successful real apply and verification, and rerun the affected planned spine command plus configured checks. No paid recording or restored lookalike-15 case is needed.

Why the prior repair missed: it removed error suppression, then removing the sole fail case left the repaired code unreachable. Existing-case search found only `distinct-15` carries the assignment/render inputs needed by this spine; stub is filtered out. The last re-check's `b-recheck-apply-unreachable` evidence remains current because head and proof inputs are unchanged. This pass adds no test, code change or commit, and does not duplicate that proof run.

Evidence: `check b-repair2-scope: 0 implementation/check-b-repair2-scope-1792657846328-99298.log`, read back with `akrogon log`, confirms the same head, clean worktree, bypass and existing helpers. `akrogon verify` reuses green receipt `f3c81c77-a00b-4e04-ba19-56132d9d6137` for tree `0a88c4b707bcdbf5bf7be74fa2bf73f033d7ff4c`. No changed input requires a proof rerun. No B-doable Fix remains in this pass and A1 remains closed under the operator's revised scope. Requested next phase: `check.fix`.

## 2026-10-22 check.review — final B.F2 re-check

Verdict: **ready**.
Prior reviewed head: `b06a82ec5f3d421873bebad249779d3c692e9dc6`.
Reviewed head: `14b2b5b69a44b8704d834775a4860b8b8046c519`.
Original leaf base remains `c0d1796ddbef8b1ab4a5a68156ad58add408bfec`. No branch refresh/rebase is reported. Reviewed only the single repair commit and its changed spine test, against the current plan and operator D4/D5 scope. No code was changed or committed in this review.

B.F2 is resolved. The test no longer gates profile repair on a recorded failed case. After replaying the unchanged distinct recording, it plants an explicit deterministic P2 fail and profile finding in a separate staged copy, exercises the real verify/profile spreader/apply/render path without error suppression, verifies an unheld replacement profile, checks the bound and measured-defect halts, then verifies a fresh pass review produces an empty envelope. The committed recording and its replay are untouched. This meets criterion 7 without reviving the withdrawn model look-alike proof.

Current proof: `implementation/check-fix6-spine-1792658092960-113834.log`, read back with `akrogon log`, passes 3 tests with 56 assertions after the latest test edit. The repair stage takes 1317ms rather than returning immediately. `implementation/check-fix6-replay-1792658093829-114385.log` still passes 32 tests.

Independent deliberate-break check: copied the current spine into a unique temporary directory, resolved its original imports/case path and replaced only the real apply invocation with an unconditional throw. `check b-recheck2-apply-break: 1 implementation/check-b-recheck2-apply-break-1792658261515-294233.log` fails the specific repair-stage test at that invocation (2 pass, 1 fail). The same break was invisible before this repair. The normal planned proof is green above. Setup ran under the configured install lock first; the temporary directory was removed automatically. This expected scratch-proof failure is not a failed configured check and needs no unrelated-red retry. The cited log was read back with `akrogon log`.

`akrogon verify` reuses green receipt `f8f256e9-33aa-4cb0-974b-1914cdf9737d` for the current tree `7f553bf9581d5e8e84a71d4f23f2aab5648a0198`. Read back its configured check log `implementation/check-cheap-1792658138107-115138.log`. No additional full check run is needed.

The repair range has one Test-Change trailer, listed and judged here:

`Test-Change: .claude/hooks/tests/satellite-review-spine.test.ts real source — B.F2 re-check: repair stage was unreachable; deterministic fail restores criterion-7 proof`

The cited source directly supports removing the bypass and adding the deterministic case and subsequent accepted-empty verification. The repair changes no model-facing input or recording, so it requires no paid launch. `check b-recheck2-diff: 0 implementation/check-b-recheck2-diff-1792658230282-280384.log` records the complete diff and trailer. `check b-recheck2-final-scope: 0 implementation/check-b-recheck2-final-scope-1792658260860-294742.log` confirms only the spine file changed, whitespace checks pass and the worktree is clean. No AREA.md changed. The verify reference was read again; no documented runtime behavior changed.

A.F1/A.F2 and B.F1 remain resolved as recorded in the prior re-check; A1 remains closed under the revised scope. No further Fix, reusable Nit or operator action is held. Requested next phase: `merge`.

