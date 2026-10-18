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
