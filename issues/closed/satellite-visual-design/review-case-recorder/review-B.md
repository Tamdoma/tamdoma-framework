# Review B: review-case-recorder

Date: 2026-10-21
Base: `a66a2ff9ec711419565eec9f9e3231fe7c995a12`
Reviewed head: `3d45fffa2b82612327037a81c47f16c2d87c473c`
Verdict: **fix**

## F1 — Spine checks only the first rendered-review case

Fix at `.claude/hooks/tests/unit-outcome-spine.test.ts:59-72`, also its kind-keyed replay cache and stage-1 describe loop. `recordingDirOf` sorts case directories and returns only `cases[0]`. `caseDirOf` and the expected-result assertion consequently see only that case.

Contract: brief What 3 requires both replay readers to check **each case** against its expected result. Design Q2 establishes multiple case recordings as this machinery's purpose. Plan D5's stub-only spine implementation does not satisfy that brief requirement.

Real source and consequence: the supported per-case recording layout, populated by the recorder for the distinct and look-alike cases named in the design, feeds this directory scan. Once more than one case exists, stage 1 silently ignores every other recording and its expected verdict. A green spine therefore does not establish the promised per-case review result. This is an explicit required outcome, independently of whether those downstream cases have landed yet.

Concrete proof: copied the existing fixture collection under TMPDIR, added `rendered-review/zz-expected-fail/` as a copy of stub with `expected: fail` on `(u7-peer,home,main)` while retaining its recorded pass, and ran the actual spine source with only its fixture root and import locations relocated. All 29 tests passed, including stage 1, and there was no second rendered-review case in the run. No model call or checkout fixture edit. Temporary files were removed.

Evidence: `check review-B-spine-multicase-complete: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/review-case-recorder/implementation/check-review-B-spine-multicase-complete-1792617632874-2896697.log` (read back with `akrogon log`).

Repair: enumerate every rendered-review case for stage 1 and key its replay state by case, preserving the unchanged flat kinds. Add a regression that a contradictory second case fails the spine's expected-result check. This repairs required machinery and does not require a new recording or changed historical expectation.

## Verification

- Current-head planned test files: `check review-B-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/review-case-recorder/implementation/check-review-B-proof-1792617565736-2892779.log`, read back. Setup used the configured install lock. 51 pass, 0 fail. This fresh run covers the test helper typing changes made after the report's earlier targeted runs.
- Existing configured full check: report records `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/review-case-recorder/implementation/check-cheap-1792617499043-2882734.log`, read back. Its head `385f277e373b90dccf42be9a062c72aca508affb` has an identical tracked tree to the reviewed head. The subsequent commit changes trailers only. No required runner/config/test filtering changed. No full-suite rerun needed for an unchanged tree.
- Historical recording integrity: `check review-B-fixture-bytes: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/review-case-recorder/implementation/check-review-B-fixture-bytes-1792617598543-2895378.log`, read back. All 59 original recording files, excluding the explanatory README, match base bytes at their moved paths.
- Tree comparison and defect trace: `check review-B-proof-tree: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/review-case-recorder/implementation/check-review-B-proof-tree-1792617598680-2895493.log`, read back. No tracked difference after the verified commit.
- Planning red logs were read back: `check-check-unit-outcome-proof-1792617149863-2859886.log` (13 pass, 9 fail) and `check-unit-outcome-spine-1792617153873-2860075.log` (28 pass, 1 fail). Missing case machinery / flag becomes green in the current run. The deliberate expected-result break is exercised by the current targeted suite.
- Two preliminary relocated-spine probes failed because the temporary harness lacked package resolution, then stage-7 fixture location. Those harness errors were corrected in the complete probe above. They are not product/check failures. The first stdin-based recording-integrity command produced no proof and is superseded by review-B-fixture-bytes.

## Contract and scope review

Opened the changed recording README, workflow/hooks area entry points, reference index, and the unchanged rendered-satellite-review subroutine. Peer comparison manifests are discovered as sibling directories, so the one-unit handoff accepts fourteen peers. README describes the new layout and expected-result replay accurately. No changed AREA.md, no removed area/index pointer, no lesson removal. No model-facing rubric or output contract changed. C1-C5 pass on current inputs. F1 is the remaining brief-level multi-case gap. No paid session, external mutation, operator action, or grant was needed. No peer review was consulted.

## Test-Change trailers

Judgment: the fixture move is authorized by plan D1 and byte-integrity evidence above. New expected-result/case tests follow brief C1-C5 and their planning reds. The existing replay expectations remain intact. The later spawn/config typing change does not change an expected outcome. Trailer-only follow-ups add provenance without changing files. All cited old paths fall within the installed `src/test-files.ts` test/fixture path rule. No unjustified changed or deleted expectation found.

The following are all trailers in base..HEAD, grouped by commit SHA (duplicates are preserved):

```text
3d45fffa2 Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/stub/recording/agent-af6a39a15af7f4e41.jsonl added by the byte-identical fixture move into stub/recording/ (test-only fixture move, plan D1)
385f277e3 Test-Change: .claude/workflow/scripts/check-unit-outcome-proof.test.ts dryRun returns string stdout/stderr via piped Bun.spawnSync and clonePeerSites types entry as Record; no expectation changed
1888fab88 Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/agent-af6a39a15af7f4e41.jsonl moved under stub/recording/ with unchanged bytes (test-only fixture move, plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/README.md moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/evidence.json moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/.spec/orchestrator/state.md moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/.spec/testing/logs/test-rendered-satellite-batch/2026-10-08-unit-outcome-rendered-review-r1-b1.md moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/.spec/workspaces/seo/orchestrator/state.md moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/.spec/workspaces/seo/satellite-network/u7-review-net/satellite-network-config.json moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/08-review/_batch-assignments.yaml moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/08-review/review-manifest.yaml moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/08-review/unit-outcomes.json moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-judge/07-build/build-record.json moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-judge/07-build/dist/404.html moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-judge/07-build/dist/index.html moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-judge/07-build/dist/service/index.html moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-judge/08-review/capture/404-1440.json moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-judge/08-review/capture/404-1440.png moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-judge/08-review/capture/404-360.json moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-judge/08-review/capture/404-360.png moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-judge/08-review/capture/home-1024-header.json moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-judge/08-review/capture/home-1024-header.png moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-judge/08-review/capture/home-1440-header.json moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-judge/08-review/capture/home-1440-header.png moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-judge/08-review/capture/home-1440.json moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-judge/08-review/capture/home-1440.png moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-judge/08-review/capture/home-360.json moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-judge/08-review/capture/home-360.png moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-judge/08-review/capture/home-390-menu-open.json moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-judge/08-review/capture/home-390-menu-open.png moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-judge/08-review/capture/manifest.json moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-judge/08-review/capture/service-1440-scrolled.json moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-judge/08-review/capture/service-1440-scrolled.png moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-judge/08-review/capture/service-1440.json moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-judge/08-review/capture/service-1440.png moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-judge/08-review/capture/service-360.json moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-judge/08-review/capture/service-360.png moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-judge/08-review/site-review.json moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-peer/08-review/capture/404-1440.json moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-peer/08-review/capture/404-1440.png moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-peer/08-review/capture/404-360.json moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-peer/08-review/capture/404-360.png moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-peer/08-review/capture/home-1024-header.json moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-peer/08-review/capture/home-1024-header.png moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-peer/08-review/capture/home-1440-header.json moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-peer/08-review/capture/home-1440-header.png moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-peer/08-review/capture/home-1440.json moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-peer/08-review/capture/home-1440.png moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-peer/08-review/capture/home-360.json moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-peer/08-review/capture/home-360.png moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-peer/08-review/capture/home-390-menu-open.json moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-peer/08-review/capture/home-390-menu-open.png moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-peer/08-review/capture/manifest.json moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-peer/08-review/capture/service-1440-scrolled.json moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-peer/08-review/capture/service-1440-scrolled.png moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-peer/08-review/capture/service-1440.json moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-peer/08-review/capture/service-1440.png moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-peer/08-review/capture/service-360.json moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/files/seo/satellite-network/u7-review-net/u7-peer/08-review/capture/service-360.png moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/handoff.json moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/log.md moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/seeded-files.json moved to stub/recording/ under the new per-case fixture layout; bytes unchanged (test-only fixture move, review-case-recorder plan D1)
1fa3ac75e Test-Change: .claude/hooks/tests/unit-outcome-spine.test.ts new expected-result check imports ../../workflow/scripts/lib/rendered-review-case which does not exist yet; recorded intended reds in plan.md
1fa3ac75e Test-Change: .claude/workflow/scripts/check-unit-outcome-proof.test.ts new tests import ./lib/rendered-review-case and a --case flag that do not exist yet; recorded intended reds in plan.md
73f595ec8 Test-Change: .claude/workflow/scripts/check-unit-outcome-proof.test.ts new tests import ./lib/rendered-review-case and a --case flag that do not exist yet; recorded intended reds in plan.md
73f595ec8 Test-Change: .claude/hooks/tests/unit-outcome-spine.test.ts new expected-result check imports ../../workflow/scripts/lib/rendered-review-case which does not exist yet; recorded intended reds in plan.md
```

## Nits and operator actions

None.

## 2026-10-21 check.repair

Prior reviewed head: `3d45fffa2b82612327037a81c47f16c2d87c473c`.
Repaired head: `faace0ef5` (no refresh/rebase).

Both initial reviews were read. Findings use their original seat-qualified references because both reviews call their first finding F1.

### Review-A F1: repaired

- Reproduction commit `a2b1dff1c` adds one CLI regression covering deleted `sites/`, reviewed-site directory and review manifest. On the prior implementation it fails on a raw ENOENT instead of a named refusal.
- Fix commit `fa61382ec` validates those external paths before filesystem operations and throws `RenderedReviewCaseError` with `sites`, `sites/<id>` or `review-manifest.yaml`.
- `check repair-A-F1-red: 1 implementation/check-repair-A-F1-red-1792617750776-2910477.log` (22 pass, 1 fail).
- `check repair-A-F1-green: 0 implementation/check-repair-A-F1-green-1792617751387-2910773.log` (23 pass, 0 fail, all three deletion cases exercised).

### Review-B F1: repaired

- Appended the required implementation note to plan.md before changing the missing multi-case step, citing brief What 3. No locked brief/design decision changed.
- Reproduction commit `131405edf` adds one boundary regression: copy the actual spine into a temporary directory, reuse installed source through symlinks, clone the historical recording as a second case, prove both passes work, then change only the second case expectation to fail and require the spine to reject it naming expected and recorded results. The child selects stage 1/2 tests only, while the separate planned spine command remains unfiltered. Test fixtures are cleaned in finally.
- Fix commit `faace0ef5` enumerates every case into its own replay identity, so the cache and stage assertions cannot reuse the first case for later cases. The flat kinds and ordinary batch retain their layouts. A missing case file now raises rather than silently skipping its assertion.
- `check repair-B-F1-red: 1 implementation/check-repair-B-F1-red-1792617787351-2912569.log` (23 pass, 1 fail, contradictory second case wrongly returned 0).
- `check repair-B-F1-green: 0 implementation/check-repair-B-F1-green-1792617811104-2913514.log` (24 pass, 0 fail).
- `check repair-spine-green: 0 implementation/check-repair-spine-green-1792617811348-2913741.log` (29 pass, 0 fail).

All proof paths above are relative to this leaf. Each log was read back through akrogon log. Setup used the configured install lock before dependency-using proof. The two planned test files pass after their latest changes, including the planned proofs B did not write, and exercise C1-C5. No historical recording or model-facing input changed, so no model call/re-record is needed. Existing expectations were not corrected or removed. Test-Change trailers cite the relevant finding and source. The repair touches only the loader, spine, and reproduction tests. No operator action or Handed to A item remains. No reusable Nit is held by B.

Final configured verification: `akrogon verify` on committed head `faace0ef59ba0cabc14416997ddf75d220b06d6c` returned `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/review-case-recorder/implementation/check-cheap-1792617845825-2914150.log` and `verify leaf faace0ef59ba0cabc14416997ddf75d220b06d6c: green`. The log was read back through akrogon log. Both Fixes are closed. Ready for merge.

## 2026-10-21 merge wake=red

Attempt: `461af0a0-8168-4de7-9dbe-6a8d62d61cab`.
Rejected run: `e56c8fd1-5d9f-4e54-8c76-b103f2929317`.
Rebase target / merge base: `a66a2ff9ec711419565eec9f9e3231fe7c995a12`.
Tested and current head: `faace0ef59ba0cabc14416997ddf75d220b06d6c`.
The command applied this top without changing it. Worktree clean. No fetch, rebase, code edit, or commit by this merge pass.

### F2 — Reproduction test violates the existing no-test-respawn contract

The configured merge verify failed. Read back its log with `akrogon log /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/review-case-recorder/implementation/check-verify-1792618142030-2921992.log`.

Failing configured command, exactly as configured:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '''bun install --frozen-lockfile --backend=copyfile''' && akrogon guard own-modules && sh -c '''bun run framework:verify''''
```

The failing nested suite is `bun test --isolate ./.claude/skills/write-satellite-content/test/` (`bun run test:satellite-content`), reached through `framework:verify:rest-d` from `framework:verify:core`.

Failing test: `.claude/skills/write-satellite-content/test/no-test-respawn.test.ts`, `owned surfaces spawn no test files, lanes or self-test runs > no banned literal inside any spawn call`.

Relevant output:

```text
+ ".claude/workflow/scripts/check-unit-outcome-proof.test.ts :: Bun.spawnSync -> test"
319 pass
1 fail
error: script "framework:verify" exited with code 1
```

Causal trace: repair reproduction commit `131405edf` adds `Bun.spawnSync(['bun', 'test', spine, '-t', 'recorded kind:'], ...)` in `.claude/workflow/scripts/check-unit-outcome-proof.test.ts`. The existing guard scans workflow tests and forbids launching another test file/runner. Its reported path and literal match this exact added call. This is a leaf-caused deterministic failure, so the unrelated-red retry/known-red path does not apply. The earlier green cheap verify did not include this merge-only guard.

Repair required: preserve proof that a contradictory second case is rejected while satisfying the existing no-test-respawn contract. Do not hide the literal, bypass/allowlist the guard, remove multi-case proof, or weaken its expectation. This is a test/proof-design change, not a mechanical generator/lint/schema/version correction eligible for B at merge. Handed to A through check.fix. A must record the rejected command/base/head and show its guard reproduction red on this rejected head and green after repair, rerun affected planned proofs and configured verification as required by check.fix. No operator-only blocker.

Evidence trace: `check merge-B-causal-fit: 0 implementation/check-merge-B-causal-fit-1792618180012-3122277.log`. The actual failing full-run log is the check-verify path above. No rerun or merge/push was attempted on this known leaf-caused failure.

## 2026-10-21 check.review re-check after F2 repair

Base: `a66a2ff9ec711419565eec9f9e3231fe7c995a12`.
Prior reviewed/rejected head: `faace0ef59ba0cabc14416997ddf75d220b06d6c`.
Reviewed repaired head: `993693aaae76a5a2254ca8b71647670a81351f9a`.
Scope: only `faace0ef5..993693aaa`, one repair commit and three files. No branch refresh is recorded or present, so range-diff for a refreshed branch is unnecessary. Worktree clean.
Verdict: **ready**.

F2 is closed. The nested test-runner call and temporary symlink-based runner setup are removed. The guard is unchanged and has no new exemption. Both readers now consume `renderedReviewCaseDirs`, while the spine still creates a separate run/cache identity and expected-result assertion per case. The replacement proof uses actual copied fixture bytes, enumerates both cases through that shared helper, and rejects the second recorded pass against the named fail expectation. This is a sufficient smaller proof for the shared enumeration and expectation logic, with no mocked unit under test. Review-B F1 and review-A F1 remain repaired. No new blocking defect found.

### Evidence checked

Every listed log below was read back through `akrogon log`; paths are relative to this leaf.

- `check fix-F2-red: 1 implementation/check-fix-F2-red-1792618254925-3154739.log`: the actual guard reproduces the rejected leaf's nested test launch (6 pass, 1 fail).
- `check fix-F2-green: 0 implementation/check-fix-F2-green-1792618300566-3216828.log`: same `bun test ./.claude/skills/write-satellite-content/test/no-test-respawn.test.ts` and arguments, now 7 pass.
- `check check-unit-outcome-proof: 0 implementation/check-check-unit-outcome-proof-1792618311057-3231834.log`: planned checker file, 24 pass, including the replacement multi-case contradiction test, named refusals, byte-identical seed and unchanged flat-kind replays.
- `check unit-outcome-spine: 0 implementation/check-unit-outcome-spine-1792618301817-3218760.log`: planned unfiltered spine file, 29 pass.
- `verify cheap: 0 implementation/check-cheap-1792618356852-3246145.log`: configured checks via akrogon verify on repaired head 993693aaa, green receipt reported. All targeted proof logs are newer than repair commit 993693aaa (21:31:54 UTC). No code/helper/fixture changed afterward. Existing current evidence is sufficient, so no repeat run.

The implementation report records the rejected merge run ID, configured failing command identity, failing output, rejected base/head, exact narrower reproducing command and arguments, its red result on the rejected head, and the same command's green result on the repaired base/head. That reproducer isolates the one failure from the rejected full merge run. Full merge verification remains the next merge attempt's responsibility. This repair changes test implementation while retaining its intended outcome, rather than correcting a proof command or a product expectation.

### Repair Test-Change trailers

Commit 993693aaa carries:

```text
Test-Change: .claude/workflow/scripts/check-unit-outcome-proof.test.ts replaces the respawning spine subprocess test (merge F2: no-test-respawn guard red) with an in-process proof through renderedReviewCaseDirs + assertCaseResult; no expectation weakened
Test-Change: .claude/hooks/tests/unit-outcome-spine.test.ts enumerates cases through renderedReviewCaseDirs (same coverage, shared mechanism)
```

Both paths satisfy the installed src/test-files.ts rule. F2's actual guard failure justifies replacing the respawning test. The retained proof still requires both cases to enumerate and the named fail/pass contradiction to throw. Spine enumeration delegates to the shared helper without dropping case identities or expected-result assertions. No existing historical recording or expectation was changed, no test/runner was skipped or disabled, and no planned proof command changed.

Opened the existing recording README describing case layout and expected-result replay. No documented behavior changed in this repair. No changed AREA.md, lesson removal, new grant/live action, operator action, or reusable Nit held by B. No source edits or commits made during re-check.
