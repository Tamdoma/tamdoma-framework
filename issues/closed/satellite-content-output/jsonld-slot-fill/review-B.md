# Review B — 2026-10-29

Base: `7ecb37d31dc9091b175d1c8fc637f200e677d0df`
Reviewed head: `f1555ba18750d484c6d41cac33d50df6fd56e328`
Verdict: **fix**

Initial blind review. Read brief, design, plan including implementation notes, report, grounding index and affected renderer/schema/audit documentation. Did not read or contact review A. Code worktree remained clean. No live or paid action was run. The leaf declares no grants or required environment values.

## Fixes

### F1 — New root-level import breaks copied renderer fixtures

Location: `.claude/skills/dev-render-satellite/scripts/render-page.ts:14`, and the copied-root setup in `test/fixture-ctx.ts:103–155`.

Real source: `bun run test:render-satellite` executes the existing upgrade, module-drop, upgrade-recovery and failed-favicon-draw lanes. `render-fixture-run.ts:2191–2201` copies `dev-render-satellite` for those lanes and `:2281–2295` imports that copied renderer. `linkOrSandboxClaude` supplies `.claude` and `node_modules`, but not the repository-root `shared` directory. The new `../../../../shared/html-entities` import resolves into that missing directory.

Consequence today: five existing renderer cases crash before exercising their intended behavior. The module-drop case exposes the root error directly:

```text
RUNNER_CRASH: Cannot find module '../../../../shared/html-entities'
.../.claude/skills/dev-render-satellite/scripts/render-page.ts
```

The five failing cases are `renderer_upgrade migrates the assignment`, `missing target module`, `upgrade recovery`, `prepass and planFavicons halts`, and `a failed redraw halts FAVICON_RENDER_FAILED`. All five activate the copied-skill branch above. This breaks the renderer suite named by the standing design and the existing integration proof boundary. Make the copied renderer's new dependency available through the existing fixture setup, then rerun the unchanged suite. This is a dependency/wiring repair, not grounds to remove the cases or weaken assertions.

Evidence: `check B-render-suite: 1 implementation/check-B-render-suite-1793277300869-2060798.log` (207 pass, 6 fail). Read back with `akrogon log`. Causal trace: `check B-sandbox-paths: 0 implementation/check-B-sandbox-paths-1793277391397-2115517.log`, also read back. The sixth failure is F2. All six failures have causes in this leaf, so the unrelated-red retry/base-filing rule does not apply.

### F2 — Recordless-site release assertion still requires 1.13.1

Location: `.claude/skills/dev-render-satellite/test/menu-photo-release.test.ts:277–282`.

Real source: the existing chromeless package-site case calls `resolveRendererVersion` without a build record. This leaf changes `RENDERER_VERSION` to `1.13.2`, as brief criterion 4 requires, but that assertion still expects `RELEASE_VERSION`, fixed to `1.13.1`.

Consequence today: the renderer suite fails with `Expected: "1.13.1"`, `Received: "1.13.2"`. The menu regression's frozen 1.13.1 render proof should remain intact while its recordless-version expectation is corrected to the current-version contract. This is an existing-test expectation correction for A, with brief criterion 4 as the cited source. Evidence: the same `check B-render-suite: 1 implementation/check-B-render-suite-1793277300869-2060798.log`.

### F3 — Criterion 1's required frozen output is not proved for every site type

Location: `.claude/skills/dev-render-satellite/test/jsonld-slot-fill.test.ts:234–350` and `implementation/report.md` criterion 1 proof claim.

Blocking basis: brief criterion 1 expressly requires one real-template package site of each site type built through the new frozen renderer, with correct filled values, and the same sites emitting markers through 1.13.1. The four-type tests use `renderSites(..., { dev_source: true })`. Both explicit frozen-bundle legs run only site-2. The new-version leg checks only marker absence. The renderer-expectations runner covers package site-1 and site-2, not package info/blog or local-QA, as its `PACKAGE_SITE_IDS` and recorded 1.13.2 fixture confirm.

Also, the QA answer assertion checks only string type, absence of markup characters and length greater than 20. It cannot catch an answer filled with unrelated plain text. Descriptions are checked only on the partner homepage, and `topic_question_list` membership/order is not asserted. These are missing observations of outcomes criterion 1 names, not requests for extra edge cases.

Consequence today: the report declares criterion 1 verified although the shipped frozen info/blog and local-QA behavior, the four-site old-version contrast and these value requirements have no matching proof. Use the existing real-template sites and bundle runner to observe those required outputs, then record a current green run. No new machinery or live action is needed. This missing-case work belongs with A under the check.repair handoff rule.

Evidence: read the full criteria file and `record-expectations.ts`; `check B-review-lines: 0 implementation/check-B-review-lines-1793277414693-2126215.log` records the source/frozen split and weak QA assertions. Existing `check jsonld-fill: 0 implementation/check-jsonld-fill-1793276124927-1384730.log` is genuine (8 tests pass), but does not cover the missing outcomes. Its red predecessor `check jsonld-fill-red2: 1 implementation/check-jsonld-fill-red2-1793274733226-606567.log` genuinely shows absent fill/removal/halt and absent 1.13.2 bundle. Both logs were read with `akrogon log`.

## Verification and scope

- `check B-audit-suite: 0 implementation/check-B-audit-suite-1793277355621-2060799.log`: full fixture runner passed, followed by 81 passing tests across 9 files. Read back with `akrogon log`.
- Existing `check cheap: 0 implementation/check-cheap-1793277065150-1894493.log` from `akrogon verify` was read back. `git diff f62756366e HEAD` is empty, so that receipt's tested tree equals the reviewed tree. No test/helper/fixture changed after these recorded green runs. Contrary to the plan's parenthetical claim, `framework:verify:cheap` includes neither `test:render-satellite` nor `test:audit-satellite-network`. B ran both commands separately to resolve that missing suite evidence.
- `check satellite-fixture-network: 0 implementation/check-satellite-fixture-network-1793277011042-1849800.log`: recorded chain replay passes with no determinism mismatches. Read back.
- `check review-contracts: 0 implementation/check-review-contracts-1793277016293-1892237.log`: 11 tests pass. Read back. Slots/template/enum inspection confirms the four unused enum entries were removed and live slot rules are documented.
- `check renderer-expectations-bun143: 0 implementation/check-renderer-expectations-bun143-1793276238793-1397938.log`: frozen expectations reproduce, current source reproduces frozen 1.13.2, old-pin and removed-module scenarios pass. Read back. This does not supply the missing package types in F3.
- The renderer suite's existing earlier-frozen-byte-identity test passes. The diff adds only `renderers/1.13.2/`; no earlier frozen directory changed. The plan correction leaving the 1.11.1-specific pair constants alone is justified by that test's enumeration.
- No runner configuration or planned test was skipped, filtered or disabled by the diff. The planned narrow audit `--only schema-validity` invocation is supplemented by B's full audit run. No proof-command substitution was recorded or needed. The body-text block separator change from newline to space does not alter the stated plain-text outcome.
- No `AREA.md` changed or was deleted. No lesson file changed. Read the unchanged audit `validation/check-schema-validity` page as well as changed schema/renderer docs. No additional concrete documentation defect found.

## Test-Change trailers

Applied `/home/ivan/Work/infra/akrogon/src/test-files.ts` path rule. Trailers in `7ecb37d..HEAD`:

1. `ef8828d3e2`: `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — adds the three criterion-5 refusal/pass/pooled cases. Source matches the brief. No old assertion removed or changed.
2. `5204293fc6`: `.claude/skills/dev-render-satellite/test/jsonld-slot-fill.test.ts` — corrects homepage name to the real business binding and finds the Question under `QAPage.mainEntity`. Checked against `partner-business-home.json` and `local-qa-question-detail.json`. Both corrections match the actual templates and preserve the intended assertions.
3. `15f7f9a464`: `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/manifest.json` — recapture mandated by design Correction 2. Diff changes capture metadata, renderer-upgrade input hash and renderer version. Source is valid.
4. `f1555ba187`: `.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.13.2.json` — cites freeze/record output mandated by design Correction 2. File is newly added, and the cite is valid.

No Nits or operator actions. No commits made during review.

## check.repair — 2026-10-29

Start head: `f1555ba18750d484c6d41cac33d50df6fd56e328`.
Repaired head: `ff83da76b8f355306606f48782277c874daf5aec`.
Read both initial reviews. Review A has no Fixes. F1 is repaired. F2 and F3 remain for A under the exceptions below.

### F1 repaired

The existing `linkOrSandboxClaude` helper now links repository-root `shared` beside `node_modules`. This fixes the common copied-root setup used by all five broken integration lanes. Renderer source, frozen bundles and existing test expectations are unchanged.

- Reproduction commit `76a8c68b1`: adds only `test/fixture-ctx.test.ts`, importing the actual copied renderer in a subprocess. It fails before the fix with the same missing `shared/html-entities` import. The test removes its temporary root in `finally`.
- Fix commit `ff83da76b`: extends the existing fixture-root dependency links to include `shared`. Both commits carry `Test-Change` trailers citing F1's real upgrade/favicon test lanes. No previous assertion or fixture output was changed.
- Before: `check B-F1-red: 1 implementation/check-B-F1-red-1793277544593-2256711.log`.
- After: `check B-F1-green: 0 implementation/check-B-F1-green-1793277564607-2266233.log`.
- Existing integration proof after repair: `check B-F1-render-suite: 1 implementation/check-B-F1-render-suite-1793277616223-2273708.log` — 213 pass, 1 fail. All five original F1 failures now pass. The sole remaining failure is F2, expecting 1.13.1 instead of 1.13.2. This run is still red and is not represented as a passing suite. The remaining failure is caused by this leaf, so it needs no unrelated-red retry or base filing.

All cited logs above were read back with `akrogon log`.

### Current proof results

- `check B-repair-jsonld-fill: 0 implementation/check-B-repair-jsonld-fill-1793277590125-2273711.log` — exact planned criterion test command, 8 pass. Rerun because its fixture helper changed. F3's missing cases remain missing.
- `check B-repair-renderer-expectations: 0 implementation/check-B-repair-renderer-expectations-1793277619958-2273709.log` — all frozen versions reproduce on Bun 1.4.3, current source reproduces frozen 1.13.2, old-pin and removed-module scenarios pass. Rerun because the shared copied-root helper changed. This is an existing proof B did not write.
- `akrogon verify` on committed head `ff83da76b8f355306606f48782277c874daf5aec` returned green. Its configured cheap command includes the current satellite-fixture-network replay, which passed. No merge checks were run.
- Criterion-5 audit and criterion-7 contract evidence from initial review is retained: this repair changes neither their tested code nor their fixtures or inputs.

The current proof logs were read back. Final diff contains only the regression test and fixture helper fix. Working tree is clean, no frozen artifacts changed, and `git diff --check` passes. No live or paid actions, operator actions, or reusable Nits arose.

### Handed to A

- **F2** — Exception: correction of an existing test expectation. In `menu-photo-release.test.ts`, keep the frozen 1.13.1 menu proof and correct the recordless-version assertion to the current renderer contract, citing brief criterion 4. The full renderer suite must then pass.
- **F3** — Exception: criterion proof lacks cases runnable with existing tools. Use `jsonld-slot-fill.test.ts`'s real-template four-type sites and `runBundle`/`renderSites` helpers to prove criterion 1 through frozen 1.13.2 and the same-site 1.13.1 contrast. Observe every description's page metadata, exact QA body text, and the topic question-list membership/order. Record current proof results and correct the report's unsupported completion claim. No machinery is missing.

Disposition: hand off to `check.fix` with F1 repaired and F2/F3 open.

## check.review re-check — 2026-10-29

Verdict: **ready**. F1, F2 and F3 are closed. No new Fixes, Nits or operator actions.

Previous reviewed base/head: `7ecb37d31dc9091b175d1c8fc637f200e677d0df` / `f1555ba18750d484c6d41cac33d50df6fd56e328`.
Handed-off base/head: `ce138ba63478e5b7c7b2ef732d08e257042187dc` / `ed3aad511a9d1e265b939b7ba0bc5019e6cfc599`.

Computed the required range-diff directly: `git range-diff 7ecb37d..f1555ba187 ce138ba634..ed3aad511a`. All seven initial implementation commits compare equal after rebase. Only the two F1 commits and two A repair commits were added. No conflict-resolution changes or main commits were reviewed as repair. Evidence: `check B-recheck-range: 0 implementation/check-B-recheck-range-1793277938644-2568251.log`, read back with `akrogon log`.

### Findings resolved

- **F1:** rebased commits `7522e4c744` and `88b85de1b2` retain the previously reviewed reproduction and common fixture-root dependency fix. The current full renderer suite passes the new regression and all five original failing integration cases.
- **F2:** `132e96f8a6` changes only the current-version import and the recordless resolution assertion. Frozen 1.13.1 menu rendering remains pinned to `RELEASE_VERSION`. The corrected expectation follows brief criterion 4, matching the recorded 1.13.2 resolver output that contradicted the old assertion.
- **F3:** `ed3aad511a` adds frozen 1.13.2/1.13.1 contrast legs for package site-1, site-3 and site-4 alongside existing site-2 legs. It checks every emitted description against its page metadata, exact independent plain-text QA content, and topic question-list names, URLs, order and positions. Frozen article/body and hub-list checks accompany the new info/blog and local-QA runs. Existing source-route assertions and recorded source/frozen parity provide the complementary fill evidence. The report now records the repaired proof and its current runs.

### Evidence accepted

- `check jsonld-fill-f3-red2: 1 implementation/check-jsonld-fill-f3-red2-1793277838223-2439499.log`: deliberate bad description fill makes metadata assertions fail, and a deliberately broken frozen ListItem position makes the new frozen local-QA assertion fail (100–103 versus 1–4). These are real product mutations, not mocked test results.
- `check jsonld-fill: 0 implementation/check-jsonld-fill-1793277848431-2451840.log`: restored product, 10 tests and 138 assertions pass through the exact planned criterion command.
- `check render-suite: 0 implementation/check-render-suite-1793277884315-2464346.log`: current committed repaired head, 216 tests pass across 28 files, including the new cases. This run follows the final test changes and resolves the prior red renderer suite.
- `akrogon verify` is recorded green on `ed3aad511a9d1e265b939b7ba0bc5019e6cfc599`. Read its current configured-check log, `implementation/check-cheap-1793277906490-2502457.log`, including the successful satellite-fixture-network replay. Configured verification has not been replaced by the ad-hoc suite.

All cited logs were read with `akrogon log`. No proof command was replaced, no planned case or runner was disabled, and no pre-change green run was used to prove a later test change. Existing unaffected criterion-5/7 evidence and frozen reproduction evidence remain applicable. No rerun was needed for this read-only re-check.

### Repair Test-Change trailers

The four added commits each carry a valid trailer under the existing `src/test-files.ts` rule:

1. `7522e4c744`, `fixture-ctx.test.ts`: new reproduction tied to F1's real copied-renderer lanes.
2. `88b85de1b2`, `fixture-ctx.ts`: dependency setup correction tied to the same recorded import failure.
3. `132e96f8a6`, `menu-photo-release.test.ts`: existing expectation correction cites brief criterion 4 and the recorded Expected 1.13.1 / Received 1.13.2 output. The frozen-release regression remains intact.
4. `ed3aad511a`, `jsonld-slot-fill.test.ts`: added missing criterion-1 observations cite F3. Replacing the weak QA type/length checks with exact expected body equality strengthens the required outcome rather than relaxing it.

Earlier trailers remain unchanged under range-diff and retain their initial judgments. No production behavior or documented contract changed in the repair. No AREA or lesson files changed. Working tree is clean and the repair introduces no additional defect. Ready for merge verification.

## merge — 2026-10-29, attempt d8a1b757-1259-414d-afa7-1c858d8097f8

Solo rebase target: `80d3383bb9eb240101a01873853fe05abbf05493` (`origin/main`). Prior reviewed base/head: `ce138ba63478e5b7c7b2ef732d08e257042187dc` / `ed3aad511a9d1e265b939b7ba0bc5019e6cfc599`. Rebase resolved head: `f8a2519883ccca53b09c342f5dedf365bbfead93`.

Resolved audit import conflict by retaining both this leaf's marker check and main's `evaluateSiteReachability` import. Kept main's generated audit manifest during its conflict, so its updated chrome-input evidence is retained until the existing capture command regenerates evidence for the combined inputs. The superseded manifest-only commit became empty and was dropped. No test expectation was changed.

Computed `git range-diff ce138ba634..ed3aad511a 80d3383bb9..f8a2519883`: nine commits unchanged, audit import conflict resolution changed one commit, and the obsolete manifest-only commit was dropped. Evidence: `check B-merge-range: 0 implementation/check-B-merge-range-1793278715984-2862366.log`.

Retired-lesson re-removal returned `none`: `check B-merge-reremoval: 0 implementation/check-B-merge-reremoval-1793278707292-2860916.log`, read back. No lesson-removal commit needed. The existing `bun run chain-evidence:capture` is running to regenerate the deterministic script evidence before merge verification, within the planned local Lighthouse/Playwright/blepsis capture scope.

Capture completed: `check B-merge-chain-capture: 0 implementation/check-B-merge-chain-capture-1793279165559-2861064.log`, read back. All three states captured successfully on the first run. Only the generated manifest changed, preserving main's `content.chrome_json` input while recording renderer 1.13.2 and its recomputed evidence keys. Committed as `a6e02d5fc492fcee0f8ced4a86c4418d9678c9d2` with a `Test-Change` trailer citing design Correction 2 and the combined renderer/chrome inputs. No expectations were hand-edited. Merge verification is running on that committed head.

First merge verification: `akrogon verify --attempt d8a1b757-1259-414d-afa7-1c858d8097f8` on `a6e02d5fc492fcee0f8ced4a86c4418d9678c9d2`, target `80d3383bb9eb240101a01873853fe05abbf05493`, returned red. Receipt: `verify verify: 1 implementation/check-verify-1793279436082-2957030.log`, read with `akrogon log`. The failing unit is `test:remote-image`, invoked as `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js` inside `framework:verify`. Its reported failures are `no network attempts during build: CONNECT cdn.shopify.com:443` and `no network attempts during build: GET /; GET /`.

The leaf diff changes only satellite renderer/schema/audit code, its own tests and chain manifest. It changes no Astro remote-image code, test, configuration or dependencies, and there is no plausible path from the changed slot fill to the remote-image build fixture. The variant-parity/offer-tracking FAIL messages are planted negative fixtures that the same log confirms passed as expected, not additional failing units. Under the unrelated-red rule, one full verify retry is running on the unchanged head before judging a known-red base run. No repair has been made to unrelated code.

The one retry of `akrogon verify --attempt d8a1b757-1259-414d-afa7-1c858d8097f8` passed on the same unchanged head `a6e02d5fc492fcee0f8ced4a86c4418d9678c9d2`: `verify verify: 0 implementation/check-verify-1793279704381-3149118.log`, read back with `akrogon log`. Final receipt: `verify merge a6e02d5fc492fcee0f8ced4a86c4418d9678c9d2: green`. The prior remote-image result is **inconsistent**, with both kept logs above. No known-red claim or base-red filing is warranted. No advisory failure remains. Proceeding to the attempt's merge gate and command-owned push.
