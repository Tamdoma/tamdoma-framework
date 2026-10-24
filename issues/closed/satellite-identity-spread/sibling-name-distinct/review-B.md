# Review B

Date: 2026-10-21. Phase: check.review. Verdict: **fix**.

Base: `70541b90a287e78ab4197943eab49f2ab910e5d6`.
Reviewed head: `c3c0ba1fae6136ed1df6b24dc5715675548867c3`.
Initial blind review. Debate is off, so no positions/rebuttal artifacts were expected. No peer review was read. No product files were edited or committed.

## Fixes

### F1 — Candidate API does not accept the locked parsed-pool input

Location: `.claude/skills/arch-define-entity/scripts/generate-persona.ts:600-605,623-634`.

The locked design's name-allocation correction 3 and leaf architecture require the exported pure name function to take parsed pool data, explicitly so too-small pools can be passed directly without a pool-path seam. Instead, both exported name functions take `HandoffInputs`, call `namePoolAndTopics`, and synchronously read the pool and topics from paths. Exporting `NamePool` does not provide a function that accepts it. The plan's D2 contradicts this locked design requirement.

Source and consequence today: criterion 6's required too-small-pool invocation cannot be made against this API with parsed data. The committed test consequently supplies real file paths and reserves all returned names instead of exercising the specified small input. This is a broken design contract, not a request for a new abstraction. Keep file loading at the existing callers and pass parsed pool/topics to the shared pure name function, preserving candidate 0 and traversal order. Reconcile the conflicting plan decision through A if needed.

Trace: `check review-b-locations: 0 implementation/check-review-b-locations-1792589836058-3495845.log` (read back with `akrogon log`).

### F2 — Criterion 6 is proved by test-owned allocation rather than production allocation

Location: `.claude/skills/arch-define-entity/test/business-name.test.ts:91-125,151-159`.

The 20-site test calls a locally implemented `allocate`, including its own reservation, clearing and failure logic. The exhaustion test reserves every candidate returned by production and runs a test-local `.find`. Neither reaches the production name allocator's `BUSINESS_NAME_EXHAUSTED` path, failing-site identification, need/have, or subsequent blocked sites. Criterion 7 exercises the separate override-clash branch and cannot prove exhaustion diagnostics. Thus criterion 6 has no test that catches failure of its named outcome. Returning the first candidate or dropping need/have in the production exhaustion branch would leave this criterion's tests green.

This finding is grounded in the explicit done-criterion, not a hypothetical input. Prove the too-small parsed-pool case against production allocation and assert the failing site, need 1/have 0 and no reused name. Prove the 20-site case through production allocation rather than a copied loop. Existing preview/network-plan fixtures and Bun are available, so this is missing case coverage, not absent proof machinery. No widened pool-path seam or new runner is requested.

Trace: the same locations log above, plus `check review-b-targeted: 0 implementation/check-review-b-targeted-1792589853275-3495513.log` (read back). All 74 current tests pass, including the copied-loop cases, which does not close this gap.

## Verification

- Independently ran the complete four affected test files, after the configured locked install: **74 pass, 0 fail**, 1564 assertions. `check review-b-targeted: 0 implementation/check-review-b-targeted-1792589853275-3495513.log`.
- Read the implementation's configured cheap-check log: `check cheap: 0 implementation/check-cheap-1792589706998-3322119.log`. The required command completed. The configured cheap runner does not run these four behavioral test files, so their separately kept runs remain necessary evidence. No runner or configuration was changed by this leaf.
- Read the kept current rule, 10-site and override-parity proof logs. The current rule proof contains all eight binding examples. The focused 10-site proof passes and the override failure reaches both network-plan and pool check. Current full-file review run supersedes any concern about stale focused proof after changes to helpers or fixtures.
- The changed baseline's two hashes have a concrete source: the base site-4 name clashes with site-3 under the locked rule. Reallocation and resulting persona/schema hash changes are permitted by criteria 1 and 3. Existing unchanged-name/parity and kept-persona tests pass.
- Inspected reservation order, the saved pre-blacklist name seed, preview-to-generator handoff, mismatch checking, and pre-write failure handling. No additional concrete behavior defect established.
- Read the affected entity skill, its quickref, the network-plan skill and reference index. The new input is documented in the entity skill. No incorrect existing documented behavior was established. No `AREA.md` is changed, so no changed-area path listing is applicable.

## Test-Change trailers

Reviewed trailers in `70541b90..HEAD` against the actual diff and `akrogon/src/test-files.ts`:

| ID | Commit | Path and trailer source | Judgment |
| --- | --- | --- | --- |
| T1 | c88400baf | `network-plan.test.ts`: adds criterion 1, 4 and 5 coverage for sibling-name-distinct | Adds cases, preserves existing assertions. Accepted. |
| T2 | a05cdd40d | `site-draws-preview.test.ts`: extends criterion 2 parity to business_name | Adds the required name parity assertion. Accepted. |
| T3 | ac509934e | `pool-parity.test.ts`: adds criterion 7 override-clash halt and --check refusal | Adds a real-entry failure case. Accepted. |
| T4 | 5c031af78 | `fixtures/plumbing-plan-baseline.json`: site-4 persona/schema hashes change because Albuquerque Nm Drip Answers clashes with site-3 Albuquerque Nm Flush Journal and reallocates to Methodical Sewer Desk, brief criteria 1/3 | Concrete old expectation contradicted by new required behavior. Accepted. |
| T5 | c3c0ba1fa | `business-name.test.ts`: replaces five invented non-binding cases with eight binding name-rule examples and supplies pool_paths | Binding-table correction has a cited source. Accepted as an expectation correction. The API and proof gaps remain F1/F2. |
| T6 | c3c0ba1fa | `fixtures/plumbing-plan-baseline.json`: brief criteria 1 and 3, same recorded clash/reallocation as T4 | Repeats T4's source in a citation-only commit. No additional fixture change. |

The original new business-name test file needs no old-test trailer. The citation-only final commit changes no code. No test skip, filter or runner disabling was introduced in the diff. The plan's focused `-t` invocations are its originally named proofs, not a later narrowing. The report records expectation corrections rather than a proof-command replacement.

## Nits and operator actions

None. No live grants, secrets, paid calls or operator access are required by this leaf.

## Disposition

Request `check.repair` with verdict `fix`. The command determines aggregation and routing. F2 requires additional criterion proof cases, which follow the skill's handoff-to-A rule during repair. F1's implementation must satisfy the locked design rather than treating the conflicting plan as permission to change it.

## 2026-10-21 check.repair B

Input head: `c3c0ba1fae6136ed1df6b24dc5715675548867c3`.
Repaired head: `58ba192d1105272cfbf8467f63a35406c6c878e1`.
Read both initial reviews. A recorded no Fixes. No operator actions are open.

### F1 repaired

- Reproduction commit `ba2fb483f` adds one direct parsed-pool regression. It supplies only geography, site type and a one-entry parsed pool/topic set, expects all three renderable names, and checks candidate 0 against the shared single draw. On the rejected implementation it fails reading absent `inputs.pool_paths`, demonstrating the locked API contract failure.
- Fix commit `58ba192d1` moves file loading into exported `loadNamePoolData`. The generator and preview load at their boundaries and pass that data to the pure `businessNameDrawn` and `businessNameCandidates`. The preview reuses the same parsed data when enumeration is needed. Removed the redundant private single-draw wrapper. Candidate traversal, seed calculation and reservations are unchanged.
- Searched all TypeScript call sites. Updated the generator, preview, and three existing candidate-test calls. Existing test assertions and expected names were unchanged. The fix commit's `Test-Change` trailer cites F1 and design correction 3 for this call-signature adaptation.
- Appended the required implementation note to `plan.md`, naming design correction 3 and Leaf architecture. No locked design or brief text was changed.

Fail-before/pass-after evidence, both read back with `akrogon log`:

```text
check repair-b-f1-red: 1 implementation/check-repair-b-f1-red-1792590047944-3733040.log
check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1792590092454-3756613.log
```

The green run has 13 passing tests, including the regression and the existing planned rule/candidate proof. B wrote only that one reproduction test. The planned proofs below also pass on the committed repaired head.

### Current verification

Configured setup ran under its install lock before dependency-using proofs. Replayed all six commands named in the plan, with their original files and `-t` arguments. Also reran the existing baseline and kept-persona cases because the shared renderer changed. Every log below was read back with `akrogon log`.

```text
check repair-b-name-rule: 0 implementation/check-repair-b-name-rule-1792590129569-3804081.log
check repair-b-name-10site: 0 implementation/check-repair-b-name-10site-1792590123161-3804087.log
check repair-b-name-update-peer: 0 implementation/check-repair-b-name-update-peer-1792590120922-3804095.log
check repair-b-name-override: 0 implementation/check-repair-b-name-override-1792590121168-3804089.log
check repair-b-name-preview-parity: 0 implementation/check-repair-b-name-preview-parity-1792590121141-3804085.log
check repair-b-name-parity-check: 0 implementation/check-repair-b-name-parity-check-1792590120724-3804088.log
check repair-b-name-baseline: 0 implementation/check-repair-b-name-baseline-1792590153379-3844523.log
check repair-b-kept-name: 0 implementation/check-repair-b-kept-name-1792590153140-3844532.log
verify cheap: 0 implementation/check-cheap-1792590157967-3805578.log
verify leaf 58ba192d1105272cfbf8467f63a35406c6c878e1: green
```

No checks failed, no known-red disposition was needed, and no merge checks were run. The unchanged criterion-6 copied-loop proof still passes but does not resolve F2. No reusable Nit is held by B.

### Handed to A

- **F2, criterion 6:** missing proof cases with the existing Bun runner and preview/network-plan fixtures. Exercise production allocation with a too-small parsed pool and assert site identity, need 1/have 0 and no name reuse. Exercise 20-site one-topic allocation through production allocation, replacing the test-owned allocation as evidence. This is the check.repair exception for a criterion missing only a case/capture/recording, and any correction of existing test expectations or proof mapping belongs to A. F1 now supplies the parsed-data API required by these cases. No new runner, live action or pool-path configuration is needed.

Request `check.fix` for A to finish F2. F1 is repaired and verified.

## 2026-10-21 check.review B — repair re-check

Verdict: **ready**. F1 and F2 are resolved.

Original reviewed base: `70541b90a287e78ab4197943eab49f2ab910e5d6`.
Prior reviewed head: `c3c0ba1fae6136ed1df6b24dc5715675548867c3`.
B repair handoff: `58ba192d1105272cfbf8467f63a35406c6c878e1`.
Reviewed repair head: `771e4edf738518be455143ca18f9f3295e5bcd26`.

Reviewed only the repair diff from the prior reviewed head, including B's already verified F1 changes and A's `e57d59569`/`771e4edf7` changes. The branch was not refreshed or rebased, and this was not a red-merge return, so no range-diff or rejected-merge proof is applicable. No product files were edited or committed on the reviewed branch.

### Findings resolved

- **F1:** parsed-pool APIs and the direct no-filesystem regression remain intact. The regression passes on the reviewed head.
- **F2:** `allocateBusinessName` now owns the production drawn-name check, candidate traversal, reserved-owner exclusion and exhaustion report. The preview calls it and forwards its error code, detail and need/have before blocking later sites. The rewritten criterion-6 cases call that same function. The 20-site test uses real pool data and production cell/seed helpers. The small parsed pool's three possible names are independently reserved, and the test asserts failure instead of a reused name, the failing site, need 1/have 0 and total traversal count. The third case proves a reserved drawn name is skipped.

The isolated allocator is an appropriate boundary for criterion 6: the preview's independent contact-pair capacity gate prevents a full 20-site preview. The recorded plan note preserves the required name-allocation outcome without adding pool-path configuration. The extraction preserves the preview's successful allocation and failure wiring. No additional defect introduced by the repair was found.

### Proof evidence

Read A's current six planned proof logs and the configured cheap-check log through `akrogon log`. Their runs follow the latest test/helper changes. Original commands, cases and runner configuration were retained. The test's criterion-6 replacement is the requested correction for F2, rather than a weakened acceptance result.

```text
check name-rule: 0 implementation/check-name-rule-1792590662644-238156.log
check name-10site: 0 implementation/check-name-10site-1792590665184-238257.log
check name-update-peer: 0 implementation/check-name-update-peer-1792590666423-239599.log
check name-override: 0 implementation/check-name-override-1792590667294-240129.log
check name-preview-parity: 0 implementation/check-name-preview-parity-1792590668292-240598.log
check name-parity-check: 0 implementation/check-name-parity-check-1792590668985-241247.log
verify cheap: 0 implementation/check-cheap-1792590707916-242450.log
```

A's report described a deliberate break without a kept red log. B filled that evidence gap independently in a temporary detached checkout of the reviewed head: replacing the production allocator's candidate traversal with `[drawn]` makes all three criterion-6 cases fail. The checkout was removed after the run and its absence checked. This intentional red is directly caused by the deliberate change and is not a check failure or known-red case on the reviewed branch.

```text
check recheck-b-deliberate-break: 1 implementation/check-recheck-b-deliberate-break-1792590793799-303820.log
check recheck-b-allocation-green: 0 implementation/check-recheck-b-allocation-green-1792590799993-304436.log
```

Both logs were read back. The unchanged reviewed head passes all 13 tests across the rule/allocation file and F1 regression file, with 220 assertions. The deliberate break fails the 20-site allocation at site-20, the small-pool traversal-count assertion, and the reserved-name skip case. No further full-check rerun was needed because the current committed head already has a passing configured check and review changed no code.

Repair trace: `check recheck-b-diff: 0 implementation/check-recheck-b-diff-1792590732464-291118.log`, read back. The current entity quickref and network-plan skill were opened. No documented behavior changed through the extraction, and no `AREA.md`, index or lesson file changed in the repair.

### Additional Test-Change trailers

| ID | Commit | Path and cited source | Judgment |
| --- | --- | --- | --- |
| T7 | ba2fb483f | `business-name-pool-input.test.ts`: F1 and locked name-allocation correction 3 | New direct regression for the required parsed-pool contract. Accepted. |
| T8 | 58ba192d1 | `business-name.test.ts`: F1 and design correction 3 | Call-signature adaptation with existing expectations unchanged. Accepted. |
| T9 | 771e4edf7 | `business-name.test.ts`: F2, replacing copied allocation with production allocation | Replaces the three inadequate criterion-6 proofs with cases catching the same required outcomes at the production allocator. Binding rule examples remain unchanged. Accepted. |

No open Fixes, operator actions or reusable Nits remain. Request `merge` with verdict `ready`.

## 2026-10-21 merge B — solo rebase

Attempt: `15575ad0-79c6-4933-bfac-0f618461082f`.
Prior reviewed head: `771e4edf738518be455143ca18f9f3295e5bcd26`.
Old base: `70541b90a287e78ab4197943eab49f2ab910e5d6`.
Fetched rebase target: `4c9edc7a62ebd45b2b392cd6e04cee5fd659d864` (`origin/main`).
Resolved head: `da9a8ae88ce1a67faed71d59977aff9d938d43d0`.

The only conflict was site-4's persona hash in `plumbing-plan-baseline.json`. Main's identity-topic rewrite changes all four persona hashes; this leaf changes site-4's business name. Kept upstream site-1/2/3 hashes and the leaf's already reviewed site-4 persona/schema expectations. Both code changes remain. No new expected hash was generated or corrected at merge. The combined site-4 output may require A's expectation correction after verification.

`git range-diff 70541b90a287e78ab4197943eab49f2ab910e5d6..771e4edf738518be455143ca18f9f3295e5bcd26 4c9edc7a62ebd45b2b392cd6e04cee5fd659d864..da9a8ae88ce1a67faed71d59977aff9d938d43d0` shows all 13 commits equivalent except the conflicted commit's upstream old hash. Retired-lesson removal returned `none`.

```text
check merge-b-rebase: 1 implementation/check-merge-b-rebase-1792592165223-1569527.log
check merge-b-conflict: 0 implementation/check-merge-b-conflict-1792592175400-1570080.log
check merge-b-continue: 0 implementation/check-merge-b-continue-1792592190246-1570756.log
check merge-b-range: 0 implementation/check-merge-b-range-1792592200909-1571156.log
check merge-b-lessons: 0 implementation/check-merge-b-lessons-1792592201038-1571238.log
```

### Merge verification red — return to A

Rebase target: `4c9edc7a62ebd45b2b392cd6e04cee5fd659d864`.
Rejected tested head: `da9a8ae88ce1a67faed71d59977aff9d938d43d0`.
Run: `ed8a37a6-25ed-4870-a45c-e40695f10ab0`.
Invocation: `akrogon verify --attempt 15575ad0-79c6-4933-bfac-0f618461082f`.

The configured failing `merge_checks.verify` command, exactly as configured:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

```text
verify verify: 1 implementation/check-verify-1792592425470-1571794.log
verify merge da9a8ae88ce1a67faed71d59977aff9d938d43d0: red
```

Read the kept log with `akrogon log`, including each failing unit's output. The leaf has direct causes for the red command, so this is not the unchanged-head retry/known-red case.

- **F3 — combined persona baseline expectation is stale.** `test:satellite-network-plan` fails `criterion 1: plumbing fixture outputs stay byte-identical to the recorded baseline`, at `site-draws-preview.test.ts:120`. Expected site-4 persona hash `84abe540bd3a8c306eec8f8e9fbb6ac63b82d3458204860530c34996a3036ad1`, received `b047da779eaa85a3ee0b1ebcec929072b8e2a7c7c8df4bfe1279ca9a4fd239d3`. Source: the real plumbing fixture now combines main's rewritten editorial identity with this leaf's allocated name. A must validate the combined output and correct the fixture expectation, citing both outcomes. B does not correct test expectations at merge.
- **F4 — missing-pool diagnostics regress at the fixture entry.** `test:satellite-fixture-network` fails `negative-suite.ts`, scenario `nonexistent-pool-path-in-handoff`. Expected `/POOL_PATH_MISSING[\s\S]*name-topics/`, observed `STEP_FAIL network-plan: ENOENT: no such file or directory, open '<temporary fixture root>/00-network/pools/name-topics.json'`, followed by `ELIGIBILITY_MISSING`. Source: the fixture's actual missing-path negative scenario reaches the new preview name-data file read, which precedes the existing typed pool-path refusal. The name-allocation change plausibly causes this failure. A must restore the named pool-path failure at the appropriate boundary and prove the negative scenario without weakening its expectation.
- **F5 — additional remote-image failure, cause not established.** `test:remote-image` reports `[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443` and `remote-image: 1 assertion(s) failed`. No touched remote-image file or plausible connection to this leaf was found. This is recorded for A's rerun and triage, not claimed as a leaf product defect or known-red exemption. The full verify already has F3/F4 causes, so no unrelated full-command retry was performed at this ending.

No merge gate or push was attempted. Both main's identity code and this leaf's naming code are preserved on the clean rebased branch. Return to `check.fix` with the current attempt so A can finish the repairs and required red/green recording on this rebased head.

## 2026-10-21 check.review B — rejected-merge repair re-check

Verdict: **fix**, for missing repair verification evidence (F6). No new product defect established.

Prior reviewed base: `70541b90a287e78ab4197943eab49f2ab910e5d6`.
Prior reviewed head: `771e4edf738518be455143ca18f9f3295e5bcd26`.
Handed-off rebase target: `4c9edc7a62ebd45b2b392cd6e04cee5fd659d864`.
Rejected rebased head: `da9a8ae88ce1a67faed71d59977aff9d938d43d0`.
Reviewed head: `13a485b0edcff240573e36d2ced2d2f530cd70d9`.

Computed the required range-diff independently. The original 13 commits are equivalent except the previously recorded baseline conflict. Reviewed that resolution and the two added repair commits. Main's commits were not reviewed as repair. The worktree is clean. No code was edited or committed.

### Repair assessment

- **F3:** `13a485b0e` changes only site-4's persona baseline hash to the exact combined-output hash observed in rejected merge verification. Its `Test-Change:` trailer cites F3 and the combined identity/name output. Accepted against the real recorded output and the test-path rule. This is T10, following T1–T9 above.
- **F4:** `c58081304` checks the name-pool and external-topics paths at their first read and raises `POOL_PATH_MISSING` with the missing path. This addresses the traced early-preview read. Pure parsed-pool allocation stays unchanged. The existing negative scenario is an appropriate regression, but its claimed green rerun has no kept evidence (F6).
- **F5:** the report calls the remote-image failure transient and says its standalone rerun passed. No kept rerun supports that disposition (F6).

Opened the entity quickref and affected entity/network-plan skill contracts. No documented behavior changed through these repairs. No AREA.md, index, lesson, runner configuration, test skip or filter changed. F1/F2 remain resolved.

### F6 — Rejected-merge repair lacks kept reproducing-command results

Source: the actual configured merge run rejected `da9a8ae88` with the baseline failure, `nonexistent-pool-path-in-handoff` failure and remote-image failure recorded above. The latest report's merge-repair section claims `test:satellite-network-plan` (188 pass), `test:satellite-fixture-network` (all phases pass) and `test:remote-image` passed, but supplies no kept logs for those runs, no complete reproducing-command arguments and no rejected/rerun base-and-head record. The implementation log inventory after the rejected run contains only the six focused criterion proofs, setup and cheap check. None exercises the missing-path negative scenario or remote-image case, and the focused preview proof filters out the corrected baseline case.

Consequence today: the product repair and the claim that all rejected units now pass cannot be verified. This is material evidence missing under check-issue's explicit red-merge re-check rule, not a new test request or a requirement to rerun the entire merge suite.

Required correction: use the existing runners through `akrogon run-check` to keep current green results for the narrow reproducing commands covering F3/F4 and the F5 rerun. Record the exact commands, arguments, base/head and results in `implementation/report.md`, together with the rejected run's command, output, base/head and red evidence. The existing kept rejected-merge log may supply red evidence when it covers the same reproducing invocation; otherwise retain the narrow command's red result on the rejected head for the product repair. No new test, helper, proof machinery or changed expectation is requested. This report/proof correction belongs to A under the repair handoff rules.

### Evidence reviewed

All listed logs were read back with `akrogon log`.

```text
check recheck-b-merge-repair: 0 implementation/check-recheck-b-merge-repair-1792592976749-2111280.log
check recheck-b-proof-contract: 0 implementation/check-recheck-b-proof-contract-1792592990384-2112065.log
check recheck-b-evidence-inventory: 0 implementation/check-recheck-b-evidence-inventory-1792593010781-2114738.log
check name-rule: 0 implementation/check-name-rule-1792592894666-2088130.log
check name-10site: 0 implementation/check-name-10site-1792592895803-2088191.log
check name-update-peer: 0 implementation/check-name-update-peer-1792592896154-2088439.log
check name-override: 0 implementation/check-name-override-1792592896604-2088570.log
check name-preview-parity: 0 implementation/check-name-preview-parity-1792592897035-2088694.log
check name-parity-check: 0 implementation/check-name-parity-check-1792592897360-2088809.log
verify cheap: 0 implementation/check-cheap-1792592928228-2089146.log
```

The six planned commands have current passing output after the repairs, and the configured cheap check passed. These results do not replace the missing rejected-unit reruns. Re-read the rejected `check-verify-1792592425470-1571794.log`, confirming the exact F3 hash, F4 missing-path scenario and F5 CONNECT failure. No checks were rerun in this review because the existing evidence already establishes the specific gap. No operator actions or reusable Nits are open. Request `check.repair` with verdict `fix`; F6 requires A's proof/report correction.

## 2026-10-21 check.repair B — F6 disposition

Input and unchanged head: `13a485b0edcff240573e36d2ced2d2f530cd70d9`.
Base: `4c9edc7a62ebd45b2b392cd6e04cee5fd659d864`.

Re-read the skill, ponytail reference, brief, locked design, plan and implementation report, and every finding in the latest B re-check. F6 is the only open Fix. The current report still lacks the kept rejected-unit reruns. No product repair, test expectation correction, missing machinery or operator action is involved. No code or proof inputs changed, no commits were made, and no duplicate criterion/check runs were needed for this handoff.

Context evidence, read back with `akrogon log`:

```text
check repair-b-f6-context: 0 implementation/check-repair-b-f6-context-1792593071678-2117041.log
```

### Handed to A

- **F6:** missing capture/recording on existing tools, the check.repair handoff exception. Use the existing Bun/package runners for the corrected baseline (criterion 3), missing-pool negative scenario (F4), and remote-image rerun (F5), keeping results through `akrogon run-check`. Update `implementation/report.md` with exact rejected/rerun commands and arguments, base/head, results and kept-log references, including product-repair red evidence from the rejected head. Existing rejected-merge output may be reused where it proves the same invocation. No new cases, runner, helper, expectation changes or full merge-suite requirement are requested.

No doable product Fix remains with B, and no operator action or reusable Nit is open. Request `check.fix` for A to supply F6's missing proof records.

## 2026-10-21 check.review B — F6 evidence re-check

Verdict: **ready**. F6 is resolved. No open Fixes, operator actions or reusable Nits remain.

Prior reviewed base/head: `4c9edc7a62ebd45b2b392cd6e04cee5fd659d864` / `13a485b0edcff240573e36d2ced2d2f530cd70d9`.
Handed-off base/head: `c8b5a3808e50c7ee6ab3723c83e1e035a4fcae19` / `08238ae6bec96c11c87e55fce3409938e1e9203a`.
Rejected merge base/head remain `4c9edc7a62ebd45b2b392cd6e04cee5fd659d864` / `da9a8ae88ce1a67faed71d59977aff9d938d43d0`.

Independently ran `git range-diff 4c9edc7a62ebd45b2b392cd6e04cee5fd659d864..13a485b0edcff240573e36d2ced2d2f530cd70d9 c8b5a3808e50c7ee6ab3723c83e1e035a4fcae19..08238ae6bec96c11c87e55fce3409938e1e9203a`. All 15 commits are patch-equivalent. There are no new repair code changes or conflict resolutions. Main's commits were excluded from repair review. Worktree is clean. No code was edited or committed.

### F6 resolved

The report now records the rejected command and failing output, rejected base/head, current base/head, exact narrow package-script commands, green results and retained logs. Its abbreviated rejected wrapper identifies the unchanged full configured command already recorded above. Re-read the rejected log: the same package invocations expose F3's baseline mismatch and F4's missing-pool scenario, providing red evidence on the rejected head. The retained current runs show:

- F3: `bun run test:satellite-network-plan` passes all 188 tests, including the corrected baseline and kept-persona cases.
- F4: `bun run test:satellite-fixture-network` passes all phases, explicitly including `nonexistent-pool-path-in-handoff=network-plan`.
- F5: `bun run test:remote-image` exits 0, with the real run asserting no network attempts. Inspected `proxy-control.js`: its child intentionally exits 1 after an injected fetch, and the parent asserts that result before succeeding. The log's trailing failure text is expected control stderr. A green rerun establishes current passing behavior, not the report's suggested external-connectivity cause. No product change or additional work is needed for F5.

Read all six refreshed criterion proof logs and the current configured cheap-check log. All pass after the refresh. Commands retain the planned cases and arguments. No proof-command correction or changed expectation was introduced in this pass. F1–F4 remain resolved. Opened the entity quickref again; no documented behavior changed. No AREA.md, index, lesson, runner, skip or filter changes were introduced.

### Evidence

Every cited log was read through `akrogon log`.

```text
check recheck-b-f6-range: 0 implementation/check-recheck-b-f6-range-1792593447497-2299235.log
check recheck-b-f6-control: 0 implementation/check-recheck-b-f6-control-1792593457638-2299688.log
check merge-repair-network-plan: 0 implementation/check-merge-repair-network-plan-1792593278876-2269892.log
check merge-repair-fixture-network: 0 implementation/check-merge-repair-fixture-network-1792593286829-2283787.log
check merge-repair-remote-image: 0 implementation/check-merge-repair-remote-image-1792593291184-2285641.log
check name-rule: 0 implementation/check-name-rule-1792593351437-2290965.log
check name-10site: 0 implementation/check-name-10site-1792593352686-2291028.log
check name-update-peer: 0 implementation/check-name-update-peer-1792593353119-2291116.log
check name-override: 0 implementation/check-name-override-1792593353589-2291319.log
check name-preview-parity: 0 implementation/check-name-preview-parity-1792593359232-2291680.log
check name-parity-check: 0 implementation/check-name-parity-check-1792593359556-2291762.log
verify cheap: 0 implementation/check-cheap-1792593391363-2292417.log
```

### Test-Change trailers

Listed trailers for `c8b5a3808..08238ae6b`. They are unchanged under the verified range-diff, so T1–T10 and their source judgments above still apply. In particular T10 is now commit `08238ae6b`, and F4's product repair is now `21bd59d9d`. No new test file or expectation change needs a new trailer judgment.

Current kept results close the missing-evidence gap, so no duplicate test or full-check run was needed in review. Request `merge` with verdict `ready`.

## 2026-10-21 merge B — second solo attempt

Attempt: `821eff2d-473f-4840-8867-2e93e1d1d213`.
Old base: `c8b5a3808e50c7ee6ab3723c83e1e035a4fcae19`.
Prior reviewed head: `08238ae6bec96c11c87e55fce3409938e1e9203a`.
Fetched target: `563cd2f5205fc7b4403d7abf740089e85ed4ff0b`.
Resolved head: `25f7aa94b4d95b819d2ff4354c8fd57cb3d61fca`.

Resolved two conflicts while replaying the baseline-changing commits. Preserved main's sourced-title sitemap and schema expectations for unaffected sites, eligibility hash and ordering, plus the leaf's reviewed site-4 persona/schema expectations. Replayed the existing site-4 persona correction to `b047da77…`. No new expected output was generated or corrected. The combined site-4 title/name schema may need A's correction if verification demonstrates a stale expectation.

Ran `git range-diff c8b5a3808e50c7ee6ab3723c83e1e035a4fcae19..08238ae6bec96c11c87e55fce3409938e1e9203a 563cd2f5205fc7b4403d7abf740089e85ed4ff0b..25f7aa94b4d95b819d2ff4354c8fd57cb3d61fca`. Product and test changes are retained; differences are upstream title context and baseline conflict placement. Trace: `check merge-b-range-2: 0 implementation/check-merge-b-range-2-1792593570024-2306104.log`.

### Merge verification red — F7

Run: `77a06ccc-072f-447c-9c42-db0a44036ede`.
Invocation: `akrogon verify --attempt 821eff2d-473f-4840-8867-2e93e1d1d213`.
Rebase target: `563cd2f5205fc7b4403d7abf740089e85ed4ff0b`.
Rejected tested head: `25f7aa94b4d95b819d2ff4354c8fd57cb3d61fca`.

The configured failing `merge_checks.verify` command, exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

```text
verify verify: 1 implementation/check-verify-1792593798975-2306464.log
verify merge 25f7aa94b4d95b819d2ff4354c8fd57cb3d61fca: red
```

Read the kept log through `akrogon log` and traced actual failures rather than expected negative-control stderr. `test:satellite-network-plan` has 191 pass / 1 fail across 192 tests. Its `criterion 1: plumbing fixture outputs stay byte-identical to the recorded baseline` fails at `site-draws-preview.test.ts:120`:

```text
site-4/02-schema/schema.json should be byte-identical to the recorded baseline
Expected: 70ce5651b228006d64608485a02200c93c58ccdd91cd7415df90ede621b026f0
Received: 78d9f25545b14822af198ee74c71b813adbb59f94b71aab39ef08093a9acb566
```

**F7 — combined sourced-title/name schema baseline is stale.** Source: the real plumbing fixture now combines main's sourced-page-title behavior with the leaf's reallocated site-4 business name. The old leaf schema hash predates main's title changes. Consequence: the required merge check rejects the combined head. A must validate the combined schema output and correct this one baseline expectation in its own cited test commit, preserving both behaviors. This is the merge skill's test-expectation exception, not a B repair. No unrelated cleanup or new case is requested.

The narrow reproducing command is the existing package runner `bun run test:satellite-network-plan` (or its baseline test-file invocation); keep its rejected-head red and repaired-head green output through `akrogon run-check`, recording commands/arguments, base/head and log references in `implementation/report.md`. The current rejected merge log already records the package invocation's red case and may be reused for that evidence. Follow check.fix's normal refresh/proof/check requirements. No full merge-suite rerun is required solely to reproduce this baseline defect.

The other apparent FAIL strings belong to deliberate negative controls. In particular remote-image prints its rejection control, then passes its real run and finishes `Done`; the fixture-network runner also passes. No additional failing command was established. This run has a direct leaf/integration cause, so no unchanged-head retry or known-red exemption applies. Retired-lesson removal returned `none`, and completion-owner leaf briefs were gathered. No gate or push was attempted.

Return to `check.fix` with attempt `821eff2d-473f-4840-8867-2e93e1d1d213` for F7. The clean rebased head preserves both changes.

## 2026-10-21 check.review B — F7 correction re-check

Verdict: **ready**. F7 is resolved. No open Fixes, operator actions or reusable Nits remain.

Base: `563cd2f5205fc7b4403d7abf740089e85ed4ff0b`.
Rejected merge head: `25f7aa94b4d95b819d2ff4354c8fd57cb3d61fca`.
Reviewed head: `b799a02892bc571cfcf3b389f4fdc3ef684c724c`.

Reviewed only the repair and the prior merge's integration resolutions. Independently computed `git range-diff c8b5a3808e50c7ee6ab3723c83e1e035a4fcae19..08238ae6bec96c11c87e55fce3409938e1e9203a 563cd2f5205fc7b4403d7abf740089e85ed4ff0b..b799a02892bc571cfcf3b389f4fdc3ef684c724c`. It retains the previously recorded baseline resolutions and upstream title context, plus one fixture repair commit. Main's commits were not reviewed as repair. Worktree is clean. No code was edited or committed.

### F7 resolved

Commit `b799a0289` changes only site-4's schema and sitemap baseline hashes. The schema hash matches the rejected merge's observed `78d9f255…`. The sitemap hash `d087c36b…` incorporates site-4's allocated name as its home title under main's title rule. This second mismatch was hidden by the baseline test's first failing sorted key. The existing production title assignment sets the fresh home title from `personaDoc.business_name`; the report records inspection of both generated artifacts. Sites 1–3 and all other fixture entries remain unchanged. The whole-file baseline assertion still compares the exact file set and every hash.

**T11:** `b799a0289` carries `Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.json merge verification F7 on rejected head 25f7aa94b; verified combined sourced-title and business-name output`. Accepted: real rejected output and required combined behavior contradict the two old expectations. T1–T10 remain accepted.

The report records the rejected command/output, base/head, narrow reproduction and repaired-head command/result. Read both kept `bun run test:satellite-network-plan` logs: **191 pass / 1 fail before**, **192 pass / 0 fail after**, including the unchanged baseline test. The current six planned criterion commands and configured cheap check also pass after the fixture change. No planned case was skipped or disabled, and no proof-command correction was introduced. No documented behavior changed in this fixture-only repair; the network-plan contract was opened. No AREA.md, index or lesson changed. Earlier fixes remain resolved.

### Evidence

Logs read back with `akrogon log`:

```text
check recheck-b-f7-diff: 0 implementation/check-recheck-b-f7-diff-1792594123031-2495790.log
check merge-repair-network-plan: 1 implementation/check-merge-repair-network-plan-1792593892743-2477378.log
check merge-repair-network-plan: 0 implementation/check-merge-repair-network-plan-1792594029860-2486031.log
check name-rule: 0 implementation/check-name-rule-1792594039508-2489094.log
check name-10site: 0 implementation/check-name-10site-1792594040853-2489158.log
check name-update-peer: 0 implementation/check-name-update-peer-1792594041225-2489288.log
check name-override: 0 implementation/check-name-override-1792594041725-2489368.log
check name-preview-parity: 0 implementation/check-name-preview-parity-1792594045018-2489471.log
check name-parity-check: 0 implementation/check-name-parity-check-1792594045379-2489549.log
verify cheap: 0 implementation/check-cheap-1792594076871-2489648.log
```

No duplicate checks were needed in review. Request `merge` with verdict `ready`.
