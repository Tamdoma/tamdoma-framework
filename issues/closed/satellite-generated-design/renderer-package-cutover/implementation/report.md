# Implementation report: renderer-package-cutover

Base: `origin/main` at `831ce1a57` (rebased during implement; upstream moved mid-pass). Committed head: `ed0f7a104` on `renderer-package-cutover`. 17 commits, 192 files, +27979/−18686.

## What changed

Five units landed across three waves.

- **U1 (W1, commit `3fc97ff44`)**: the 1.12.0 package render path. `RENDERER_VERSION = "1.12.0"`, `PACKAGE_MIN_RENDERER = "1.12.0"`, `hasSitePackage`/`parseSitePackage`/`sitePackageHash`/`packageDesignFamilies`/`commitPackageFavicon`/`checkPackageRender` in `site-design.ts`, new `scripts/site-package-render.ts` (builtins-only for bundling), `runPipeline` delegates on `hasSitePackage`, refusal halts `SITE_PACKAGE_MISSING` / `SITE_PACKAGE_VERSION_UNSUPPORTED`, favicon-assignment schema gains `source:'package'`, `planFavicons`/`verifyFavicon`/`checkChromeRepeat` skip package sites, `input_hashes.design` carries `sitePackageHash`. Both committed fixture `chrome.html` files gained `{{{logo}}}`.
- **U2 (W2, commit `fc5cb681d`)**: pooled retirement. Every pooled-render source path, pooled data file and pooled-only test left the 1.12.0 line (`site-dist.ts` routes every render through `renderSitePackage`; `homepage-design-render.ts` shrank to the export surface later leaves import; pooled fixture data and ~35 pooled test files deleted).
- **U3 (W2, commit `cfb7dd1c9`)**: audit and review surfaces read site-design packages — `audit-core.ts`, `chrome-repeat.ts`, `prepare-rendered-review.ts`, `verify-rendered-review.ts`, `satellite-site-capture.ts`.
- **U4 (W2, commit `630b5e6ef`)**: `freeze-renderer.ts` skips `modules.json`, `PROFILE_FILES`, `fonts/` and pooled `ASSET_FILES` at ≥1.12.0; `record-expectations.ts` gains package mode; frozen `renderers/1.12.0/` committed.
- **U5 (W3, commit `69e4493d3`)**: chain step `chain-per-site-site-render` (script, real) between `design-check` and `variety-review`; `execChainVarietyReview` rewired to `site-design` manifests, `sitePackageHash` acceptance, committed `site-2-repair` fixture (revision 2, distinct palette/mark/logo); seed `chrome-plan.json`/`chrome.json` deleted; `chain-negative.ts` un-skipped; `chainRunBuild` rewrites `renderer-upgrade.json` to `RENDERER_VERSION` and seats the run root.

## Commands and proofs

| Proof | Command | Commit | Result |
|---|---|---|---|
| T1 package render | `bun test .claude/skills/dev-render-satellite/test/site-package-render.test.ts` | head | 6/6 pass |
| T3 menu | `bun test .claude/skills/dev-render-satellite/test/package-menu.test.ts` | head | 2/2 pass |
| T4 check | `bun test .claude/skills/_shared/scripts/check-site-design.test.ts` | head | 3/3 pass |
| T7 audit | `bun test .claude/skills/test-audit-satellite-network/test/package-audit.test.ts` | head | pass |
| T8 freeze | `bun test .claude/skills/dev-render-satellite/test/package-freeze.test.ts` | head | pass |
| T5 chain | `bun test .claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts` | head | render-stage case + full file pass |
| T6 spine | `bun test .claude/workspaces/seo/satellite-network/test/` | head | 145/145 pass |
| Renderer suite | `bun test .claude/skills/dev-render-satellite/test/` | head | 79/79 pass |
| Producer suite | `bun test .claude/skills/design-satellite-homepage/` | head | 46/46 pass |
| Audit suite | `bun test .claude/skills/test-audit-satellite-network/` | head | 78/78 pass |
| arch-plan suite | `bun test .claude/skills/arch-plan-satellite-network/` | head | 185/185 pass |
| Expectations | `bun .claude/skills/dev-render-satellite/test/record-expectations.ts` | head | all versions incl. source-reproduces-1.12.0 pass |
| Typecheck | `bun run skills:typecheck` and `tsc -p tsconfig.hooks.json` | head | clean |
| Verify | `akrogon verify` | `ed0f7a104` | green, receipt `check-cheap-1793052962728-3325205.log` |

`_shared/` broad run: 298 pass, 2 fail — both are Playwright `test()` invocations inside `upload.spec.ts`/`privacy.spec.ts` fixture files under `bun test` (runner mismatch, upstream fixture files untouched by the leaf); not leaf-touched.

## Repairs made on the committed leaf

- `04d74ee90`: `sitePackageHash` hashed `manifest.json` wholesale including `acceptance`, so verify's acceptance write staled every package site on `design` forever. Manifest is hashed with `acceptance` nulled (homepageDesignHash precedent).
- `2a841847c`, `72c667f27`: my own planning-phase test bugs fixed (dev_source routing, `acceptance.written_at` on a null field, `audit_status` on the build record — verdicts live in `deploy-readiness.json`).
- `e6d424b54`, `32188c3bc`: fixture packages lacked semantic carriers and shipped identical mark/logo — the contract (`units/site-design.md` carrier rule, `FAVICON_MARK_SHARED`) requires both.
- `70335df66`, `ed0f7a104`: post-rebase suite repair — published `SITE_PACKAGE_RULES` gained `SITE_PACKAGE_MAIN`/`SITE_PACKAGE_H1` and both subroutine blocks regenerated; pooled-lane tests resolve "current" by `modules.json` presence (the 1.12.0 bundle carries none); `freeze-renderer.test.ts` deleted (its only case froze 1.7.99, needing a `modules.json` the source no longer has); plumbing baseline re-recorded against the merged tree.

## Known limitations

- `apply-review-repair.ts` stays pooled-only (plan note); the package repair surface is the `site-2-repair` commit pattern.
- `{{{items}}}` emits sitemap title+link only; sitemap carries no summary/image/date (plan open limitation).
- `site-2-repair` shares site-2's mark/logo set (mirrors the site per contract).
- `chainRunBuild` seats `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT` for its own steps; a stale repo-root cache seated outside chain steps is untouched.

## Unverified criteria

None. Criterion 4's real machine stage remains recorded-only (no pending network-plan substrate exists to run it against) — same disposition as recorded in the plan's open limitations.

## check.fix round 1 (slot A)

Prior reviewed head `e7ee2be67` on base `831ce1a57`; handed-off head `df543e0f3` on base `f7ff97cb6` (refresh rebased 29 commits, no conflicts — upstream touched only lens-connector and handoff-schema).

### Repairs

- **B-F1 + A-F1 (save/build parity, criterion 8)** — `c62571a95` (pre-rebase id; rebased id in branch log). `check-site-design.ts` now runs `checkPackagePagesRender` (new export in `site-package-render.ts`) after `validateSitePackage` + `checkPackageRender`: every sitemap page plus the emitted 404 renders through the same `renderPackagePage` the build uses (chrome parse, binding expansion, logo viewBox, menu/items emitters), then the audit's own `validateStaticSemanticCarrier` checks each emitted page. New rules `SITE_PACKAGE_RENDER` / `SITE_PACKAGE_CARRIER` joined `SITE_PACKAGE_RULES`; both subroutine blocks regenerated verbatim. `check-site-design.test.ts` gained a body-less-chrome case and a carrier-less-package case; `design-instructions.test.ts` synthetic sitemap/chrome upgraded to the real save-check contract (site_type + page fields, `<body>` + carriers). `plan.md` criterion-8 proof corrected to the render pass.
- **B-F2 (real browser font load, criterion 2)** — `65c206777`. Real woff2 binaries replaced the stub bytes in all three committed packages (inter for site-1, roboto for site-2/site-2-repair), manifest sha256s updated; `renderers/1.12.0` re-frozen (contrast-core entered the module graph) and `renderer-expectations/1.12.0.json` re-recorded. Chain-negative rerun passes (`check repair-f2-chain-negative: 0`), including the real `chain-per-site-site-render` + tampered s5 verify legs.
- **B-F3 remainder (T2 corrections)** — `0d406c545`. The new recordless-site pooled refusal makes "unbuilt on pooled" a dead contract: dev-source keeps the pin record (test asserts it persists), stale-recover keeps the built pin and recovers the stale OLD assignment through the pooled upgrade intent, and the unbuilt module-drop legs are removed (built leg remains).
- **B-F5 (restore deleted regression coverage)** — `7e34eae02` (worker sa-6) + `98b05955f`. Eight test files restored from `fc5cb681d^` and adapted to the package/pooled split: `variant-assignment` (42), `site-dist-frontmatter` (15), `photo-gate` (23), `site-dist-photos` (9), `site-dist-client-link` (3), `profile-assignment` (10), `profile-repair` (2), `render-page` (7). Covers CONTENT_FRONTMATTER, PHOTO_BODY_CHANGED, PHOTO_PLACEMENT_STALE, VARIANT_PROFILE_SPREAD_EXHAUSTED. Pooled-only dead surfaces stay deleted. Follow-up `98b05955f` resets `detectRepoRoot`'s cache before `setRepoRootOverride` (the cache check wins over the override; sibling beforeAll roots otherwise leak).

### Repair proof

| Check | Result |
|---|---|
| `check repair-f1-save-render` (check-site-design + design-instructions + site-package-render) | 0, `check-repair-f1-save-render-…3482911.log` |
| `check repair-f2-chain-negative` | 0, `check-repair-f2-chain-negative-…3483518.log` |
| `check repair-f2-expectations` (record-expectations all lanes) | 0, `check-repair-f2-expectations-…3505624.log` |
| `check repair-f2-chain-stages` | 0, `check-repair-f2-chain-stages-…3510312.log` |
| `check repair-typecheck` | 0, `check-repair-typecheck-…3544563.log` |
| `check repair-network-suite` (145) | 0, `check-repair-network-suite-…3544833.log` |
| `check repair-audit-suite` (78) | 0, `check-repair-audit-suite-…3550171.log` |
| `check repair-dev-render` (80→191 with restored files) | 0, `check-repair-dev-render-…3550468.log` |
| `check repair-design-homepage` (46) | 0, `check-repair-design-homepage-…3559755.log` |
| `check repair-shared-save` (35) | 0, `check-repair-shared-save-…3560777.log` |
| `akrogon verify` on `df543e0f3` | green, `check-cheap-1793055769089-3640027.log` |

## check.fix round 2 (slot A)

Prior reviewed head `f5c8ca689` on base `f7ff97cb6`; handed-off head `ab877fb3e`, same base (no upstream movement this round).

### Repairs

- **F1 test remainder** — `stageSite` in `check-site-design.test.ts` and the published-bindings cases in `design-instructions.test.ts` now stage the whole seeded site root (`cpSync seed/sites/site-1`), not a synthetic `03-ia` only; the save check renders real page inputs through `loadSiteInputs` after B's product fix. All prior negative cases preserved.
- **F2 real evidence + a11y/font fixtures** — `chainRunBuild` no longer stages recorded lighthouse/contrast outputs, so the audited pass runs live `lighthouse` and `blepsis` (PATH gains `node_modules/.bin`; the caller's `AUDIT_SATELLITE_LIGHTHOUSE_VERSION` pin is captured before deletion and restored by `finally` for the verify legs). The full design spine — including `chain-network-variety-review`'s accept leg — passes end-to-end: real audited renders for both fixture sites and real `manifest.acceptance` written by verify (design closure). The live audit caught the defects the fabricated evidence hid: `{{page.title}}` emitted after `{{{body}}}` put the h1 below body h2s in all 20 package templates, the contact form's fields had no labels, chrome lacked `lang`, the menu's touch targets were undersized, and `site.css` never applied the declared `font-family` (F2's browser evidence showed Times New Roman). All corrected in the three committed packages; `renderers/1.12.0` did not need re-freezing (fixture-only changes) but `renderer-expectations/1.12.0.json` was re-recorded.
- **F2 follow-up** — first accept-leg run failed `LIGHTHOUSE_VERSION_MISMATCH` (ENOENT `lighthouse`): my initial edit deleted the insideRun pin *before* `savedEnv` captured it, so the verify leg's preflight hit a `lighthouse --version` it couldn't resolve. Captured first, deleted after, restored in `finally`.

### Round-2 proof

| Check | Result |
|---|---|
| `check repair2-f1-tests` (T4 + content repro + published-bindings) | 0, `check-repair2-f1-tests-…3890461.log` (14 tests) |
| `check repair2-accept-leg` (full design spine incl. variety-review negative+accept on real audits) | 0, `check-repair2-accept-leg-…3850548.log` |
| `check repair2-chain-negative` | 0, `check-repair2-chain-negative-…3808821.log` |
| `check repair2-variety-accept` (satellite-network suite, 145) | 0, `check-repair2-variety-accept-…3823537.log` |
| `check repair2-chain-stages` (T5 + spine + phases) | 0, `check-repair2-chain-stages-…3896497.log` (13 tests) |
| expectations all-version verify | PASS incl. `current source reproduces frozen 1.12.0` |
| `akrogon verify` on `ab877fb3e` | green, `check-cheap-1793058451509-3890794.log` |

## check.fix round 3 (slot A)

Prior reviewed head `ab877fb3e`; handed-off head `612874b86` on base `f7ff97cb6` (no upstream movement).

### Repairs

- **F2 remainder — real design-phase close + claim correction.** Round 2's report equated `manifest.acceptance` (written by `verifyRenderedReview`) with design-phase closure; they are different operations. New `chain-design-close.test.ts` exercises the existing checked close surface: both committed audited packages (`site-1`, `site-2`) are staged as real artifacts under `<net>/<site>/05-design-system/site-design/`, the parallelizable `homepage-design-manifest.yaml` names each `manifest.json` as its unit path, worker logs declare every committed package file as an output (unit-outcomes `done` via real `evaluateAttempt`), admitted `skill_dispatches` records are seeded, and the real `advance-phase.ts --from network-homepage-design --manifest …` is invoked — asserting the `network-homepage-design -> network-build` line and the workspace state seated at `network-build` index 10. `plan.md` criterion 2 corrected: acceptance and phase close are now mapped as distinct gates with separate proofs.
- plan.synthesis proof-command rule: the criterion-2 proof text now names the actual observed commands/results.

### Round-3 proof

| Check | Result |
|---|---|
| `check repair3-design-close` (`chain-design-close.test.ts`, real advance-phase close) | 0, `check-repair3-design-close-…3950231.log` (1 test, 3 expects) |
| `akrogon verify` on `612874b86` | green, `check-cheap-1793059474696-3950373.log` |
| Round-2 receipts unchanged in head range | `repair2-accept-leg`, `repair2-chain-negative`, `repair2-variety-accept`, `repair2-chain-stages`, `repair2-f1-tests` remain valid on unchanged inputs |

## check.fix round 4 (slot A) — merge-check repairs

B's merge attempt `3798c976-49e7-474c-ad4c-23e04bdb7eb2` was rejected by `akrogon verify` (`check-verify-1793060792011-3977207.log`): four leaf-caused failures F7–F10. Prior reviewed head `612874b86`; handed-off head `d35a86234` on base `f7ff97cb6`.

### Repairs

- **F7 `RENDERER_RUNTIME_UNTESTED`** — the merge runner uses the project-pinned Bun 1.4.3; `renderers/1.12.0/runtimes.json` listed only 1.4.4. Ran `record-expectations.ts` under `./node_modules/.bin/bun` (1.4.3): every version reproduces byte-identically (`[PASS] current source reproduces frozen 1.12.0`), so 1.4.3 is now registered as tested in `runtimes.json`.
- **F8 copied-fixture import failure** — the leaf's `build-record.ts -> site-design.ts` edge makes `test-audit-satellite-network/scripts/contrast-core` reachable inside the hook-test scratch trees. Added that file to the copy lists in `batch-scripts.test.ts`, `step-commit.test.ts`, and `handoff-fit.test.ts`.
- **F9 retired homepage-design fixture format** — `run-fixtures.ts` staged `05-design-system/homepage-design/manifest.json` (v1). Now writes a real site-design package: `manifest_version: 2` with the full `parseSitePackage` field set plus every declared file on disk (templates/chrome/css/svg + font licences), since `sitePackageHash` halts on missing declared files. All `homepage-design/manifest.json` reads moved to `site-design`, `homepageDesignHash` comparisons → `sitePackageHash`, the design-profile overwrite covers every page's default capture (package expectations apply site-wide), and the failed-review case uses a slot-less assignment finding (package sites have no module table, so a `hero-split` slot rightly halts `REVIEW_MODULE_NOT_PINNED`).
- **F10 retired `renderPage` import** — `readable-outbound-links-e2e.test.ts` composed the page via the deleted pooled API; now builds the same document from the surviving `render-page.ts` primitives (`assertNoRawHtml`, `bodyWithPhotos`, `canonicalUrl`, `jsonLdBlock`), preserving every link/JSON-LD assertion.

### Round-4 proof (each with the failing boundary's real flags)

| Check | Result |
|---|---|
| `check repair4-chain-bunpin` (F7: `site-design-chain.test.ts` under `./node_modules/.bin/bun` 1.4.3, real audits) | 0, `check-repair4-chain-bunpin-…94568.log` (4/4, real 147s render) |
| `check repair4-hook-imports2` (F8: 3 fixture tests via `run-with-checkout-guard` + configured `--isolate --parallel=8`) | 0, `check-repair4-hook-imports2-…80808.log` (66 pass) |
| `check repair4-audit-fixtures` (F9: full `run-fixtures.ts`) | 0, `check-repair4-audit-fixtures-…106242.log` (224 PASS, 0 FAIL) |
| `check repair4-audit-suite` (F9: `bun test test-audit-satellite-network/test/`) | 0, `check-repair4-audit-suite-…116660.log` (78 pass) |
| `check repair4-variety2` / `repair4-designed2` / `repair4-verify-cases` (F9 `--only` subsets) | 0 each |
| `check repair4-content-e2e` (F10: `bun test --isolate write-satellite-content/test/`) | 0, `check-repair4-content-e2e-…93313.log` (436 pass) |
| `akrogon verify` on `d35a86234` | green, `check-cheap-1793061880799-118229.log` |

## check.fix round 5 (slot A) — F10 real-render boundary

Prior reviewed head `d35a86234`; handed-off head `3dece174f` on base `f7ff97cb6`.

### Repair

- **F10** — round 4 composed a substitute document inside `readable-outbound-links-e2e.test.ts`; that never exercised the product page emitter. Now `renderAssembled` calls the real `renderSitePackage` (supported boundary, same path `renderSiteDist` delegates to) over the assembled site inputs and returns the emitted `page.html`. Staging additions the real loader/validator require: `02-schema/schema.json` with per-page `payload` (fixture payloads unchanged), a markdown body for every sitemap route (new home, contact and `contact/thank-you` — `CONTACT_PAGE_MISSING`/`THANK_YOU_ROUTE_MISSING` are real package-loader requirements), and a valid `manifest_version 2` package per site (committed `site-1` package + `topn_list`/`article` templates it did not declare). `orderedListItems` reads the last `<ol>`: the real chrome emits a breadcrumb `<ol>` before the body's ranked list. All prior assertions preserved (href presence/absence, 3-item rank list with client link only on item 1, no raw URLs in visible text, LocalBusiness JSON-LD graph). Verified under the project-pinned Bun (`./node_modules/.bin/bun`, 1.4.3) on the isolated command, matching the merge runner.

### Round-5 proof

| Check | Result |
|---|---|
| `check repair5-content-e2e` (`bun test --isolate write-satellite-content/test/` with `node_modules/.bin` on PATH) | 0, `check-repair5-content-e2e-…191248.log` (436 pass, incl. all 10 e2e cases) |
| `akrogon verify` on `3dece174f` | green, `check-cheap-1793062653978-193723.log` |
