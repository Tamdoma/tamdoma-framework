# Plan: menu-photo-release

## Decisions

- D1 — `packageMenuHtml(nav, menuLabel)` renders `esc(menuLabel)` inside `.menu-label` (design C-F1). Both internal callers pass `loaded.chrome?.menu_label ?? "Menu"` — the build call at `site-package-render.ts:574` and the `checkPackagePagesRender` call at `:806`. `test/package-menu.test.ts` passes `"Menu"`.
- D2 — The three `.menu-icon` rules leave `packageStylesheetLines` (`templates/styles.ts:126-128`): the width rule, the `\2630` glyph and the `\00D7` open glyph. The empty `.menu-icon` span stays in the emitted summary as the package hook.
- D3 — The photo-section default is one `:where(section[data-section][style])` rule in `packageStylesheetLines`, inside the "component rules" block before the verbatim package stylesheet: `background-size: cover; background-position: center; padding: clamp(1.5rem, 4vw, 3rem);`. No `!important`, no height: the card keeps natural content height and wrapped content stays inside it. `render-page.ts:266` `bodyWithPhotos` is the only emitter pairing `data-section` with an inline `style`, so the selector scopes to renderer photo sections only, and `:where()`'s zero specificity lets any package rule win by source order (verified in browser: `:where()` variant → padding `0px` under `section { padding: 0 }`, plain `section[data-section][style]` variant → `24px`; check `override-where-demo`).
- D4 — One patch freeze: `RENDERER_VERSION` `"1.13.0"` → `"1.13.1"` in `scripts/render-sites.ts:81`, then `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` produces `renderers/1.13.1/` plus `test/fixtures/renderer-expectations/1.13.1.json`. `render.js` is never hand-edited; the freeze re-records only the new version's expectations (`--record` runs only when `<v>.json` is absent).
- D5 — `test/renderer-pair-release.test.ts` #494 fix: `cwd: SKILL_DIR` on the `hash-object` spawn (line ~435) and the `runBundle` spawn (line ~263); `ls-files` already carries `cwd: SKILL_DIR`. No other spawn in that file shares the bug.
- D6 — Version resolution needs no code beyond D4: `resolveRendererVersion` (`render-sites.ts:184`) already returns upgrade pin → build-record pin → `RENDERER_VERSION`; `design-prep.ts` upgrade intents resolve to `RENDERER_VERSION` automatically. Earlier expectation fixtures do not re-record (the 1.12.0/1.12.1 fixture diff in the 1.13.0 freeze was fixture-input drift re-recorded under the same contact-pair mechanism, not a version-bump effect; this leaf's source changes land only in 1.13.1).
- D7 — Docs: `dev-render-satellite/SKILL.md:141` "New sites use 1.13.0." → `1.13.1` (design C-F7); `design-satellite-homepage/subroutines/units/site-design.md` gains one "Renderer-owned hooks" note naming `.site-menu`, `summary`, `.menu-icon`, `.menu-label` and the `section[data-section][style]` photo wrapper with its zero-specificity default.

## Read-first list

- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` — `packageMenuHtml` (:153), both call sites (:574, :806), `packageNav` (:410), `checkPackagePagesRender` (:754).
- `.claude/skills/dev-render-satellite/templates/styles.ts` — `packageStylesheetLines` (:95), `.menu-icon` rules (:126-128), package stylesheet splice (:130-132).
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `RENDERER_VERSION` (:81), `resolveRendererVersion` (:184), `versionDirFor` (:243).
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` — `bodyWithPhotos` (:217), the `data-section`+`style` emitter (:266).
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` — freeze and `--record` seam.
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — `loadSiteInputs` (:192), `loadPhotos` (:482), `copyPhotosToAssets` (:596).
- `.claude/skills/_shared/libraries/chrome-copy.ts` — `ChromeJson.menu_label` (:18), `parseChromeJson` bounds (:120, `MAX_LABEL_LENGTH` = 22).
- `.claude/skills/_shared/libraries/build-record.ts` — `writeBuildRecord`, `currentBuildInputHashes`, `parseBuildRecord`.
- `.claude/skills/dev-render-satellite/test/` — `menu-photo-release.test.ts`, `package-freeze.test.ts`, `package-menu.test.ts`, `renderer-pair-release.test.ts`, `record-expectations.ts` (`verifySourceDrift` :867), `fixture-ctx.ts`, `photo-fixtures.ts`.
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — `seedChain`, `chainRoot`; `fixture-network/homepage-chain/site-packages/site-1/` — the committed package used by every leg.
- `.claude/skills/_shared/libraries/browser-owner/index.mjs`, `static-http.mjs` — `launchTestBrowser`, `serveStatic`.
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`, `.claude/skills/dev-render-satellite/SKILL.md` — the two doc surfaces.

## Needed interfaces (existing only)

- `packageMenuHtml(nav: NavEntry[], menuLabel: string)` — `site-package-render.ts` (signature change).
- `tokensToStylesheet(tokens, faces?, packageStylesheet?)` — `templates/styles.ts`.
- `resolveRendererVersion({siteRoot, siteId, upgrade?})` — `render-sites.ts`.
- `renderers/<v>/render.js <request-path>` — frozen bundle entry (`{site_root, site_id, site_url, seed}`; `{code, message}` on stderr, exit 1 on halt).
- `freeze-renderer.ts` — `bun <script>`, no args.
- `seedChain`, `chainRoot`, `activateRunRoot`, `copyTree`, `linkOrSandboxClaude`, `makeRunRoot`, `readJson`, `writeJson`, `sha256` — fixture/test helpers.
- `launchTestBrowser(chromium)`, `serveStatic(root, null)` — browser and loopback server.
- `writeBuildRecord`, `currentBuildInputHashes`, `BUILD_RECORD_SCHEMA_VERSION` — `build-record.ts` (test only).
- `sharp` (dependency) — real decodable JPEG for the photo leg (test only).
- `loadPhotos` validates `photos.json` against `schemas/photos.schema.json` shipped in the bundle; the schema path is cwd-relative, which is why `cwd: SKILL_DIR` is required inside the spawned bundle and why the tests pass it explicitly.

## Checklist / waves

Serial-solo: every wave ends up one unit — the signature change, stylesheet change and freeze are one ordered sequence inside one commit; the run is A alone, no workers.

### Wave 1 — U1 (one unit; steps ordered)

1. `site-package-render.ts`: `packageMenuHtml(nav, menuLabel)` renders `esc(menuLabel)`; both callers pass `loaded.chrome?.menu_label ?? "Menu"` (D1).
2. `templates/styles.ts`: delete the three `.menu-icon` rules; add the `:where(section[data-section][style])` default before the package stylesheet (D2, D3).
3. `render-sites.ts`: `RENDERER_VERSION = "1.13.1"`.
4. `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` → `renderers/1.13.1/` + `test/fixtures/renderer-expectations/1.13.1.json` (D4).
5. `SKILL.md` version line; `site-design.md` hooks note (D7).
6. Run the proof table below; `akrogon verify` runs `test:render-satellite` + `test:renderer-expectations` at merge.

Owned paths: `scripts/site-package-render.ts`, `templates/styles.ts`, `scripts/render-sites.ts`, `renderers/1.13.1/**`, `test/fixtures/renderer-expectations/1.13.1.json`, `SKILL.md`, `subroutines/units/site-design.md`. Test commit already landed: `test/menu-photo-release.test.ts`, `test/package-freeze.test.ts`, `test/package-menu.test.ts`, `test/renderer-pair-release.test.ts`.

Docs affected: `dev-render-satellite/SKILL.md` (one version line) and `design-satellite-homepage/subroutines/units/site-design.md` (one hooks note). No other agent or human doc names the menu glyph or photo wrapper.

## Done-criteria proofs

| # | Criterion | Test / command | Observation | Size | Rerun trigger |
|---|-----------|----------------|-------------|------|---------------|
| 1 | menu_label prints escaped, no glyph open/closed, "Menu" without chrome.json, same open/Escape/focus-out | `bun test ./.claude/skills/dev-render-satellite/test/menu-photo-release.test.ts ./.claude/skills/dev-render-satellite/test/package-menu.test.ts` | Browser over the frozen-1.13.1 dist: `.menu-label` text `Browse & book`, emitted `Browse &amp; book`, `::before` content `none` closed and open, `<details>` open/`Escape`-refocus/focus-out intact; chromeless page emits `Menu` | minutes | any change to `packageMenuHtml`, `packageStylesheetLines`, the menu script or chrome parsing |
| 2 | photo painted around card at 390px and 1440px; single-class/element package rule replaces the default | `bun test -t "criterion 2" ./.claude/skills/dev-render-satellite/test/menu-photo-release.test.ts` | `section[data-section="services-summary"]` shows `/assets/` background, `cover`, opaque card, >12px exposed edge on all four sides at both widths; `section { padding: 0 }` in the package stylesheet yields computed `0px` | minutes | any change to `packageStylesheetLines`, `bodyWithPhotos` markup or `.bg-surface-card` |
| 3 | recordless site resolves + renders 1.13.1; 1.12.1 pin kept unless named; earlier frozen dirs byte-identical | `bun test ./.claude/skills/dev-render-satellite/test/menu-photo-release.test.ts ./.claude/skills/dev-render-satellite/test/package-freeze.test.ts` plus `test:renderer-expectations` | `resolveRendererVersion` → `1.13.1` recordless, `1.12.1` under record pin and under an upgrade naming another site, `1.13.1` when named; `render.js` exits 0 reporting `renderer_version: "1.13.1"`; `ls-files`/`hash-object` match for every `renderers/<v>` ≠ 1.13.1; `verifySourceDrift` reproduces `1.13.1.json` from source | minutes | version bump, freeze output, resolver or build-record change |
| 4 | release check green in the same `bun test` invocation after cwd-deleting files; red on base | `cd .claude/skills/dev-render-satellite/test && bun test site-package-render.test.ts package-freeze.test.ts renderer-pair-release.test.ts render-pinned-runtime.test.ts` | 0 fail on the branch; the byte-identity case reports `[]` changed and the `runBundle` legs exit 0 | minutes | any spawn in `renderer-pair-release.test.ts`, any chdir-into-deleted-root test file |

### Condition checks beside each criterion

- C1 — Condition: "shows that text (escaped)". Decision D1 could break it by interpolating `menuLabel` raw. Case: `Browse & book` must appear in emitted HTML only as `Browse &amp; book` (the `toContain` assertion). Red shown: on the 1.13.0 bundle the label never reaches the span at all (check `menu-photo-tests-1130-behavioral`).
- C1 — Condition: "no glyph open or closed". Decision D2 could break it by keeping the `::before` rules. Case: `::before` content asserted `none` after `summary.click()` opens the menu and while closed. Red shown: the same assertions fail on 1.13.0 (check `menu-photo-tests-1130-behavioral` — first label assertion red; glyph rules remain in the emitted CSS there).
- C1 — Condition: "a site with no chrome.json shows Menu". Decision D1 could break it by requiring chrome or passing `undefined`. Case: chromeless build renders `>Menu<` in `.menu-label`. Cannot break: `loadSiteInputs` leaves `chrome` undefined, `packageNav` builds the derived nav, and `?? "Menu"` covers it; the case still runs so a regression in the fallback expression fails red.
- C1 — Condition: "Opening, Escape and focus-out behave as before". The script is byte-unchanged; the case re-runs the open/Escape-refocus/focus-out sequence inside the frozen page so a markup change that stranded the script (e.g. an element inserted before `<details>`) fails.
- C2 — Condition: "visibly painted around the card". Decision D3 could break it with padding 0, `!important`, a fixed height, or a selector wider than `data-section[style]`. Case: all four edges measured > 12px at both widths plus `background-size: cover` and opaque card. Red shown: 1.13.0 emits no rule — `background-size` computed `auto` and the edge assertions never pass (check `menu-photo-tests-1130-behavioral`).
- C2 — Condition: "a package rule written with a single class or element selector for the wrapper replaces the default geometry". Decision D3 could break it with any nonzero-specificity selector. Case: `section { padding: 0 }` appended to `site.css` must compute `0px`. Planning demonstration (not the criterion's own red): the same generated stylesheet carrying `section[data-section][style]` instead of `:where(...)` computes `24px` (check `override-where-demo`); on the base bundle the case is vacuous-green because no default exists — its red is the missing-bundle run.
- C3 — Condition: "recordless resolves 1.13.1 and renders through `renderers/1.13.1/render.js`". Case: resolver + bundle render reporting `renderer_version`. Red shown: `Module not found ".../renderers/1.13.1/render.js"` (check `menu-photo-tests-missing-bundle`).
- C3 — Condition: "build-record pin keeps 1.12.1 unless named in an explicit upgrade". Case: resolver matrix pinned/unnamed/named. Cannot produce rendered-behavioral red at planning (the mechanism is a pure resolver read) — the case asserts the resolver directly where its state lives.
- C3 — Condition: "every earlier frozen renderer directory is byte-identical". Covered by the byte-identity case inside the criterion-4 invocation.
- C4 — Condition: "runs in the same invocation after cwd-deleting files". Case is the fixed-order 4-file invocation itself. Red shown on base with the test edits stashed: byte-identity reports 707 changed files — every `ls-files` blob — exactly the reported bug (check `criterion4-repro-base`, exit 1); green re-run after the fix records 0 fail (same check name, later log).

## Plan-time red evidence

- `menu-photo-tests-missing-bundle` — 0 pass / 4 fail: `render.js 1.13.1 exit: error: Module not found ".../renderers/1.13.1/render.js"`. Log: `implementation/check-menu-photo-tests-missing-bundle-1793267841614-4161595.log`.
- `menu-photo-tests-1130-behavioral` — 2 pass / 2 fail on the 1.13.0 bundle: label still `Menu` (`toContain '<span class="menu-label">Browse &amp; book</span>'` red), `background-size` `auto` vs `cover`; chromeless and override legs vacuous-green as designed. Log: `implementation/check-menu-photo-tests-1130-behavioral-1793267848797-4161883.log`.
- `criterion4-repro-base` — 20 pass / 1 fail on the base test files: byte-identity reports `+ 707` changed files across every earlier `renderers/<v>`; after the `cwd: SKILL_DIR` fix the same invocation is 22 pass / 0 fail. Logs: `implementation/check-criterion4-repro-base-1793267866797-4163694.log` (red), `implementation/check-criterion4-repro-base-1793267854963-4162144.log` (green).
- `override-where-demo` — browser measurement over the real `tokensToStylesheet` output: `:where()` default → `0px` under `section { padding: 0 }`; plain `section[data-section][style]` → `24px`. Log: `implementation/check-override-where-demo-1793267900548-4174995.log`.
- `menu-photo-test-edits-green` — 5 pass / 0 fail for `package-menu.test.ts` (new signature arg is ignored on the base) and `package-freeze.test.ts` (resolver matrix green on the base). Log: `implementation/check-menu-photo-test-edits-green-1793267908349-4184999.log`.

## Notes for review

- Locked design ↔ brief: no conflict; the design already chose patch 1.13.1 and both renderer fixes in one freeze.
- `test/menu-photo-release.test.ts` `buildSite` asserts `proc.status` 0 and `renderer_version` before serving; a red test fails at the bundle, never at the browser.
- Every spawned `bun render.js` in the new file carries `cwd: SKILL_DIR` and `afterAll` `chdir`s back to `REPO` before deleting run roots — the same discipline `photo-gate.test.ts` uses — so the new file cannot become the next #494 victim or cause.
- `dedupe-chrome.ts` short-label exemption (#475) is excluded by the design; the `menu_label` bound stays `MAX_LABEL_LENGTH` = 22 via `parseChromeJson`.
- Alt text and frozen-version retention stay recorded-only (design exclusions).
- Not proven here: menu-label variety across sites, audit-time fingerprint changes (both explicitly excluded).
