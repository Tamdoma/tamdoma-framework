# Review B

Verdict: **fix**. Initial blind check.review, 2026-10-18.
Base: `5c32d6c4bdc9bb730e8457159f2fe78858bbb6a7`.
Reviewed head: `49f00232f0ad5ac2cedb7136fcc2ebb447ce23c2`.
No peer review was read. Debate is off, so positions-B/rebuttal-B do not exist.

## Fixes

### F1 — Enforce configured workspace against receipt before PATCH

`integrations/formspark/update-run.ts:235-275` checks visibility of the configured workspace but compares the remote workspace only with the receipt. It never compares the configured workspace with `entry.workspace_id`.

Realistic source: an operator changes FORMSPARK_WORKSPACE_ID while retaining a receipt, using a token with access to both workspaces. Running the registered update then reaches this handler with the new configured workspace and the old recorded form. It PATCHes the old workspace's form and saves its receipt instead of refusing. This violates the brief's identity check (configured workspace equals receipt workspace) and criterion 3's workspace mismatch refusal.

Synthetic HTTP-boundary diagnostic `configured-workspace-mismatch` uses visible configured workspace `ws-configured`, receipt and remote workspace `ws-receipt`. Observed `ok:true`, no problems, GET checks followed by `PATCH /forms/form-current`, receipt changed. Evidence: `check review-b-boundaries: 0 implementation/check-review-b-boundaries-1792323950339-1973757.log` (read back with akrogon log). This is diagnostic evidence of the defect, not a passing acceptance test. Existing criterion-3 workspace test changes the remote workspace only, so it cannot catch this case. Require refusal, zero PATCH and unchanged receipt for a configured/receipt mismatch.

### F2 — Validate pending intent identity before reconciliation

`integrations/formspark/update-run.ts:214-229,280-301` accepts a pending intent by normalized change alone. The saved `form_id`, `workspace_id` and `name` are never checked against the receipt or the remote form.

Realistic source: resume an interrupted update after the receipt has been rebound to a replacement form under the same key. The receipt and replacement form can pass all current identity checks while the pending intent still belongs to the original form. The command then saves the replacement form's receipt and deletes the original form's recovery intent, falsely treating the original update as reconciled. This breaks the brief's required binding of intent to receipt identity and criterion 5's scoped interruption recovery.

Diagnostic `pending-identity-mismatch` has an intent for `form-original` / `ws-original` / `Original form`, a receipt and remote for `form-current` / `ws-receipt` / `Contact`, and the same requested change. Observed `ok:true`, no problems, receipt changed to intended state and intent deleted, with only GETs. Same boundary log as F1. Require an identity mismatch diagnostic with receipt and intent preserved. Existing recovery tests keep all intent identities equal to the receipt and miss this failure.

### F3 — Compute delta from receipt as specified by D5

`integrations/formspark/update-run.ts:314-329` selects the PATCH delta by comparing the request with the remote form. Plan D5 instead explicitly defines delta against receipt `applied`, and requires a receipt-equal change to produce no PATCH.

Realistic source: an operator resubmits the recorded settings after a dashboard change, or includes a receipt-equal field alongside another intended update. Current code writes the drifted receipt-equal field back to the provider, although the planned delta excludes it. This changes provider state on the plan's explicit no-op path.

Diagnostic `receipt-equal-change` starts with receipt email_threading=true, remote emailThreading=false and request emailThreading=true. Observed `ok:true` and `PATCH /forms/form-current`, changing remote threading to true. Same boundary log as F1. Require receipt-based delta and coverage proving a receipt-equal request emits zero PATCH, including the drifted-remote case. This corrects product behavior to the existing plan without changing any locked decision.

## Verification and scope

- `check review-b-diff: 0 implementation/check-review-b-diff-1792323898725-1948311.log`: reviewed the complete base...HEAD diff and commit history. Read back through akrogon log. Worktree clean and head unchanged at review end. No AREA.md or lesson removal in the diff.
- Read the brief, design, standing design, plan, implementation report, readiness grants, Formspark README, integration index and integration contract. The README's update command matches registration and acknowledgement behavior. No additional documentation defect found.
- Read back `implementation/check-formspark-update-tests-1792323766427-1876098.log`: 32 pass, 0 fail. This was run after the last test/helper change at 5b9fe6d67. The final commit changes only commit-message citation metadata, with no file changes. Existing tests do not skip/filter/disable planned cases, but omit the Fix scenarios above.
- Read back `implementation/check-cheap-1792323814486-1879789.log`: required akrogon verify cheap check passed on the identical product/test tree at 5b9fe6d67. Reused current evidence, so no redundant full verification run. Integration suite remains a merge check, as configured.
- Read back `implementation/check-g7c-update-proof-1792323781273-1878322.log` and inspected its harness: real registered update succeeded, emailThreading true to false, identity/recipients/protection assertions passed, DELETE 204, GET 404 and fully paginated list absence confirmed for Qgd3IkMxr. This proof uses the identical current product tree. No additional live action was needed or performed by B. G7c's completed fixture is deleted, not retained.
- Report's extra targeted typecheck is red at provision-run.ts:350. Read back `implementation/check-formspark-update-typecheck-1792323760690-1873460.log`; the diff changes only exports in that existing file, not the narrowing block. This ad hoc command is outside the required checks and is not claimed as passing evidence.
- Targeted diagnostics used the actual runUpdate handler and a stubbed fetch boundary, isolated temporary receipts and artifacts, and no credentials or live API. `check review-b-boundaries: 0 implementation/check-review-b-boundaries-1792323950339-1973757.log` confirms all three observed defects. Fixtures and the temporary diagnostic script were removed. No code or test commits made during review.

## Test-Change trailers

1. `5b9fe6d6749049aa28ab81585699c6ccea5411cd`: `Test-Change: integrations/tests/formspark-update.test.ts moved fixture temp repos under .temp/ so bare imports (js-yaml, dotenv) resolve against repo node_modules; no existing expectation changed` (wrapped across physical lines).
2. `49f00232f0ad5ac2cedb7136fcc2ebb447ce23c2`: same citation, on one line.

The installed akrogon `src/test-files.ts` classifies the path by both the tests segment and .test.ts basename. Inspected the actual fixture diff: it removes node:os and changes temporary fixture placement only. No assertion, expectation or fixture content was weakened. The cited source is runtime dependency resolution of the real copied runner/integration. The second commit has no tree change. Both citations describe the observed fixture adjustment.

## Nits and operator actions

None. All three findings are actionable product Fixes within the existing brief and plan.


## check.repair — 2026-10-18

Repair start: `49f00232f0ad5ac2cedb7136fcc2ebb447ce23c2`. Reviewed both seats' Fixes. A F1 and B F2 overlap on intent identity; A F1 additionally requires malformed intent validation. All are within the existing locked decisions and planned G7c proof. No handoff or operator-only action is needed.

### Grant G7c replay authorization

Before the live run: compared readiness.yaml grants[] with the planned harness. Identity is FORMSPARK_TOKEN from the existing holder loaded in-process by Bun. Target is exactly one disposable form this repair pass creates under the pre-checked akrogon-proof-YYYYMMDD-n name. Permitted operations match GET /me, GET /workspaces, fully paginated GET /forms, one POST /forms with account-default recipients, GET /forms/{id}, the real registered update PATCHing emailThreading only, read-back, DELETE of that created id, GET 404 and fully paginated list absence. No additional target or live action is authorized or planned. Ownership name is logged before POST by the unchanged harness into the retained run-check log. akrogon status showed no Missing lines. Fixtures are not retained.

### Repairs and evidence

All cited logs below were read back using `akrogon log`. Each product Fix has a separate red-test commit followed by its fix commit. No existing expectation was changed. The only new tests are the reproduction cases for these reported defects.

| Finding | Reproduction commit | Fix commit | Change |
|---|---|---|---|
| B F1 | 79db13cab | ca1816cf8 | Reject configured/recorded workspace mismatch after read-only checks. Receipt and intent stay unchanged. |
| B F2 / A F1 | 9493e2a28 | ec23c7352 | Parse the complete intent at its YAML boundary with existing Ajv, reject missing/empty/invalid prior or writable change, compare all three identity fields before reconciliation, and compare the complete prior or intended receipt snapshot. |
| B F3 | 159aebf4e | 9a6ef70ea | Derive PATCH delta from recorded applied values. Leave receipt-equal drift untouched and report it. Reconciliation derives that same delta from the intent's prior snapshot while preserving the full normalized request for conflict checks. |

- F1 command: `bun test ./integrations/tests/formspark-update.test.ts -t 'a receipt outside the configured workspace'`. Before: `check repair-b-f1-red: 1 implementation/check-repair-b-f1-red-1792324057756-2036142.log` (wrongly returned ok true). After: `check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1792324065829-2038850.log` (1 pass).
- F2/A F1 command: `bun test ./integrations/tests/formspark-update.test.ts -t 'a pending intent with a different receipt identity|a malformed pending intent'`. Before: `check repair-b-f2-red: 1 implementation/check-repair-b-f2-red-1792324107592-2054251.log` (8 fail, 1 already-safe malformed case pass). After the complete fix, the same cases plus existing interruption tests passed using `-t 'a pending intent with a different receipt identity|a malformed pending intent|a run stopped after'`: `check repair-b-f2-green: 0 implementation/check-repair-b-f2-green-1792324134322-2065033.log` (11 pass). The final unfiltered planned run below also includes all these cases.
- F3 command: `bun test ./integrations/tests/formspark-update.test.ts -t 'receipt-equal fields remain untouched'`. Before: `check repair-b-f3-red: 1 implementation/check-repair-b-f3-red-1792324155630-2072156.log` (2 fail, unwanted notificationEmails PATCH in both no-op and mixed-field request). After: `check repair-b-f3-green: 0 implementation/check-repair-b-f3-green-1792324174096-2079522.log` (2 pass).

### Current planned proofs

Repaired committed head: `9a6ef70ea5adccef08ee5413cdd38e540ac0862e`. No branch refresh or base change. All update-flow inputs are treated as changed, so both planned proofs were rerun on this head. Both original planned proofs are A-authored and their existing assertions are unchanged. Regression additions are B-authored.

- Criteria 1–6: exact unfiltered planned command `bun test ./integrations/tests/formspark-update.test.ts`, 44 pass, 0 fail, 184 assertions. `check repair-b-update-tests: 0 implementation/check-repair-b-update-tests-1792324188314-2085574.log`. Includes all 32 original criterion cases and 12 regression cases. This current planned proof accepts the repairs independently of the new regression cases.
- Criterion 7: unchanged A-authored harness, exact command recorded in readiness.yaml, on the repaired head. `check repair-b-g7c-proof: 0 implementation/check-repair-b-g7c-proof-1792324204560-2094104.log`. G7c created exactly one form, yEzOgIqdN / akrogon-proof-20261018-1. Real update returned ok true and changed emailThreading only. Read-back assertions passed. DELETE 204, GET 404 and list absence confirmed, count restored to 15. No leftovers or retained resources.
- Final repair diff and whitespace inspection: `check repair-b-final-diff: 0 implementation/check-repair-b-final-diff-1792324188480-2085768.log`. Only update-run.ts and its reproduction tests changed. No docs claim changed. No iteration helper scripts were created in this pass.

### Handed to A

None. All Fixes repaired. A's N1 unused import and N2 unsupported hand-edited key collision remain deferred as reviewed, with no current product consequence. B holds no reusable Nit requiring a lesson entry. No operator actions remain.

Final required check: `akrogon verify` on committed head `9a6ef70ea5adccef08ee5413cdd38e540ac0862e` completed green. `verify cheap: 0 implementation/check-cheap-1792324238909-2096445.log`, read back using `akrogon log`. No merge_checks were run in repair. Final disposition: all Fixes repaired, ready for merge.


## merge — 2026-10-18

Attempt `0960ecbe-9c06-4f41-a6d9-7eda2f271fbb`, applied memberless top `f278c0ab6c2b20d9a32979b4a45a4e21bdaad760`, built on `d29a596f02b5491dbddb44f5c8ad2da3cdf93b15`. The command applied the rebase, so B performs no fetch, rebase or code commit.

`check merge-b-start: 0 implementation/check-merge-b-start-1792344037350-319574.log` confirms clean worktree, correct HEAD and the expected eight-file feature diff. `check merge-b-rebase-comparison: 0 implementation/check-merge-b-rebase-comparison-1792344044230-320042.log` compares the previously reviewed base/head against the new base/top: all nine commits are equal, with no conflict resolution or changed patch. Both logs read back with akrogon log. The repair live proof remains applicable to the unchanged patches, and its disposable form was already absence-checked. No live provider action is performed in merge.

Read the leaf's brief, design, plan, implementation report and both reviews. Gathered the issue and epic context and all seven epic leaf briefs before completion. Full checks run only with `akrogon verify --attempt 0960ecbe-9c06-4f41-a6d9-7eda2f271fbb` on this top.


### Mechanical merge repair

First merge verify was red on `f278c0ab6c2b20d9a32979b4a45a4e21bdaad760`, based on `d29a596f02b5491dbddb44f5c8ad2da3cdf93b15`. `verify verify: 1 implementation/check-verify-1792344119944-319918.log`, read with akrogon log. The failing configured command is:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

It failed in `hooks:selftest`, test `scratch-root inventory > no scratch root reachable from framework:verify:core or hooks:selftest is anchored inside the checkout`: the update fixture's checkout-rooted `.temp` directory was flagged at four write sites (fixture-base mkdir, fixture mkdtemp, library mkdir and spam-word fixture write). Summary: 4300 hook tests passed, 1 failed. This has a direct cause in this leaf's fixture and is not a base failure or an inconsistent run.

Memberless mechanical repair commit `1eb289ae2`: moved only the update fixture root to `os.tmpdir()` and linked the existing node_modules directory into each isolated fixture, so the copied real runner still resolves its dependencies. Cleanup removes the temporary fixture and symlink. No test expectation or product behavior changed. Commit carries the exact-path Test-Change trailer citing the merge failure and reason.

Targeted follow-up `bun test ./integrations/tests/formspark-update.test.ts ./.claude/hooks/tests/scratch-root-inventory.test.ts` passed all 47 tests (44 existing update cases plus 3 inventory cases). `check merge-b-fixture-repair: 0 implementation/check-merge-b-fixture-repair-1792344159427-375255.log`, read with akrogon log. Full `akrogon verify --attempt 0960ecbe-9c06-4f41-a6d9-7eda2f271fbb` is rerun on the committed repaired descendant before admission. Existing real proof remains current because no product or live-proof input changed.

Full merge rerun green on `1eb289ae279b8d3fe7ae66b50fd73a39731ed8b3`: `verify verify: 0 implementation/check-verify-1792345004097-376163.log`, read using akrogon log. The configured merge check covers cheap, so it ran the full framework verify. No advisory command is configured. `akrogon phase formspark-settings-update merged --slot B --check --attempt 0960ecbe-9c06-4f41-a6d9-7eda2f271fbb` returned `ok`, accepting the tested descendant and Test-Change trailers. All completion-owner briefs were gathered before push.

Merge completion: `akrogon phase formspark-settings-update merged --slot B --attempt 0960ecbe-9c06-4f41-a6d9-7eda2f271fbb` exited 0 and printed `moved merged`. Subsequent akrogon status confirms phase merged at tested head `1eb289ae279b8d3fe7ae66b50fd73a39731ed8b3`. No issue complete or epic complete line was printed, so no broadcast was triggered. Root checkout refresh was deferred by an overlapping local edit to learnings/LESSONS.md (command reported 76 commits behind origin/main). That unrelated edit was preserved. Optional direct remote audit could not authenticate via raw HTTPS Git; gh API lookup also returned 404. These audits do not replace or invalidate the command-owned successful merge result.

The command-updated local origin/main tracking reference equals the tested merged head: `check merge-b-tracking-head: 0 implementation/check-merge-b-tracking-head-1792345093245-1261748.log`, read using akrogon log.
