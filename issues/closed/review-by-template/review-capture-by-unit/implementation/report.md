# Implementation report — review-capture-by-unit

Serial-solo run (all waves single-unit). Base: `154753429c…` → rebased to `9c9a9f63d7`; implementation head `5022f1c8d8` (+ trailer-only `1bd0dcf3f`); check.repair added B's fixes `bb92f3d542`…`c7b52602ee`; check.fix corrections below.

## Corrections to this report (check.fix, F6)

- `impl-existing-1` exited **1** (22 pass / 1 fail — the `CAPTURE_DEPENDS_ON` regex), not 0/23 as first recorded; `site-capture-reuse.test.ts` passed inside `impl-existing-2`'s run and `site-capture.test.ts` inside `impl-neighbors`.
- `route-verdicts.test.ts` and `lighthouse-floor.test.ts` were wrongly reported absent: they exist at `.claude/skills/_shared/libraries/route-verdicts/route-verdicts.test.ts` and `.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts`. Corrected command run: `check fix-f6-retained: 0` (37 pass); B's `repair-b-retained-checkers: 0` (43 pass incl. text-contrast) independently confirms.
- `impl-existing-2` exited **1** (storefront price-candidate fail before the `EXPR_FIRST_SCREEN` escape fix).

## Changed files and reasons

- `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` — rewritten per plan D2–D14: light-measure all routes at 360 (`measurePageLight`), `selectRoutes` selection engine (family-coverage minimal cover per page file / (file, template) pair, custom-page, status-page, action-bounds; canonical `RULE_ORDER`), `preferredRoutes` prior-looked-at tie-break via `lightKey`/`priorLightKey`, `captureRoute` writing scrolled tiles `<slug>-<w>-tile-NN.png` at 360/1440, `findPriorRun` prior manifest/review pair discovery, `finishManifest` carry by `render_key` over `REVIEW_EVIDENCE_FIELDS` + judging inputs (`dependsOnHash` over `CAPTURE_DEPENDS_ON`), manifest schema `1.1.0` with `selection`, `render_key`, `tiles`, `total_routes`, `prior_review`, `prior_findings`. `SITE_REVIEW_ANIM_HOLD_MS=500`; all URL recording origin-relative via `hostname`. No `route-verdicts` store opened.
- `.claude/skills/_shared/libraries/page-measure.mjs` — `EXPR_PAGE_DATA` origin-relative (`.hostname`), `EXPR_FIRST_SCREEN` moved in from site-capture.ts, `EXPR_HOLD_ANIMS(ms)` pauses infinite document-timeline animations, `measureOnce` accepts `holdAnimationsMs` + `tiles(i)` scrolled-tile loop → `scrolled_tiles`, `measurePageLight` added.
- `.claude/skills/_shared/libraries/page-measure.d.mts` — types for the above (`LightMeasurement`, `MeasureEvidence` additions).
- `.claude/skills/_shared/libraries/route-verdicts/index.cjs` + `index.d.cts` — `dependsOnHash` exported for the judging-inputs hash (N1: store usage dropped, module kept).
- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js` — `loadCustomCompositions`/`loadTemplateCompositions`/`loadCompositions` moved in (requires `../walk-files.js`).
- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-checks.js` — uses the resolver's loaders; local copies removed.
- `.claude/skills/test-verify/scripts/run-site-capture.ts` — resolves `composition_maps_path` input, passes it through; stdout `CAPTURED <path> <n> fresh=N carried=N light=N`.
- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` — Step 1 manifest description updated to schema 1.1.0 / tiles / render key; Step 2 sentence "the looked-at routes".
- `.claude/skills/test-verify/test/site-capture-by-unit.test.ts` — two wrong-expectation corrections (below).
- `.claude/skills/test-verify/test/site-capture-reuse.test.ts` — one wrong-expectation correction (below).

## Commits

- `962a9455ab` test(review-capture-by-unit): criterion tests + fixtures (plan stage, from prior pass `79e017e763` pre-rebase).
- `5022f1c8d8` feat(review-capture-by-unit): implementation. Carries three `Test-Change:` trailers.

## Test-Change exceptions used (corrections to committed planned tests)

1. `site-capture-by-unit.test.ts` criterion-1 oracle: minimal-cover assertion must count members whose recorded `selection` contains `family-coverage`, not all selected members — a member added by `action-bounds` is legitimately selected beyond the cover (source: standing-design rule ordering; real Buffalo data: `/industries` schools/government pages carry `bounds.left: -5`).
2. `site-capture-by-unit.test.ts` unselected-route file check: `file.startsWith("ants-")` matched `ants-niagara-falls-ny-*` captures; must match `${slug}-${width}` exactly (source: real output, 3 files received where 1 expected).
3. `site-capture-reuse.test.ts` wiring grep asserted CLI `pageMapPath` — plan N3 resolved the page map at `projectPath` inside `captureFinishedSite`; assertion flipped to `not.toContain`.

One product bug found by the criterion runs: `EXPR_FIRST_SCREEN`'s `.mjs` copy carried single-backslash regex escapes (`\s`, `\d`, `\u00a3`) that the template literal strips, so `CUR`/`norm` were dead and price candidates came back empty; corrected to `\\` escapes.

## Commands run

- `check crit-5-loop-red: 1` — planned deliberate break (`SITE_REVIEW_ANIM_HOLD_MS=0` disables the hold); criterion 5 red on unequal tile hashes. Reverted.
- `check crit-5-loop-green: 0` — green at 500.
- `check impl-by-unit-2: 0` — `site-capture-by-unit.test.ts` 7 pass (criteria 1–7).
- `check impl-existing-1: 1` — 22 pass / 1 fail (annotation broke the wiring regex; fixed by dropping the annotation).
- `check impl-storefront: 0` — `storefront-evidence.test.ts` 9 pass.
- `check impl-neighbors: 0` — `text-contrast-reuse` + `file-format-capture` + `site-capture` 23 pass.
- `check impl-hooks-1: 0` — `finished-site-review.test.ts` 26 pass.
- `bun run hooks:typecheck` — clean; `bun run hooks:verify` — exit 0, 0 fails.
- `akrogon verify` — `verify cheap: 0`, `verify leaf 5022f1c8d8…: green` (fresh checkout of committed head).

Logs: `implementation/check-*.log` / `capture-impl-*-{out,err}.log` beside this file.

## Proof results (criteria → evidence)

1. Script picks looked-at per unit rules — criterion 1+4 tests (Buffalo oracle + file census), `impl-by-unit-2` green.
2. Members of each (file, template) — criterion 2 two-template fixture, green.
3. Prior looked-at wins unchanged-light tie — criterion 3, green.
4. Only looked-at fully capture — criterion 1+4 census + criteria 2, green.
5. Looping animation held at stated time — criterion 5, deliberate-break red shown then green.
6. Carry by render key — criterion 6 + reuse boundary tests, green.
7. No route-verdicts store — criterion 7 greps + runtime assertion, green.

## check.fix pass (2026-11-22)

Review-B handed three items; all repaired, none deferred.

- **F3 remaining** — `finished-site-review.md`: the Step 3 "reuses only routes this review passed" line replaced with carry-any-result wording; `unproven` now names the unlooked-sibling limit (design:67); `coverage_basis` distinguishes the 360 light census from the looked-at full captures. Commit in this pass's diff.
- **F6** — plan.md N14 records the proof-command correction (route-verdicts path); this report's outcome corrections are above; corrected-path green runs: `check fix-f6-retained: 0`, `check fix-f7: 0`.
- **F7** — `site-capture-reuse.test.ts`: the tautological self-compare replaced by a real measured-evidence change through the `light` seam (edited route's `structure_signature` differs → fresh, siblings carry); the no-prior-review-entry condition restored as its own segment (manifest keeps the key, review lacks the row → `reused:false`); the 1.0.0-shape segment re-bound correctly (its review was miswritten to run-1, so it formerly exercised only the unbound path). `check fix-f7: 0` (8 pass).

## check.fix pass 2 (2026-11-22, post-`failed` recovery)

B's second check.repair pass returned the leaf `failed` on an uncovered main-caused parallel-suite race (renderer fixture copied while another suite deletes it). This pass refreshed: `154753429c`→`9c9a9f63d7`→`79ddb36cf2` (main's only change: composition-spine wireframe fixtures, no overlap with leaf paths). Replayed head `4203688763` (was `be439a840`). No leaf edits; no proof inputs changed, so targeted reruns are not rerun — `akrogon verify` on the committed head: `verify leaf 4203688763…: green`.

## check.fix pass 3 (2026-11-22, F8 recovery)

B held F8 (M6 renderer-fixture race) `failed` pending a main fix. Main landed `2b53b7fb3c` (stub renderer out of the checkout) + `01569d27e7` (verify-core lanes 19→13). Rebased `79ddb36cf2`→`01569d27e7`, head `ef4ad5d875` (was `4203688763`); zero file overlap with the leaf diff. No leaf edits.

Verify history on this head: attempt 1 red (`test:backlink-disavow-build` exit 137 under parallel load — retried green standalone: `check fix-backlink-retry: 0`, 23 pass); attempt 2 red (`test:satellite-fixture-network` SIGKILL under load — retried green: `check fix-satellite-retry: 0`); attempt 3 `verify cheap: 0`, `verify leaf ef4ad5d875…: green`. Both reds are load/OOM flakes on suites untouched by the leaf.

## check.fix pass 4 (2026-11-23, M7 recovery — operator resumed)

M7 (`blepsis browser_already_running` in variant review) was filed upstream as Tamdoma/blepsis#4 and closed 2026-11-23; local blepsis checkout already at fix tip `75f1c16`. B's reproducer rerun: `check fix-variant-selftest: 0` (22 cases). Refreshed `01569d27e7`→`4c939bad32`, head `e5738e11c3` (was `ef4ad5d875`). Main touched `composition-page-map-resolver.js` (TypeScript-parser `pageImports`) — inside the leaf's `CAPTURE_DEPENDS_ON` and selection path — so the criterion suites reran on the new head: `check fix-criteria-on-new-base: 0` (32 pass). `akrogon verify`: `verify cheap: 0`, `verify leaf e5738e11c3…: green`.

## Known limitations

- B's Nit N1 (per-file greedy cover vs per-unit) stands as filed; no action in this pass.
- M6 resolved by main (`2b53b7fb3c`); M7 resolved upstream (blepsis#4, verified by `fix-variant-selftest`); M8's satellite timeouts were environment load — current head's verify is green.
