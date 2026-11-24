# Slot B review

Base `79ddb36cf274e794dc52a7617dc735103143c688`  
Head `1f2e7485f5df04ae445ca169706f565deca30d59`  
Verdict `fix`

## Blocking findings

**F1. The selected-page rewrite replay uses post-review pages for both sides.** `.claude/hooks/tests/website-rewrite.test.ts:404,458–468` copies the final workspace tree, then runs `record` and `check` against the same pages directory. In the real capture, `capture-website.ts:896–909` ran `record` before the review edited both selected pages. The regenerated baseline hashes for Summit and Sports Injury start with `bc19a5d8` and `cd2b4950`, matching `hashes-post-review.json`. The capture's actual before record has `3fc3aa8d` and `6523450d`. The green test cannot detect that a review changed a pre-existing invariant, so it does not prove criterion 4 for this replay. Use the recorded pre-review page inputs for `record` and the recorded post-review inputs for `check`. See `implementation/check-review-b-rewrite-baseline-1795358292372-1681670.log`.

**F2. Website input hashing skips hidden business files.** `.claude/skills/write-review-copy/scripts/check-review-edit.ts:171–172` uses Bun's default glob options, which omit dotfiles. Criterion 2 and the final design require every file under `.spec/shared/business/`. In a temporary project made from the recorded Hollow Brook workspace, I copied its existing voice record to `brand/.voice.md` beneath that directory, ran the real `record`, changed the file through `sh`, and ran the real `check`. The map omitted the file and both checks exited 0. Include hidden files throughout that tree and prove a shell change produces `input_changed`. See `implementation/check-review-b-business-inputs-1795358292419-1681671.log`.

**F3. The implementation report needs the proof-command correction for Bun's path filters.** In this checkout, the literal `bun test .claude/hooks/tests/review-edit-guards.test.ts -t blank` from the proof table selects zero files and exits 1. Bun asks for `./.claude/…`. The report shows a successful whole-file command with that prefix and narrower replay filters. It omits the correction records and the planned cases each invocation covers. The literal `compareLane` replay filter selects 10 cases, including two checker break cases beyond the recorded 4 + 4 runs, and `check-review-edit` selects five. I ran the planned filters with the prefix fixed and all selected cases passed. Correct the proof commands and record the old and new invocations, reason and equivalent coverage in `implementation/report.md` under the plan.synthesis proof-command rule. See `implementation/check-review-b-planned-filters-1795358292342-1681673.log` and `implementation/check-review-b-corrected-filters-1795358331204-1697654.log`.

## Verification

- Leaf receipt `6dcd1d1b-e47e-4542-800d-10fba1461ea1` in `issues/verify-runs.jsonl` matches the reviewed head and base. Its `cheap` check exited 0. Read back `implementation/check-cheap-1795358094213-1492335.log`.
- Reviewed the implementation logs for all seven planned proof groups and the planning reds. The 11 guard and 47 writer cases passed on head after the last test edit. The pre-product logs show nine guard failures and two writer failures on the new behavior. The 29 selection, completion and review-copy regressions passed, as did the committed replay invocations. F1 and F2 identify outcomes those green runs missed.
- The corrected proof commands selected 47 writer, 3 blank, 8 input, 5 spec/map, 10 compareLane, 5 check-review-edit, 1 rewrite, 1 local and 29 regression cases. The selectors overlap. No planned test or runner configuration was disabled in the diff. No covered operation launched in review. The kept logs and timing events show local tests, setup and verification.
- Read the reference and area indexes, website review lane, quick reference, and content-writing coverage page. The existing CLI and writer finding contract remain accurate. The quick reference's exhaustive comparison list predates these guards, and the brief explicitly excludes skill prose changes. No AREA.md changed.

## Test-Change trailers

All six trailers are on `cf1205e34f`. The changed existing test paths match the installed `src/test-files.ts` rule.

| Path | Cited source and judgment |
| --- | --- |
| `.claude/hooks/tests/check-review-edit-selection.test.ts` | Criterion 1 requires a body line in the synthetic hero. The sibling-drift assertion and selection behavior are preserved. |
| `.claude/hooks/tests/check-writing-pages.test.ts` | Criterion 1 and #808 justify the added heading-only, comment and body cases. Existing expectations are preserved. |
| `.claude/hooks/tests/client-voice-spine.test.ts` | Criterion 4 justifies deriving records from the website and ecommerce recordings' before and after directories. Outcome assertions remain. |
| `.claude/hooks/tests/local-area-facts.test.ts` | Criterion 4 justifies regenerating from the distinct before and after directories with the s4 specs and s3 business snapshot. The invariant outcome is preserved. |
| `.claude/hooks/tests/review-copy-edit.test.ts` | Criteria 2 and 3 justify placing the website fixture in a project with its real manifest specs and business inputs. Existing findings and assertions are preserved. |
| `.claude/hooks/tests/website-rewrite.test.ts` | Criterion 4 justifies regenerating the baseline. The selected source tree is the recorded post-review state, so the implementation does not satisfy the cited reason. See F1. |

## 2026-11-22 check.repair

Reviewed head `1f2e7485f5df04ae445ca169706f565deca30d59`. Repaired head `7ac79cabf8`.

**F2 repaired.** Reproduction commit `f4c8119802` adds one CLI test for a shell edit to `brand/.voice.md`. It failed on the reviewed implementation with exit 0 where exit 1 was expected. Fix commit `7ac79cabf8` enables dot entries in the existing business-file scan. The same test then passed and reported the expected `input_changed` finding. See `implementation/check-repair-b-f2-red-1795358518014-1901897.log` and `implementation/check-repair-b-f2-green-1795358552624-1938385.log`.

The corrected Bun invocations passed on the repaired head, including the planned input cases and 29 selection, completion and review-copy regressions. The current r3 invocation still has the F1 baseline defect. See `implementation/check-repair-b-proofs-1795358565053-1938367.log`.

### Handed to A

- **F1.** Criterion 4 needs a corrected replay fixture in the existing `website-rewrite.test.ts` Bun runner and temp-project helper. The successful `cat -n` result for `toolu_01CjPPhVz4MTm1CndppAsvLB` in `website/rewrite/06-review/transcript-child.jsonl` contains both original pre-review pages. Split the result on the separator line `=====`, remove the line-number prefixes and restore each final newline. I verified that both recovered pages match the original before-record SHA-256 values. Use those pages for the real `record` CLI and the committed post-review pages for `check`. See `implementation/check-repair-b-f1-capture-source-1795358571692-1958252.log`.
- **F3.** The proof-command corrections belong in the implementation report under the plan.synthesis equivalence rule. The repaired-head runs with the corrected paths and original selectors are in `implementation/check-repair-b-proofs-1795358565053-1938367.log`. The original path failure is in `implementation/check-review-b-planned-filters-1795358292342-1681673.log`. The r3 proof needs a fresh run after F1 is fixed.

## 2026-11-22 check.review after check.fix

Base `79ddb36cf274e794dc52a7617dc735103143c688`. Rechecked head `2a37f7335bbf5d3633c6ca9576f1e4a584f06eab`. Verdict `ready`.

The range-diff from the first reviewed range to the handed-off range shows the four original commits unchanged and three repair commits added. The base is unchanged. I reviewed the three added commits.

- **F1 resolved.** The replay checks both recovered pre-review pages against the committed baseline hashes before running the recorded `record` command. It restores the recorded post-review pages before running `check` on the same selected units. The full rewrite suite on the final head passed all 20 cases, including r3. See `implementation/check-fix-f1-rewrite-2-1795358994442-2542037.log`.
- **F2 resolved.** The test-only state returned 0 after a shell edit to a hidden business file. With `dot: true` the same case returned the required finding and passed. The final repair commit changes only the rewrite test, so the hidden-file proof still applies. See the red and green logs in the repair entry.
- **F3 resolved.** The report records the old and corrected Bun path forms, keeps the selectors, and cites the runner's zero-file error and the passing proof groups. The corrected paths reach every planned case, plus the new hidden-file regression. The final rewrite suite includes the corrected r3 proof.

The additional `Test-Change` trailers on `f4c8119802` and `2a37f7335b` cite criterion 2 and criterion 4 respectively. Both sources match the assertions and recorded inputs in the repair diff. No documented behavior changes in the repair.

The completed leaf receipt `6b5bb1c4-4404-4737-a54e-5944aeff4d2c` matches the final head and base. The configured `cheap` check exited 0. I read back `implementation/check-cheap-1795359025502-2545777.log`. No covered operation ran in the recheck. No new findings.

## 2026-11-22 check.repair after merge red

Merge exit `red`, run `ae543465-3cbc-4ac2-99c8-0c635d023486`, rejected top `45cdeb8730cc1527d87849225a36ec7b445736e9`. The merge receipt records patch base `a17c7e8269094bc4eb5b4bc65db38e470828f4ef`. The exit state carries no refusal text or `base_verdict` ID.

- The kept log `implementation/check-verify-1795370321707-2548237.log` reports one failing unit in `framework:verify:rest-b` → `test:satellite-content`. The `chrome-copy-complete gate` case `an ordered selection covering a subset of section roots passes the gate` returned `-1` with no gate output and hit Bun's 5,000 ms timeout. The command finished with 930 passes and one failure. The separate remote-image proxy failure text is the expected rejection from `proxy-control.js`. Its normal run passed.
- The rebase range-diff matches all seven reviewed patches. The failing test, its `check-chrome-set.ts` subprocess, fixture, renderer-version resolution and runner config are outside the leaf diff. The gate reads its own temporary network fixture. It has no dependency on the website review, writer checks or their changed tests. The merge log shows the hook self-tests passed on the rejected head.
- Two checkout receipts for the same base, `da1136bc-ce93-4b01-a0d2-78e067237da0` and `b82ae8c8-4c9f-46b9-856a-5342fa673e69`, were red elsewhere. Their consult logs record this exact case passing in 267.00 ms and 362.45 ms. `akrogon log` does not resolve the consult paths, so I read the saved lines at the paths recorded in `issues/verify-runs.jsonl`.
- Narrow rerun on the unchanged rejected head `45cdeb8730cc1527d87849225a36ec7b445736e9` used `akrogon run-check --name merge-red-b-chrome-gate -- bun test --isolate ./.claude/skills/write-satellite-content/test/chrome-gate.test.ts -t 'an ordered selection covering a subset of section roots passes the gate'`. The case passed in 525.56 ms with exit 0. See `implementation/check-merge-red-b-chrome-gate-1795371733772-3246077.log`.
- Disposition `inconsistent`. The timeout did not reproduce and no defect in the leaf or on main accounts for it. Returning the unchanged head to merge. No repair commit or handoff.

## 2026-11-22 check.repair after second merge red

Merge exit `red`, run `5dc83892-c181-4278-bbb2-ad49034f6f62`, rejected top `acf49fa6600f64ed6ac4efc4001344f9272df3dd`, receipt patch base `89f8eb7d5f9d8984545425ed45d5b048daf37918`. No refusal text or `base_verdict` in the exit state. The range-diff matches all seven leaf patches across the rebase. The previous satellite chrome-gate case did not recur.

The kept log `implementation/check-verify-1795373344256-3121259.log` identifies these timeouts.

| Unit | Observed failure |
| --- | --- |
| Satellite audit replay after a one-byte chrome change | The 12 s child deadline fired before a test result. |
| Satellite fixture-network replay with live tools disabled | The 75 s child deadline fired before a test result. |
| History-free consumer satellite suite | The outer case hit its 300 s timeout. |
| Effort guard with stub Claude | The child exited without a status and the outer case hit its 300 s timeout. |
| Factory updater fixture `bun-pin-drop.fixtures.ts` | The updater child hit the fixture harness's 120 s spawn timeout and returned `ETIMEDOUT`. |

The failing tests, their runner configuration, and their specific satellite, effort and updater code are outside the leaf diff. The same-base `record-amend-skill` merge receipt `5cedcaba-882d-48ae-80c9-445b85c1f556` and its kept log show the first four failures before this leaf's run. The `walk-gates-carry-phase` receipt `bbb2990b-b423-4aed-b578-e654ead11cfe` from an earlier base shows the same updater fixture and spawn timeout. Neither receipt is a standalone run of this exact base.

The isolated `chain-recorded-audit.test.ts` rerun on the rejected head passed both selected cases in 3.97 s and 37.08 s. See `implementation/check-merge-red2-b-chain-1795374274502-305029.log`.
The effort guard passed its selected case in 28.40 s. The standalone factory updater fixture printed `bun-pin-drop-ok` and exited 0. See `implementation/check-merge-red2-b-effort-stub-1795375615203-3954692.log` and `implementation/check-merge-red2-b-factory-1795375640723-304997.log`.

The history-free consumer test passed in 51.95 s on the rejected head. The first filter used Bun's printed suite separator and selected zero cases. I corrected it to the literal test title `test:satellite-content exits 0`. See `implementation/check-merge-red2-b-history-free-exact-1795375699187-4048791.log`.

Completed checkout receipt `8c7c8a77-bb15-4867-ada8-556169d358a8` verified the exact merge base `89f8eb7d5f9d8984545425ed45d5b048daf37918` for the separate CSP land attempt. Its full verify exited 0, and its kept log records all five units passing. The receipt is independent of this exit and was not attached as its `base_verdict`.

Disposition `inconsistent`. All five timed-out units passed the narrow reruns on the unchanged rejected head. The completed verification of the exact base and the traced call paths leave no evidence of a product defect on this leaf or an uncovered main red. Return to merge unchanged. No repair commits or handoff.
