# Review B: cadence-ideation

Date: 2026-10-18. Slot B, initial blind check.review. Verdict: **fix**.

Base: `5a37b06bd75f39fe9a1c352997adeb352a6b1d6f`.
Reviewed head: `4a832846dd9c114f12082feb77211e16df7d3e59`.
Scope: the entire leaf diff, brief, design, plan and implementation report. Debate is off, so no positions/rebuttal artifacts are expected. No peer review was read. No code was changed or committed.

## Fixes

### F1: Handed-off suggestions lose recency when no live site opens a cycle

Location: `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts:547-601`, `scripts/cycle-commit.ts:16-24`.

Source: the normal admin entry explicitly accepts a network with a handed-off site. `mark_handoff` is a supported operator transition (network README site-state table). A run with handed-off work and no live cycle members is therefore a normal supported invocation, including when other sites are paused or archived. The engine builds `handedOffHistory` for that site but writes it only inside `if (commits)`, whose predicate requires `cycleMembers.length > 0`.

Consequence today: `--apply` exits successfully and emits suggestions without saving their identities or time. An identical refresh is accepted again inside its cap. This breaks brief criterion 5 and plan D6/D7, not merely a missing test.

Proof: regenerate the existing cadence fixture, archive drip for live site-1/site-2, keep the existing typed-empty sites and full handed-off site-9, bind the existing proposal to that ledger, then run the real CLI twice with `--apply` at the same time. Both runs exit 0, `cycle_id=null`, `drip_history=null`, and the ledger is unchanged. The probe changed only local disposable fixtures and cleaned them up. Evidence: `check review-b-handed-only: 0 implementation/check-review-b-handed-only-1792345167164-1357263.log`.

Required repair: commit handed-off history independently of whether a live update cycle exists, retaining the dry/non-apply no-write boundary. Add the failing handed-off-only refresh-repeat case at the existing CLI boundary.

### F3: The claimed offline recorded chain does not replay the producer output through append/swap consumers

Location: `.claude/skills/write-satellite-publish-cadence/test/recorded-cadence-chain.test.ts:58-162`; `.claude/workflow/scripts/fixtures/satellite-update-replay/proposals/cycle-1/drip-proposal.json:1-12`.

Gap: brief criterion 7 requires normal verification to replay the recorded cadence chain through its real local consumers, failing on missing or inconsistent evidence. The test regenerates a synthetic drip fixture, replaces the proposal binding, runs only the cadence engine, and inspects stored ledger fields. It never runs network-plan or applies a swap. Its supposed recording has `model_used: recorded-proposal-fixture`, placeholder bindings `RECORDED-AT-REPLAY`, and no capture command, source revision, or session evidence. The report explicitly says no live capture was run. These bytes cannot establish a real producer recording under the design's chain rule.

Consequence today: verification can stay green with a broken producer-to-plan chain or missing real capture evidence. The separate appended-page test proves isolated fit consumption using another handcrafted proposal and manually opened cycle, not the recorded chain. The stored candidate_urls assertion proves serialization, not swap consumption.

Required repair: after F2 is resolved, retain the actual proposal and capture provenance and replay that output through the real engine and append/swap consumers using existing test helpers. Keep offline merge verification. Missing or inconsistent chain evidence must fail. This is a criterion-proof correction for A using the existing capture and Bun test tooling, not a request to build new proof machinery.

Evidence: current `test:drip-cadence` passes all 14 cases and both harnesses despite this gap (`review-b-criteria`); the separate appended-page suite passes 4/4 (`review-b-appended-fit-path`).

### F4: Appended fits bypass the network's per-page dilutor count contract

Location: `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts:309-329`; `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:855-875`.

Source: the producer's real schema allows a single `dilutor_fit` entry and its mapping instruction says “at least one”. The canonical network config has top-level `dilutor_count_range`, described by its schema as the per-page authority dilutor count range. Both the real pilot-trials snapshot and the page-records integration fixture configure `{min: 2, max: 4}`. The engine checks membership and uniqueness but never reads that range, and network-plan emits the list verbatim. The report's reason that drip config has no such key overlooks the top-level network setting.

Consequence today: a valid model proposal can commit a page with one dilutor under a two-minimum config, or more than the configured maximum. This bypasses an existing output contract and plan D5's explicitly promised `dilutor_count_range` validation.

Proof: regenerate the existing fixture, copy `{min: 2, max: 4}` from the recorded pilot-trials config, update config_hash using the production helper, bind the checked-in proposal, and invoke the real engine with `--apply`. Site-2 has one fit entry. The engine exits 0 and opens a cycle. `review-b-fit-count` records `configured_range={"min":2,"max":4}`, `site_2_fit_count=1`, and the successful commit. The normal appended fit path uses `fit.map(...)` with no count check.

Required repair: validate every appended fit against the resolved network range at the proposal boundary and include that range in producer guidance. Test a refusal using the existing CLI fixture with the actual configured range.

## Operator actions

### F2: Required live admin/producer and topical-judgment proof is absent

This gates brief criteria 1 and 2 and the design's required re-recording after prompt/output-shape changes, so the verdict remains fix.

The implementation report states: “Operator rule in effect: no claude -p runs, no live replays.” It explicitly defers `bun run replay:satellite-cadence`. Readiness has `grants: []`. B did not bypass that recorded restriction. Attempt: inspected the report, readiness, capture runner and criterion tests. Identity that the required operation would use: operator's local Claude Code login. No live credential or session was used, and there is no observed runtime error because the operation was not attempted under the reported prohibition.

The “off-topic citation” boundary test at `proposal-boundary.test.ts:285-304` supplies `https://not-a-citation.example/x`, outside the citations set, and expects `UNKNOWN_CANDIDATE`. That proves membership refusal, not rejection of a known off-topic citation by the model. No saved actual admin→Sonnet producer invocation establishes suitable work or topical fit for append and swap. The plan's membership-only proof does not satisfy the stronger locked brief/design result.

Owner: operator. Exact action: authorize the bounded disposable `bun run replay:satellite-cadence` run using the local Claude Code login, lifting the report's no-live-run restriction for this proof and recording the scoped grant. A can then use the existing capture tooling to run the normal admin entry with the suitable/off-topic cases fixed before invocation, retain the actual sessions/proposal/consumer outcomes, and repair F3. A prompt or model declaration alone is not proof. Doable F1/F4 repairs must finish before stopping for this operator action.

## Verification and document review

- Required `akrogon verify` receipt: the implementation report records `verify cheap: 0` on `80f097664`. Read back `implementation/check-cheap-1792344985407-1196686.log`. `git diff 80f097664..4a832846d` is empty, so the later trailer-only commits do not invalidate that code evidence. No full check set was rerun without cause. Full merge checks remain the merge phase's work.
- Current criterion command: `akrogon run-check --name review-b-criteria -- bun run test:drip-cadence`, exit 0. Smoke and real-input harnesses pass, 14 Bun cases pass. Read back its kept log. These passing tests do not close F1–F4.
- Current append consumer command: `akrogon run-check --name review-b-appended-fit-path -- bun test ./.claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts`, exit 0, 4 pass. Read back its kept log. The first attempt omitted `./` and Bun interpreted the argument as a filter, finding no tests and exiting 1. This was reviewer command misuse, corrected by the path invocation, not a product failure or inconsistent test.
- Setup ran with the configured frozen-lockfile install under the shared flock through `review-b-setup`, exit 0.
- Local probes were representative supported inputs exercising the real CLI. The handed-off scenario is explicitly named by criterion 5. They ran only in disposable local directories and removed all fixtures. The first stdin-based probe produced an empty log and is discarded; only the later nonempty kept log is evidence.
- Opened the changed behavior's admin/producer skills, mapping/preflight/finalize docs, network runbook and README, plus the reference index. The docs describe the producer/engine split and canonical paths. F1/F4 are contract violations on that documented flow. No AREA.md changed. No lesson line was removed. No additional Nits are held.
- Planned tests are still wired into `test:drip-cadence` and full `framework:verify` through its rest-a group. `test:cadence-canned` was removed with its retired implementation, not used to conceal a remaining production path. Current runs cover the final test/helper bytes. No required live proof is treated as substituted by an offline pass.

Kept current proof lines (absolute paths as printed):

```text
check review-b-handed-only: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-ideation/cadence-ideation/implementation/check-review-b-handed-only-1792345167164-1357263.log
check review-b-fit-count: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-ideation/cadence-ideation/implementation/check-review-b-fit-count-1792345258030-1461984.log
check review-b-criteria: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-ideation/cadence-ideation/implementation/check-review-b-criteria-1792345149817-1321920.log
check review-b-appended-fit-path: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-ideation/cadence-ideation/implementation/check-review-b-appended-fit-path-1792345244165-1449290.log
```

## Test-Change trailer review

The following are the literal trailers in `5a37b06bd75f39fe9a1c352997adeb352a6b1d6f..4a832846dd9c114f12082feb77211e16df7d3e59`. Classification follows installed akrogon's `src/test-files.ts`: test/fixture path segments and test/spec/e2e basenames, plus the separately recorded package runner change.

Judgment: pool/config/canned/bundle migrations cite the brief/design retirement and changed consumer contract. Seeded SHA changes follow the corresponding config-byte changes. The log parser correction cites the real ENAMETOOLONG output. Added cases retain existing assertions. These sources justify retiring the old envelope assertions. However, trailers do not validate the claim that the replacement synthetic proposal is a recorded producer output (F2/F3), and naming a membership test “off-topic” does not prove topical rejection (F2). No other changed expectation lacks a cited source.

```text
4a832846d test(cadence-ideation): trailer block for remaining recorded paths
Test-Change: package.json test:drip-cadence gained the .test.ts glob so the leaf's new criterion files run inside framework:verify; test:cadence-canned removed with its script.
Test-Change: .claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture/seo/satellite-network/fixture-drip-2026-q2/00-network/citations.json regenerated fixture now seeds the canonical citation set the proposal boundary consumes.

1b185af64 test(cadence-ideation): trailer block for test-surface changes under the leaf
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/seed/control/satellite-network-config.json design retires approved-pool config keys; fixture drops both.
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/.spec/workspaces/seo/satellite-network/u7-review-net/satellite-network-config.json same.
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/seeded-files.json seeded sha records updated for the patched config.
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/satellite-update/files/.spec/workspaces/seo/satellite-network/u7-update-net/satellite-network-config.json pool keys dropped.
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/satellite-update/seeded-files.json seeded sha records updated.
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/fixtures/page-records/control/satellite-network-config.json pool keys dropped so the e2e harness passes the retired-key schema.
Test-Change: .claude/skills/cast-satellite-status-report/test/run-fixtures.ts harness authors drip-proposal.json instead of drip-suggestions.json and drops pool keys.
Test-Change: .claude/skills/write-satellite-content/test/fixtures/readable-outbound-links/network-config.json pool keys dropped.
Test-Change: .claude/skills/write-satellite-content/test/fixtures/writer-handoff-no-layout-key/satellite-network-config.json pool keys dropped.
Test-Change: .claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture/.spec/workspaces/seo/satellite-network/canned-llm-output/0ce519d30348d91eb27f7b7d6eef4d676f577b01d19684e61d8a3888525db0ee.json canned envelopes retired; fixture regenerated without them.
Test-Change: .claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture/.spec/workspaces/seo/satellite-network/canned-llm-output/4dd78b86439b419882d9c3fa1564a4a6d5053c68bebfcdddb1e2456757e5328b.json same.
Test-Change: .claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture/.spec/workspaces/seo/satellite-network/canned-llm-output/5bab460ca2ad364ab7a58ba898b7a4568a25899195144af10cd214090a21efc3.json same.
Test-Change: .claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture/.spec/workspaces/seo/satellite-network/canned-llm-output/687108acd5e17206544d3a106e2746623fc7fd196f2c4c5ad3be8d9b8f0eeb60.json same.
Test-Change: .claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture/.spec/workspaces/seo/satellite-network/canned-llm-output/e981964fce6ae3b0bfdf73be0c5d8acfe7eaad55aa5052d9e181c3b4c722b710.json same.
Test-Change: .claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture/.spec/workspaces/seo/satellite-network/fixture-drip-2026-q2/approved-authority-pool.json pool envelope deleted by regeneration.
Test-Change: .claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture/.spec/workspaces/seo/satellite-network/fixture-drip-2026-q2/approved-dilutor-pool.json same.
Test-Change: .claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture/.spec/workspaces/seo/satellite-network/fixture-drip-2026-q2/ledger.json regenerated for the canonical config hash.
Test-Change: .claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture/.spec/workspaces/seo/satellite-network/fixture-drip-2026-q2/satellite-network-config.json pool keys dropped by regeneration.
Test-Change: .claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture/seo/satellite-network/fixture-drip-2026-q2/site-1/09-maintenance/drip-history.json legacy history file retired; ledger drip_history is the recency source.
Test-Change: .claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture/seo/satellite-network/fixture-drip-2026-q2/site-2/09-maintenance/drip-history.json same.
Test-Change: .claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture/seo/satellite-network/fixture-drip-2026-q2/site-3/09-maintenance/drip-history.json same.
Test-Change: .claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture/seo/satellite-network/fixture-drip-2026-q2/site-4/09-maintenance/drip-history.json same.
Test-Change: .claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture/seo/satellite-network/fixture-drip-2026-q2/site-5/09-maintenance/drip-history.json same.
Test-Change: .claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture/seo/satellite-network/fixture-drip-2026-q2/site-6/09-maintenance/drip-history.json same.
Test-Change: .claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture/seo/satellite-network/fixture-drip-2026-q2/site-7/09-maintenance/drip-history.json same.
Test-Change: .claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture/seo/satellite-network/fixture-drip-2026-q2/site-8/09-maintenance/drip-history.json same.
Test-Change: .claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture/seo/satellite-network/fixture-drip-2026-q2/site-9/09-maintenance/drip-history.json same.
Test-Change: .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts runner authors a bound drip-proposal.json and asserts cycles/drip_history/audit log instead of site bundles.
Test-Change: .claude/skills/write-satellite-publish-cadence/test/run-real-inputs.ts same migration on the restored pilot-trials snapshot.
Test-Change: .claude/workflow/scripts/fixtures/satellite-update-replay/canned-llm-output/0ce519d30348d91eb27f7b7d6eef4d676f577b01d19684e61d8a3888525db0ee.json canned envelopes retired.
Test-Change: .claude/workflow/scripts/fixtures/satellite-update-replay/canned-llm-output/4dd78b86439b419882d9c3fa1564a4a6d5053c68bebfcdddb1e2456757e5328b.json same.
Test-Change: .claude/workflow/scripts/fixtures/satellite-update-replay/canned-llm-output/5bab460ca2ad364ab7a58ba898b7a4568a25899195144af10cd214090a21efc3.json same.
Test-Change: .claude/workflow/scripts/fixtures/satellite-update-replay/canned-llm-output/687108acd5e17206544d3a106e2746623fc7fd196f2c4c5ad3be8d9b8f0eeb60.json same.
Test-Change: .claude/workflow/scripts/fixtures/satellite-update-replay/canned-llm-output/e981964fce6ae3b0bfdf73be0c5d8acfe7eaad55aa5052d9e181c3b4c722b710.json same.
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json pool keys dropped.
Test-Change: .claude/workspaces/seo/satellite-network/test/fixtures/blueprint-integration-fixture/coordination-ask-registry.md artifact name follows the leaf: drip-suggestions.json to drip-proposal.json.

80f097664 fix(cadence-ideation): keep retired pool keys schema-optional for frozen configs

be025aa14 feat(cadence-ideation): canonical fixtures and replay/capture for the proposal boundary

caa30d630 feat(cadence-ideation): consume bound proposal dilutor_fit for appended pages

e263ce524 test(cadence-ideation): align retired-surface tests with the proposal contract
Test-Change: .claude/hooks/tests/test-satellite-network-paths.ts design retires pool envelopes and per-site bundles; drip-derived-root authors a typed-empty proposal bound to the fixture config and asserts the control-root audit log instead of 09-maintenance bytes.
Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts subroutine renamed by the leaf: prep/load-approved-pools deleted, prep/load-proposal-context added.
Test-Change: .claude/workflow/scripts/test-satellite-network-blueprint.ts probe literal follows the leaf's doc change: drip-suggestions.json to drip-proposal.json.
Test-Change: .claude/workflow/scripts/fixtures/satellite-update-replay/fixtures-verify.test.ts design retires canned envelopes; C1 now verifies the recorded proposal against drip-proposal.schema.json and the canned dir's absence; C2 canned-content asserts removed.

8f3e972d0 docs(cadence-ideation): proposal contract for producer and admin cadence

aa4f1e97d feat(cadence-ideation): proposal-boundary engine and contracts

7e5dbb0d9 test(cadence-ideation): correct planned-test log parsing
Test-Change: .claude/skills/write-satellite-publish-cadence/test/proposal-boundary.test.ts real output: readJson took a path, not content; two log reads used it on file contents (ENAMETOOLONG).
Test-Change: .claude/skills/write-satellite-publish-cadence/test/recorded-cadence-chain.test.ts same correction at the audit-log assertion.

c79cb5b01 test(cadence-ideation): planned criterion tests for the proposal boundary
Test-Change: .claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts added the bound-proposal-fit case and a siteSha256 pushCycle param; no existing expectation changed.
Test-Change: .claude/workflow/scripts/run-satellite-cadence-capture.test.ts added the planted approved-pool seam case; no existing expectation changed.

```

## 2026-10-18 check.repair (B)

Input head: `4a832846dd9c114f12082feb77211e16df7d3e59`.
Repaired head: `cd05c7cb7babaa265b3f5accd2d55b5cafb273dc`.
Both initial reviews were read. A Fix 2 and B F1 describe the same history bug and share one repair. This is the first repair round, not a repeated failed repair.

### Repaired findings

- **F1 / A Fix 2:** `49bf66f97` commits the CLI reproduction; `80b010cd8` fixes history-only apply. The new branch writes handed-off history inside `updateNetworkLedger` without constructing an empty update cycle. It rechecks the proposal's ledger timestamp inside the lock. Dry/non-apply runs retain their no-recency-write behavior, `cycle_id` remains null, and a rebound repeat proposal refuses `RECENCY_VIOLATION`. The reproduction failed on null history before the fix and passes afterward, including unchanged ledger bytes after the refused repeat. Existing planned CLI harnesses also pass on the repaired implementation.
- **A Fix 1:** `c324d5c99` removes the admin instruction to append history and names the engine as its writer. Before: “Append the emitted cadence record to `drip_history`.” After: the next admin step is “Regenerate STATUS.html through the satellite-network wrapper.” The description now states “The engine owns drip_history writes.” The engine's existing commit remains the sole owner.
- **F4:** `0b92c0e7f` commits one CLI reproduction covering counts below and above the network range; `cd05c7cb7` enforces both bounds with `CAP_OVERFLOW`. The shared context carries the top-level range, and producer mapping/preflight guidance uses it. The synthetic fixture declares its range explicitly (`min: 1, max: 4`), with its config hash regenerated. The restored real-input fixture's synthetic proposal now supplies two citations for its canonical minimum of two. No existing assertion or recorded model output was changed. The reproduction committed a cycle incorrectly before the fix and refuses both out-of-range inputs after it.

Each behavior Fix has its own reproduction-test commit followed by its own implementation commit. Test-Change trailers cite the review's supported invocation or canonical config source. The F4 implementation trailer separately explains each modified old fixture/input file. A's Nits were not expanded into cleanup.

### Repair verification

The planned `bun run test:drip-cadence` command, authored before this repair, passes on the final implementation: both existing smoke/real-input harnesses and all 16 Bun cases. This includes the two new reproductions and the existing criteria 3–6 assertions. Existing replay tests remain green but do not close F3. Capture unit tests pass 12/12 and producer structure reports 18 subroutines. The final committed head passes `akrogon verify` (`cheap: 0`), including typechecks. No merge_checks or live model session was run. Saved code is committed and the worktree is clean.

Changed engine, context and fixture inputs triggered the full planned offline cadence suite. Producer doc edits triggered its structure check. The previous appended-page integration evidence remains applicable: its own planner code, helper/fixture inputs and test bytes did not change in repair. Live prompt/capture evidence still cannot be reused to close F2/F3 and remains explicitly missing.

Kept evidence, read back through `akrogon log`:

```text
check repair-b-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-ideation/cadence-ideation/implementation/check-repair-b-f1-red-1792345423174-1522343.log
check repair-b-f4-red-final: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-ideation/cadence-ideation/implementation/check-repair-b-f4-red-final-1792345484253-1541718.log
check repair-b-drip-suite: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-ideation/cadence-ideation/implementation/check-repair-b-drip-suite-1792345538204-1560286.log
check repair-b-producer-shape: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-ideation/cadence-ideation/implementation/check-repair-b-producer-shape-1792345542688-1567584.log
check repair-b-capture-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-ideation/cadence-ideation/implementation/check-repair-b-capture-tests-1792345542998-1567681.log
verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-ideation/cadence-ideation/implementation/check-cheap-1792345591269-1573370.log
verify leaf cd05c7cb7babaa265b3f5accd2d55b5cafb273dc: green
```

The targeted red runs deliberately filter to the reproduction before its fix. They do not replace any planned full proof command. The final suite is unfiltered. Setup used the configured frozen install under flock. No outside resources or fixtures were created, and no iteration-created temporary helper remains.

## Handed to A

- **F3, brief criterion 7:** the existing `run-satellite-cadence-capture.ts` / `bun run replay:satellite-cadence` and Bun fixture/consumer helpers can provide the missing real capture, provenance and append/swap replay cases. This is the skill's explicit exception for a criterion whose proof lacks a case, capture or recording. A owns correcting the current test's synthetic-recording claim and completing those cases. It depends on the open F2 operator action below, not on absent proof machinery or unmerged prerequisite code.

## Operator actions remaining after repair

**F2 remains open** under the earlier Operator actions entry. The implementation report still prohibits `claude -p` and live replay, and readiness still has `grants: []`. No new authorization arrived in the repair prompt. Exact operator action: permit the bounded disposable `bun run replay:satellite-cadence` proof with the operator's local Claude Code login and record that scoped grant, lifting the reported live-run prohibition for this proof. No credential was used or runtime permission failure manufactured. All doable code/doc Fixes above are now repaired. Because F3 is also handed to A, the skill routes to check.fix; A must finish its doable work and make the operator-action stop if authorization remains absent. The live proof is not marked complete or waived.

## 2026-10-18 check.review re-check after A check.fix

Verdict: **ready**, with operator decision **O1** accepting the F2/F3 proof gaps. This does not mean those outcomes were demonstrated.

Prior reviewed base/head: `5a37b06bd75f39fe9a1c352997adeb352a6b1d6f` / `4a832846dd9c114f12082feb77211e16df7d3e59`.
Handed-off base/head: `1eb289ae279b8d3fe7ae66b50fd73a39731ed8b3` / `9e0c6be22a1bbf03fb781b9fad76473fcef69a94`.

### Repair scope and disposition

B independently computed `git range-diff 5a37b06bd75f39fe9a1c352997adeb352a6b1d6f..4a832846dd9c114f12082feb77211e16df7d3e59 1eb289ae279b8d3fe7ae66b50fd73a39731ed8b3..9e0c6be22a1bbf03fb781b9fad76473fcef69a94`. All ten original commits are patch-identical (`=`). The only added commits are the five B repairs, rebased to `46bab2c5e`, `96dc0d78e`, `cb410964b`, `61ef173b0`, and `9e0c6be22`. Reviewed their complete diff from `c10c73c01` to the handed-off head. There are no changed original commits or conflict-resolution patches to review, and main's commits were not treated as repair work.

- **F1 / A Fix 2 confirmed repaired:** the history-only apply branch persists handed-off recency without an empty cycle, checks the ledger binding under lock, and leaves dry/non-apply ledger bytes unchanged. The current CLI reproduction verifies history content and refuses a rebound refresh repeat inside its cap. The mixed live/handed-off existing case also passes.
- **F4 confirmed repaired:** the proposal boundary checks both network-level dilutor bounds, the shared context exposes them, and producer instructions agree. The test exercises both below-minimum and above-maximum inputs through the actual CLI and verifies no ledger mutation on refusal. Synthetic fixture config/hash and real-input proposal adjustments preserve existing assertions.
- **A Fix 1 confirmed repaired:** reopened the admin skill, producer mapping/validation guidance and network runbook. Admin no longer instructs an additional history append, and names the engine as sole writer. No AREA.md changed, and the repair introduces no other documented behavior change.
- **F2/F3 disposition changed by O1:** `implementation/report.md`, section “2026-10-18 operator decision O1 — live proof accepted as absent”, records that the operator declines a live run and accepts the missing proof/provenance. The synthetic proposal is authored, not captured. The full admin→producer→engine→append/swap chain and model topical rejection remain unproven. Existing engine/ledger and separate appended-fit tests establish their narrower local behavior only. These are accepted exceptions under O1, not repaired or passing criteria, and no live call was made. No operator action remains required for this leaf under that decision.

No new repair-introduced defect found. No reusable Nit is held by B, so there is no Nit lesson to record. A's earlier nonblocking observations were not expanded into this repair review.

### Verification

Read back the kept rebased `checkfix-criteria-rebased` log: the planned, unfiltered `bun run test:drip-cadence` runs both existing harnesses plus 16 Bun tests, all passing, including the two repair cases. This run is after the last change to those tests, helpers and fixture inputs. Read back the required cheap-check log for the report's `akrogon verify` receipt on `9e0c6be22`; it is green. Earlier red-first reproduction logs and their sources remain recorded above. No tests were removed, filtered or disabled in the repair. The accepted live proof was not run, and no merge-time live requirement is introduced.

No redundant test rerun was needed: A already ran the affected planned suite and required verification on the exact reviewed head. This re-check ran the required independent range comparison. Worktree is clean, no code was edited, and no commit was created during review.

```text
check recheck-b-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-ideation/cadence-ideation/implementation/check-recheck-b-range-1792347823292-2499327.log
check checkfix-criteria-rebased: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-ideation/cadence-ideation/implementation/check-checkfix-criteria-rebased-1792345775487-1642217.log
verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-ideation/cadence-ideation/implementation/check-cheap-1792345804716-1648106.log
```

### Test-Change trailers in the repair commits

The original trailers listed above map unchanged through the rebase, as shown by the independent range comparison. New repair trailers are listed below. Their cited sources are the supported handed-off-only admin invocation and the canonical config's per-page count contract. Both new tests are red-first bug reproductions. The old input fixture changes make inputs satisfy that contract and update its hash, without changing existing assertions. Accepted.

```text
9e0c6be22 fix(cadence): enforce network bounds on appended dilutor fits
Test-Change: .claude/skills/write-satellite-publish-cadence/test/run-real-inputs.ts review B F4: synthetic proposal inputs now supply two citations as required by the restored canonical config minimum of two; assertions are unchanged.
Test-Change: .claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture/.spec/workspaces/seo/satellite-network/fixture-drip-2026-q2/satellite-network-config.json review B F4: declare the synthetic fixture network range explicitly so the real boundary can enforce it.
Test-Change: .claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture/.spec/workspaces/seo/satellite-network/fixture-drip-2026-q2/ledger.json review B F4: regenerate config_hash after adding the required network range.

61ef173b0 test(cadence): reproduce out-of-range appended fits
Test-Change: .claude/skills/write-satellite-publish-cadence/test/proposal-boundary.test.ts review B F4: canonical network configs require per-page dilutor bounds, while the producer schema permits a single fit and network-plan emits it verbatim.

cb410964b docs(cadence): leave history writes with the engine

96dc0d78e fix(cadence): persist handed-off history without a live cycle

46bab2c5e test(cadence): reproduce handed-off-only recency loss
Test-Change: .claude/skills/write-satellite-publish-cadence/test/proposal-boundary.test.ts review B F1 and A Fix 2: the supported admin entry accepts handed-off-only networks, whose applied suggestions must persist recency under brief criterion 5.

```

## 2026-10-18 merge, solo attempt 6f7789f8-3c12-41e8-af31-625210a28f3d

Prior reviewed base/head: `1eb289ae279b8d3fe7ae66b50fd73a39731ed8b3` / `9e0c6be22a1bbf03fb781b9fad76473fcef69a94`.
Fetched rebase target: `origin/main` at `8b7e0943951e004fee6267595cab71469833ee27`.
Resolved head: `be4673b30c8a6332b00f8141ba871d9f0392a00f`.

The solo rebase conflicted in network-plan's appended-page dilutor block. Resolved by retaining main's recorded-page preservation and limiting this leaf's bound-fit/digest allocation to `unrecorded` appended pages. Existing recorded dilutors remain verbatim; new appended pages consume their proposal fit when present. No assertion or fixture expectation was changed. All remaining commits rebased cleanly.

Before merge verification, computed `git range-diff 1eb289ae279b8d3fe7ae66b50fd73a39731ed8b3..9e0c6be22a1bbf03fb781b9fad76473fcef69a94 8b7e0943951e004fee6267595cab71469833ee27..be4673b30c8a6332b00f8141ba871d9f0392a00f`. The planner commit reflects that resolution; the replay-fixture commit's context changed around main's existing eligibility setup. No other patch changed. The configured retired-lesson re-removal helper reported `none`, so no lesson commit was needed. Operator O1's accepted proof exceptions remain in force; no live model call is being added at merge.

Evidence pending the full merge verify:

```text
check merge-solo-rebase: 1 implementation/check-merge-solo-rebase-1792358937043-2694123.log
check merge-solo-continue: 0 implementation/check-merge-solo-continue-1792358948869-2695039.log
check merge-retired-lessons: 0 implementation/check-merge-retired-lessons-1792358956984-2695523.log
check merge-rebase-range: 0 implementation/check-merge-rebase-range-1792358957134-2695608.log
```

### Merge verify result: red, return to A

`akrogon verify --attempt 6f7789f8-3c12-41e8-af31-625210a28f3d` completed red on `be4673b30c8a6332b00f8141ba871d9f0392a00f`, rebased on `8b7e0943951e004fee6267595cab71469833ee27`. No push or completion occurred. Read back the kept log using `akrogon log`.

The failing configured merge check was invoked as:

```text
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-ideation/cadence-ideation/implementation/check-verify-1792359719341-2696169.log
verify merge be4673b30c8a6332b00f8141ba871d9f0392a00f: red
```

**M1 — leaf-caused seeded fixture drift requires A's expectation/fixture correction.** The leaf removes the obsolete approved-pool path keys from `.claude/skills/arch-differentiate-satellite-anatomy/test/fixtures/page-records/control/satellite-network-config.json`. The actual test copies that config into its consumer. `build-pools.ts:254-262` hashes the entire config and uses `${configHash}|${site.site_id}` for demand; `init.ts` stores the config hash as the network seed, and the planner uses it for the real sitemap draw. Removing those keys therefore changes draws, not merely unused metadata. The current merged-base algorithms expose the fixture's insufficient grouped page stock and stale numerical expectation:

```text
page-records end-to-end (plan C9) > real chain: pools, init, plan, briefs, peer exclusion, rerun identity
PAGE_RECORD_POOL_TOO_SMALL: site-5, topic_hub, pool_size=2, required=4
pool-build negatives (plan C9 criterion 4) > combined records below summed need names file plus have plus need
Expected: /need 39/
Received: HALT: POOL_COUNT_INSUFFICIENT: page-records.json: have 12 need 46
```

The existing assertion is at `page-records-e2e.test.ts:382`; the positive chain fails at its real `runPlan` call. Smaller reproducing command for A: `bun run test:satellite-anatomy` (expands to `bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/`). Both actual failing test names and their stacks are in the full merge log. This failure has a plausible causal path from the leaf's changed config bytes, so the no-cause retry/known-red rule does not apply to this red merge ending. Do not restore retired production inputs just to retain an old seed. A must reconcile valid fixture stocks and the explicit expected count against the current config/algorithms, cite this real output as the source, and demonstrate the planned proofs on the repaired integration head.

Other red groups retained for A's triage, not asserted to share M1's root:

- **M2 — photo and navigation tests:** `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/` reports photo-gate and operator-photo failures. `site-nav-e2e` reports `ASSERT cap.header_1440:site-8: {"rows":1,"overflow_px":215}` and then `runner produced no result.json`. See the same kept log's concrete failing test names and stacks. Do not rewrite these expectations without a real cited source.
- **M3 — frozen fixture routes:** `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` reports `RUN 1 FAILED`, `STEP_FAIL per-site-audit`, with `route_page_missing` for `/bidet-installation`, `/garbage-disposal-services`, `/toilet-repair-and-installation` and further routes. Full violations remain in the kept log.

B made no in-place mechanical repair: M1 includes an existing expectation correction, which the merge skill explicitly reserves for A ("B corrects no test expectation at merge"). No second full run was used to mask a reachable integration failure. No live model proof was run, and accepted O1 remains unchanged. Returning this memberless attempt to check.fix for A. The resolved rebase is retained, and no broadcast is sent for an unmerged leaf.

## 2026-10-19 check.review after red-merge check.fix, round 2

Verdict: **ready**. M1/M2/M3 are cleared by the repair and current rerun evidence. O1's previously accepted missing live proof remains an exception, not a demonstrated outcome.

Rejected integration base/head: `8b7e0943951e004fee6267595cab71469833ee27` / `be4673b30c8a6332b00f8141ba871d9f0392a00f`.
Handed-off base/head: `8b7e0943951e004fee6267595cab71469833ee27` / `9b7badd8b76b39b541296a25c4b6d353c2c3e12a`.

No branch refresh occurred during A's repair. Reviewed only `be4673b30..9b7badd8b`, one commit restoring two optional deprecated keys in each of two frozen test configs. No code, test expectation, assertion, or recorded output changed. Independently checked both resulting configs against the integration base with `git diff --exit-code`; they are byte-identical to the original frozen inputs. The zero-output log is expected for a successful diff, and its kept exit is 0.

### Findings confirmed

- **M1 repaired:** the retained config bytes preserve the hash-derived draw seed for the existing page stocks. The actual old `need 39` expectation remains unchanged and now agrees with the real demand computation. Read the targeted rejected-head reproduction (12 pass, 2 fail) and repaired-head rerun (14 pass, 0 fail). No stale expected count was substituted for the new output.
- **M2 repaired:** the renderer fixtures reuse the affected frozen network config. Restoring its seed clears photo-gate, operator-photo and navigation failures without altering their expectations. The direct renderer suite passes 162/162, and the same group passes in the full framework rerun.
- **M3 repaired:** the same retained seed preserves the frozen route/content tree. The real fixture-network runner now passes its contract, boundaries, negative cases and determinism comparison (364 files, no mismatches); it also passes in the full framework rerun.

This is a smaller valid repair than regenerating the entire seeded fixture chain. The earlier merge warning concerned restoring retired production inputs. These four string properties are frozen test metadata, already schema-optional and described as ignored in `satellite-network-config.schema.json`. No approved-pool envelope, producer read, engine read, required key, or production fallback was restored. The current engine and shared proposal input loader do not reference these keys. Keyless configs remain exercised by the cadence suite, and canonical runtime behavior remains documented in the runbook. No documented behavior changed in this repair and no AREA.md changed.

F1/F4 and the admin history-writer correction remain intact. O1 continues to waive the live capture/provenance gaps previously identified as F2/F3. No new repair-introduced defect, open operator action, or reusable Nit is held. No lesson removal occurred.

### Red-merge evidence audit

The implementation report's round-2 entry records the rejected attempt, base and head, the configured failing wrapper and underlying `bun run framework:verify` command, the smaller reproducing commands and named failures, the repaired base/head, and green results. Read back all cited repair logs. The full rerun uses `bun run framework:verify`, the unchanged underlying command that failed in the rejected merge, and includes the actual anatomy, renderer and frozen-network consumers with their normal arguments. There is no filtering, disabled test or runner change. It passes on the exact handed-off implementation after the final input edit. The separately required `akrogon verify` cheap receipt on that head is also green.

No further full rerun is needed for this review: current targeted and full evidence already cover the unchanged repair head. Merge will obtain its own integration receipt. No code was edited or committed by this review, and the worktree is clean.

Kept logs read through `akrogon log`:

```text
check m1-anatomy-repro: 1 implementation/check-m1-anatomy-repro-1792359834344-3023881.log
check m1-anatomy-fixed: 0 implementation/check-m1-anatomy-fixed-1792360116426-3230917.log
check m2-devrender: 0 implementation/check-m2-devrender-1792360155503-3248591.log
check m3-fixture-network: 0 implementation/check-m3-fixture-network-1792360122866-3231081.log
check checkfix2-criteria: 0 implementation/check-checkfix2-criteria-1792360174359-3276036.log
check checkfix2-framework-verify: 0 implementation/check-checkfix2-framework-verify-1792361001641-3297839.log
verify cheap: 0 implementation/check-cheap-1792360203886-3282376.log
check recheck2-frozen-bytes: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-ideation/cadence-ideation/implementation/check-recheck2-frozen-bytes-1792361082311-3915833.log
```

### Repair Test-Change trailers

The earlier branch trailers remain as reviewed. The new commit's two trailers cite real failing integration output from the rejected merge and explain why original fixture bytes must remain. The restored bytes contradict no current config validation rule and keep assertions guarding real regressions. Accepted.

```text
9b7badd8b fix(cadence-ideation): keep retired pool keys in draw-seeded control configs
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/fixtures/page-records/control/satellite-network-config.json merge M1: key removal shifted configHash and underfed the seeded pools (PAGE_RECORD_POOL_TOO_SMALL site-5; need 39->46); restored to preserve the recorded seed.
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json merge M3: same seed shift redrew sitemaps against the seeded artifact tree (route_page_missing); restored.

```

## 2026-10-19 merge stack, attempt 9ea4ed47-971d-4884-8593-09a01381b228

The command applied the stack on `8666256bf114fccc1cd01211c193fef5d2a0f54f`. HEAD is the supplied top `8fc668ba6a24418b77ef3d9efd155d3884d897c6`, with a clean worktree. Members: launch-recovery (tip `bd21f4e38128774ff47f02228f79b01733a3bd4d`), neutral-identities (tip `aa55f584a2082de5a5bda4aea4a0833efccd60ed`), and pool-parity (tip `8fc668ba6a24418b77ef3d9efd155d3884d897c6`). No fetch, rebase, code edit or commit was performed by B on the applied stack.

Started the required shared `akrogon verify --attempt 9ea4ed47-971d-4884-8593-09a01381b228` on that top. The previous full green run was for cadence-ideation alone, so it is not substituted for this integrated run. Completion-owner briefs are being gathered for satellite-current, emdash-launch and satellite-plan-fit. O1's accepted cadence live-proof exception remains unchanged.

### Applied-stack verification red — 2026-10-19

Attempt: `9ea4ed47-971d-4884-8593-09a01381b228`.
Base: `8666256bf114fccc1cd01211c193fef5d2a0f54f`.
Tested top: `8fc668ba6a24418b77ef3d9efd155d3884d897c6`.
Members: launch-recovery, neutral-identities, pool-parity.

Continued the original background terminal after the repeated prompt and capacity interruption. No duplicate verify was launched. The required shared verify completed red. Read its kept log with `akrogon log`, including each concrete failing test and surrounding error output.

Configured failing command, unchanged from config:

```text
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-ideation/cadence-ideation/implementation/check-verify-1792371404625-3526573.log
verify merge 8fc668ba6a24418b77ef3d9efd155d3884d897c6: red
```

The actual red groups and integration causes:

- **S1 — async pool-builder consumer:** `fixture-network-bookstore > seeds a valid research pass` fails at `fixture-network-bookstore.test.ts:143`, expected `0`, received `Promise { <pending> }`. The member-added bookstore test invokes `poolsMain` synchronously, while the pool-parity member changes the shared builder to async. The immediate assertion and synchronous fixture cleanup cannot establish a successful build. Reproducing unit: `bun test ./.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore.test.ts`.
- **S2 — identity draw pins:** `fixture-network-bookstore > same seed and config select identical cells and identities` fails at the same test file's line 151. Site-1 expects pragmatic / ed-13 / `97a2689dddba96ea`, but the stacked config draws luxury / ed-01 / `a2f449e142d645f7`; further rows differ in the kept log. Neutral-identities contributes these new pins, while the holder restores the frozen plumbing config's original hash-derived seed. This is a changed-input integration mismatch, not evidence that the prose rewrite changed selection with identical inputs. Same reproducing unit as S1.
- **S3 — readable-outbound fixture capacity:** `readable-outbound-links e2e > AC5.1/AC5.3 pools, providers, briefs, assembly, verify, and render run green` fails at `readable-outbound-links-e2e.test.ts:307`. Actual output: `HALT: POOL_DRAWS_FAILED: site-2: PAGE_RECORD_GROUP_CAPACITY need 10 have 8`, expected build exit 0, received 1. Reproducing unit: `bun test ./.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts`. The member changes both the shared build-pools parity gate and this test's build/check setup; the holder also retires its config's pool-path keys. The stack now exercises real seeded group capacity against insufficient recorded stock.

The pushed-range diff directly includes build-pools, the bookstore test and the readable-outbound test/inputs. Each failure has a plausible cause in this applied stack, so the no-cause retry/known-red rule does not apply. No redundant full retry, expectation change, code edit, commit, fetch or rebase was performed on this member stack.

Under the merge skill's shared ending, `check.fix --attempt` records these member heads as red on this base, restores the holder to its pre-stack head, and restarts the holder alone. This call is not a claim that any leaf moved to check.fix. No merge or broadcast has occurred. The next operation's literal result is recorded below.

Observed phase result: `stack red; holder turn restarts alone`. This pass ends here. The command owns the next isolated merge attempt and the red-member records.

## 2026-10-19 isolated merge attempt 55afa0bc

Applied memberless top `0233801c306a9632c09e4d4fd9dc2c0f18f3eb4f`, integration base `8666256bf114fccc1cd01211c193fef5d2a0f54f`; no fetch, rebase or code edits in this pass. The prior rejected stack's members are excluded.

`akrogon verify --attempt 55afa0bc-801c-4770-9aaf-fe8e671c8757` completed exit 0, `verify merge 0233801c306a9632c09e4d4fd9dc2c0f18f3eb4f: green`.

- `verify setup: 0 implementation/check-setup-1792371527234-3863855.log`
- `verify verify: 0 implementation/check-verify-1792372261662-3863855.log`

Both logs read back with `akrogon log`; the full configured framework check completed, including the core suite (661.42s). Existing lint warnings and informational diagnostics are nonblocking. O1 remains accepted: no live cadence run or captured producer provenance was added. Proceeding to the tested-head gate and command-owned push/completion.
