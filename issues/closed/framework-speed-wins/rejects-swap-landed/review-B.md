# Review B: rejects-swap-landed

Date: 2026-12-06
Phase: check.review
Base: f956524bd72d45a98939780177030eda6d566a4e
Reviewed head: fc4e7ed61475b49959ed71c506bcae0cee687130
Verdict: ready

## Scope and findings

No blocking findings or retained Nits. The entire branch diff is one added lesson line and its history file. No matcher, executable, test, fixture, runner configuration or dependency changed. The worktree was clean at review, and HEAD stayed fixed throughout this pass. No documented runtime behavior changed. The unchanged testing guide, reference index, package scripts and verify-stage runner agree with that scope. No AREA.md changed, so no changed-area path audit applies.

The report's no-swap result is supported by its kept evidence. The 231 discovery rows all resolve to readable logs with the stated file, nonzero pass count and zero failures. Their largest printed test duration is 2031.76 ms, rounded to 2032 ms in the table. No measured test reaches the 5 s boundary. Reading the candidate sources also covered helper-owned assertions, dynamic-title loops and test.each families. The one live helper outside test bodies, expectReviewDeployFailureKeepsModeOn, is exercised by the measured remote-divergence case. expectPrepRegistryHalt has no callers and is not an executable test. node:assert rejects in pipeline-contract.test.js are outside the brief's expect matcher scope.

## Criteria and gap decisions

- C1: accepted. There are no qualifying tests and therefore no before/after table rows to produce. Discovery evidence covers all 27 files holding in-scope matcher sites. D1's live owned-file construction and D12's non-test.ts membership were checked against the merged-four designs and tracked sources. D2's node:assert exclusion follows the brief. D4's recorded 3.5 s reading of "at or near" weighs noise and cost and never engages on this evidence. I found no contradicted qualification decision. D8 correctly leaves uncalled helper code untouched, and no executable candidate lacks a passing timing record.
- C2 and C3: accepted with empty populations. D3, D5, D6, D7 and D11 describe swap semantics, attribution and handling that were never exercised because no swap qualified. No scratch failure proof or after-file count run is needed when no assertion changes. The 27 full-file before logs are supplementary evidence, not an assertion that after runs occurred.
- C4: accepted. The changed-test sum is zero. D10's explicit stage composition matches package.json's framework:verify body. The completed measurement records cheap 52.7 s and core 880.3 s. Since no test file changes, no stage holds a changed file and a second identical-tree measurement would not establish a before/after effect. The report discloses using one completed measurement. The abandoned earlier invocation has a completed kept log with cheap signal=SIGTERM and core not_run and is correctly excluded as proof.
- C5: accepted. No check, lint rule or test file was added or changed. The lesson/history documentation is the plan's named deliverable. There are no Test-Change trailers in f956524bd72d45a98939780177030eda6d566a4e..fc4e7ed61475b49959ed71c506bcae0cee687130. Applying installed src/test-files.ts testFile/namedTestFile rules to the two changed paths requires none.
- D9: the report records the file's script flags and ./ paths. Every discovery log ran actual tests in its named file. No changed proof input invalidates these runs. The commits between the measurement base 925860536b820668133e6610f5d559eeded2c95a and the reviewed base change issue/chart artifacts only, not measured code or its inputs.

## Verification evidence

Read the brief, design, plan including implementation notes, implementation report, discovery table, file-runs-before table, changed history, standing-design, testing guide, package scripts and verify-stage implementation. No peer review was read. No covered or paid operation was launched.

Inventory/log read-back audit:

`check review-b-inventory: 0 implementation/check-review-b-inventory-1796569277691-3703665.log`

This review-only audit read all 231 discovery logs through akrogon log. It reconstructed the pool from the live design lists and found no missing in-scope matcher file. Its unmatched .test.js is the documented node:assert exclusion. It counted 393 existing test.ts files versus the report's 395 tracked-file count. The two tracked archived issue-artifact test paths absent from this worktree cannot contain an executable candidate here. Its first attempt ended with FileNotFoundError on one such absent artifact, before the audit was corrected to read existing files only:

`check review-b-inventory: 1 implementation/check-review-b-inventory-1796569240038-3700218.log`

Both audit invocations completed and printed check lines. Their temporary Python scripts were removed in finally blocks.

The audit exposed two supplementary table-summary imprecisions, neither affecting the qualification result: the duplicate-title pages run contains 920.24 ms and 108.38 ms, and the duplicate-title formspark run contains 76.36 ms and 47.54 ms. The rows use the last case's duration rather than a pair duration. Both complete raw logs prove every case below 5 s. The table's rounded rows sum to 44.983 s rather than the report's approximate 51 s for all candidates. C4 asks for the changed-test sum, which is correctly zero. These supplementary summaries do not leave a done outcome unproven, and I retain no repair request for them.

Completed stage measurement read back:

`check verify-wall2: 0 implementation/check-verify-wall2-1796568198381-2359294.log`

Discarded measurement read back:

`check verify-wall: 143 implementation/check-verify-wall-1796567218576-2341422.log`

## Configured check and known-red judgment

I read the head/base verify receipts and their kept failing output, plus the identical-scope retry. Head receipt 3ec67020-3708-4485-9409-7340143f76fb is complete on fc4e7ed61475b49959ed71c506bcae0cee687130. Base receipt d0cb8699-ee73-4de2-902b-50e479f0e169 is complete on f956524bd72d45a98939780177030eda6d566a4e and explicitly compares that head receipt. Both ran cheap, setup succeeded, and neither records a blocked command.

- Head: implementation/check-cheap-1796568656244-3051964.log, cheap exit 137.
- Retry: implementation/check-cheap-1796568799445-3255561.log, cheap exit 137.
- Base: implementation/check-cheap-1796568977594-3386795.log, cheap exit 137.

Both receipts name the same real failing test: "release build drops the scoreboard folder > a release tree ships no verification reference to the dropped scoreboard and its cheap lane executes". All three logs show release-drop.test.ts:93 expecting the nested cheap lane's status 0 and receiving 137. test:stop-census ends with its own 15 pass / 1 fail runner summary. The separate satellite-fixture-network child also reports SIGKILL on both head and base, with no additional head-only failure. The parent cheap runner completes and propagates 137. This does not constitute a green cheap run. It is the same completed red covered by the known-red comparison, with no plausible cause in this docs-only diff. B agrees with the recorded known-red pass. Existing base-red filing: https://github.com/Tamdoma/tamdoma-framework/issues/1026.

No new configured-check run is justified by a code change, missing evidence or an unresolved concern. The leaf's own measured outcome stands independently of this cover. No operator actions, new lessons or reusable Nits remain.

## check.repair — 2026-12-06 — red merge exit

Disposition: inconsistent. No leaf-caused defect, uncovered main red, repair commit, operator action, Handed to A item or new reusable Nit remains. Return the unchanged rejected head to merge.

### Rejected run and scope

- merge-exit: red
- run: 16c58273-3263-4b70-a57c-33b53f40a02b
- top and current HEAD: bf49dc46a91cd9395e920dc8158650fc7262ad47
- Rejected receipt patch_base: b8a3fbb460953376cd6d301d2febc9e8e62a71ac
- refusal, base and base_verdict fields: absent from state.merge_exit and the prompt. The receipt's patch_base above is recorded separately rather than inventing a supplied base_verdict.

The rejected merge receipt is complete, setup 0, command `bun run framework:verify` exit 1. Its log was read through akrogon log: `implementation/check-verify-1796572551123-280678.log`. Cheap completed green in 66.4 s. Core completed red in 1051.6 s. The receipt names 37 test titles, 18 marked as timeouts, plus `(script) test:version-migration` and `(script) test:variant-parity`.

The script-level migration failure was origin-astro6's page.goto timeout while opening /about. The parity self-test expected the hidden-click negative fixture to fail only its designated scenario, but the loaded merge run also failed phone-open. The other failures span unchanged hook, deploy and browser tests. No executable, fixture, runner, package or lockfile is in this leaf's two-file documentation diff. No documented runtime behavior changed.

The command rebased the single reviewed documentation commit. I computed:

`git range-diff f956524bd72d45a98939780177030eda6d566a4e..fc4e7ed61475b49959ed71c506bcae0cee687130 b8a3fbb460953376cd6d301d2febc9e8e62a71ac..bf49dc46a91cd9395e920dc8158650fc7262ad47`

It reports `fc4e7ed614 = bf49dc46a9`. The patch is unchanged and there is no conflict repair to review. There are still no Test-Change trailers or test-file edits.

The base has completed merge receipt 46e4bc26-9307-4b04-9b2e-aed46888a838 on b8a3fbb460953376cd6d301d2febc9e8e62a71ac. It records an initial full run with two failing titles followed by a passing narrow rerun. I read its green log through akrogon log: `issues/open/lean-tests/test-trim/emdash-trim-area/implementation/check-verify-1796571410825-2952473.log`. This is contextual base evidence, not a new whole-suite run or a base_verdict supplied by this merge exit. This is the first rejected run at this leaf head, so the repeated-title rule does not apply.

### Narrow reruns on the rejected head

Setup ran first under the configured install flock:

`check repair-setup: 0 implementation/check-repair-setup-1796572691205-1455187.log`

Each named test was selected by an anchored, regex-escaped literal title, with Bun's describe separators normalized from ` > ` to spaces, exactly as the repository's existing rerun driver does. Each invocation names only files holding failures. Existing script isolation, parallelism and timeout flags were retained. No test or assertion was changed, and no whole verify suite was rerun. The hook subset used the existing run-with-checkout-guard wrapper. Test-level timeout declarations still applied.

| Evidence | Scope and flags | Result | Kept log under implementation/ |
|---|---|---|---|
| E1 | Seven failed fixture-weave-recorder-repair.test.ts titles, `bun test --isolate --parallel=8 --timeout=30000` | 7 pass, 0 fail | check-repair-fixture-weave-1796572816857-1474865.log |
| E2 | Twelve failed hook titles across receipt-one-write, test-run-isolation, check-review-edit-derivation, thin-composition-gates, ia-spine, batch-lane-reconcile, check-review-edit-selection and scratch-writer-isolation, `bun test --isolate --parallel=8 --timeout=30000` inside run-with-checkout-guard | 12 pass, 0 fail | check-repair-hooks-1796572851108-1500992.log |
| E3 | Five failed workers deploy-core.test.ts titles, `bun test --isolate --parallel=3 --timeout=30000` | 5 pass, 0 fail | check-repair-workers-1796572872181-1505876.log |
| E4 | Five failed audit titles across page-measure-lifecycle.test.ts, page-measure.test.ts and satellite-site-capture.test.ts, `bun test --isolate --parallel=4` | 5 pass, 0 fail | check-repair-audit-1796572882432-1505907.log |
| E5 | Two failed playback titles across playback-probe.test.ts and playback-launch-failure.test.ts, `bun test --isolate --timeout=150000` | 2 pass, 0 fail | check-repair-playback-1796572905893-1513484.log |
| E6 | Four failed site-capture-by-unit.test.ts titles, `bun test --isolate` | 4 pass, 0 fail | check-repair-coverage-1796572932906-1513518.log |
| E7 | Failed topic-ownership-plan.test.ts criterion 6 title, `bun test --isolate --parallel=4 --timeout=30000` | 1 pass, 0 fail | check-repair-topic-1796572917745-1521049.log |
| E8 | Failed chain-capture-font-gate.test.ts corrupt-font title, `bun test --isolate` | 1 pass, 0 fail | check-repair-font-1796572917663-1521081.log |
| E9 | `bun run test:variant-parity` | exit 0, including the expected hidden-click refusal | check-repair-parity-1796572828489-1455726.log |
| E10 | `bun run test:version-migration` | exit 0, origin-astro6 PASS and final `version-migration: ok` | check-repair-migration-1796572965586-1513569.log |

Every row printed its corresponding `check <label>: 0 <path>` line, and every kept log was read back with akrogon log. Comparing the rejected receipt's 37 literal test titles with the passing rerun titles gives 37 covered and none missing. The two script failures also passed their complete individual scripts. Expected negative-fixture diagnostics in parity and migration do not represent a red script result.

### Judgment and return

All rejected units pass their narrow reruns on the identical rejected head. I found no main-code defect trace that would explain a failure exclusive to the combined run and no plausible causal path from the leaf's documentation patch. These are inconsistent failures under the red-merge rule, not evidence for a product repair or an uncovered main red. No issue was filed for a base red because none was established by this pass.

The reruns use local fixtures and recorded or stubbed external stages. No paid launch or covered live operation occurred and no grant was widened. Every run completed with a check line. The ten temporary hc program terminals were removed after completion. No temporary helper was created. Final git status is clean and HEAD remains bf49dc46a91cd9395e920dc8158650fc7262ad47.

No branch file was edited or committed in this repair pass. The dated measurement proofs remain as previously reviewed. The unchanged-red-top exception applies, so no additional leaf akrogon verify run is required. The command owns the next full merge verification.
