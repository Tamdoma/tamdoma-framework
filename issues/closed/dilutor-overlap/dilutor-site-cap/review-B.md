# Review B: dilutor-site-cap

Date: 2026-10-29
Phase: check.review, initial blind review
Base: `8c89b42d01df51938c496be6cd6f9f7867da6422`
Reviewed head: `142c073739014b71871624347802202d80103e61`
Verdict: **fix**

## Fixes

### F1. Criterion 4 does not prove that recorded fits enter the tally before appended draws

Location: `.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts:520`, especially the setup at lines 545–552 and assertions at lines 637–650.

Required outcome: brief criterion 4 and the design's planSites contract require recorded-fit URLs to join the projected tally before later drawn pages. The existing case proves preservation of the fit, exclusion of already-carried URLs and the drawn page count. It does not observe the fit changing an admission decision. `urlG` starts on only two other sites, so the current site may take it with or without recording its fit admission. The final allowed-set assertion also accepts either outcome. No other criterion test exercises this ordering.

Evidence: in an isolated export of the reviewed head, removed only the recorded-fit admission statement at `network-plan.ts:1074`, then ran all three criterion files using the planned Bun runner. All **24 tests and 916 assertions still passed**, including criterion 4. The source worktree remained unchanged and the temporary export was deleted. This confirms the report's B3 limitation rather than proving the missing outcome.

Consequence today: a required acceptance outcome has no failing test if its implementation is removed. This is a blocking verification gap under check.review's done-criterion rule, not a claim that the reviewed product currently produces an incorrect draw. The brief explicitly names this outcome, so no additional production incident or unrelated edge case is required.

Required repair: add the smallest case using the existing `runPlan` test setup that makes a later draw's admission depend on a preceding recorded fit. Keep the recorded fit verbatim and verify the later draw's actual URLs/count. Show that omitting the admission makes this case red and the reviewed implementation makes it green. No new runner or proof machinery is needed. The existing setup can be adjusted to make the fit's carrier membership observable instead of relying on a second fixture site supporting articles. Update the report's criterion-4 evidence. This is the missing-case exception to hand to A during check.repair.

Receipt, read back with `akrogon log`:

```text
check b-fit-reservation-break: 0 implementation/check-b-fit-reservation-break-1793302023567-3948268.log
```

Short excerpt:

```text
Deliberate break: removed recorded-fit admission before appended draws, isolated copy of HEAD
Broken-product test exit: 0
24 pass
0 fail
```

## Other reviewed outcomes

The shared rule uses distinct site sets, reserves pending refresh candidates on open cycle sites, permits carrier reuse and caps new admission at the exported constant 3. Keeper order is deployed carriers first, then config order. The deployed-set helper preserves the original short-circuit rule: completed 09-deploy entry or current snapshot. The fresh allocator preserves hash ordering below the cap and gives the required refusal fields. The plan seeds saved files before update draws, stages final artifacts before publishing and admits each site's final URLs before the next site. The live allocateSiteLinks caller passes the computed file; remaining fallback callers are tests. No additional product defect was established.

C1/C2/C3/C5/C6/C7 have relevant current-head evidence. C4's preserved-file and fit-preservation portions are green; its fit-admission-before-draw portion remains unproven as F1. The baseline cap refusal provides a real runPlan red result, and the keeper deliberate break produces the expected red result.

## Verification evidence

The implementation's current-head criterion run was read back: 24 pass, 0 fail, 916 assertions. Its tests are after the last test changes in `20d6115770`; product head is `142c073739`. The recorded keeper break is red before restoration. The recorded pre-implementation update case is red because the drawn page contains a URL on three preserved carriers.

Configured verification is `akrogon verify`, whose configured `cheap` command passed on the reviewed head. Its log records the exact base/head in the schema-version check and successful completion of the configured tasks. This is the configured check set, not a claim that framework:verify:core ran. No full-check rerun was needed because the code is unchanged and current green evidence exists. The isolated deliberate break ran only the criterion files to investigate F1 and does not replace the required check receipt.

Receipts below were read with `akrogon log`:

```text
check impl-final-criteria: 0 implementation/check-impl-final-criteria-1793301856619-3929910.log
check cheap: 0 implementation/check-cheap-1793301875742-3930106.log
check impl-b4-break: 1 implementation/check-impl-b4-break-1793301830650-3929294.log
check cap-c4: 1 implementation/check-cap-c4-1793300833461-3632418.log
check b-context: 0 implementation/check-b-context-1793301915231-3942269.log
check b-code: 0 implementation/check-b-code-1793301925198-3943242.log
check b-tests-diff: 0 implementation/check-b-tests-diff-1793301933110-3944429.log
```

All log paths above are relative to this leaf. The diagnostic used the configured locked install first. It made no model, external service or paid calls, created no external resources, and required no live grant. No incomplete run or cleanup blocker occurred.

## Test-Change trailers

Range: `8c89b42d01df51938c496be6cd6f9f7867da6422..142c073739014b71871624347802202d80103e61`. Path classification was checked against akrogon's `src/test-files.ts`.

`4e3e811057`:

- `Test-Change: .claude/skills/arch-plan-satellite-network/test/dilutor-site-cap.test.ts — new file; proves the shared-rule exports and allocator takeable predicate for criteria 3,4,5,6 plus the criterion-1 reuse arm; red on absent exports.` Accepted: new file, directly tied to brief criteria.
- `Test-Change: .claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts — adds three criterion cases (2-cap, 3-cap, 4-cap) and a cross-site cap assertion in criterion 1; red on uncapped behavior, no existing expectation changed.` Accepted: additions serve criteria 1–4 and retain prior regression assertions. F1 addresses the missing C4 observation separately.
- `Test-Change: .claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts — adds criterion 7 snapshot-only deployed leg plus snapshotTreeHash import; green today, pins moved helper semantics.` Accepted: brief criterion 7 expressly requires snapshot-only classification.

`20d6115770`:

- `Test-Change: .claude/skills/arch-plan-satellite-network/test/dilutor-site-cap.test.ts — corrects fresh-arm cases to use fixture citation URLs, rewrites the refusal case as an INSUFFICIENT_AUTHORITIES details assertion, fixes the keeper all-deployed expectation to config order, fixes the reuse arm likewise.` Accepted: allocateEligibleDilutors resolves against frozen citations, brief criterion 3 requires refusal rather than a partial page, and design K3 requires config order. These corrections remove invalid expectations, not past regression protection.
- `Test-Change: .claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts — criterion 1 drops the onThree>0 leg (draw converges below cap); criterion 3-cap pins one count-4 page per site so sites 1-3 carry the at-cap URLs; no existing expectation changed.` Accepted: the plan explicitly permits dropping onThree when the actual seeded draw remains below 3. Forced count-4 pages ensure genuine carriage, as brief criterion 3 requires, instead of confusing eligibility with carriage. Existing regression assertions remain.

`142c073739` has no Test-Change trailers and changes no test files. No changed runner configuration skips or filters planned cases. Full-file criterion runs include all planned cases, so the report's command mapping is equivalent to its named filtered invocations. No proof-command correction was needed. The new expectation corrections have real sources as assessed above.

## Documentation and scope

Opened `docs/reference-index.md`, `.claude/skills/AREA.md`, both affected skills' SKILL.md pages, the fixture-network README and the artifact/snapshot contracts. No documented behavior changed: the existing prose describes planning, preservation and loader stops without specifying an uncapped admission rule. No AREA.md or index path changed, and no lesson line was removed. Code edits are within the leaf's owned surfaces. Rebalance and cadence implementation remain excluded.

## Nits and operator actions

None. No peer review was read and no peer was contacted. No source edits or commits were made during review.


## 2026-10-29 check.repair

Base: `8c89b42d01df51938c496be6cd6f9f7867da6422`. Reviewed and current head: `142c073739014b71871624347802202d80103e61`.

Read both initial reviews, the brief, design, plan and implementation report. A has no Fixes; B's F1 is the only Fix. No operator action is open. F1 requires a missing proof case using existing helpers, so it meets check.repair's explicit handoff exception. No new proof machinery or sibling implementation is required.

Repairs by B: none. No source changes or commits. No checks were rerun because the head and proof inputs are unchanged and this pass hands off the missing case rather than moving to merge. Existing green evidence and the deliberate-break result remain recorded above.

Intake evidence, read back with `akrogon log`:

```text
check b-repair-intake: 0 implementation/check-b-repair-intake-1793302194130-3959209.log
```

### Handed to A

- **F1 / criterion 4:** missing-case exception. Use the existing `bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts` runner and its `stage`, `buildInputs`, `seedFitted`, proposal and `runPlan` helpers to add a case where a recorded fit changes a later draw's admission decision. Preserve the fit verbatim, observe the later draw's URLs and count, show omission of the pre-draw fit admission turning the case red, and record the current green run in `implementation/report.md`.

Requested destination: `check.fix`, with F1 still open for A. A's N1/N2 remain deferred Nits and receive no adjacent cleanup in this pass.


## 2026-10-29 check.review after check.fix round 1

Prior reviewed base: `8c89b42d01df51938c496be6cd6f9f7867da6422`.
Prior reviewed head: `142c073739014b71871624347802202d80103e61`.
Handed-off base: `8c89b42d01df51938c496be6cd6f9f7867da6422`.
Reviewed repair head: `bd4c9e2d40e2a664859441768a0c17a7918a23e4`.
Verdict: **ready**.

### Scope and refresh

Reviewed only `142c073739..bd4c9e2d40`. Independently ran `git range-diff 8c89b42d01..142c073739 8c89b42d01..HEAD` with HEAD confirmed as `bd4c9e2d40`. The original three commits are unchanged; the sole added commit is `bd4c9e2d40`, changing only `dilutor-fit.test.ts`. The report records no rebase movement during check.fix. No product, helper, fixture, runner, configuration or dependency file changed. The worktree is clean. This round did not follow a red merge.

### F1 resolved

The repaired criterion-4 case places urlG on three other sites and records a fit admitting it to site-3. The later drawn page must contain urlG. This makes carrier membership observable: omitting the pre-draw fit admission now excludes urlG and fails the new assertion. The saved-carrier and pending-candidate exclusion assertions remain, the fit stays verbatim and the drawn page still receives its seeded count. Choosing a slug whose existing digest rule produces count 2 makes the result deterministic without changing the count rule.

Read the preserved deliberate-break log: criterion 4 fails specifically at `toContain(urlG)` when admission is removed. Read the restored run: the same case passes. The final criterion run on the repaired test is 24 pass, 0 fail, 918 assertions. Its file contents match the reviewed repair and it ran after the final test edits. The implementation report now records this evidence and explicitly supersedes its earlier B3 limitation. No current proof is missing.

### Test-Change judgment

The original trailers assessed above remain unchanged. The repair commit adds one `Test-Change` trailer for `.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts`, citing review-B F1 and the independent fit-admission, saved-file and pending-candidate roles. Accepted: brief criterion 4 requires the recorded-fit reservation to affect later draws. The changes correct the ineffective setup and add its missing observation. They retain fit preservation, at-cap exclusions, seeded counts and allowed-URL checks. No unrelated regression expectation was removed. `src/test-files.ts` classifies this existing test path correctly. No proof command was changed, filtered or disabled.

### Verification evidence

All receipts below were read back with `akrogon log`; paths are relative to this leaf.

```text
check b-recheck-diff: 0 implementation/check-b-recheck-diff-1793302439633-4027881.log
check fix-c4-break: 1 implementation/check-fix-c4-break-1793302365462-4012569.log
check fix-c4-restore: 0 implementation/check-fix-c4-restore-1793302377554-4013087.log
check fix-criteria: 0 implementation/check-fix-criteria-1793302388804-4013624.log
check cheap: 0 implementation/check-cheap-1793302408405-4014616.log
```

The cheap log identifies base `8c89b42d01df51938c496be6cd6f9f7867da6422` and head `bd4c9e2d40e2a664859441768a0c17a7918a23e4`, with all configured tasks completed. The report records a green `akrogon verify` receipt on that head. Existing current evidence is sufficient, so no redundant proof or full-check rerun was made during this re-check. The deliberate-break red is intentional, not a base-red failure. No live or paid operation, grant, external fixture or cleanup was needed.

No defect introduced by the repair was found. No documented behavior changed. There are no open Fixes, operator actions or reusable Nits held by B. A's earlier deferred Nits do not change this repair verdict. No code edits or commits were made by B. Requested destination: `merge`.


## 2026-10-29 merge attempt eb2ee26b-457d-4f6b-b0c5-162e61d8ca9d

Applied top and tested HEAD: `bd4c9e2d40e2a664859441768a0c17a7918a23e4`.
Rebase target / batch built_on / origin/main: `8c89b42d01df51938c496be6cd6f9f7867da6422`.
The worktree is clean and already at the command's recorded top. No fetch, rebase, product edit or repair commit was performed by B.

### Red merge and unchanged-head retry

Initial verify run `07b2d190-2090-4ef1-b5ee-fea4ff6f89dd` executed the configured merge command `bun run framework:verify` and exited 1. Its actual failing test is `capture waits for the current document load after a previous document loads during goto` in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:10259`: the captured response SHA was undefined instead of the SHA of `loaded`. The full leaf diff touches only dilutor planning, its tests and the deployed-set extraction. It changes no browser-capture code, shared browser helper, package configuration or dependency, and has no plausible cause for this browser timing failure.

The apparent remote-image error is an expected negative control: `test/remote-image/proxy-control.js` deliberately injects a fetch and requires its child to exit 1. Its parent reports `remote-image proxy control: attempted fetch rejected`. It is not an additional failed check. This was confirmed by reading the control script and the surrounding logs.

Following Shared endings, ran exactly `akrogon verify --attempt eb2ee26b-457d-4f6b-b0c5-162e61d8ca9d` once on the unchanged head. Retry run `6d37b3fa-6d72-4803-bf6b-8e5120fdf291` passed: the formerly failing named test is explicitly `(pass)`, the configured verify command exits 0, and the command prints `verify merge bd4c9e2d40e2a664859441768a0c17a7918a23e4: green`.

Disposition: **inconsistent**. No base-red comparison or seed filing is warranted after a green retry. No additional live or paid calls were made beyond configured verification. No test expectations or proof commands changed.

Kept command results, read back using `akrogon log`:

```text
verify verify: 1 implementation/check-verify-1793302773284-4042670.log
verify verify: 0 implementation/check-verify-1793303099302-37112.log
```

Initial failure excerpt:

```text
Expected: "2cab953f2b3607b36259abeb3703329d6b301b31277402ebf9f2b3b93e31dd53"
Received: undefined
(fail) capture waits for the current document load after a previous document loads during goto
```

Completion context: read the epic's `ISSUE.md` and all three leaf briefs. `dilutor-site-cap/brief.md` contains the implemented criteria; the other two briefs are still empty, and the epic index assigns their rebalance and cadence work separately. Completion and broadcast ownership remain with the command's actual result. Next action is the merge check gate for this attempt.

Merge gate: `akrogon phase dilutor-site-cap merged --slot B --check --attempt eb2ee26b-457d-4f6b-b0c5-162e61d8ca9d` returned `ok`. The current green receipt and Test-Change trailers were accepted.
