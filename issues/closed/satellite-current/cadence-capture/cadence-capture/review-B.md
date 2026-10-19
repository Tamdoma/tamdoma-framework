# Review B

Date: 2026-10-18
Phase: check.review (initial, blind)
Base: `5c32d6c4bdc9bb730e8457159f2fe78858bbb6a7`
Reviewed head: `a4b880c4f75f4edb67bcf3260a06a89d4bc0b8ca`
Verdict: **fix**

Read brief, design, plan including implementation notes, report, standing design, ponytail and lesson rules. Debate is off, so positions-B/rebuttal-B are absent as expected. No peer review was read. Code was not changed or committed.

## Fixes

### F1 — A capture that misses its declared boundary exits successfully

Location: `.claude/workflow/scripts/run-satellite-cadence-capture.ts`, `main`'s update-run NO_UPDATE_TARGET handler and `stageFinal` (approximately lines 1113–1191, 1273–1282).

Real source: the reported final live invocation on this exact head, `bun run replay:satellite-cadence -- --evidence-dir .temp/satellite-cadence-capture/live-3`. The admin entry refuses with `MISSING_INPUT: site-2: no topic_hub group in sitemap`. The driver then enters the update blueprint, catches NO_UPDATE_TARGET, marks update-run completed, and returns exit 0 because stage_error is unset.

Observed result: receipt declares `network-human-gate`, actual workspace phase is `foundation-init`, verdict reports the earlier `review-prep`, and `update-plan/` does not exist. The retained live check reports exit 0. This is an incomplete capture represented as a successful one. The final stage never enforces the declared boundary. The implementation report's C1 claim that the live evidence shows that boundary is false.

Hits brief C1 (stop at the declared boundary), brief C3's update-plan outcome, plan stage final's boundary assertion, and the standing requirement for a known-good machinery case. Recording today's refusal satisfies C5 but does not prove the bounded append/swap path. The stage-name unit assertion does not catch this failure.

Required correction: preserve the truthful refusal evidence while making success depend on reaching the declared pending boundary and producing the required update evidence. Supply the missing known-good capture proof through the planned command. Do not count the upstream refusal as a passing boundary proof or silently redefine the boundary in implementation notes. Any upstream repair must follow the standing slow-run rule and preserve locked decisions.

Evidence:

- `check live-capture-v3: 0 .../implementation/check-live-capture-v3-1792333434126-1404732.log`
- `check review-boundary-proof: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-capture/cadence-capture/implementation/check-review-boundary-proof-1792333830351-2949599.log`
- `check review-recordings: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-capture/cadence-capture/implementation/check-review-recordings-1792333796876-2935210.log`

The red proof reads the actual live-3 artifacts and asserts verdict.boundary equals receipt.boundary_declared. This failure is caused by the reviewed driver, so no unrelated-red retry applies.

### F2 — File checkpoints retain hashes, not before-and-after site contents

Location: `.claude/workflow/scripts/run-satellite-cadence-capture.ts`, `stageCadence` (864–897), `stageUpdateRun` evidence collection (1082 onward).

Source/scenario: brief C3 explicitly requires every touched ledger and site file before and after. The normal planned cadence/update flow rewrites suggestions, sitemaps, content and link plans. The driver calls the existing replay checkpoint helper before/after cadence, but that helper's snapshotSite stores only a site tree hash, maintenance-file hashes and ledger entries. It does not preserve site-file bytes. Update-run has no before checkpoint and copies only selected files after completion. The disposable consumer contains only the latest versions.

Consequence: the captured evidence cannot recover or inspect prior site contents after cadence/update overwrites them. Hashes establish that bytes differ but cannot supply the required before contents. The existing replay checkpoint tests therefore do not prove this leaf's stronger C3 requirement. This also lacks a test capable of catching the stated C3 failure.

Required correction: retain actual before-and-after contents for the touched site and ledger files across cadence and update, including evidence on a stopped run. Reuse existing capture helpers where applicable and prove that a changed file's prior and resulting contents both survive. This is a C3 outcome gap, independent of whether today's engine refuses before writing.

Evidence: `check review-contracts: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-capture/cadence-capture/implementation/check-review-contracts-1792333782067-2929915.log` records snapshotSite/checkpoint implementation and live-3 checkpoint contents. The inspected driver writes ledger.before/after for cadence, not site before/after contents.

## Verification

Existing current-head evidence was reused rather than repeating the expensive model run or full checks without a change:

- `check impl-targeted: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-capture/cadence-capture/implementation/check-impl-targeted-1792325109238-2550376.log`: 8 tests pass. The test file's latest content change is c5cbc0946, before this run. The final trailer-only commit changes no test content.
- `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-capture/cadence-capture/implementation/check-cheap-1792325206534-2595923.log`: retained akrogon verify checks are green. No planned runner command was filtered or disabled in this diff.
- Live-3 retains 16 session records and 16 raw result files. Cadence argv, child transcript pointer and raw cost are present. Setup/cadence roles and synthetic live-state labels are present. The actual refusal appears in the raw model result. These are useful evidence, but do not cure F1/F2.
- Existing replay drivers have no changed lines. No AREA.md is changed. No documented behavior changed in the existing workflow/admin documentation. The package script registers the new driver.
- No external mutations or model calls were made during review. No operator action is required to record this verdict.

## Test-Change trailers

Path rule checked in akrogon's `src/test-files.ts`. Two trailers occur in base..HEAD, both naming `.claude/workflow/scripts/run-satellite-cadence-capture.test.ts`:

1. `c5cbc0946`: “correct own wrong expectation — ledger site carries domain (singular SiteLedgerDomain, status 'planned'), not domains[]”. Accepted: the actual SiteLedger schema has singular domain. The fixture/assertion correction preserves the configured-domain outcome rather than weakening it.
2. `a4b880c4f`: cites `76bac5569` and the main ledger schema for the domain-object/drip_last_run_ts correction. Accepted as a citation-only commit describing the same correction. It changes no test bytes and introduces no later proof invalidation.

The new test commit needs no Test-Change trailer. The missing behavioral assertions are accounted for in F1/F2, not judged by wording or assertion style.

## Nits and operator actions

None. No lesson was removed, and no additional reusable Nit is held.

## 2026-10-18 check.repair B

Prior reviewed head: `a4b880c4f75f4edb67bcf3260a06a89d4bc0b8ca`.
Repair head: `1cab1c4358df25f1751915759df0508bead7e0f1`.
Read both initial reviews. A has no Fixes or operator actions. No locked design, existing test expectation, replay mode, product engine, prompt or model setting was changed.

### F1 driver repair

- Reproduction commit `2146aeddf`: the CLI final stage is exercised with the same refused-cadence/foundation-init state observed in live-3. It failed before the repair because the process exited 0.
- Fix commit `3f27c511d`: final now requires the declared boundary and update-plan ledger evidence for exit 0. Verdict boundary is the actual workspace phase. Removed the saved earlier-phase substitution. A failed final stage is recorded as failed, while the verdict/receipt still survive.
- `check repair-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-capture/cadence-capture/implementation/check-repair-f1-red-1792334023238-3022049.log`
- `check repair-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-capture/cadence-capture/implementation/check-repair-f1-green-1792334037332-3025692.log`

### F2 file-retention repair

- Reproduction commit `1ebd57bba`: one test requires actual prior/resulting ledger and sitemap bytes, including a removed page. The old driver lacks this capture operation, so the test fails at its import.
- Fix commit `1cab1c435`: native recursive copies retain the entire network control and artifact roots before and after content-build, live-equivalent, cadence and update-run. The after copy runs in finally, including on refusal or error. Evidence paths are `files/attempt-N/<stage>/{before,after}/{control,sites}/`, so a resume preserves earlier attempts. No hashes substitute for file contents.
- Added the single dated implementation-note line required by the skill for brief C3's omitted file-content step. No other plan text changed.
- `check repair-f2-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-capture/cadence-capture/implementation/check-repair-f2-red-1792334081832-3035629.log`
- `check repair-f2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-capture/cadence-capture/implementation/check-repair-f2-green-1792334099808-3042348.log`: all 10 tests and the planned TypeScript check pass.

### Current-head verification and limits

The planned test command was rerun after the last test/helper changes. Both new tests are bug reproductions; the original eight tests remain unchanged. Each reproduction commit has a Test-Change trailer citing its finding and source. Product commits contain no test changes.

The existing driver was also resumed from update-run against the retained real live-3 consumer, with output in `implementation/repair-refusal/`. This uses driver head `1cab1c435` and unchanged consumer product source `a4b880c4f`; it does not claim to be a fresh successful cadence run. Its saved environment and fetch trap were used, no model session was launched, and no external resource was created. The original setup/cadence model artifacts remain retained. The resumed update still produces the real NO_UPDATE_TARGET halt, but final now exits 1 at actual phase foundation-init and retains exact before/after ledger and site-file contents. The wrapper passes only after checking that refusal and the saved bytes.

`check repair-retained-refusal: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-capture/cadence-capture/implementation/check-repair-retained-refusal-1792334177793-3078944.log`

The planned planted-canned command was rerun on the repair head. It exits 1 at materialize, names the canned file, and records zero setup/cadence/update sessions. Its disposable consumer was removed and absence follows from successful TemporaryDirectory cleanup.

`check repair-planted-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-capture/cadence-capture/implementation/check-repair-planted-proof-1792334242044-3128436.log`

`akrogon verify` on committed repair head `1cab1c4358df25f1751915759df0508bead7e0f1`: **green**.

`verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-capture/cadence-capture/implementation/check-cheap-1792334217849-3091934.log`

All cited repair logs were read back with akrogon log. git diff --check passes and the worktree is clean. No merge_checks ran. Earlier live evidence proves the unchanged setup/session records and synthetic inputs; it still does not prove a successful append/swap flow. No additional reusable Nit or operator-only action is held.

### Handed to A

- F1's remaining C1/C3 proof: the existing `replay:satellite-cadence` driver and launch/fixture helpers still lack a successful no-canned append/swap capture reaching pending network-human-gate with update-plan and before/after file artifacts. This is the skill's missing-case/capture exception. The local driver defects are repaired, but the refused recording cannot stand in for that case. The recorded upstream site-type refusal must be resolved consistently with design's product-change exclusion and locked producer decisions, rather than weakening C1 or silently changing the boundary. The retained refusal proof and green checks above do not close this item.

Disposition: request check.fix for A's remaining capture/proof work. The leaf is not ready to merge.

## 2026-10-18 check.review B — repair re-check

Base: `5c32d6c4bdc9bb730e8457159f2fe78858bbb6a7` (unchanged).
Prior reviewed head: `a4b880c4f75f4edb67bcf3260a06a89d4bc0b8ca`.
B repair handoff: `1cab1c4358df25f1751915759df0508bead7e0f1`.
Reviewed head: `1bc5c53da6780144bf195848ba0b7ab55fb2557b`.
Verdict: **ready, with the report's recorded operator acceptance of incomplete live evidence**.

Re-read the brief, design, plan/notes, implementation report and skill references. Reviewed the repair diff from the initial reviewed head, including B's fixes, with attention to A's one added commit `1bc5c53da`. No branch refresh occurred in check.fix, so no range-diff was needed. No code was changed or committed in this review.

### Earlier findings

- **F1:** the driver defect is repaired. Final still checks the actual network-human-gate boundary and update-plan ledger before allowing exit 0. The refusal regression test remains intact. A now labels and pauses synthetic sites whose sitemaps cannot take today's article-draft path, while leaving draftable sites pending. Inspection of the unchanged engine confirms paused live sites take typed_empty rather than fullBundle, so this avoids the recorded topic_hub refusal without changing the product engine. This does not itself demonstrate that the later append/swap path succeeds.
- **F2:** repaired. Full control/site bytes remain copied before and after each post-materialization stage, including the finally path and separate attempt directories. The content-retention regression test and B's retained actual-refusal evidence remain applicable. A's change does not remove or bypass that capture.

### Accepted evidence limit

`implementation/report.md`, “check.fix round 1 / Live-run status and operator acceptance”, records the operator instruction to hand off using current evidence and record missing live criteria as accepted. It specifically names the committed append/swap capture to network-human-gate as **accepted by the operator**. This disposes of the remaining proof handoff for this pass. It is an acceptance exception, not a successful test result.

The live-4 state was inspected: source revision is the reviewed `1bc5c53da`, materialize is completed, and no later stage completion is recorded. The stopped run is incomplete evidence. No successful committed cadence/update capture on this head is claimed, and no model run was restarted during review. C1's successful boundary outcome and C3's successful append/swap update-plan evidence therefore remain unproven by a completed live run, as accepted in the report.

### Verification

- Read back `check checkfix-targeted: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-capture/cadence-capture/implementation/check-checkfix-targeted-1792334417019-3204799.log`: all 11 tests pass after the latest test/helper changes, including the added paused-state case and both B regressions. The report records the accompanying typecheck as passing.
- Read back `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-capture/cadence-capture/implementation/check-cheap-1792336829086-275557.log`: current-head akrogon verify checks are green. The repair changes neither required check commands nor their runner configuration. No rerun was needed for unchanged green evidence.
- `check recheck-final-scope: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-capture/cadence-capture/implementation/check-recheck-final-scope-1792337006097-613520.log`: repair diff has no whitespace errors; final-stage enforcement and engine paused classification inspected.
- No documented behavior changed in the existing admin skill documentation. No AREA.md, documentation index, existing replay driver or lesson removal appears in the repair diff. No new concrete defect was found in the repair.

### Test-Change trailers in the repair

All name `.claude/workflow/scripts/run-satellite-cadence-capture.test.ts` and are accepted under the path rule already checked in the initial review:

- `2146aeddf` cites F1 and live-3's actual false-success result for its new CLI regression.
- `1ebd57bba` cites F2 and brief C3 for its new file-content regression.
- `1bc5c53da` adds the paused-state case without changing any existing expectation. The synthetic fixture's supported paused state and the engine's typed_empty classification support this addition.

The two older trailers remain as judged in the initial review. No test assertion was weakened or deleted during repair.

No new Nit, operator action or additional reusable lesson is held. Request merge with the accepted live-evidence limit preserved above.

## 2026-10-18 merge — stacked attempt red

Attempt: `641ab322-f53b-43da-ad80-d93cbd96d5a3`.
Fetched rebase target / built_on: `6e75ea0fe495c66f1c31c22fccde5a13b6c0ae19`.
Holder before stack: `1bc5c53da6780144bf195848ba0b7ab55fb2557b`.
Member: hub-child-links, original head `09553eefa766f62d012bc0d8f70d75de3e06eb2f`.
Tested top: `226dc4612c6fad40f1d1887e40fe0a6e6cd2842e`.

HEAD matched the supplied applied top and the worktree was clean. No fetch, rebase, commit or code repair was performed by B. Read both completion owners' ISSUE.md and leaf briefs. No push or broadcast occurred.

### Verification failure

Invoked:

```sh
akrogon verify --attempt 641ab322-f53b-43da-ad80-d93cbd96d5a3
```

The required merge command was:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Result: `verify merge 226dc4612c6fad40f1d1887e40fe0a6e6cd2842e: red`.

`verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-capture/cadence-capture/implementation/check-verify-1792339983530-2447305.log`

Read the kept log with akrogon log, including failing test names, assertions and command exits. Its failing child commands are test:render-satellite, test:renderer-expectations and test:satellite-network-plan, followed by their containing rest-a/core/framework aggregates.

- The stack adds frozen renderer 1.7.1. Its closure.json declares `assets/.claude/workspaces/seo/satellite-network/schemas/satellite-tokens.schema.json`, but that asset is absent in the tested tree. Renderer expectations report “closure.json file list drifted” and source output drift from frozen 1.7.1. The render-satellite command also fails many real renderer/photo/favicon integration cases. The missing frozen asset is independently confirmed by the live file listing in `check merge-renderer-closure: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-capture/cadence-capture/implementation/check-merge-renderer-closure-1792340023358-2930527.log` (the file test returns 1, meaning absent).
- The real `one-client-link e2e: six-site network, mixed placements, real verify and audit` test fails at one-client-link-e2e.test.ts:41. Its runner exits 1 because verify-network flags `hub_child_link_missing` for site-3/topic-hub-willow-willow and its child articles. This is causally tied to the member's added hub-child-link gate in verify-network.ts:521. The existing integration fixture no longer meets that gate. The required planned network integration command is red, independently of the accepted incomplete live-replay evidence.

Representative failure: `E2E_FAIL: verify-network verdict fail findings ... hub_child_link_missing: topic-hub-willow-willow -> article-orbit-orbit /topic-hub-willow-willow/article-orbit-orbit`.

The stack diff changes the frozen renderer and adds the hub gate, so the red has concrete causes in this stack. The unrelated-red retry/known-red route does not apply. No fix may be committed on a top with members. No test expectation was changed, and no live proof was rerun.

Disposition: call check.fix with this attempt to record the rejected stack and restore the holder for a solo turn. The accepted live-evidence exceptions remain recorded and do not waive these required-check failures.

Observed phase result (exit 0): `stack red; holder turn restarts alone`. This did not move the holder to check.fix or merge either issue. End this pass and await the command's new solo merge attempt.

## 2026-10-18 merge — memberless attempt green

Attempt: `93b19d76-0c23-4d28-9313-19e892a04382`.
Built_on / rebase target: `6e75ea0fe495c66f1c31c22fccde5a13b6c0ae19`.
Applied and tested top: `9174320acd61cc7cf38e0be401af66dd5f4b27ad`.
Members: none.

Re-read brief, design, plan, report and reviews. HEAD matched the supplied top and the worktree was clean. The pushed-range diff contains only the cadence capture driver, its tests, package registration and outcome-store lesson. The rejected member's renderer and hub-gate changes are absent. B performed no fetch, rebase, code edit or commit in this pass. Read the cadence-capture completion owner's ISSUE.md and sole leaf brief.

Command: `akrogon verify --attempt 93b19d76-0c23-4d28-9313-19e892a04382`.

Result: `verify merge 9174320acd61cc7cf38e0be401af66dd5f4b27ad: green`.

`verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-capture/cadence-capture/implementation/check-verify-1792340844813-2937242.log`

Read the listed log back through akrogon log. The full required framework verification passed on the fresh checkout. No advisory check is configured. No test expectation changed, and no additional live capture was run. The previously recorded operator acceptance of the incomplete successful cadence/update capture remains a limit, not a claim of live proof. Proceed to merged --check and the command-owned fast-forward push.

`akrogon phase cadence-capture merged --slot B --check --attempt 93b19d76-0c23-4d28-9313-19e892a04382` returned `ok` (exit 0). The tested top and required test-change citations passed preflight.

Final command `akrogon phase cadence-capture merged --slot B --attempt 93b19d76-0c23-4d28-9313-19e892a04382` returned exit 0 and `moved merged`. The fast-forward push succeeded: a subsequent `git ls-remote origin refs/heads/main` returned `9174320acd61cc7cf38e0be401af66dd5f4b27ad`. The leaf state is merged and this worktree is clean.

The command also reported: `checkout pending: error: Entry 'learnings/LESSONS.md' not uptodate. Cannot merge.; 14 behind origin/main; commit or finish the overlapping edit`. This is an existing overlapping edit in the registered checkout, which B left untouched. The command printed no issue-complete or epic-complete line, so no completion broadcast was sent and no completed-folder move is claimed. Registered-checkout synchronization and owner completion remain pending through the lifecycle command; the remote merge itself is complete.
