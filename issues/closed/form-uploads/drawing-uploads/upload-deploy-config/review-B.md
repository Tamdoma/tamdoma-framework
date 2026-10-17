# Review B

Date: 2026-10-16. Phase: check.review. Verdict: **fix**.

Base: `d6231cde23025b19bb7af4926405ed6ec3cbe748`.
Reviewed head: `41e1db499665a34f4bcd6369d9b24b5620a7916c`.

Read brief, design, plan including implementation notes, report, readiness grants, affected documentation and the complete implementation/test diff. Debate is off, so positions-B/rebuttal-B are absent as expected. No peer review was read. No code changed or commits made.

## Fixes

### F1 — Preserve the plain review render's serialized bytes

Location: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:805-819`.

Source: a normal plain site's `runReviewDeploy` calls `wranglerReviewConfigFromProject` and writes `JSON.stringify(wranglerConfig, null, 2)` to the committed `wrangler.jsonc` (`:2357-2363`). The base renderer spreads a static config whose `assets` property already exists, then adds `main`; its serialized order is `name, compatibility_date, assets, main`. The replacement object puts `main` before `assets`.

Consequence today: every plain-site review config changes bytes on the next review deploy. Runtime routing remains equivalent, but this violates DC1's explicit requirement that plain-site renders stay byte-identical to the base. The current test compares upload and plain renders only against each other, so both can drift together without failing. This is a criterion failure, not a demand for arbitrary prose ordering.

Evidence: `check review-b-plain-review-bytes-corrected: 0 implementation/check-review-b-plain-review-bytes-corrected-1792112915603-1510766.log` prints the base construction and the current renderer for the same ordinary static review input, with `byteEqual: false`. The base construction was checked against `git show d6231cde:.../deploy-core.ts`: `check review-b-base-render-source: 0 implementation/check-review-b-base-render-source-1792112915724-1510955.log`. Both logs were read back with `akrogon log`.

Repair: preserve the base object's insertion order while constructing the review config from the plain renderer. Add a serialized base comparison that catches this DC1 failure. Keep the upload/plain review equivalence check.

The first exploratory byte probe exited 1 because its input omitted `repo_subdirectory`; the corrected probe supplies the normal project fields. That earlier tool-input error is not product evidence or a failed required check.

### F2 — Correct the go-live invariant for upload review-off

Location: `.claude/skills/dev-cf-workers-deploy/SKILL.md:277`.

Source: the operator invokes this skill to cut over an upload site with review enabled. Its mandatory invariant still says to commit/push the “static-only config” and “structurally prove no wrapper/assets binding”. However the new upload review-off branch deliberately requires `assets.binding === "ASSETS"`, an upload `main`, upload paths, R2 and rate-limit bindings.

Consequence today: a valid upload review-off run cannot satisfy the skill's stated invariant. An agent inspecting or repairing the run under that instruction is told to reject the required ASSETS binding. This directly contradicts DC1/DC2 and the design's upload review-off alternative, despite the new nearby upload-render description.

Evidence: `check review-b-doc-surface: 0 implementation/check-review-b-doc-surface-1792112854571-1483126.log`, read back with `akrogon log`, includes the unchanged contradictory invariant alongside the new upload documentation. The live implementation's upload assertion and plain assertion were inspected separately.

Repair: distinguish plain review-off's absence proof from upload review-off's retained entry/paths/bindings proof in that existing invariant. Preserve the common source-build, widget-absence, evidence and pre-DNS ordering requirements. No prose assertion test is needed.

## Verification

Reused current-head evidence, with logs read back using `akrogon log`. No implementation, tests, helpers or fixtures changed after these runs, and no planned tests were skipped, disabled or filtered by the implementation.

- `check upload-deploy-config-final: 0 implementation/check-upload-deploy-config-final-1792112700887-1370880.log`: combined deploy-core and Miniflare test files, 316 pass / 0 fail. Includes all planned DC1–DC6 cases, all three review states, POST/header failure halts and join preservation. This unfiltered run includes the planned targeted groups. F1 identifies the missing base-byte assertion despite this green run.
- `check fleet-final: 0 implementation/check-fleet-final-1792112713409-1412303.log`: full fleet suite, 253 pass / 0 fail. Existing fleet setup tests are unchanged.
- `check deploy-typecheck-final: 0 implementation/check-deploy-typecheck-final-1792112721566-1417804.log`: deploy TypeScript check includes deploy-core and passes.
- Report records `verify leaf 41e1db49: green`, with `implementation/check-cheap-1792112752064-1419723.log`; inspected through `akrogon log`. Required checks were run through `akrogon verify`, and no required-check failure is recorded. No reason to repeat the full check set on this unchanged head.
- Plan's pre-implementation red evidence covers the added behavior. Already-green review rejection and join preservation are explicitly required scenarios, not unsupported new regression claims.

Render fields are settings-derived and static-only. Review ignores uploads as required. Bucket creation and lifecycle ensure precede the first deploy. Go-live probes precede DNS deletion and follow domain readiness/CSP on the production host. The plain review-off proof/schema alternative remains intact. No shared renderer, AREA.md, index, lesson removal, runner configuration or fleet-test edits appear in the diff. Changed documentation was reviewed against the live behavior, with F2 the identified contradiction.

## Test-Change trailers

The changed existing test file matches the installed akrogon `src/test-files.ts` path rule. Target is the recorded base above.

- `ed25e327f`: `Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts plan.synthesis — adds the upload deploy config criterion block and an r2_buckets answer in installLiveBringUpStubs; no existing expectation changed`. Accepted: the diff adds criterion coverage and the R2 fake response without modifying existing assertions.
- `ccc11ec46`: `Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts real output: assertUploadKitHeadBytes runs git show via Bun.spawn; the previous blanket stub answered {} and produced UPLOAD_KIT_MISMATCH head_differs — corrected the stub to the git-passthrough helper, no expectation changed`. Accepted: inspected commit changes only the test setup to invoke the git-passthrough stub; the real HEAD-byte check calls git through Bun.spawn. The final 316-test run follows this change.

Trailer listing: `check review-b-context: 0 implementation/check-review-b-context-1792112839219-1476000.log`, read back with `akrogon log`.

## Nits and operator actions

None. No live account mutations or grants were needed.

## 2026-10-16 check.repair

Repaired every Fix from both initial reviews. Repair range: `41e1db499665a34f4bcd6369d9b24b5620a7916c..7190ac4b681c13d86036d33056f646adc3eabf22`. No handoff to A, open operator action or reusable Nit held by B. No grants or live account mutations were needed. Brief, design and existing test expectations are unchanged.

### B.F1 — Plain review bytes

- Reproduction commit `8769c5fee` adds one test using the normal plain-site fixture and the base revision's serialized review shape. Its Test-Change trailer cites B.F1's real review-deploy writer and DC1. No existing assertion changes.
- `check repair-b-review-bytes-red: 1 implementation/check-repair-b-review-bytes-red-1792113397940-1729763.log`: the reproduction fails before the fix because `main` moved ahead of `assets`.
- Fix commit `140732826` restores the base property's position without changing the plain-render source or upload exclusion.
- `check repair-b-review-bytes-green: 0 implementation/check-repair-b-review-bytes-green-1792113412826-1734238.log`: 4 pass, including the new reproduction and planned upload/plain review-equivalence proof.

### A.F1 — Probe timeout

- Reproduction commit `f44c00588` adds one parameterized network-boundary test covering stalled upload POST and download GET. It drives runGoLive, shortens the real abort timer to 5 ms, checks the configured 30000 ms deadline, verifies TimeoutError and confirms no DNS mutation or domain attach. Its Test-Change trailer cites A.F1's real edge-stall source. No existing expectations change and the product unit is not mocked.
- `check repair-b-probe-timeout-red-current: 1 implementation/check-repair-b-probe-timeout-red-current-1792113468228-1761435.log`: both cases fail before the fix because requests have no abort signal. The fake rejects a missing signal immediately so reproduction itself cannot hang.
- Fix commit `a91e5cb68` adds `AbortSignal.timeout(30000)` to the shared probe fetch, covering both requests and both origins. Timeout rejection follows the existing UPLOAD_PROBE_FAILED halt path.
- `check repair-b-probe-timeout-green: 0 implementation/check-repair-b-probe-timeout-green-1792113469002-1762092.log`: 5 pass, including the reproduction cases and planned probe-ordering proofs for all three review states.

### B.F2 — Review-off instruction

- Commit `7190ac4b6` replaces the contradictory invariant with the plain absence proof and upload retained-fields proof. Source-build, widget-absence, evidence and pre-DNS ordering requirements remain explicit.
- Before: the mandatory invariant required no assets binding for every review-off run. After: plain sites have no entry/ASSETS binding, while upload sites retain their entry, ASSETS, paths, R2 and rate-limit bindings.
- Before/after diff: `check repair-b-review-off-doc: 0 implementation/check-repair-b-review-off-doc-1792113479952-1767729.log`, with final wording and amended commit recorded by `check repair-b-review-off-doc-final: 0 implementation/check-repair-b-review-off-doc-final-1792113496686-1776195.log`. No prose assertion test was added.

### Current proof and required checks

- `check repair-b-criterion-proofs: 0 implementation/check-repair-b-criterion-proofs-1792113559167-1767978.log`: `bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts ./.claude/skills/dev-cf-workers-deploy/test/upload-review-rejection.test.ts`, 319 pass / 0 fail. This unfiltered rerun includes every planned deploy-core proof B did not write, the existing plain-site regressions and both Miniflare cases. It follows the final code/test edits. The documentation-only amend during this run changed no proof input.
- Retained `fleet-final` 253/0 evidence for the unchanged fleet/shared lifecycle implementation. The repair changes neither its files nor its proof inputs.
- `akrogon verify` on committed head `7190ac4b681c13d86036d33056f646adc3eabf22`: green. `verify cheap: 0 implementation/check-cheap-1792113569019-1799847.log`. No merge_checks run in this repair pass.
- `check repair-b-final-diff: 0 implementation/check-repair-b-final-diff-1792113526943-1792466.log`: only the two product-line fixes, the instruction correction and their reproduction tests changed. Both new Test-Change trailers correctly name the existing test path and finding source.
- `check repair-b-worktree-final: 0 implementation/check-repair-b-worktree-final-1792113576332-1821258.log`: expected committed head, clean code worktree and no whitespace errors.

Every cited repair/proof/check log was read back with `akrogon log`. No temporary helpers were created. The earlier investigative test and log-discovery errors are superseded by the final reproduction and proof runs and are not required-check failures.

## 2026-10-16 merge

Attempt: `a6f1ccfa-ccbe-43c8-b288-e34e777c3825`. Applied memberless top: `7190ac4b681c13d86036d33056f646adc3eabf22`, built on `d6231cde23025b19bb7af4926405ed6ec3cbe748`. Confirmed HEAD matches the recorded top and the code worktree is clean. No fetch, rebase, code edit or commit was needed.

`akrogon verify --attempt a6f1ccfa-ccbe-43c8-b288-e34e777c3825` returned `verify merge 7190ac4b681c13d86036d33056f646adc3eabf22: green`. Receipt: `verify verify: 0 implementation/check-verify-1792113946102-2105029.log`, read back with `akrogon log`. The configured full merge check covers cheap, so no separate cheap run was needed. No advisory failures or retries.

Gathered the issue/epic owner context and every form-uploads leaf brief before completion. All six sibling leaves are already merged. This last leaf can complete the form-uploads epic. No live proof fixtures or cleanup remain.
