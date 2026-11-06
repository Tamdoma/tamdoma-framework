# Review B — 2026-11-05

Verdict: **fix**.

Base: `2a503ab6f4dc098668545f5d97d8ac791a1dfbdd`.
Reviewed head: `1651ea3d002e6ba6952f4161801b1fe8b243b066`.
Initial blind review of the entire two-file diff. No peer review read, code edited or commits created.

## Fixes

### F1 — Apply the exclusion only on topn_list pages

Location: `.claude/skills/write-satellite-content/scripts/verify-network.ts:1550`.

`collectPageCopy` calls `rankedDataRows(body, geography)` for every manifest entry, without checking `entry.kind`. Consequently an article's ordinary numbered provider list is treated as the ranked list and disappears from cross-site repeat checking.

Source and trace: the real article writer accepts Markdown body (`subroutines/targeted/page-kind-article.md`), and the manifest passes article entries through `collectAffectedCopy` and `collectPeerCopy` into this collector. Using the existing two-site fixture and real verifier, both sites carry a top-N page and an article with `Local providers to contact.\n\n1. Rival Air (Tucson)`. The head still flags the repeated article introduction but drops `Rival Air (Tucson)` entirely. The base collector flags it. This is the outcome covered by brief criterion 3 (other lists stay checked), not an unrelated edge case.

The locked design's decision 2a explicitly limits this to a `topn_list` page. Plan D4 incorrectly overrides that restriction with “page kind is not the gate.” Restore the design's page-kind boundary for both affected and peer collection. Do not widen the design to match D4.

Evidence, with the temporary test case printed in the log:

`check review-b-page-kind-proof: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/dossier-row-repeat/ranked-row-data/implementation/check-review-b-page-kind-proof-1793892283147-3985913.log`

The assertion expecting the provider-row repeat receives `false`. The base control passes in the combined proof below. Temporary copies retain the real fixture helpers and verifier, resolve imports and schema paths to the checkout, and are deleted after each run.

### F2 — Prove existing-verdict compatibility against pre-change evidence

Location: `.claude/skills/write-satellite-content/test/verify-network.test.ts:6623–6635` and the report's criterion 6 claim.

Brief criterion 6 requires an existing network's stored verdict, evidence, exempt sentences and client mentions to survive the change. The test instead collects evidence with the new implementation, creates a verdict bound to that new hash, and reruns the same implementation. It never supplies pre-change evidence or its verdict, asserts no client mentions, and supplies no exempt dossier row. `runVerify` also refreshes missing/stale verdicts automatically during its first call.

The missing test has a demonstrated consequence: a temporary copy of the product deliberately removes dossier rows from `client_mentions` before serialization. This changes the evidence/hash for the fixture's `Client Co (Tucson)` row and violates criterion 6, yet **all five planned ranked-row tests still pass**. The existing general evidence test only asserts client mentions for prose on an about page, so it does not catch this failure either.

Add the missing criterion-6 case using the existing `makeRepo`, `writeEvidence`, `copyEvidencePath`, `writeVerdict` and `runVerifyOnce` helpers in `verify-network.test.ts`. Preserve a baseline from the pre-change collector, including a client data row and a genuinely exempt data row. Assert unchanged serialized evidence/hash, client mentions and exempt sentences, then verify the previously bound verdict through `runVerifyOnce` without rebinding it. Show that a deliberate change to the serialized data-row evidence makes the case fail. This needs a case on existing tools, not new proof machinery.

Evidence:

`check review-b-base-and-dc6-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/dossier-row-repeat/ranked-row-data/implementation/check-review-b-base-and-dc6-proof-1793892329400-3986984.log`

This log contains the passing base control for F1 and the five passing tests under the deliberate criterion-6 break. It is evidence that the present test misses the requirement, not evidence that the unmodified product fails criterion 6.

## Verification and scope audit

- The planned command is unchanged: `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "ranked row data"`. The current-head implementation log has 5 pass, 0 fail, 25 assertions. No subsequent test/helper change exists, and the diff changes no runner configuration or planned test selection. No proof-command correction was recorded or needed.
- Read back the implementation's green configured check log. It names the reviewed base/head and completes `framework:verify:cheap`, including typechecks. No code changed during this review, so the existing required-check result was reused. The focused F1 proof is red because of this leaf's unconditional exclusion, not a base-red check.
- The collection walks emit the same sentence text before filtering. The three dossier forms use the provider's own city. Occurrence filtering preserves prose outside the mapped item, and both peer and affected collection receive a geography. Those inspected paths expose no additional blocking defect.
- Opened `docs/reference-index.md`, the skill entry point, the shared copy rule, verify procedure and relevant page-kind contracts. The authored-copy rule remains applicable and copy-evidence fields remain documented. No documentation edit is required beyond correcting the plan's conflict identified in F1. No `AREA.md` or lesson file changed in this diff.
- No covered external or paid operation exists in this plan. The leaf's check logs and timing entries show local fixture, install and check runs. No grant use, created external resources, or cleanup obligation exists.
- Two exploratory commands are not product evidence: `review-b-page-kind` received no Python source through stdin and ran no case; `review-b-base-and-dc6` failed on the temporary module's schema path before any test ran. The subsequent named proof commands corrected those harness invocations. Both have completed capture/log records, and their temporary directories were cleaned. Neither is a base-red result.
- Final worktree status is clean and HEAD is unchanged. `git diff --check` passes. No full-suite rerun or external operation was needed.

Implementation evidence read with `akrogon log`:

`check ranked-row-data-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/dossier-row-repeat/ranked-row-data/implementation/check-ranked-row-data-tests-1793892038317-3968719.log`

`check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/dossier-row-repeat/ranked-row-data/implementation/check-cheap-1793892058194-3968987.log`

Final audit:

`check review-b-final-audit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/dossier-row-repeat/ranked-row-data/implementation/check-review-b-final-audit-1793892381498-3988165.log`

## Test-Change trailers in target..HEAD

Target is the recorded base above. The path rule in the installed `src/test-files.ts` matches `.claude/skills/write-satellite-content/test/verify-network.test.ts` through both its `test` segment and `.test.ts` basename.

`1651ea3d002e6ba6952f4161801b1fe8b243b066`:

> Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts data-row tests assert only dossier rows produce no findings while verbatim prose (Methodology, shared tails) still flags; dossier writing moved out of the two-site helper so custom geographies stick; evidence entries renamed with the dotted provider

Accepted against brief criterion 3 and the actual shared Methodology/quiet-notes fixture content, which remains authored copy. Moving dossier initialization preserves each scenario's explicitly supplied geography. The corrected evidence traversal matches the real `sites[].pages[]` serialization. These corrections do not remove a prior regression test. F2 separately covers the remaining missing criterion-6 proof.

`d2a5cd5c73f9052d6161612d68ffb667f96ac892` has no trailer and adds the planned cases during planning. `aa158cfa686565da46e38a64e68506063778dc46` has no trailer and changes product code only. No other trailer exists in this range.

## Nits and operator actions

None.

## check.repair B — 2026-11-05

Started from reviewed head `1651ea3d002e6ba6952f4161801b1fe8b243b066`; repaired head `a404edf063a787dca734735ff0cfe72151b4ace2`. Read both initial reviews. A has no Fixes. Its N1–N3 remain deferred and received no work. No operator action or covered live operation exists.

### F1 repaired

Added one reproduction at the existing verifier boundary: both sites have the ordinary article provider list from F1, one site is affected and the other a read-only deployed peer. The test checks the affected article's own repair entry, so a repeat on its top-N page cannot satisfy the assertion.

The reproduction failed on the reviewed product before the fix, then was committed as `003e56130811c1699214da05842e288fe017af4b`. Its `Test-Change:` trailer cites F1's article-content source and criteria 3/5 and records that existing expectations are unchanged. This is B's only added test.

`check repair-b-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/dossier-row-repeat/ranked-row-data/implementation/check-repair-b-f1-red-1793892544063-3995878.log`

The verifier runs successfully, but the expected article repeat is absent (`Expected: true`, `Received: false`).

Commit `a404edf063a787dca734735ff0cfe72151b4ace2` adds the single `entry.kind === 'topn_list'` condition at the shared collector. Searching every `rankedDataRows` and `collectPageCopy` call found one exclusion call and the affected/peer callers feeding that collector. The condition fixes both callers without duplicating policy. No brief or design changed. Before repairing, appended the one dated implementation note required by the skill to record design 2a's page-kind boundary missing from plan D4.

`check repair-b-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/dossier-row-repeat/ranked-row-data/implementation/check-repair-b-f1-green-1793892555256-3996312.log`

The same reproduction command passes after the fix:

`bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t 'provider rows in article lists still repeat against read-only peers'`

Reran the exact planned proof command on the committed repaired head, after the latest product and test edits:

`bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t 'ranked row data'`

`check repair-b-planned-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/dossier-row-repeat/ranked-row-data/implementation/check-repair-b-planned-proof-1793892567383-3996743.log`

Result: 6 pass, 0 fail, 27 assertions. This includes all five unchanged tests planned by A, providing passing planned proof B did not write. All criterion proofs use this command, so every affected proof was rerun. F2's existing-proof limitation still applies despite the green result. Read back the red, green and planned-proof logs with `akrogon log`. Final repair diff is one product-line change and the 17-line reproduction. Worktree is clean and no temporary helper remains. No configured-check or merge-check run was performed because this pass hands off to `check.fix`.

The first handoff was refused because the frozen-path guard also requires a `Test-Change:` citation for the product file. Amended only the fix commit's message to add that citation, changing its ID from `06d0a67e6c814b77fa828ebb992e39527a14ae83` to the repaired head above. Reran the exact planned command on that final committed head: 6 pass, 0 fail, 27 assertions. Read back its log:

`check repair-b-committed-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/dossier-row-repeat/ranked-row-data/implementation/check-repair-b-committed-proof-1793892630586-4000180.log`

### Handed to A

- F2: criterion 6 lacks a compatibility case on the existing `verify-network.test.ts` Bun runner and `makeRepo`, `writeEvidence`, `copyEvidencePath`, `writeVerdict`, `runVerifyOnce` helpers. Add pre-change evidence with a client data row and an exempt data row, preserve its hash and stored verdict, assert unchanged serialized evidence/client mentions/exempt sentences, and run the new verifier without rebinding the verdict. Show a deliberate evidence mutation turns the case red. Exception: a criterion proof missing only a case on existing tools belongs to `check.fix` A. No new proof machinery, command correction, live grant or locked-design change is needed.

Disposition: F1 repaired; F2 remains blocking and is handed to A. Request `check.fix`.

## check.review re-check B — 2026-11-05

Verdict: **ready**.

Recorded base: `2a503ab6f4dc098668545f5d97d8ac791a1dfbdd`. Prior reviewed head: `1651ea3d002e6ba6952f4161801b1fe8b243b066`. B's repaired handoff: `a404edf063a787dca734735ff0cfe72151b4ace2`. Reviewed head: `49c5e2f7c6ccc33fa9e9b9ce2632dfd34607a009`.

Reviewed only the repair diff from the prior reviewed head. Independently ran `git range-diff 2a503ab6f4dc098668545f5d97d8ac791a1dfbdd..1651ea3d002e6ba6952f4161801b1fe8b243b066 2a503ab6f4dc098668545f5d97d8ac791a1dfbdd..49c5e2f7c6ccc33fa9e9b9ce2632dfd34607a009`: the original three commits are unchanged, followed by B's reproduction/fix and A's criterion-6 case. The reported refresh was a no-op. No main-branch work or conflict resolution entered the repair.

### F1 closed

The shared collector limits `rankedDataRows` to `topn_list` entries. The committed reproduction checks the affected article's own repair entry against a read-only peer and passes in the current-head seven-test result. The original red/green evidence remains recorded above. The implementation note explicitly applies locked design 2a over the conflicting plan D4 sentence.

### F2 closed

A's new case in `49c5e2f7c6` explicitly asserts that `Client Co (Tucson)` remains a client mention and quotation-bound `Rival Air (Tucson)` remains exempt. It binds a verdict, reruns through `runVerifyOnce`, compares the full serialized sites and hash, and checks that the stored verdict remains unchanged. No automatic rebinding helper runs.

The committed case collects its initial baseline on the current implementation. To supply the previously missing independent pre-change observation, this re-check ran that same case with only its first collection dispatched to the real `verify-network.ts` from the recorded base; the second collection uses the unchanged reviewed head. All original assertions passed. Both serialized sites and the evidence hash matched, and the base-bound verdict was accepted without rebinding. The hash was `0a35dc34a323556ef105fa044557631e8f0edfa2533b1fba91e1850400a33f8b`.

`check recheck-b-prechange-verdict: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/dossier-row-repeat/ranked-row-data/implementation/check-recheck-b-prechange-verdict-1793892945942-4017375.log`

Also reproduced the report's deliberate break in a temporary copy of the current product: filtering dossier rows out of `client_mentions` before serialization makes the unchanged new case fail at the explicit client-row assertion (`Expected to contain: "Client Co (Tucson)"`, `Received: []`). This is the failure all five original tests missed. It confirms the added case catches the relevant criterion-6 violation.

`check recheck-b-dc6-deliberate-break: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/dossier-row-repeat/ranked-row-data/implementation/check-recheck-b-dc6-deliberate-break-1793892954142-4017618.log`

This intentional red is a proof of test sensitivity, not a failing configured check or a base red. Both supplemental runs use the existing Bun runner, fixture and cleanup helpers. Only import/schema paths and the first-collection dispatch were adapted in temporary copies. No repository product/test file was edited, no helper was retained, and no external operation ran. Read both kept logs back with `akrogon log`.

### Current-head checks and trailers

The report's exact planned command ran after the latest test change on the reviewed commit: `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "ranked row data"`. Read back its log: 7 pass, 0 fail, 36 assertions. No test selection or runner configuration changed, and no proof-command correction was needed.

`check ranked-row-data-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/dossier-row-repeat/ranked-row-data/implementation/check-ranked-row-data-tests-1793892804946-4004180.log`

Read back the configured cheap-check log from A's current-head `akrogon verify`; it identifies the reviewed head and completes the required commands, including typechecks. Reused that current-head result because no code changed during review. Supplemental criterion proof does not substitute for this configured check.

`check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/dossier-row-repeat/ranked-row-data/implementation/check-cheap-1793892822747-4004344.log`

Additional `Test-Change:` trailers in base..HEAD, beyond the original trailers already audited above:

- `003e56130811c1699214da05842e288fe017af4b`, test path: cites F1's article Markdown input and criteria 3/5, adding the regression without changing old expectations. Accepted against the reviewed reproduction.
- `a404edf063a787dca734735ff0cfe72151b4ace2`, product path: cites F1 and locked design 2a for the page-kind boundary. Accepted. This extra citation satisfies the frozen-path guard; the product path itself does not match `src/test-files.ts`.
- `49c5e2f7c6ccc33fa9e9b9ce2632dfd34607a009`, test path: cites F2 and criterion 6 for the client/exempt-row case and its deliberate break. Accepted against the case and retained sensitivity proof above. Only a new case is added.

No documented behavior changed beyond restoring the locked page-kind boundary. Reopened the verify procedure describing evidence and verdict binding. No `AREA.md`, lesson, configuration, dependency or client `.spec` changed in the repair. No new Fix, Nit, operator action or grant usage remains. Final worktree is clean, `git diff --check` passes, and HEAD is unchanged. Request `merge`.
