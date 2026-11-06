# Plan: home-display-render

Leaf 1 of renderer-home-bindings (brief + locked design). Renderer 1.16.0 learns the home-display sidecar: home `<title>`/og:title/`{{page.title}}` come from `headline`, `{{{display.lines}}}` is a new optional home binding, the photo-section card gains a zero-specificity default, the version is frozen once after source proofs, and expectations are recorded with the sidecar supplied through `seed-pins`.

## Read first

1. `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — `loadSiteInputs`, `collectSources`, `PageSource`, `SiteInputs`, `hasSitePackage` gate point.
2. `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` — `expandPackageBindings` (binding regexes), `renderPackagePage` (kind + 404 fallback chain), `packageHead` (title/og:title), `checkPackagePagesRender` (save-check pass).
3. `.claude/skills/write-satellite-content/scripts/home-display.ts` — `parseHomeDisplay` boundary; must move to a pure module before the bundle may import it (see D8).
4. `.claude/skills/_shared/libraries/site-design.ts` — `PAGE_KIND_BINDINGS`, `bindingSetsText`, `SITE_PACKAGE_RULES` generation.
5. `.claude/skills/dev-render-satellite/templates/styles.ts` — `packageStylesheetLines` renderer defaults and the existing `:where(...)` section rule.
6. `.claude/skills/dev-render-satellite/test/record-expectations.ts` — `seedPackageSites` + `seed-pins` overlay mechanics.
7. `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` + `scripts/render-sites.ts` (`RENDERER_VERSION`).
8. `.claude/workspaces/seo/satellite-network/test/chain-evidence.ts` + `run-fixture-network.ts` (`assertChainEvidence`, `execChain*` step order, `synthesizeChainInputs`) and `fixture-network/homepage-chain/audit-evidence/manifest.json`.
9. Staging patterns: `test/site-dist-frontmatter.test.ts`, `test/package-nav-groups.test.ts` (`stageSite`, `stagePersonaFor`, `frozenRender`), `_shared/scripts/check-site-design*.test.ts`.
10. `learnings/LESSONS.md` — none apply; the 2026-09-29 `new-kind-frozen-mirror-sync` lesson's bundle-mirror sync does not apply (no module/schema mirrors change; pooled lanes untouched).

## Interfaces needed (already exist)

- `parseHomeDisplay(value, siteId)` → `HomeDisplay`; `HomeDisplayHalt` (`code HOME_DISPLAY_INVALID`, `siteId`, `field`, `detail`).
- `hasSitePackage(siteRoot)`, `esc`, `escAttr`, `distRoutePath`, `fixture-ctx` (`seedChain`, `chainRoot`, `copyTree`, `activateRunRoot`, `linkOrSandboxClaude`, `readJson`, `writeJson`), `stagePersonasFor` from `_shared/libraries/frozen-bundle-inputs`.
- Recorded sidecar bytes: `homepage-chain/recordings/s1-display-copy/<site>/04-content/home-display.json` (site-1: headline "Tucson plumbing, planned past the next fix" + 3 lines; site-2: headline + 3 lines).

## Decisions

- **D1 — Version 1.16.0.** New optional binding + new title source is a feature bump, matching repo convention (bindings/nav/site-nav-routes shipped as `feat` minor freezes). Rejected 1.15.1 (patch under-signals an expanded binding contract). Answers design's open question (version number).
- **D2 — Non-empty headline lives in `parseHomeDisplay`** (the existing gate owning the field contract, answering design's open question (B)). `parseDisplayField` gains a `headline`-specific non-empty check: `headline.text` must be non-empty after trim; violation throws `HOME_DISPLAY_INVALID` naming `headline`. Lines stay possibly-empty strings (0-3, text may be empty but field must exist). One gate, every consumer (`check-home-display`, `verify-network`, leaf-2's trigger read, renderer) shares it.
- **D3 — Sidecar load lives in `loadSiteInputs`, gated `hasSitePackage(siteRoot)` && sitemap page `url_path === '/'`.** `SiteInputs` gains `homeDisplay: HomeDisplay | null`. Missing file → `SiteRenderHalt(INPUT_MISSING)` naming `04-content/home-display.json`; `HomeDisplayHalt` propagates unchanged (`HOME_DISPLAY_INVALID`). Pooled/non-package roots never read it, so `page-measure.test.ts` (bare chain seed, no package) and every pooled path keep loading. `collectSources` sets `title = homeDisplay.headline.text` for the `url_path === '/'` source only.
- **D4 — `{{{display.lines}}}` binding.** `PAGE_KIND_BINDINGS.home` becomes its own `HOME_BINDINGS` set `{ html: ['body','logo','display.lines'], text: ['page.title','site.name'] }` (separate object so `bindingSetsText` prints a distinct home row; rule text regenerates automatically). `expandPackageBindings` `HTML_BINDING_RE` gains `display\.lines` → `ctx.displayLines`; rendered as `lines.map(l => '<p class="display-line">' + esc(l.text) + '</p>').join('')`, empty string when `source.pageKind !== 'home'` (404 fallback renders empty — B F7). Escape via `esc` per criterion 2.
- **D5 — Photo-section card default in `packageStylesheetLines`:** `:where(section[data-section][style] > .bg-surface-card) { padding: clamp(1rem, 3vw, 2rem); }` plus `:where(section[data-section][style] > .bg-surface-card > :first-child) { margin-top: 0; }` and `:last-child { margin-bottom: 0; }`, emitted before the package stylesheet (package CSS wins by order + specificity).
- **D6 — Save-check degradation:** `checkPackagePagesRender` wraps `loadSiteInputs` in the `SiteRenderHalt` branch so a sidecar refusal prints `<halt.code>: <message>` (INPUT_MISSING / HOME_DISPLAY_INVALID naming the file) instead of an uncaught throw crashing the rule-lines CLI. Same shape as the existing chrome/logo try/catch.
- **D7 — Freeze + expectations:** `RENDERER_VERSION = "1.16.0"`; after criteria 1–4 pass on source, run `freeze-renderer.ts` (bundles `render-bundle-entry.ts`, writes closure/runtimes, then `record-expectations.ts --record 1.16.0`). `seed-pins/site-1/04-content/home-display.json` and `seed-pins/site-2/04-content/home-display.json` are byte copies of `recordings/s1-display-copy/<site>/04-content/home-display.json`. Homepage-chain `seed/` stays sidecar-free (R1).
- **D8 — Pure parse module.** `parseHomeDisplay`/`HomeDisplayHalt`/`HomeDisplay`/`HomeDisplayField`/`HomeDisplayFieldError`/`parseClaimBinding`/`parseDisplayField`/`isRecord`/`CLAIM_BINDING_REF_KINDS` move to `write-satellite-content/scripts/home-display-contract.ts` (zero imports); `home-display.ts` imports/re-exports them; `site-dist.ts` imports the contract module only. Reason: `home-display.ts` transitively imports `assemble-page.ts`, which reads schema JSON at module load via `import.meta` — bundling that breaks the frozen bundle's `assets/` cwd convention. `home-display.test.ts` + `home-display.ts` imports re-pointed.
- **D9 — Audit-evidence manifest rebind in place (no paid re-capture).** `manifest.json` is rewritten mechanically: `versions.renderer` → `1.16.0`, each state's `inputs` refreshed via `synthesizeChainInputs({site-1:'site-1', site-2:'site-2'})` (v1 states) and `synthesizeChainInputs({site-1:'site-1', site-2:'site-2-repair'})` (site-2-repair), `evidence_key` recomputed via `evidenceKeyForSite`, `captured_at`/versions.lighthouse/chromium preserved. Mechanism: `evidenceKeyForSite` = `sha256(JSON.stringify(inputs, Object.keys(inputs).sort()))`; only `versions.renderer_version` and `chain.renderer_upgrade` (rewritten to 1.16.0 by chainRunBuild) actually move. `home-display.json` is not an evidence input (not hashed by `currentBuildInputHashes`/`chainEvidenceInputs`). Recorded audits compare audit outputs on dist bytes, not render inputs — unchanged evidence stays valid. No paid model runs; design's "no paid re-capture" holds.
- **D10 — Sidecar fixture writes are test-side, never in `seed/`, `site-packages/`, or `seedChain`.** Every existing test that stages a package site must write `04-content/home-display.json` into its staged root (canned `{schema_version:1, headline:{text:'<label>',claims:[]}, lines:[]}`; the helper `writeHomeDisplay(siteRoot, text)` added to `test/fixture-ctx.ts`).

## Checklist — file → criterion → wave

### U1 (wave 1) — renderer + contracts

- `.claude/skills/write-satellite-content/scripts/home-display-contract.ts` — NEW; parse moved verbatim + non-empty headline (C2-part, C3, D2/D8).
- `.claude/skills/write-satellite-content/scripts/home-display.ts` — re-export contract symbols; drop moved code (C3).
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — `SiteInputs.homeDisplay`, gated sidecar load, `collectSources` title substitution (C1, C3).
- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` — `displayLines` ctx, `HTML_BINDING_RE`, home-only emission, `checkPackagePagesRender` load guard (C1, C2, C3).
- `.claude/skills/dev-render-satellite/templates/styles.ts` — D5 card rules (C4).
- `.claude/skills/_shared/libraries/site-design.ts` — `HOME_BINDINGS` on `PAGE_KIND_BINDINGS.home` (C2; regenerates `SITE_PACKAGE_RULES`).
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` — fenced `SITE_PACKAGE_RULES` block regenerated verbatim, nothing else (leaf owns the block per correction B F10).
- `.claude/skills/design-satellite-homepage/subroutines/repairs/site-design-repair.md` — same regeneration (same).
- `.claude/skills/write-satellite-content/test/home-display.test.ts` — re-point imports to the contract module + empty-headline case (Test-Change trailer).

### U2 (wave 2) — test fixture sidecar seeding (needs U1 landed)

- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` — add `writeHomeDisplay(siteRoot, text?)` writing a canned valid sidecar.
- `.claude/skills/dev-render-satellite/test/site-package-render.test.ts` — `seedPackageRun` writes sidecars for site-1/site-2.
- `.claude/skills/dev-render-satellite/test/package-freeze.test.ts` — sidecar writes in the 3 `RENDERER_VERSION`-render tests.
- `.claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts` — sidecar in `renderSite1`.
- `.claude/skills/dev-render-satellite/test/package-nav-groups.test.ts` — sidecar where `frozenRender(RENDERER_VERSION|1.14.0)`; also stageSite when version >= 1.12.
- `.claude/skills/dev-render-satellite/test/package-output-signatures.test.ts` — sidecar in `stageSite`.
- `.claude/skills/dev-render-satellite/test/site-dist-frontmatter.test.ts` — sidecar in `makeSite`.
- `.claude/skills/dev-render-satellite/test/site-dist-client-link.test.ts` — sidecar in `makeSiteRoot`.
- `.claude/skills/dev-render-satellite/test/site-dist-photos.test.ts` — sidecar in `makeSite`.
- `.claude/skills/dev-render-satellite/test/jsonld-slot-fill.test.ts` — sidecars in `seedChainSites`, `writeMinimalPackage` sites (site-3/4), criterion-3 stage.
- `.claude/skills/dev-render-satellite/test/local-qa-answer-attribution.test.ts` — sidecar in staged `RENDERER_VERSION` clones.
- `.claude/skills/dev-render-satellite/test/photo-gate.test.ts` — sidecar where `writeProbePackage` stages a package (F4 already writes one; criterion-4 leg needs it).
- `.claude/skills/_shared/scripts/check-site-design.test.ts`, `check-site-design-content.test.ts`, `check-site-design-reachability.test.ts` — sidecar in each `stageSite`.
- `.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts` — sidecar in the staged site root.
- `.claude/skills/_shared/libraries/page-measure.test.ts` — NOT touched: seed has no package → `loadSiteInputs` skips the sidecar (D3 gate).

### U3 (wave 3) — freeze + recordings (needs U1+U2 landed)

- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `RENDERER_VERSION = "1.16.0"` (C5).
- `.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/seed-pins/site-1/04-content/home-display.json` + `site-2/04-content/home-display.json` — copies of the recorded s1-display-copy sidecars (C5).
- `.claude/skills/dev-render-satellite/renderers/1.16.0/*` — produced by `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` (C5).
- `.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.16.0.json` — produced by freeze's record pass (C5).
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/manifest.json` — mechanical rebind per D9 (C5).
- `.claude/skills/dev-render-satellite/test/home-display-render.test.ts` — NEW (committed at plan, below).

Serial-solo: U2 needs U1's halted-by-default behavior to seed correctly; U3 needs both landed to freeze. Waves 1-3, one unit each.

## Criterion → proof

### C1 — home source takes sidecar headline; non-home/nav/breadcrumbs unchanged; old bundle unchanged

Observation: real dist `index.html` from `renderSiteDist` on staged chain site-1 (committed package + recorded sidecar bytes): `<title>Tucson plumbing, planned past the next fix | Local Column Column Alder Works</title>`, `og:title` carries the headline, `querySelectorAll('h1')` length 1 with text === headline; a non-home page keeps frontmatter title; `nav.site-nav`/breadcrumb strings keep `Home` nav label. Same staged site through `renderers/1.15.0/render.js` shows `<title>Home | Local Column Column Alder Works</title>` (old bundle unchanged).
Test: `home-display-render.test.ts` `home title/og:title/h1` + `same site on frozen 1.15.0 renders as before`.
Command: `akrogon run-check --name home-display-render -- bun test ./.claude/skills/dev-render-satellite/test/home-display-render.test.ts`
Size: seconds. Rerun trigger: change to `collectSources`/`packageHead`/`expandPackageBindings`; replays the frozen bundle `render.js` + request JSON directly (no model inputs — the test is the recording of inputs).
Condition cases (decision → condition, case run where the kept state lives):
- D3 "home source only": `other pages keep their own title` (asserts a non-home dist title) — decision-breakable; temp-edit red: `collectSources` title substitution applied to every source (see red output below).
- "exactly one h1": same test's `h1` count — traced: `titleAsH1` path is single-emission by construction and `SITE_PACKAGE_H1` refuses packages with >1 h1 source; the render test still asserts the count.
- "nav/breadcrumbs unchanged": same test — traced: they read `chrome.nav_labels`/`titleByPath` (sitemap), which D3 never touches; assertions present anyway.
- "old bundle unchanged": the frozen-1.15.0 test — not decision-breakable (frozen bytes are immutable; the case locks the baseline).

### C2 — `{{{display.lines}}}` renders 0/1/3 lines, escapes, 404 fallback empty

Observation: dist `index.html` line paragraphs count and text across two sidecar edits on the same staged package (package bytes unchanged), escaped entity rendering, and `404.html` carrying no display-line markup nor unresolved `{{{`.
Test: `home lines render 0, 1, 3` + `404 fallback renders no home lines`.
Command: same as C1.
Size: seconds. Rerun trigger: `expandPackageBindings`, `renderPackagePage`, `PAGE_KIND_BINDINGS` changes.
Condition cases:
- D4 escape: line text `A&B <tag>` must appear as `A&amp;B &lt;tag&gt;` — decision-breakable (dropping `esc`); temp-edit red (see below).
- D4 "404 renders empty": `not_found` source gets `displayLines === ''` — traced break point is the `pageKind === 'home'` gate; the case asserts the absent markup; temp-edit red applies displayLines unconditionally (see below).
- "package bytes unchanged": two renders share one staged package dir while only the sidecar mutates — traced: the test never writes `05-design-system/site-design`; assertion on rendered difference.
- `PAGE_KIND_BINDINGS` membership: `check-site-design` save-check output on the lines-binding package prints no `SITE_PACKAGE_BINDING` — existing machinery (`validateSitePackage` reads the same `PAGE_KIND_BINDINGS`); a `runSaveCheck` leg in the test asserts it.

### C3 — missing sidecar halts INPUT_MISSING naming the file; invalid surfaces HOME_DISPLAY_INVALID

Observation: `renderSiteDist` throws `SiteRenderHalt` `INPUT_MISSING` whose message names `04-content/home-display.json`; a malformed `lines` entry surfaces `HOME_DISPLAY_INVALID` from `parseHomeDisplay` (`HomeDisplayHalt`), and the save check prints the same code instead of crashing.
Test: `missing sidecar halts INPUT_MISSING`, `invalid sidecar surfaces HOME_DISPLAY_INVALID`, `save check prints the halt code`, `empty headline is HOME_DISPLAY_INVALID` (D2).
Command: same as C1.
Size: seconds. Rerun trigger: `loadSiteInputs` gate, `checkPackagePagesRender` guard, `parseDisplayField` changes.
Condition cases:
- D3 "package home route only": non-package/pooled inputs skip the read — traced: `hasSitePackage` guard; covered indirectly (every pooled test keeps passing); a dedicated skip case is redundant with the pooled suite that never has sidecars.
- D6 "code preserved": save-check output contains `INPUT_MISSING:`/`HOME_DISPLAY_INVALID:` rule line, not a stack — decision-breakable (wrapping that remaps the code); the case asserts the code string.

### C4 — photo-section inner card gets default padding + edge margin resets; package rule wins; ordinary cards/sections unchanged

Observation: emitted `site.*.css` text from `renderSiteDist` on a photo-bearing staged site contains the `:where(...)` rules in order; a package stylesheet rule appended at a later line overrides the default (text order = cascade winner at equal specificity for non-`:where`); no non-`:where` `.bg-surface-card` rule exists (zero-specificity only).
Test: `photo card gets zero-specificity default padding and edge resets` + `package rule overrides the default`.
Command: same as C1.
Size: seconds. Rerun trigger: `packageStylesheetLines`/`tokensToStylesheet` changes.
Condition cases:
- D5 "package CSS still wins": package-appended `section[data-section][style] > .bg-surface-card` rule appears after the `:where` line — decision-breakable (emitting defaults after the package css); the case asserts ordering.
- D5 "no edge margins on first/last child": both reset rules present — same command.
- "ordinary cards and non-photo sections unchanged": no `bg-surface-card` selector emitted outside `:where(section[data-section][style])` — regex assert.

### C5 — version frozen once post-proof; expectations with seed-pin sidecar; older expectations reproduce

Observation: `renderers/1.16.0/` exists with `render.js`/`closure.json`/`runtimes.json`; `renderer-expectations/1.16.0.json` recorded; `bun .claude/skills/dev-render-satellite/test/record-expectations.ts` reproduces every shipped version including 1.16.0; `manifest.json` states' `evidence_key`s recompute under `synthesizeChainInputs` (chain-evidence.test.ts) and the recorded audit replay accepts (`assertChainEvidence` via `test:render-satellite` chain suite).
Commands:
- `akrogon run-check --name renderer-freeze -- bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` (implementation-time, after C1–C4 green on source).
- `akrogon run-check --name renderer-expectations -- bun .claude/skills/dev-render-satellite/test/record-expectations.ts` — the standing proof runner: default mode verifies every shipped version's recorded expectations + closure + imports, including older versions.
- Frozen-leg proof inside `home-display-render.test.ts` (`frozen new version renders the sidecar headline and lines`) — spawn `renderers/1.16.0/render.js`, assert headline title/h1/lines.
Size: minutes (full expectations sweep). Rerun trigger: `renderers/*` bytes, `freeze-renderer.ts`, `seed-pins`, `record-expectations.ts`, or `RENDERER_VERSION` changes; `site-package-render.ts`/`site-dist.ts`/`styles.ts` pipeline changes re-invalidating frozen output.
Condition cases:
- D7 "frozen once": freeze refuses an existing `render.js` (`RENDERER_VERSION_FROZEN` halt is existing machinery) — traced, not decision-breakable.
- D7 "seed-pins carry the sidecar": `test:renderer-expectations` fails on a package-mode site missing the sidecar because 1.16.0 halts INPUT_MISSING — the recorded expectations themselves guard it.
- D9 "every older expectation reproduces": `record-expectations.ts` default sweep — its per-version loop already exists.
- D9 "manifest stays honest": `chain-evidence.test.ts` `manifest evidence keys recompute from the committed seed and packages` + `versions.renderer` equality.

## Planned red at planning (recorded)

Baseline `bun test ./.claude/skills/dev-render-satellite/test/home-display-render.test.ts` on unmodified source: 4 pass / 11 fail. The three condition guards + the frozen-1.15.0 leg pass now (they lock the pre-change baseline); every criterion leg fails on the absent feature:

- C1 title/h1/og:title: title is `Home | Local Column Column Alder Works`, not the headline.
- C2 lines/save-check/404: `SITE_PACKAGE_RENDER` — `templates/home.html: {{{display.lines}}}` is an unknown binding (halt on every page render, exit 1 in save check).
- C3 all four: no halt — missing/invalid/empty sidecar renders cleanly, save check exits 0.
- C4 both: `:where(section[data-section][style] > .bg-surface-card)` absent from emitted CSS.
- C5: `renderers/1.15.0/render.js` (current RENDERER_VERSION) halts `SITE_PACKAGE_BINDING` on `{{{display.lines}}}`.

Temp-edit violation proofs (applied, run, reverted — each guard green at baseline, red under the violation):

- D3 home-only (leak): `collectSources` `title: [...byPath.values()][0]!.fm.title` → `non-home pages keep their frontmatter titles` fails: `Expected: "Helpful Resources | Local Column Column Alder Works" / Received: "Appliance Installation | Local Column Column Alder Works"`.
- D4 escape: `esc()` reduced to identity in `templates/context.ts` → `bound text escapes entities` fails: raw `R&D <Costs>` emitted in `<title>`, `og:title`, and h1.
- D4 404 isolation: `packageNotFoundSource.title` read from the home sitemap row → `the 404 fallback carries none of the home page body` fails: 404 `<title>`/h1 become `Local Column Column Alder Works` instead of `Page not found`.

Conditions with no breakable surface at planning state (recorded beside their cases): frozen-bundle immutability (`RENDERER_VERSION_FROZEN` is existing machinery), non-package sidecar skip (covered by the whole pooled suite never staging a sidecar), package-bytes-unchanged and single-h1 (single-emission by construction + `SITE_PACKAGE_H1`).

## Docs affected

- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` — fenced `SITE_PACKAGE_RULES` regenerated verbatim only.
- `.claude/skills/design-satellite-homepage/subroutines/repairs/site-design-repair.md` — same.
- No agent docs, SKILL.mds, or other prose change (unit hero text is leaf 2's).

## Risks

- `assemble-page.ts` module-load schema reads → D8 pure-module move; verify with `importCheck` in `record-expectations.ts` (bundle must import node builtins only — in-repo imports are bundled at freeze time; the real risk is module-load file reads, so a smoke render of the frozen 1.16.0 bundle is the true proof, covered by the frozen-leg test).
- Sidecar requirement widening past packages → D3 `hasSitePackage` gate keeps pooled paths and `page-measure` untouched.
- Save-check crash on sidecar-free built sites → D6 converts the halt to a violation line; leaf 2's rebind is the repair path.
- Evidence rebind mistakes → `chain-evidence.test.ts` recomputes keys from seed; `assertChainEvidence` diffs name any missed input field.

## Implementation notes

- 2026-11-04: check.repair F1 adds the newly consumed package sidecar to the shared build-input identity, as required to carry brief C2's sidecar-only copy edits through the design's named package-build consumers. Older renderer pins retain their prior freshness behavior.
- 2026-11-04: D7's seed-pins path corrected to the real overlay root `test/fixtures/renderer-expectations/seed-pins/` (not `test/seed-pins/`); both recorded sidecars landed there. Refines D7's wording, same decision.
- 2026-11-04: `local-qa-answer-attribution.test.ts` clones built/package sites outside the D10 list; its `withBuiltSites`/`withChainSites` also write the sidecar (import only had landed in U2).
- 2026-11-04: `check-site-design.test.ts` resolution-order test pins to a renderer with no frozen bundle; with 1.16.0 frozen the pin moved to 1.17.0. Test expectation retarget, not a product change.
- 2026-11-04: `design-instructions.test.ts` stages package sites for its published-binding save check; it now writes the sidecar like every other package stage (D10 list was non-exhaustive).
- 2026-11-04: branch refreshed onto `origin/main` `ae04800dd6` (writer-move-duties merged); no overlapping surfaces.

## Implementation notes (review corrections)

- 2026-11-04 proof-command correction (plan.synthesis): old command `bun test .claude/skills/dev-render-satellite/test/home-display-render.test.ts` selects no files — Bun requires the `./` prefix for hidden-directory paths (B review F3; two red runs `check-home-display-render-…-1094280`, `check-repair-B-planned-leaf-retry-…-1126580` exited 1 with zero tests executed). Corrected command `bun test ./.claude/skills/dev-render-satellite/test/home-display-render.test.ts` runs all 15 cases / 62 assertions green (`check-repair-B-leaf-diagnostic-…-1126582`, `check-post-rebase-leaf-…-636219`). Equivalence: same file, same cases, deliberate-break guards still red at baseline per the planned-red record.
- 2026-11-04 D9 corrected by B review F2: audit recordings are re-recorded through the real `bun run chain-evidence:capture`, never hand-rebound. The in-place rewrite was reverted; all three states captured live under renderer 1.16.0. Also F1 repair (B): `build_input_hashes.home_display` is now an evidence input, and `synthesizeChainInputs`/`synthCtx` stage the recorded `s1-display-copy` sidecar so keys bind the bytes the audited chain renders. The design's "no paid re-capture" constraint still holds: capture runs lighthouse/contrast/exiftool tooling locally, no paid designer or model launch.
