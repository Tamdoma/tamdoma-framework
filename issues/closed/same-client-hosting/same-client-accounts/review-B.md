# Review B: same-client-accounts

Date: 2026-11-03
Phase: check.review
Base: ee062efeeb6792eb8d5659739490bfbe5d5a6969
Reviewed head: fb41a2546181f3fac690de95b3a9095c68c6c315
Verdict: fix

Reviewed all six changed files against the brief, design, plan, implementation report, reference index, assignment runbook, init skill, and deploy's actual account picker. Initial review was blind. No code or test edits and no commits were made.

## Fixes

### F1: Preserve every sibling holding an account in collision diagnostics

Location: `.claude/skills/arch-plan-satellite-network/scripts/init.ts:116,147-150`.

Source: the already-sharing sibling configs described in brief #525, including pre-ledger networks with no D1 rows. Repairing those existing networks is excluded, so their shared accounts remain valid input to new-network init.

The `Map<account_id, network_id>` keeps only the first sibling for an account. When two sibling configs resolve to the same enabled account, the failed assignment names only one sibling. The operator cannot identify every conflicting network from the required halt.

Criterion: brief C3 requires each sibling network and the accounts it holds. Design pre-ledger 1a passes account/network pairs. Deduplicate pairs rather than discarding an account's other owning networks.

Proof: offline `runInit`, two schema-valid configs `sibling-a-2026-q1` and `sibling-b-2026-q1`, neither with a ledger, both pinning their site to account `a` repeated 32 times. The shared ledger has only that enabled account. Actual halt names only `sibling-a-2026-q1`, with no new rows. A regression must require both sibling IDs.

Evidence: `check review-b-sibling-proof: 0 implementation/check-review-b-sibling-proof-1793666319772-1535263.log`, scenario `shared-account`. This is a diagnostic command whose successful exit records the incorrect output.

### F2: Use deploy's resolver for every active sibling site

Location: `.claude/skills/arch-plan-satellite-network/scripts/init.ts:143-146`.

Source: persisted sibling site hosting fields and operator-maintained sibling pools, read by the real deploy integration at `dev-cf-pages-deploy/scripts/deploy-core.ts:155-159`. That integration always calls `pickHostingAccount`. A pool label rebound to another account while the ledger retains its recorded account is the input the picker's existing `POOL_ACCOUNT_DRIFT` guard handles. The sibling config schema also permits an omitted hosting pool.

Init instead trusts any recorded `cf_account_id` without resolving its label, and silently skips resolution when the pool is absent. It therefore accepts sibling configurations deploy rejects, then commits new assignments despite being unable to resolve the sibling by the required rule.

Contract: design pre-ledger 1a requires resolving exactly as deploy does. Plan D5 explicitly requires `POOL_ACCOUNT_DRIFT`, `EMPTY_HOSTING_POOL`, and invalid-label halts to propagate rather than under-counting siblings.

Proof at `runInit`:
- Recorded account A, sticky label `pool-b`, config label resolving to B: deploy picker throws `POOL_ACCOUNT_DRIFT: pool-b`, while init succeeds and assigns B.
- Active sibling with no pool and no recorded account: deploy picker throws `EMPTY_HOSTING_POOL`, while init succeeds and assigns A.

Both inputs passed init's sibling config validation. The consequence is bypassing the agreed refusal before writes. Call the existing picker for every non-archived/non-aborted config site, preserving its errors.

Evidence: `check review-b-sibling-proof: 0 implementation/check-review-b-sibling-proof-1793666319772-1535263.log`, scenarios `recorded-account-drift` and `missing-pool`. Add red-before/green-after boundary regressions for this Fix.

### F3: Complete the named C1/C2 proof scenarios

Locations: `hosting-ledger/offline.test.ts:141-179`, `arch-plan-satellite-network/test/init.test.ts:880-969`, and plan/report proof claims.

This is a done-criterion verification gap, not a hypothetical input request:
- C1 names sibling-held accounts that are least-used. The fixture seeds every account with `other_sites=0`; unreleased net-a rows give A1/A2 effective usage 1, while A3/A5 have usage 0. Old same-network-only allocation already avoids A1/A2 in the first net-b assignment. The recorded `plan-violation-prefix` run does not establish sensitivity to same-repo exclusion: its failures show `SQLite query expected 6 values, received 7`, so the mutation broke SQL bindings.
- C2 explicitly names both archived and aborted release states. The only terminal sibling state supplied is `archived`, so the current suite cannot catch dropping only the aborted exemption. The existing tests do cover siblings absent from the shared hosting ledger, even though they have local ledger.json files.

Use the existing memory ledger and `runInit` fixture helpers. Make sibling-held accounts strictly cheaper than the spare accounts for C1, demonstrate a semantically valid same-network-only mutation turning that assertion red, and add C2's aborted-site case. Record current green runs and deliberate behavioral breaks. No proof machinery is missing.

The ad-hoc review probe confirms that aborted reuse currently works, but it leaves no committed regression assertion for that expressly required scenario. It also confirmed the optional local-ledgerless branch, which is not itself a separate missing brief outcome.

Evidence: `check review-b-verification-audit: 0 implementation/check-review-b-verification-audit-1793666337520-1546997.log`; `check plan-violation-prefix: 1 implementation/check-plan-violation-prefix-1793666010684-1367386.log`; `check review-b-sibling-proof: 0 implementation/check-review-b-sibling-proof-1793666319772-1535263.log`.

## Verification and contracts

- Existing committed-head evidence was reused because the reviewed head and worktree were unchanged. Logs were read with `akrogon log`.
- `check c1c5-offline: 0 implementation/check-c1c5-offline-1793666139431-1386152.log`: 15 pass, 5 live skips.
- `check c2c4-init: 0 implementation/check-c2c4-init-1793666173002-1386262.log`: 209 pass. This run follows the last test/helper changes. The two reported directory commands retain the planned scope and isolation. Omitted `--timeout=60000` tightens the timeout and skips no tests.
- Configured verification receipt `a0b1ea1f-88d7-4e0e-9bb9-721634240a6a` is complete, exit 0, for the reviewed SHA. It records `verify cheap: 0 implementation/check-cheap-1793666192449-1389798.log` and `verify leaf fb41a2546181f3fac690de95b3a9095c68c6c315: green`. Read-back evidence: `check review-b-cheap-receipt: 0 implementation/check-review-b-cheap-receipt-1793666375295-1563313.log`. No full-suite rerun was warranted.
- The archived, enabled-account classification, pin-label, and trailing-slash mutation logs show the corresponding behavioral assertions turning red. The prefix mutation caveat is F3.
- Same-repo SQL uses exact trailing-slash prefix comparison and constant-count JSON array parameters. Both candidate and pin paths exclude held accounts inside the batch. Released rows and distinctness remain guarded.
- Optional `excluded=[]` preserves existing two-argument callers without weakening the fresh init path, which supplies the exclusions. No design correction needed for that signature.
- Read the changed runbook and init skill behavior descriptions and the unchanged deploy picker. Their “exactly as deploy” claim is violated by F2. No AREA.md changed, no deleted area/index pointers, and no lesson removal in the diff.
- Review probe setup used the configured locked install. Probes used only injected `memoryHostingLedger` and temporary repo trees, no credentials, external calls, or paid operations. All probe trees/scripts were deleted in cleanup. The earlier `review-b-sibling-probe` was inconclusive because its current-network pool was schema-invalid and is not evidence for a finding.

## Test-Change trailers

Commit `09d078eee0c068458ab67d9d701b9d30a9052984` carries:

```text
Test-Change: .claude/skills/_shared/libraries/hosting-ledger/offline.test.ts adds same-client exclusion cases; no existing expectation changed
Test-Change: .claude/skills/arch-plan-satellite-network/test/init.test.ts adds sibling-scan cases; no existing expectation changed
```

Both paths match the rule in akrogon's `src/test-files.ts`. These are new assertions for brief C1-C6, which require no old-expectation source. Existing changes only forward the new optional argument and clean the added sibling fixtures. No existing assertion was changed/deleted, and no planned runner was filtered or disabled. The product commit carries no test-file change.

## Operator actions

None.

## Nits

None.

## 2026-11-03 check.repair

Starting head: fb41a2546181f3fac690de95b3a9095c68c6c315.
Repaired head: dc5de513275f53c2d5b952d98b7ffc43e18b7774.
Handoff head: d3cb1febc32251c845b5ee32d4a31d60e13ee967.
Base remains ee062efeeb6792eb8d5659739490bfbe5d5a6969. No branch refresh or rebase occurred.

Read both initial reviews, including A's artifact at `implementation/review-A.md`. A recorded no Fixes or operator actions. Its N2/N4 overlap B's F1/F2. This pass repairs the two behavior Fixes and hands the proof Fix F3 to A.

### F1 repaired

- Reproduction commit: `52b8b9fdb11afcc620013ef1a1d260116de9fcb2`.
- Fix commit: `1a74789560f50d78fe3545cebca39bde796c5678`.
- The regression creates two real sibling config folders resolving to the same account and requires both sibling IDs in the collision halt. It also requires no assignment, ledger, or seed writes.
- The scan now deduplicates account IDs within each sibling and retains the account/network pair for every sibling. SQL eligibility and assignment behavior are unchanged.
- Same boundary command before and after: `bun test --isolate --timeout=60000 ./.claude/skills/arch-plan-satellite-network/test/init.test.ts`.
- `check repair-b-f1-red: 1 implementation/check-repair-b-f1-red-1793666576835-1610357.log`: 38 pass, 1 fail, missing `net-p-2026-q1` in the halt.
- `check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1793666585290-1610750.log`: 39 pass.

### F2 repaired

- Reproduction commit: `96942f1619858bb8eb77d86d2a7d9b82c9dd6679`.
- Fix commit: `dc5de513275f53c2d5b952d98b7ffc43e18b7774`.
- One regression exercises both recorded-account drift and an omitted sibling pool. It requires the deploy resolver's respective halt code, zero assignment rows, no local ledger/seeds, and unchanged current config bytes.
- Every active config site now calls the existing `pickHostingAccount`; its drift, empty-pool, and label errors propagate. The archived/aborted exemption and synthetic ledger remain unchanged. The stale inline comment was corrected with the code.
- Same boundary command before and after: `bun test --isolate --timeout=60000 ./.claude/skills/arch-plan-satellite-network/test/init.test.ts`.
- `check repair-b-f2-red: 1 implementation/check-repair-b-f2-red-1793666615171-1611426.log`: 39 pass, 1 fail. Both scenarios incorrectly committed two assignment rows and wrote config, ledger, and seeds.
- `check repair-b-f2-green: 0 implementation/check-repair-b-f2-green-1793666623976-1611806.log`: 40 pass, both scenarios refuse before writes.

### Handed to A

- F3, C1: correct the least-used-account fixture using the existing memory ledger/offline.test.ts runner and replace the binding-error mutation with a valid same-network-only behavior break. This is a test-fixture/proof correction excluded from B's repair scope, with no missing machinery.
- F3, C2: add the explicitly required aborted-site reuse case using `writeSibling`/`runInit` in the existing init.test.ts runner and record the deliberate break plus current planned green run. The [check-issue skill](/home/ivan/.codex/skills/check-issue/SKILL.md) directs: “A criterion whose proof lacks only a case, capture or recording that the existing runner and helpers can run goes under `Handed to A`, naming the criterion, the existing tool and the missing case.”

### Repair scope and checks

- Changed only init.ts and its existing test file. Each behavior Fix has its own test-first and product commits. Both test commits carry a final `Test-Change` trailer citing the respective realistic source and reason. No existing assertion or fixture was corrected by B.
- The locked configured setup passed before tests. All proofs are offline memory-ledger/temp-repo tests, within the leaf's no-live-proof design. No external grants, credentials, resources, or retained fixtures were used.
- `check repair-b-diff: 0 implementation/check-repair-b-diff-1793666652376-1612733.log`: clean worktree, no whitespace errors, the sibling resolver has one definition and one production call. This is the first repair round.
- The unchanged hosting-ledger implementation, offline tests, dependencies, and fixtures retain their earlier green proof. Init's changed input and test file were rerun through the exact planned command `bun test --isolate --timeout=60000 ./.claude/skills/arch-plan-satellite-network/test/` on committed head `dc5de513275f53c2d5b952d98b7ffc43e18b7774`.
- `check repair-b-planned-init: 0 implementation/check-repair-b-planned-init-1793666670833-1612325.log`: 211 pass across 11 files, 0 fail. This includes all 209 pre-existing tests B did not write and both new bug regressions, after the latest product/test changes. The log was read back with `akrogon log`.
- No operator actions. The destination is check.fix for F3, so this pass runs neither configured verification nor merge checks and does not claim the old configured receipt covers the repaired head.
- The first check.fix transition was refused by `requireFrozenCitations`: `Changed test files need a citation: Test-Change: .claude/skills/arch-plan-satellite-network/scripts/init.ts <source and reason>`. The command also requires a citation for that frozen product file. Metadata-only commit `d3cb1febc32251c845b5ee32d4a31d60e13ee967` supplies it, naming F1/C3 and F2/D5. `check repair-b-handoff-head: 0 implementation/check-repair-b-handoff-head-1793666734757-1620443.log` proves the handoff and tested product heads have the identical tree `c13d6f751980fe1e0d4972b154790d88518f819d`, with no working changes, so no proof input changed after the 211-test green run.

## 2026-11-03 check.review re-check after check.fix round 1

Verdict: ready.
Prior reviewed base/head: ee062efeeb6792eb8d5659739490bfbe5d5a6969 / fb41a2546181f3fac690de95b3a9095c68c6c315.
B repair handoff: d3cb1febc32251c845b5ee32d4a31d60e13ee967.
Handed-off and reviewed base/head: d9519ff4b7046774bfde500876a60b8e3f531afc / 560ec57d367b769249bcb3191422272538845334.
Reviewed tree: d392251237c979673100dbf00063e0a7ad89d470.

### Refresh and review scope

Computed the required range-diff independently:

```sh
git range-diff ee062efeeb6792eb8d5659739490bfbe5d5a6969..fb41a2546181f3fac690de95b3a9095c68c6c315 d9519ff4b7046774bfde500876a60b8e3f531afc..560ec57d367b769249bcb3191422272538845334
```

The two original commits compare equal. The added commits are B's five repair/citation commits and A's test correction `560ec57d36`. A second range-diff of B's old and rebased repair ranges compares all five commits equal. No changed original patch or conflict resolution requires additional review, and main's commits were excluded.

Evidence: `check recheck-b-range: 0 implementation/check-recheck-b-range-1793666983851-1648664.log` and `check recheck-b-refresh-audit: 0 implementation/check-recheck-b-refresh-audit-1793667005352-1652758.log`, read back with `akrogon log`.

Reviewed the repair-only product/test diff and the updated plan/report. No runtime config, helper, lockfile, runner, or test-selection change was introduced by A.

### Earlier findings resolved

- F1 closed: per-sibling account sets preserve every account/network pair. The collision regression requires both config sibling IDs and zero assignment/ledger/seed writes. The current planned init run includes this regression.
- F2 closed: each active config site calls deploy's existing picker, so account drift and missing-pool errors propagate before any assignment or local file write. Both error cases remain in the passing init suite.
- F3 closed: the C1 fixture now gives spare accounts `other_sites=5`, making A1/A2's unreleased holds cheaper than the spare accounts competing for net-b's second slot. A valid same-network-only mutation keeps SQL bindings intact and fails the actual exclusion assertion with `net-b must not reuse an account net-a holds`. C2 now supplies an aborted sibling site on D2 and requires both the archived-freed D1 and aborted-freed D2 accounts. Dropping only the aborted exemption triggers a collision and fails that case.

No new Fixes, unresolved earlier findings, operator actions, or Nits held by B.

### Proof and configured verification

Read the kept logs, rather than repeating unchanged green runs:

- `check fix-c1-prefix: 1 implementation/check-fix-c1-prefix-1793666877136-1629540.log`: the C1 assertion fails on a real reused held account, not a bind error. The mutation also exposes C3/C4 violations.
- `check fix-c2-aborted-red: 1 implementation/check-fix-c2-aborted-red-1793666884532-1629996.log`: the modified aborted-only guard makes D2 held and fails the C2 outcome.
- `check fix-final-offline: 0 implementation/check-fix-final-offline-1793666897274-1630907.log`: 15 pass, 5 planned live skips, using `bun test --isolate --timeout=60000 ./.claude/skills/_shared/libraries/hosting-ledger/`.
- `check fix-final-init: 0 implementation/check-fix-final-init-1793666928290-1630977.log`: 211 pass across 11 files, using `bun test --isolate --timeout=60000 ./.claude/skills/arch-plan-satellite-network/test/`. Includes F1/F2 and the corrected C2 case.
- Both final proof runs follow the last test/helper changes and the commit at 00:48:11 UTC. No later code or fixture changes exist. Neither command skips, filters, or disables a planned test.
- The old invalid mutation is explicitly marked non-evidence in plan.md. The correction changes the mutation inputs, not the planned runners or criterion outcomes. The same existing tests still run and a behavioral break now fails, satisfying the proof equivalence requirement without widening any live operation.
- Configured `akrogon verify` receipt `2dcf9a16-3907-4f27-98f5-e1ff1c1e0e3e` is complete, exit 0, for reviewed SHA/tree and base. It reports `verify cheap: 0 implementation/check-cheap-1793666953547-1635847.log` and `verify leaf 560ec57d367b769249bcb3191422272538845334: green`. Read-back evidence: `check recheck-b-receipt: 0 implementation/check-recheck-b-receipt-1793667023488-1655129.log`.
- `check recheck-b-integrity: 0 implementation/check-recheck-b-integrity-1793667043986-1656047.log`: reviewed head unchanged, clean worktree, repair diff has no whitespace errors, and current tree matches the receipt. No review code edits or commits.

No live calls, credentials, new fixtures, grants, or retained resources were needed for this re-check.

### Test-Change trailers in the current base..HEAD range

`f280caaa77` (the rebased original test commit):

```text
Test-Change: .claude/skills/_shared/libraries/hosting-ledger/offline.test.ts adds same-client exclusion cases; no existing expectation changed
Test-Change: .claude/skills/arch-plan-satellite-network/test/init.test.ts adds sibling-scan cases; no existing expectation changed
```

`5126bfc971` (F1 regression):

```text
Test-Change: .claude/skills/arch-plan-satellite-network/test/init.test.ts review-B F1 and brief C3, existing same-client sharing from #525 must name every sibling holding the account
```

`639de1e78b` (F2 regression):

```text
Test-Change: .claude/skills/arch-plan-satellite-network/test/init.test.ts review-B F2, deploy prepares persisted sibling pools through pickHostingAccount and plan D5 requires drift and missing-pool errors before writes
```

`9d36d17260` (frozen product-file citation):

```text
Test-Change: .claude/skills/arch-plan-satellite-network/scripts/init.ts review-B F1 and brief C3 require every same-client holder in collision diagnostics; review-B F2 and plan D5 require deploy picker resolution and its errors before assignment
```

`560ec57d36` (F3 test/fixture correction):

```text
Test-Change: .claude/skills/_shared/libraries/hosting-ledger/offline.test.ts corrects the c1 fixture to make sibling-held accounts least-used, per done-criterion 1 'one network of a repo holds the least-used accounts'
Test-Change: .claude/skills/arch-plan-satellite-network/test/init.test.ts adds the c2 aborted-site case per done-criterion 2 'sibling sites the ledger marks archived or aborted release their accounts'; no existing expectation changed
```

The two test paths match akrogon's `src/test-files.ts` rule. The init.ts trailer satisfies the command's additional frozen-file gate. F1/F2 new regressions cite their realistic sources. The changed C1 fixture and stronger C2 assertions are justified directly by brief C1/C2. No previous regression was deleted or weakened. Trailer wording does not alter that functional judgment.

Reopened the current init skill and assignment runbook. The repairs bring implementation into their already-documented sibling exclusion behavior. No new documented behavior changed during A's test-only correction, no AREA.md changed in the repair, and no lesson line was changed. No reusable Nit remains to record.

Next requested destination: merge.

## 2026-11-03 merge red: attempt b1a3b46a-3320-4108-a0c0-3ee7cd44aef9

Rejected merge run: d6900b0e-bc92-4181-8cbf-be5f9ecfe4a7.
Rebase target/base: d9519ff4b7046774bfde500876a60b8e3f531afc.
Recorded top and tested head: 560ec57d367b769249bcb3191422272538845334.
Tested tree: d392251237c979673100dbf00063e0a7ad89d470.
Worktree remains clean at that head. The command already applied the top, so B fetched/rebased/committed/pushed nothing.

The land run invoked `akrogon verify --attempt b1a3b46a-3320-4108-a0c0-3ee7cd44aef9`; its merge receipt records the configured command exactly as `bun run framework:verify`, exit 1. The failed command log is `implementation/check-verify-1793667371729-1660340.log`. Read through `akrogon log`, with kept failure excerpts in `check merge-b-red-summary: 0 implementation/check-merge-b-red-summary-1793667416952-1893208.log`.

### F4: Editorial identity fixture cannot reach its intended assertion

Real source: configured `test:entity-identity` runs `bun test --isolate ./.claude/skills/arch-define-entity/test/`. Its `editorial-identity-e2e.test.ts` suite initializes a five-site network and later initializes a 21-site identity-pool exhaustion case in the same consumer repo/spec root.

At `editorial-identity-e2e.test.ts:127-149`, `hostingDeps` creates a fresh memory hosting ledger with only `config.sites.length + 2` accounts and reuses the same account IDs. For the later case this is 23 accounts. The prior config sibling holds five of them, so the new same-client rule correctly leaves only 18 available for 21 sites.

The merge log records:

```text
HALT: INIT_HOSTING_CLIENT_COLLISION: test/repo/editorial-identity-e2e-pool-2026-q1 requested 21 sites; editorial-identity-e2e-2026-q1 holds 00000000000000000000000000000001, ... 00000000000000000000000000000005
(fail) editorial identity end-to-end > a network larger than the identity pool halts identity_pool_exhausted naming both counts
```

The failure occurs in `runInit` at test line 382, before the intended `runPlan` identity-pool assertion. This follows directly from this leaf's init sibling-account exclusion. It is a fixture setup correction, not evidence that the product should permit sharing. Correct the fixture so the second network can initialize on enough distinct free accounts, retaining its identity_pool_exhausted assertion and both count checks.

Handoff to A under the [merge-issue skill](/home/ivan/.codex/skills/merge-issue/SKILL.md): “B corrects no test expectation at merge.” The merge repair exceptions also exclude test-fixture/expectation corrections. There is no permitted mechanical B repair here.

A's narrow reproducer, retaining both ordered tests and the shared-root setup:

```sh
akrogon run-check --name fix-merge-editorial-red -- bun test --isolate ./.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts
```

Record red on the rejected head and green after the fixture correction, plus the rerun's exact arguments/base/head and result in implementation/report.md. Do not run the configured merge suite through run-check.

Source trace and unchanged-head evidence: `check merge-b-handoff-evidence: 0 implementation/check-merge-b-handoff-evidence-1793667452000-1903142.log`, read back with `akrogon log`.

### Other failed unit requiring disposition

The same merge run's `test:satellite-network` command was `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/`. It failed:

```text
(fail) font gate at the browser boundary > corrupt font bytes with a matching manifest sha refuse
Expected substring: "font"
Received message: "connectOverCDP: Target page, context or browser has been closed"
```

The stack points to `chain-capture-font-gate.test.ts:110,172`. The browser disconnected with WebSocket code 1006 during CDP connection. No font/browser file changed in the leaf, and no causal link from the hosting change was found. This is not established as flaky or known-red. A should reproduce the narrow unit under its red-merge recovery rules and record the disposition:

```sh
akrogon run-check --name fix-merge-font-red -- bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts
```

### Merge disposition

The overall red run has a concrete leaf-caused failure, F4, so the no-cause-red whole-run retry/known-red route does not apply to this attempt. No base-red issue was filed. The browser failure remains recorded for A's separate narrow disposition. No operator action, credential, or live-mutation grant is needed.

No merged gate or push was attempted. Requested next phase: check.fix under the same attempt, for A to correct the fixture and account for both failed units.

## 2026-11-03 check.review re-check after red-merge repair

Verdict: ready.
Prior reviewed/rejected head: 560ec57d367b769249bcb3191422272538845334.
Prior and current base: d9519ff4b7046774bfde500876a60b8e3f531afc.
Reviewed head: 683932ea82b52073d70b9615e53b470630203fa5.
Reviewed tree: ef95252abc7e392092704a6a486db2dc134b8bb4.

### Scope and F4 disposition

Independently computed `git range-diff d9519ff4b7046774bfde500876a60b8e3f531afc..560ec57d367b769249bcb3191422272538845334 d9519ff4b7046774bfde500876a60b8e3f531afc..683932ea82b52073d70b9615e53b470630203fa5`. All eight earlier commits compare equal. Only added commit `683932ea82` requires review. No rebase or conflict changes exist.

The sole diff changes editorial-identity-e2e.test.ts's account seed headroom from 2 to 7 and explains the five existing sibling holds. With 28 accounts and five held, the 21-site case has 23 free accounts and reaches its identity-pool assertion. Both test cases, the shared-root ordering, the identity_pool_exhausted assertion, the 20/21 count checks, and the no-persona/failed-ledger assertions remain intact.

F4 is closed. F1-F3 remain closed and their product code, tests, and proof inputs are unchanged. No new Fix, Nit, or operator action was introduced by this repair.

Evidence: `check recheck2-b-repair: 0 implementation/check-recheck2-b-repair-1793667642507-1921461.log`, read back with `akrogon log`.

### Red-merge recovery evidence

implementation/report.md records the original merge command `bun run framework:verify`, rejected run `d6900b0e-bc92-4181-8cbf-be5f9ecfe4a7`, rejected base/head, both failures, the narrow rerun commands and results, and the repaired base/head.

Read the following kept logs:
- `check fix-merge-editorial-red: 1 implementation/check-fix-merge-editorial-red-1793667533875-1905470.log`: exact reproducer `bun test --isolate ./.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts` on rejected head 560ec57d36. One pass and one failure, reproducing INIT_HOSTING_CLIENT_COLLISION before the identity-pool check.
- `check fix-merge-editorial-green: 0 implementation/check-fix-merge-editorial-green-1793667539615-1906361.log`: the same command and arguments after the sole fixture correction. Two pass, including the original oversized identity-pool case. This follows the last change to the fixture and no helper/test edits occurred afterward.
- `check fix-merge-font-red: 0 implementation/check-fix-merge-font-red-1793667595595-1906977.log`: `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts`, nine pass including the original corrupt-font case. No browser/font code or expectation was changed. Combined with the original CDP disconnect log in the merge entry above, its disposition is inconsistent, not known-red. No base-red filing is warranted.

The rejected run was a completed configured merge check with a leaf-caused fixture failure, and A reproduced the narrow failing unit before correcting it. No proof-command substitution, filtering, skipped cases, or widened live action was used.

### Current verification and receipt scope

The configured leaf receipt `ced8a591-5cfb-4b8c-926a-abd857cdc0a9` is complete, exit 0, for current SHA/tree/base. It records `verify cheap: 0 implementation/check-cheap-1793667618650-1909963.log` and `verify leaf 683932ea82b52073d70b9615e53b470630203fa5: green`.

The report's parenthetical that configured verification includes both reproducers' suites overstates the leaf receipt's scope: its command is `bun run framework:verify:cheap`. Those two units are separately proven by the narrow logs above. The full merge suite remains for the merge turn; no green merge receipt is claimed here. This wording does not leave a correctness or required-evidence gap.

Read-back evidence: `check recheck2-b-receipt: 0 implementation/check-recheck2-b-receipt-1793667652849-1921694.log`.

The earlier planned hosting-ledger and init proofs remain applicable because only an unrelated test-local seed helper changed. No redundant proof rerun was needed.

### Test citation, docs, and integrity

The trailers already listed in the previous re-check remain unchanged. The current base..HEAD range adds this final trailer in `683932ea82b52073d70b9615e53b470630203fa5`:

```text
Test-Change: .claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts merge run b1a3b46a red on INIT_HOSTING_CLIENT_COLLISION; fixture seeds extra accounts for sibling-held ids per brief C2 sibling-config exclusion
```

The path matches `src/test-files.ts`. The real failing configured merge run and brief C2 justify the existing fixture correction. No assertion was deleted, altered, or weakened.

Read arch-define-entity/SKILL.md's documented 20-record identity pool and the preserved oversized-network assertions. No documented behavior changed. No AREA.md, lesson, production code, dependency, or runner changed in this repair.

`check recheck2-b-doc-integrity: 0 implementation/check-recheck2-b-doc-integrity-1793667684146-1922655.log`: clean worktree at the reviewed head/tree and no whitespace errors in the repair. No B code edits, commits, external operations, or new fixtures were made. No reusable Nit remains.

## 2026-11-03 merge: attempt 2325c94f-e5ad-42c8-93c9-e4a133d76773

Base/rebase target: d9519ff4b7046774bfde500876a60b8e3f531afc.
Recorded top and tested head: 683932ea82b52073d70b9615e53b470630203fa5.
Tree: ef95252abc7e392092704a6a486db2dc134b8bb4.
The command already applied the top. B made no fetch, rebase, code edit, or commit.

Initial merge verification `f8a06e7d-d809-4ebe-9a29-460194c2677f` ran `akrogon verify --attempt 2325c94f-e5ad-42c8-93c9-e4a133d76773`, with configured command `bun run framework:verify`. It exited 1. Kept log: `implementation/check-verify-1793667998318-1924014.log`.

The only failing unit was `test:emdash-kit`, whose command is `bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/`:

```text
(fail) (unnamed) [6139.57ms]
  ^ a beforeEach/afterEach hook timed out for this test.
135 pass
1 fail
```

The complete leaf diff touches no EmDash, browser, runner, or dependency file. The EmDash tests reference neither the hosting ledger nor init. No plausible cause in this leaf was found. Evidence: `check merge2-b-failures: 0 implementation/check-merge2-b-failures-1793668025438-2124695.log` and `check merge2-b-cause: 0 implementation/check-merge2-b-cause-1793668036868-2124881.log`.

Applied the skill's one unchanged-head retry with the same `akrogon verify --attempt 2325c94f-e5ad-42c8-93c9-e4a133d76773`. Completed merge receipt `c09e94b1-215f-4e9c-aa73-ede0a37e149b` records the same configured `bun run framework:verify`, exit 0, on the identical head/tree/base:

```text
verify verify: 0 implementation/check-verify-1793668316231-2125065.log
verify merge 683932ea82b52073d70b9615e53b470630203fa5: green
```

EmDash reports 135 pass and 0 fail on this retry. Disposition: inconsistent. Both completed runs' logs were read through `akrogon log`; no known-red classification, base pass, or base-red filing is warranted. No advisory failure or operator action remains.

`check merge2-b-green-evidence: 0 implementation/check-merge2-b-green-evidence-1793668337788-2342773.log` confirms the complete green merge receipt, unchanged clean worktree, matching head/tree, and descent from the recorded top. Proceeding to the final merged gate under the same attempt.

Final gate: `akrogon phase same-client-accounts merged --slot B --check --attempt 2325c94f-e5ad-42c8-93c9-e4a133d76773` returned `ok`. The completion owner's brief is the standalone same-client-accounts brief read for this pass. Calling merged to let the command push the tested head and move the owner.


Next requested destination: merge.




