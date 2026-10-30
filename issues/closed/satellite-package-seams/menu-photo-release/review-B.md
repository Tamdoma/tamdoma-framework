# Review B: menu-photo-release

Date: 2026-10-29
Phase: check.review
Base: `ff57722f3be05ed151c1a18a588079aba23ac9cd`
Reviewed head: `fcea18c2521792f916fe9596ee98c6331b13d7a1`
Verdict: **ready**

## Findings

No Fixes, Nits or operator actions. Reviewed independently without reading A's review. No code changes or commits made.

## Criteria and evidence

All log paths below are relative to this leaf's `implementation/`. Each cited log was read through `akrogon log`.

- C1: Both production callers pass the parsed site's label or the agreed absent-chrome default into `packageMenuHtml`, which escapes it. The empty icon hook remains and all three renderer icon rules are removed. The frozen-page browser test checks escaped HTML, label text, closed/open pseudo-element content, Escape focus and focus leaving. Existing script-disabled interaction coverage remains. `check criterion-1-3-browser: 0 implementation/check-criterion-1-3-browser-1793268017064-59564.log` records 9 pass, 0 fail across the three proof files.
- C2: The photo wrapper's cover/center/padding default uses the binding zero-specificity selector and precedes package CSS. The same browser run measures exposed edges around an opaque card at 390px and 1440px and verifies an element-selector package override. The fixture supplies a real decodable JPEG through the frozen bundle's normal photo path. The pre-change behavioral run records the old label and `auto` background sizing: `check menu-photo-tests-1130-behavioral: 1 implementation/check-menu-photo-tests-1130-behavioral-1793267848797-4161883.log`.
- C3: The browser/proof run covers recordless resolution and a real frozen 1.13.1 render, plus the unchanged pin/explicit-upgrade resolver contract. `check renderer-expectations: 0 implementation/check-renderer-expectations-1793268067907-75856.log` records every discovered version reproducing under pinned Bun 1.4.3, current source reproducing frozen 1.13.1, and both regression scenarios. The recorded runtime append is the existing verifier mechanism. Earlier renderer directories have no base-to-head changes, independently confirmed by `check review-b-final-integrity: 0 implementation/check-review-b-final-integrity-1793268806982-518536.log`.
- C4: `check criterion4-repro-base: 1 implementation/check-criterion4-repro-base-1793267866797-4163694.log` shows the byte-identity test reporting 707 changed files before the cwd fix. `check criterion-4-release-check: 0 implementation/check-criterion-4-release-check-1793268077883-79623.log` shows the planned four-file invocation passing all 22 tests, including byte identity, frozen bundle launches and pinned runtime. Bun's actual execution order starts with `package-freeze.test.ts`, whose real fixture activation and deletion leave the deleted cwd before the release test. Both affected spawns now use `SKILL_DIR`.

The implementation's combined criterion-1/3 command contains every planned test file and runs criterion 2 without filtering. The criterion-4 invocation and direct pinned-binary expectations entry point retain the planned scope. No test, helper, fixture or runner was subsequently changed to skip or weaken these proofs. No proof-command correction is needed.

Configured checks passed through `akrogon verify`: `check cheap: 0 implementation/check-cheap-1793268656133-419648.log`. The earlier stale chain-evidence failure was repaired by the recorded capture, `check chain-evidence-capture: 0 implementation/check-chain-evidence-capture-1793268625982-102095.log`. The final reviewed tree is exactly the verified `165173203444b40a2a92a54312c2352f114d7842` tree, `6b69f6cf027166e478452bfd5603ba948cf3b728`; only commit messages changed. No current failed check, known-red exception or inconsistent result remains. Existing passing proofs were reused without unnecessary reruns.

## Documentation and scope

Opened `docs/reference-index.md`, `.claude/skills/AREA.md`, the current renderer skill's package/version contract and the site-design unit contract. The changed version statement and new menu/photo hooks note match the live emitter and stylesheet. No `AREA.md` is changed. No earlier frozen directory, existing renderer pin, earlier expectation fixture or excluded feature is changed. The evidence-manifest refresh follows the renderer bump and changes no recorded evidence bytes.

## Test-Change trailers

Listed from `ff57722f3be05ed151c1a18a588079aba23ac9cd..HEAD` and judged using the installed `src/test-files.ts` path rule:

1. T1, `59ce27591c`: `Test-Change: .claude/skills/dev-render-satellite/test/renderer-pair-release.test.ts pins the git hash-object and runBundle spawns to SKILL_DIR so they stop inheriting sibling tests' deleted run-root cwd (brief criterion 4, #494); no existing expectation weakened.` Accepted. The red reproduction supplies the source and existing assertions remain intact.
2. T2, `59ce27591c`: `Test-Change: .claude/skills/dev-render-satellite/test/package-menu.test.ts passes the menuLabel argument the corrected packageMenuHtml signature takes (design C-F1); no existing expectation weakened.` Accepted. This is the binding signature change with the previous Menu value preserved.
3. T3, `59ce27591c`: `Test-Change: .claude/skills/dev-render-satellite/test/package-freeze.test.ts adds the criterion-3 build-record pin and upgrade-override resolver case and pins the bundle spawn cwd; existing cases untouched.` Accepted. The new resolver assertions implement criterion 3 and the cwd change covers the same real grouping source as T1.
4. T4, `7cddfa8b55`: `Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.13.1.json recorded by freeze-renderer.ts --record for the new frozen version; no earlier fixture touched.` Accepted. This is a new fixture produced for the required patch freeze, with source-drift verification passing.
5. T5, `fcea18c252`: `Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/manifest.json re-captured by chain-evidence:capture after the renderer bump made the recorded renderer_version 1.13.0 stale; recorded evidence bytes unchanged, manifest keys re-bound.` Accepted. The configured check's stale-key failure and successful live capture justify refreshing this existing manifest.

No existing assertion or regression fixture was deleted or weakened. No reusable Nit remains to record as a lesson.

## Merge B: 2026-10-29

Attempt: `9ea89f1f-41cb-4ec4-be39-a87b48c74506`. Rebase target/base: `ff57722f3be05ed151c1a18a588079aba23ac9cd`. Applied top and tested head: `fcea18c2521792f916fe9596ee98c6331b13d7a1`. Worktree is clean. No fetch, rebase or code repair performed.

The command's land verification run `a0f81432-ab63-4ed0-9aaf-3f7b7ed93367` returned red. Configured command: `bun run framework:verify`, invoked by `akrogon verify --attempt 9ea89f1f-41cb-4ec4-be39-a87b48c74506`. Receipt: `verify verify: 1 implementation/check-verify-1793269254941-574104.log`, read with `akrogon log`.

Only `test:satellite-network` exits red, on four browser-boundary cases in `.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts`: loaded fallback font, valid used font, corrupt font bytes, and unused font face. Representative errors are `connectOverCDP: connect ECONNREFUSED`, `CDP Runtime.enable failed: Session with given id not found`, Chrome exiting before announcing DevTools with code 21, and `A blepsis browser is already running` at `/home/ivan/.blepsis/runtime/browser-profile`. The other printed FAIL/HALT cases are deliberate negative fixtures whose suites pass.

Judgment: no plausible cause in this leaf's diff. The font tests call the unchanged `assertSiteFonts` browser lifecycle, which quits and launches the shared blepsis profile. The leaf changes menu text and photo-wrapper defaults, not the shared browser lifecycle, fonts or test runner. The trace is retained as `check merge-b-font-trace: 0 implementation/check-merge-b-font-trace-1793269308703-830305.log`, read with `akrogon log`. One unchanged-head verification retry started as run `bfa60412-6716-4c30-a1ba-1c2029d6e4fd`; its disposition follows below.

The unchanged-head retry passed: `verify verify: 0 implementation/check-verify-1793269562160-830417.log`; `verify merge fcea18c2521792f916fe9596ee98c6331b13d7a1: green`. Read the retained log with `akrogon log`: all four previously failing font cases pass, the renderer suite has zero failures, and current source reproduces frozen 1.13.1. Disposition: **inconsistent**, retaining both red and green logs. No known-red exception, base-red filing, code repair or extra verification run is needed. Completion-owner context gathered from `satellite-package-seams/ISSUE.md` and all three leaf briefs.
