# Review B — satellite-content-trim-area

Date: 2026-12-06
Phase: check.review
Base: b295fd21d1944cce2eeb8497f4a7904c4e890a52
Reviewed head: 183d192ea65a261911dd384ac45eb11229b2a6bc
Verdict: fix

## Scope and evidence

Read brief.md, design.md, plan.md, implementation/report.md, the installed check-issue references and standing design. Reviewed the initial diff against the authoritative leaf. There is no slot A review under implement: inline. No product file, runner configuration, package script, AREA.md or lesson file changed.

Plan gap decisions D1–D6 fit the brief and design. D6 permits sharing a plant across cases guarding the same defect, but does not excuse omitted risk-area cases (F3). No added test file or new proof machinery needs review.

Accepted current saved evidence, read through akrogon log:
- implementation/check-lane-post-restore-1796528641833-1149251.log: satellite-content 626 pass / 0 fail, cadence 23 pass / 0 fail, after the restorations and refresh.
- Required leaf receipt e16c728e-3d85-4ccd-b034-2940ca635ffc records the reviewed SHA and base, setup 0 and cheap exit 0. Read implementation/check-cheap-1796528696915-1157066.log. This is a leaf receipt, not a full merge run.
- Read the complete P1 withdrawal-drain and raw P2 dry-run plant logs. Both finish with the runner's own exit-1 verdict and the named catchers red. Accepted for the defects they exercise. They do not prove other ledger-safety deletions.
- Flag-C batch-sentinel-instruction.test.ts and direction-instructions.test.ts are unchanged.
- The upstream satellite-content-test-audit already fixed the R-file timeout cause. Its report A5 names chrome-gate fix 8502e707b8 and saved forced-cause red/fixed-green logs. Read both logs, including 18 pass / 0 fail under the corrected timeout. The base already contains that fix, and this diff preserves the surviving cases' 30-second timeouts. No additional cause fix is required here. phase-close is deleted in the first coherent commit.
- git diff --check is clean. No check was rerun because of missing product evidence. No live or paid operation was launched.

Review's report cross-check:
`check review-b-delete-records-v2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/satellite-content-trim-area/implementation/check-review-b-delete-records-v2-1796528895189-1200399.log`
Read back with akrogon log. It compares old/current literal test() titles and records 246 removed calls, including all 11 chrome-gate titles absent from the report. An earlier stdin-based Python invocation produced an empty log and supplies no evidence.

## Fixes

### F1 — Protected exact-repeat cases were deleted

Criterion: brief 2 requires every refusing and allowing P1–P11 case to stay. Brief 4 also protects the cases under the area clauses. Design P11 explicitly includes satellite exact leak and repeat checks. The named-checks source, issues/chart/lean-check-classes/forks/named-checks.md, Taken 3a, explicitly keeps repeated chrome labels and exact authored strings.

The diff deletes seven dedupe-chrome cases, including:
- findChromeCollisions flags a repeated short not_found.return_link
- findChromeCollisions flags cross-class repeats in both directions
- findChromeCollisions flags a repeated label normalized differently
- findChromeCollisions ignores repeated strings under four words
- findChromeCollisions never reports a site against itself
- findChromeCollisions reports every colliding field on a site
- findChromeCollisions reports each same-value field a peer also carries

It also deletes direct protection cases in verify-network, including:
- cross-site repeat: repeated marked disclaimer on a non-About page flags both sites
- non-About authored repeat: an unmarked sentence repeated on two article pages flags both
- cross-site repeat: a shared sentence containing different links still flags
- chrome gate: ten distinct label sets pass; one repeat flags the pair only

Real source: authored article bodies and chrome.json values pass through the production network verify and collision checks before publication. These tests exercise the explicit protection's refusing and allowing paths. Consequence today: the trim removes cases the contract forbids removing, including non-About repeats and cross-class/normalized chrome repeats. Calling these variants redundant or small details does not override the locked protection.

Restore the protected cases unchanged and inspect the rest of the deletion list for the same P11 protection, including its allowing cases. Update the report and trailers to reflect the retained scope. This is a contract breach, not a different preference about test size.

### F2 — Two real regression catchers were removed

Criterion: brief 4 and the design's keep rule require exact regression-catching cases to stay. Protection comes from leaf records pairing the named defect with its failing probe as well as verify-runs titles.

1. rebalance-dilutors.test.ts: F1: deployed-only over-cap carriers remain in not_covered.
   The closed dilutor-overlap/dilutor-rebalance review-B.md, F1 and check.repair, records the documented CLI invoked on deployed-only overlap returning not_covered: [] instead of its four carriers. It names the red-first test and identical red/green command, plus the red log check-repair-b-f1-red-1793305332497-1051322.log and green log check-repair-b-f1-green-1793305339113-1051996.log. The rebased reproduction commit c32abcce88be908119325651498457f9ee17a2ff is present in Git and adds this exact case.
   The report calls it a duplicate of criterion 1 deployed arm. That surviving case has never-deployed non-keepers and a nonempty target map. The original defect specifically appeared when the target map was empty. These inputs are materially different.
   Real source and consequence: the supported rebalance CLI on a deployed network with legacy over-cap URLs silently omits carriers needing the cadence route. Removing its actual reproduction violates the protected-catcher requirement today.

2. content-weaver-contract.test.ts: numberless fact bindings resolve and cover no sentence numbers (F1).
   Closed client-link-footprint/readable-outbound-links/review-B.md F1 records the numberless EPA-certified dossier fact throwing CLAIM_BINDING_UNKNOWN_FACT. Its implementation report Repair round 1 records the repaired reproduction passing. Git commit 0b2a8afc9c adds this exact case with that fix.
   Real source and consequence: writers following the documented credential-binding contract provide legitimate non-numeric facts. The old validator rejected those valid pages. The removed case reproduces that actual bug, including both profile and website forms. The report's description as merely a positive variant overlooks the regression evidence.

Restore both cases unchanged. Recheck the remaining deletions against the named defect/probe records, rather than treating missing historical log files as evidence that no other catcher exists.

### F3 — Deleted ledger/data-preservation cases lack plant records

Criterion: brief 2 requires a plant record for every deleted risk-area test, with a named surviving catcher red under the planted defect. D6 allows one record per defect shared across cases.

The report says only the five listed withdrawal-drain deletes and the cadence dry-run case touch a risk area. The deleted bodies contradict that statement. Examples outside that list:
- predeploy-dilutor-swap: refusals needing only a read run before the first ledger write. It asserts the ledger stays byte-identical across unbound URL, stale eligibility, missing fit row, missing/mismatched deployed baseline and non-live deployed citer refusals. Production predeploy-dilutor-swap.ts performs these checks before the permanent appendWithdrawal ledger mutation.
- predeploy-dilutor-swap: a pending idea holding a valid choice keeps its list and choice bytes; the blocked group takes the empty-candidate idea. It protects an already recorded model choice and the persisted candidate list while another withdrawal is processed.
- finalize-network: AC6.4 a valid null choice rejects NO_REPLACEMENT_CHOSEN; invalid choice untouched. It asserts page, dilutors and invalid-choice bytes remain unchanged while outcomes are updated.
- prepare-briefs: F1/F3 a terminal fit refusal removes the candidate and preserves the published assignments. It protects published assignment state on the failure path, not merely successful grouping.

Real source: normal withdrawal, finalize and prep commands on saved network artifacts, including legitimate retryable refusals and already recorded choices. Consequence today: these data-preservation deletions have neither the required planted-defect evidence nor a defensible record that they are outside the risk class. P1 disables withdrawal draining, and P2 writes recency during dry-run. Neither plant exercises premature permanent writes, rewriting a fixed choice, invalid-choice mutation or loss of published assignments.

Audit the deleted risk cases and either retain them or supply the required scratch plant and named surviving catcher for each distinct defect. Reuse an existing record only when it actually demonstrates the same defect. No new proof machinery is requested.

### F4 — The disposition report is incomplete and its final counts are wrong

Criteria: brief 1 requires each removed case's reason, and a redundancy reason must name its surviving case. Brief 7 requires final file/case counts. Brief 8 and the trailers cite this report as the source for the deletions.

The chrome-gate kept-trimmed heading has no case rows at all. The live cross-check finds all 11 deleted titles missing. Thus the trailer's claim that each case reason is recorded is false for that file.

Many other redundancy rows name only a mechanism or a file rather than a surviving case. For example, the removed carrier-reuse case in dilutor-opener-select points to fair-share cases in predeploy, while the removed predeploy carrier-reuse case points back to dilutor-opener-select. Name the actual surviving case and read it. The existing d3 disjoint-lists case may supply the coverage, but the report never records that choice. F2 gives a concrete case where the vague replacement claim is false.

The final diff changes 28 kept test files and deletes one. Of 38 owned files, that leaves 9 unchanged. The report still says 29 trimmed and 8 unchanged, despite restoring update-units to base. The literal-title comparison counts 246 net deleted test() calls, also matching the saved lane totals (867 + 28) - (626 + 23) = 246. The report instead claims 242 net deletions. Its earlier 621-test totals precede the restorations.

Consequence today: the mandatory deletion record cannot account for one file's entire cut and misstates the final yield. Correct the missing per-case decisions, give named survivors for redundancy claims and named keep reasons for retained files, and reconcile final counts and their citations after repairs. A mechanical heading-count sweep proves presence, not the missing decisions.

## Documentation and sweep

Opened docs/reference-index.md, .claude/skills/AREA.md, .claude/guides/testing.md, write-satellite-content/SKILL.md, the repeat-protection chart and the production opener/finalize/verify contracts affected by the removed cases. No documented product behavior changed. No AREA.md is in the diff, so no changed-area path listing is required.

The four removed id-bearing-manifests files have no surviving reader in the diff. The two lane commands retain all their directory roots and shared tests. No script line or proof runner was removed. The report records the other owned fixture folders and the shared-fixture deferral. No unrelated cleanup or implementation edit was made during review.

## Test-Change trailer audit

Listed below are all trailers in the reviewed base..HEAD range, including the two earlier trailers duplicated by the final citation commit.

All 33 changed paths are named, including the four deleted JSON fixtures. No added test file needs a new-file gap reason. The report says the 33-line batch was script-generated, consistent with D5. Presence does not establish correctness:
- The chrome-gate citations fail F4's source-completeness check.
- dedupe-chrome and verify-network cite deletions that breach the protection in F1.
- rebalance-dilutors and content-weaver-contract cite deletion of protected regressions in F2.
- The risk-area file citations need F3's missing evidence.
- The phase-close deletion and orphan-fixture citations otherwise fit the allowed test-only scope. Remaining citations refer to the cut rule and their recorded case decisions, subject to F4's named-survivor corrections.

No operator action is required. No reusable Nit is held. Product and branch files remain unchanged.

```text
Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts TRIM — satellite-content-trim-area: 39 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case reason in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/batch-admission.test.ts TRIM — satellite-content-trim-area: 1 case removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case reason in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/category-total-credit.test.ts TRIM — satellite-content-trim-area: 1 case removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case reason in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/chrome-gate.test.ts TRIM — satellite-content-trim-area: 11 case removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case reason in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/chrome-label-context.test.ts TRIM — satellite-content-trim-area: 2 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case reason in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/contact-no-reply.test.ts TRIM — satellite-content-trim-area: 1 case removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case reason in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/content-batch-negative.test.ts TRIM — satellite-content-trim-area: 1 case removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case reason in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/content-batch-schemas.test.ts TRIM — satellite-content-trim-area: 10 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case reason in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts TRIM — satellite-content-trim-area: 31 case removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case reason in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/dedupe-chrome.test.ts TRIM — satellite-content-trim-area: 7 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case reason in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/dilutor-opener-select.test.ts TRIM — satellite-content-trim-area: 2 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case reason in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/direction-gate.test.ts TRIM — satellite-content-trim-area: 4 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case reason in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/display-copy-rule-context.test.ts TRIM — satellite-content-trim-area: 2 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case reason in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/expected-work.test.ts TRIM — satellite-content-trim-area: 1 case removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case reason in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/finalize-network.test.ts TRIM — satellite-content-trim-area: 5 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case reason in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/finding-records.test.ts TRIM — satellite-content-trim-area: 3 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case reason in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/fixtures/id-bearing-manifests/weave-manifest.site-1.json TRIM — satellite-content-trim-area: orphaned fixture deleted; its only readers were the two content-batch-schemas fixture cases removed under the keep rule (implementation/report.md)
Test-Change: .claude/skills/write-satellite-content/test/fixtures/id-bearing-manifests/weave-manifest.site-2.json TRIM — satellite-content-trim-area: orphaned fixture deleted; its only readers were the two content-batch-schemas fixture cases removed under the keep rule (implementation/report.md)
Test-Change: .claude/skills/write-satellite-content/test/fixtures/id-bearing-manifests/weave-manifest.site-3.json TRIM — satellite-content-trim-area: orphaned fixture deleted; its only readers were the two content-batch-schemas fixture cases removed under the keep rule (implementation/report.md)
Test-Change: .claude/skills/write-satellite-content/test/fixtures/id-bearing-manifests/weave-manifest.site-4.json TRIM — satellite-content-trim-area: orphaned fixture deleted; its only readers were the two content-batch-schemas fixture cases removed under the keep rule (implementation/report.md)
Test-Change: .claude/skills/write-satellite-content/test/home-display.test.ts TRIM — satellite-content-trim-area: 6 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case reason in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/phase-close.test.ts TRIM — satellite-content-trim-area: whole file deleted, no keep reason — phase-close machinery is hooks behavior covered by close-attempt-records/phase-advance-replays (implementation/report.md)
Test-Change: .claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts TRIM — satellite-content-trim-area: 13 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case); the two attest ledger-validation cases were restored as keep-rule schema/data-loss cases, each case reason in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts TRIM — satellite-content-trim-area: 1 case removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case reason in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts TRIM — satellite-content-trim-area: 29 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case reason in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/ranking-label-contract.test.ts TRIM — satellite-content-trim-area: 3 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case reason in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts TRIM — satellite-content-trim-area: 3 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case reason in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts TRIM — satellite-content-trim-area: 7 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case reason in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/recorded-fit-pages.test.ts TRIM — satellite-content-trim-area: 1 case removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case reason in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/review-page-contracts.test.ts TRIM — satellite-content-trim-area: 1 case removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case reason in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts TRIM — satellite-content-trim-area: 45 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case reason in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/writer-contract-context.test.ts TRIM — satellite-content-trim-area: 7 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case reason in implementation/report.md
Test-Change: .claude/skills/write-satellite-publish-cadence/test/proposal-boundary.test.ts TRIM — satellite-content-trim-area: 5 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case reason in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/chrome-gate.test.ts verdict kept-trimmed — satellite-content-trim-area: 11 cases removed under the 2026-12-05 keep rule, no risk-area or regression-catching case among them
Test-Change: .claude/skills/write-satellite-content/test/phase-close.test.ts verdict deleted — satellite-content-trim-area: workflow machinery redundant with hooks/close-attempt-records.test.ts
```

## Phase result

`akrogon phase satellite-content-trim-area check.repair --slot B --verdict fix` returned `moved check.repair`.

## check.repair — 2026-12-06 — routing before edits

Input head: 183d192ea65a261911dd384ac45eb11229b2a6bc, unchanged since review.

The leaf's product is the writer's recorded keep/delete decisions, with tests implementing those decisions. Under check-issue's recorded-model-choice exception, B does not replace those decisions with its own or mechanically turn the review's judgment into a new expected choice. The correction/missing-case exception applies to mechanical product proof, not to the choice itself.

B will correct only F4's independently verifiable arithmetic in implementation/report.md. Its missing decisions and named-survivor judgments remain with A. No branch code change is needed for that correction.

### Handed to A

- F1: recorded deletion choices conflict with the P11 protections. Redo those choices using the protection evidence and restore the affected cases unchanged. Exception: recorded model choice.
- F2: recorded deletion choices omitted actual regression evidence. Redo those choices using the two named defect/probe histories and inspect the other deletions for the same omission. Exception: recorded model choice.
- F3: redo the recorded risk classification before selecting retain or delete-with-plant. The existing assertion that only two clusters touch risk ignores the four named data-preservation paths. This is not yet a settled deletion with only a mechanical capture missing. After the writer settles the revised scope, retain those cases or produce the required plants with the existing helpers. Exception: recorded model choice.
- F4 (decision portion): supply the 11 missing chrome-gate decisions and identify actual surviving cases for redundancy claims and keep reasons for retained files. Reconcile report and trailers after F1–F3. Exception: recorded model choice. B handles the current-head arithmetic below.

No operator-only item, widened live action, missing proof machinery or new scope is involved. No test or product file will be edited in this pass.

### F4 arithmetic correction completed

Source: brief criterion 7 and the unchanged base/head comparison, independently of any keep/delete judgment.

Corrected implementation/report.md:
- Net removed literal test() calls: 242 -> 246. The previous total subtracted restorations from counts that already included them. The updated per-file list includes contact-no-reply and counts prepare-briefs-live-plan once.
- File states: 8 unchanged / 29 trimmed -> 9 unchanged / 28 trimmed, with 1 deleted and 38 total.
- Current satellite lane total: 621 -> 626 after the five implementation restorations. The pre-restoration 621 run remains recorded as historical evidence.

Before/after commands both inspect the same unchanged base and head and print the report beside independently computed counts:
`check repair-b-f4-before: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/satellite-content-trim-area/implementation/check-repair-b-f4-before-1796529150120-1238906.log`
`check repair-b-f4-after: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/satellite-content-trim-area/implementation/check-repair-b-f4-after-1796529171555-1242213.log`

Read both complete logs back with akrogon log. The after record agrees with 246 removed calls and states 1 deleted / 9 kept / 28 kept-trimmed. This corrects arithmetic only and does not close F4's missing decisions.

No commit was created: only the authoritative lifecycle pass artifacts outside the code worktree changed. No branch file, test input or proof command changed. HEAD is still 183d192ea65a261911dd384ac45eb11229b2a6bc and git status is clean. Earlier product proof remains current. No dependency-using proof, paid call or live operation ran. Per check.repair, the check.fix handoff requires no new verify run.

F1–F3 and the decision portion of F4 remain open under Handed to A above. Request check.fix for A to revise the recorded decisions and their resulting edits.

Repair phase result: `akrogon phase satellite-content-trim-area check.fix --slot B` returned `moved check.fix`.

## check.review recheck — 2026-12-06

Previous reviewed base: b295fd21d1944cce2eeb8497f4a7904c4e890a52
Previous reviewed head: 183d192ea65a261911dd384ac45eb11229b2a6bc
Current base: b295fd21d1944cce2eeb8497f4a7904c4e890a52
Reviewed repair head: 59c5a7692dab6f36db7f900133a0310fea30bc61
Verdict: fix

Reviewed only the repair commits d015f88d69, 93c90fbcc3, df122d4209 and 59c5a7692d, plus their revised lifecycle record. No refresh or rebase is recorded, and the base is unchanged, so no refresh range-diff is required. The repair touches eight existing test files and restores cases. It adds no product behavior, test file, runner or dependency.

### Earlier findings

- F1 closed: dedupe-chrome is restored byte-for-byte to base. The six returned verify-network cases cover the named non-About/link-normalized repeat checks, the ten-site chrome comparison, short authored repeats and the factual-passage allowing path. The legacy identical-intents allowing case is also restored in direction-gate. Assertions and inputs preserve the original protection behavior.
- F2 closed: both named historical regression probes are restored with their original assertions and data. CARRIER_ENTRY_2 was restored for the rebalance probe before the final green lane. Moving the numberless-binding case inside the excerpt describe changes its display prefix but not its tested contract or fixtures.
- F3's four specifically named data-preservation cases are restored. The revised record introduces one incorrect plant assignment, so F3 remains open as detailed below.
- F4's missing decisions/references and current counts are repaired: all 226 removed literal test() titles appear in the report, all 199 direct named-survivor references resolve in current source, and the final states are 27 trimmed / 10 unchanged / 1 deleted. The report now records all eleven chrome-gate decisions. This reference check establishes existence only. I read the revised decisions as model choices, not as conclusions established by matching strings. The concrete plant contradiction below is the remaining defect.

### F3 remains Fix — the new stale-eligibility plant assignment does not exercise that case's defect

Location: implementation/report.md, predeploy-dilutor-swap disposition row for `a stale pending idea whose sources no longer fit rewrites to the empty list on rerun`.

The repair newly assigns that deletion to plant P1, stating that rewriting to empty is an input shape of withdrawal draining. This is a new factual claim in the repair record, not a new unrelated review concern.

The original case first withdraws OLD_URL and obtains candidate lists containing NEW_A / NEW_B. It then changes page bodies and refreshes eligibility so those remaining candidates are already linked. The required empty-list rewrite comes from collectPendingSwapIdeas and candidate re-selection, passed as rewrites to recordSwapIdeas. Neither NEW_A nor NEW_B is withdrawn. drainPendingIdeaUrls therefore has nothing to subtract even when working correctly: its lost array is empty on this input.

Real source: the documented predeploy swap rerun after citations/fit refresh in .claude/workspaces/seo/satellite-network/runbook.md, with saved pending ideas whose sources changed. Consequence: the report credits an unrelated subtraction plant as proof of preserving the correct pending state after eligibility changes. A broken stale-candidate rewrite can leave unusable saved candidates while the cited plant's surviving catchers still say nothing about that distinct defect.

Concrete check in a fresh scratch copy under the command's TMPDIR:
1. Replayed the exact deleted case from base against the current product: 1 pass / 0 fail, 9 expects.
2. Applied P1's stated defect, making drainPendingIdeaUrls return `{ site, drained: [] }` without changing the input: the exact same case still passes, 9 expects.
3. Removed the scratch copy and diagnostic changes with TemporaryDirectory cleanup. The branch is unchanged.

`check recheck-b-stale-p1-fit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/satellite-content-trim-area/implementation/check-recheck-b-stale-p1-fit-1796532023304-2333094.log`

Read the complete log back. Both runs execute exactly the named case. Their filter is diagnostic scope only and changes no planned test or runner. This does not claim a current product failure. It disproves the report's claimed causal fit for P1.

Brief criterion 2 requires a relevant plant record for this risk-area deletion. Plan D6 allows grouping only cases guarding the same defect. Repair by retaining this case or by recording a plant of the actual stale-eligibility rewrite defect with a named surviving catcher red. Correct the disposition and affected final counts/trailer citations accordingly. No new machinery, outside action or operator input is needed.

This is the only remaining blocking finding. A different opinion about the general size of a kept test or the writer's other redundant-case choices is not used to reopen repair.

### Verification

Read current saved evidence through akrogon log:
- implementation/check-lane-checkfix2-1796531707064-2250504.log: satellite-content 646 pass / 0 fail and cadence 23 pass / 0 fail. This run follows df122d4209, the last test/helper change. git diff df122d4209 HEAD is empty, so the subsequent trailer-only commit does not stale the run.
- Leaf receipt ee4f2e2f-1247-4cc3-accb-8ba3ff5bbbbb: exact reviewed SHA, setup 0, cheap exit 0, completed. Read implementation/check-cheap-1796531817635-2285310.log. It is not a full merge receipt.
- `check recheck-b-records: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/satellite-content-trim-area/implementation/check-recheck-b-records-1796532060223-2346250.log` records the report/title/reference observations, counts, current receipt and unchanged post-helper tree. Read back in full.
- Dependency setup before the scratch diagnostic: `check recheck-b-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/satellite-content-trim-area/implementation/check-recheck-b-setup-1796531997993-2328155.log`. Locked install under the configured install flock made no dependency change. Read back in full.

No paid or live operation ran. No full check suite was rerun because current saved greens cover the repaired tests. No proof-command correction, bypass or disabled planned case was introduced. No branch edit or commit was made during review, and git status is clean.

Reopened docs/reference-index.md, the network runbook and the content verify procedure. No documented product behavior changed. No AREA.md or lesson file is in the repair diff. No operator action or reusable Nit is held.

### Repair Test-Change audit

The final trailer-only commit 59c5a7692d supplies citations for all 32 currently changed paths against the base (28 test paths including the deleted file, plus four fixtures). Earlier trailers remain recorded in the initial review above. No added test file requires a new-file reason.

The restoration commits cite F1/P11, F2's named historical bug records and F3's artifact-preservation source. The final trailer set accurately records the revised scope and regression/protection restorations, except that predeploy's report citation still includes the unsupported P1 assignment in F3. The other existing sources retain the earlier review's disposition as corrected above.

All trailers added during the repair follow.

```text
Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts TRIM — satellite-content-trim-area: 39 cases removed under the 2026-12-05 keep rule, each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/batch-admission.test.ts TRIM — satellite-content-trim-area: 1 case removed under the 2026-12-05 keep rule, each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/category-total-credit.test.ts TRIM — satellite-content-trim-area: 1 case removed under the 2026-12-05 keep rule, each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/chrome-gate.test.ts TRIM — satellite-content-trim-area: 11 cases removed under the 2026-12-05 keep rule, each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/chrome-label-context.test.ts TRIM — satellite-content-trim-area: 2 cases removed under the 2026-12-05 keep rule, each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/contact-no-reply.test.ts TRIM — satellite-content-trim-area: 1 case removed under the 2026-12-05 keep rule, each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/content-batch-negative.test.ts TRIM — satellite-content-trim-area: 1 case removed under the 2026-12-05 keep rule, each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/content-batch-schemas.test.ts TRIM — satellite-content-trim-area: 10 cases removed under the 2026-12-05 keep rule, each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts TRIM — satellite-content-trim-area: 30 cases removed under the 2026-12-05 keep rule, each case verdict with its named surviving case or plant record in implementation/report.md; the numberless fact-binding regression probe was restored (readable-outbound-links review-B F1)
Test-Change: .claude/skills/write-satellite-content/test/dilutor-opener-select.test.ts TRIM — satellite-content-trim-area: 2 cases removed under the 2026-12-05 keep rule, each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/direction-gate.test.ts TRIM — satellite-content-trim-area: 3 cases removed under the 2026-12-05 keep rule, each case verdict with its named surviving case or plant record in implementation/report.md; the legacy identical-intents allowing case was restored as a P11 protection case
Test-Change: .claude/skills/write-satellite-content/test/display-copy-rule-context.test.ts TRIM — satellite-content-trim-area: 2 cases removed under the 2026-12-05 keep rule, each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/expected-work.test.ts TRIM — satellite-content-trim-area: 1 case removed under the 2026-12-05 keep rule, each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/finalize-network.test.ts TRIM — satellite-content-trim-area: 4 cases removed under the 2026-12-05 keep rule, each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/finding-records.test.ts TRIM — satellite-content-trim-area: 3 cases removed under the 2026-12-05 keep rule, each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/home-display.test.ts TRIM — satellite-content-trim-area: 6 cases removed under the 2026-12-05 keep rule, each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts TRIM — satellite-content-trim-area: 11 cases removed under the 2026-12-05 keep rule, each case verdict with its named surviving case or plant record in implementation/report.md; the two attest ledger-validation cases and the two data-preservation cases were restored as keep-rule data-loss cases
Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts TRIM — satellite-content-trim-area: 1 case removed under the 2026-12-05 keep rule, each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts TRIM — satellite-content-trim-area: 28 cases removed under the 2026-12-05 keep rule, each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/skills/write-satellite-publish-cadence/test/proposal-boundary.test.ts TRIM — satellite-content-trim-area: 5 cases removed under the 2026-12-05 keep rule, each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/ranking-label-contract.test.ts TRIM — satellite-content-trim-area: 3 cases removed under the 2026-12-05 keep rule, each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts TRIM — satellite-content-trim-area: 3 cases removed under the 2026-12-05 keep rule, each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts TRIM — satellite-content-trim-area: 6 cases removed under the 2026-12-05 keep rule, each case verdict with its named surviving case or plant record in implementation/report.md; the F1 deployed-only not_covered regression probe was restored (dilutor-rebalance review-B F1)
Test-Change: .claude/skills/write-satellite-content/test/recorded-fit-pages.test.ts TRIM — satellite-content-trim-area: 1 case removed under the 2026-12-05 keep rule, each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/review-page-contracts.test.ts TRIM — satellite-content-trim-area: 1 case removed under the 2026-12-05 keep rule, each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts TRIM — satellite-content-trim-area: 39 cases removed under the 2026-12-05 keep rule, each case verdict with its named surviving case or plant record in implementation/report.md; the six repeat/copy protection cases were restored as P11/named-checks-3a refusing and allowing cases
Test-Change: .claude/skills/write-satellite-content/test/writer-contract-context.test.ts TRIM — satellite-content-trim-area: 7 cases removed under the 2026-12-05 keep rule, each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/skills/write-satellite-content/test/phase-close.test.ts TRIM — satellite-content-trim-area: whole file deleted, no keep reason — phase-close machinery is hooks behavior covered by close-attempt-records/phase-advance-replays (implementation/report.md)
Test-Change: .claude/skills/write-satellite-content/test/fixtures/id-bearing-manifests/weave-manifest.site-1.json TRIM — satellite-content-trim-area: orphaned fixture deleted; its only readers were the two content-batch-schemas fixture cases removed under the keep rule (implementation/report.md)
Test-Change: .claude/skills/write-satellite-content/test/fixtures/id-bearing-manifests/weave-manifest.site-2.json TRIM — satellite-content-trim-area: orphaned fixture deleted; its only readers were the two content-batch-schemas fixture cases removed under the keep rule (implementation/report.md)
Test-Change: .claude/skills/write-satellite-content/test/fixtures/id-bearing-manifests/weave-manifest.site-3.json TRIM — satellite-content-trim-area: orphaned fixture deleted; its only readers were the two content-batch-schemas fixture cases removed under the keep rule (implementation/report.md)
Test-Change: .claude/skills/write-satellite-content/test/fixtures/id-bearing-manifests/weave-manifest.site-4.json TRIM — satellite-content-trim-area: orphaned fixture deleted; its only readers were the two content-batch-schemas fixture cases removed under the keep rule (implementation/report.md)
```

Recheck phase result: `akrogon phase satellite-content-trim-area check.repair --slot B --verdict fix` returned `moved check.repair`.

## check.repair — 2026-12-06 — F3 plant repair, routing before edits

Input head: 59c5a7692dab6f36db7f900133a0310fea30bc61. F1, F2 and F4 are closed. Only the latest F3 proof-fit finding remains.

Route: B owns this repair under the missing-case/capture/recording exception. A has already settled the deletion and risk classification. The product and all branch tests remain unchanged. The missing mechanical evidence is a relevant plant for brief criterion 2 using the existing Bun runner, predeploy fixture helpers and a surviving unchanged catcher. No recorded keep/delete choice is replaced.

Plan: in a fresh TMPDIR scratch copy, replay the original deleted stale-eligibility case and the surviving `a second same-site withdrawal moves the pending idea to its remaining candidate` case, show both green, suppress setIdeaCandidates' pending-list rewrite, show both red, restore the original product and show both green. Correct the report to cite this distinct plant instead of P1.

The earlier repair missed the root distinction: a list becoming empty after eligibility refresh is re-selection plus a persisted candidate rewrite, not necessarily withdrawal subtraction. Search for the same false attribution will cover every P1 reference in the report. There is no operator action, new machinery, outside action or branch edit in this route.

### F3 repaired — P3 pending-candidate rewrite

Source: brief criterion 2, plan C2/D6 and the latest recheck's concrete causal-fit finding. The existing tool is Bun's test runner with predeploy-dilutor-swap's fixture helpers. Added evidence only, no new test file or permanent case.

Before: the stale-eligibility deletion cited P1's drainPendingIdeaUrls subtraction defect, but the kept recheck log showed that deleted case stayed green under P1.

After: implementation/report.md cites P3, which changes exactly the final return of setIdeaCandidates in the scratch product:
`return updateIdea(ledger, cycleId, siteId, ideaId, (held) => ({ ...held, idea: { ...held.idea, candidate_urls: urls } }));`
becomes `return ledger;`. Its earlier same-list/no-op guard is left intact. This is the actual persisted pending-list rewrite shared by the deleted stale-eligibility scenario and the surviving second-withdrawal catcher.

Fresh scratch copy: tracked .claude files from reviewed head 59c5a7692d, with environment files excluded, existing installed dependencies, and original test source replayed from base b295fd21. The deleted case and the surviving catcher retain their original assertions and unchanged fixture helpers. The catcher still exists unchanged in the branch.

The identical command and two case selections run for control, planted product and restored product:
`bun test --isolate ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts -t 'a stale pending idea whose sources no longer fit rewrites to the empty list on rerun|a second same-site withdrawal moves the pending idea to its remaining candidate'`

Results:
- Control: 2 pass / 0 fail, runner exit 0.
- P3 plant: 0 pass / 2 fail, runner exit 1. The deleted case retains NEW_A instead of []; the surviving catcher retains NEW_A alongside NEW_B/NEW_C instead of rewriting to NEW_B/NEW_C.
- Restored product: 2 pass / 0 fail, runner exit 0, same two cases and 17 successful expects as the control.

`check repair-b-p3-pending-rewrite: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/satellite-content-trim-area/implementation/check-repair-b-p3-pending-rewrite-1796532263525-2381958.log`

The recording command succeeds because it verifies the expected 0/1/0 runner exits. The log preserves the full deliberate red and both named failures, not a success-shaped product result. These deliberately planted reds are not a base red and need no retry or intake issue.

Setup before the proof:
`check repair-b-p3-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/satellite-content-trim-area/implementation/check-repair-b-p3-setup-1796532236491-2380679.log`
The configured locked install ran under the install flock with no changes. Read both logs completely with akrogon log.

Root repair: searched every P1 and stale-eligibility reference in the report. The only stale-eligibility/P1 assignment was the disposition row. Replaced it with P3, added a distinct plant table row and D6 coverage entry, and changed the plant inventory from two to three defect clusters. The prior five P1 withdrawal-drain cases and P2 dry-run case retain their separate accepted records. This removes the incorrect shared-defect claim rather than adding an exception to it.

The scratch copy and diagnostic changes were removed by TemporaryDirectory cleanup after the restored green run. Nothing from this plant remains in the code worktree.

### Final check.repair disposition

F3 is closed. F1, F2 and F4 remain closed. No Handed to A item, operator action or reusable Nit remains.

No branch file, test, helper, fixture, dependency or proof input changed. HEAD is still 59c5a7692dab6f36db7f900133a0310fea30bc61 and git status is clean. Only authoritative lifecycle artifacts changed, so no repair commit or new Test-Change trailer is needed. The existing predeploy trailer continues to cite the corrected report with unchanged deletion count. Counts remain 226 deleted cases, 27 trimmed / 10 unchanged / 1 deleted file.

The existing full area lane proof remains current: implementation/check-lane-checkfix2-1796531707064-2250504.log records 646 satellite-content and 23 cadence passes. No changed input triggers another lane run.

Ran the required `akrogon verify` on this committed head via terminal t5h4. It exited 0 and returned:
`reuse receipt ee4f2e2f-1247-4cc3-accb-8ba3ff5bbbbb tree=aea7c6447e5e12d39a8a1e50b6d350931fa94d24`.
This reuses the completed exact-tree leaf receipt, setup 0 and cheap exit 0. Read its implementation/check-cheap-1796531817635-2285310.log again. No fresh suite execution or merge check is claimed. The completed verification terminal was removed after reading its result.

No paid or outside operation ran. Request merge.

Final repair phase result: `akrogon phase satellite-content-trim-area merge --slot B` exited 0 and returned `moved merge`.
