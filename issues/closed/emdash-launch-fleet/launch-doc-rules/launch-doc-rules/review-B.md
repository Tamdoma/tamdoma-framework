# Slot B review — launch-doc-rules

Base `d568b9e2e01e4f67a1754922ec037c2d741ab7b6`  
Reviewed head `a1eaa34974485ccc318d50ae90fbe0995f6be84a`

Verdict **ready**. No fixes or nits.

## Contract and verification

- C1. Preflight delegates brand checks to `collectConvertFitFindings` after the existing import and env checks. The real preflight test accepts `brandmark.svg` when `site-chrome.json` points to it and reports one `BRAND_FILE_MISSING` for each missing-file scenario. The final implementation proof exited 0 with 13 passing tests (`implementation/check-final-c1-preflight-proof-1795885773850-1248938.log`). The base-product failure showed the old missing-logo halt, and the favicon mutation showed the old missing-favicon halt (`implementation/check-red-c1-brand-base-product-1795885562190-1183771.log`, `implementation/check-red-c1-favicon-mutation-1795885603905-1192381.log`).
- The base-product run stopped before the renamed-logo assertion. Slot B restored the removed logo filename rule after the fit check using a temporary Bun preload, so the missing-logo assertion could pass and the test would reach the renamed-logo call. That call failed with `needs logo.*` at `launch-preflight.test.ts:174` (exit 1, `implementation/check-review-b-red-c1-renamed-logo-1795885918356-1314587.log`). The same file ran unmodified on the reviewed head with all 13 tests passing (exit 0, `implementation/check-review-b-c1-preflight-1795885925731-1316238.log`).
- C2. The planned `go-live-ready doc` run passed on the reviewed head (1 pass, 35 filtered, exit 0, `implementation/check-final-c2-goliveready-proof-1795885774548-1249250.log`). The original main test failed on the removed catalog input cells and the retained assertions failed when the doc's literal `--email-ready` flag was changed (`implementation/check-base-c2-goliveready-red-1795884923850-665218.log`, `implementation/check-red-c2-doc-mutation-1795885591846-1189679.log`).
- The implementation report records both planned commands after the final changes and a green `akrogon verify` receipt on the reviewed head. Read back the setup and `cheap` logs (`implementation/check-setup-1795885778218-1249853.log`, `implementation/check-cheap-1795885803423-1249853.log`). The direct criterion proofs cover the launch tests, which run outside the configured `cheap` lane. `git diff --check` passed. The pass used local tests throughout.
- The launch preflight and convert docs still describe the brand checks and the single aggregate error. The go-live-ready page retains its declared input and literal command. The SKILL.md routes and catalog point to the same subroutines. No documented behavior changed. The diff contains no AREA.md or index edit.

## Test-Change trailers

Both trailers appear in `08312438d50c021ed845c2f9a61abc0b6641650c` and cover both changed paths matched by `src/test-files.ts`.

> Test-Change: .claude/skills/dev-build-emdash/test/launch-preflight.test.ts changes the AC1 brand case assertions because the preflight filename check they assert is deleted by this leaf; adds the renamed-logo positive case; no other expectation changed

Accepted against brief C1 and plan D3. Both absolute-path assertions depended on the removed preflight check. The replacement asserts the fit finding and its project-relative detail, and the added success case exercises the real preflight.

> Test-Change: .claude/skills/dev-build-emdash/test/launch-sequence.test.ts deletes the SKILL.md catalog row assertions of the go-live-ready doc test because e52c065536 dropped the catalog inputs cells they assert; the go-live-ready.md assertions are kept

Accepted against brief C2 and `e52c065536`. The commit removed the catalog's key-inputs column, including `project_path` and `registry_path` in this row. The three assertions against the actual go-live-ready page remain.

## 2026-11-28 check.repair — red merge exit

Run `c592fa6d-c5a3-47d0-a9f3-b08d3d736257`, merge attempt `08f6439c-f531-46c5-a2c6-42f137c09e2a`, top `a1eaa34974485ccc318d50ae90fbe0995f6be84a`, recorded patch base `d568b9e2e01e4f67a1754922ec037c2d741ab7b6`. The exit state has no `refusal`, `base`, or `base_verdict` field. The ledger has an earlier whole-green merge on that base, `bb68d53a-792f-47a1-a750-a5370596e04e`.

The initial `bun run framework:verify` leg hit two 5-second Bun timeouts (`implementation/check-verify-1795886379738-1327285.log`). Both named tests passed individually with the same default timeout on the rejected head.

- `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/v2-close-order.test.ts -t 'the same order holds with two batch records per manifest'` exited 0, 1 pass in 839 ms (`implementation/check-review-b-merge-close-order-1795886446979-1813742.log`).
- `bun test --isolate ./.claude/skills/write-satellite-publish-cadence/test/proposal-boundary.test.ts -t 'a committed refresh inside the cap is refused RECENCY_VIOLATION'` exited 0, 1 pass in 398 ms (`implementation/check-review-b-merge-cadence-recency-1795886446449-1813741.log`).

The final verify leg failed in `framework:rerun` before it ran either test (`implementation/check-verify-1795886379912-1327285.log`). The retry mapper excludes any package script containing `&&` at `.claude/hooks/scripts/rerun-named-failures.ts:46`, while `package.json:149` registers the cadence test under `test:drip-cadence` after two fixture commands joined by `&&`. The real cadence title from the land run therefore aborts mapping at line 79. The receipt repeats the original test names because the retry emitted no test results.

Replaying the actual title list with `env AKROGON_RERUN_NAMES=/home/ivan/.akrogon/verify-passes/c592fa6d-c5a3-47d0-a9f3-b08d3d736257/rerun-verify.txt bun run framework:rerun` through `akrogon run-check` reproduced the exact mapper error and exit 1 (`implementation/check-review-b-merge-rerun-dispatch-1795886476704-1823290.log`). The mapper and package scripts match the base. The leaf touches only EmDash preflight and its tests.

Disposition **main red** for the reproducible retry failure. The original test timeouts were inconsistent on isolated reruns. The terminal merge failure is the retry mapper's rejection of a title from main's configured verify suite. Fix that routing on main and verify it with the recorded names before recovering this leaf. No leaf fix, commit, or handoff.

## 2026-11-28 check.repair — recovery

The lifecycle history shows a recovery from `failed` to `check.repair` at 17:24:08 UTC. The current state carries no merge exit. The head and main base are the same SHAs recorded above, the worktree is clean, and both reviews have no leaf fixes. `akrogon verify` exited 0 and reused green leaf receipt `f2e632e4-4afc-4c80-8e33-c9fa3b7b7545` for tree `f482cab4fe6ee490b8c1ed379b9bae5de7044b73`. Both criterion proofs remain current.

The previous disposition made a fix to the retry mapper a prerequisite for another merge attempt. The mapper defect affects automatic retry after a suite failure. The two original timeouts passed on isolated reruns, and the evidence gives no reason to repair this leaf. Return the recovered leaf to merge at its reviewed head. The new land run will decide the merge result.
