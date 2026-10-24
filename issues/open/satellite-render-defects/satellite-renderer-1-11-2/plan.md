# Plan: satellite-renderer-1-11-2

`debate: no` — positions and rebuttals were never run; this plan synthesizes the locked design directly.

## Decisions

- D1 — Open-menu surface via CSS on `.site-menu[open]`, never markup (design open-for-plan, resolved): a `.bg-surface-*` class on `<details class="site-menu">` would paint the closed phone header and the desktop nav at every width, violating criterion 2's "render as on 1.11.1". `render-page.ts` `siteMenu`/`navList` stay untouched.
- D2 — Menu surface is `card`, the surface the open nav already paints (`navList` emits `nav.bg-surface-card`) and the surface its carrier headers stamp. In the `@media (width < 70rem)` block in `templates/styles.ts`, `.site-menu[open]` gains `background: var(--bg-<scheme>-card)` — primary scheme at top level, plus a dark variant inside a nested `@media (prefers-color-scheme: dark)` emitted only when `themeMode === 'both'` (constraint C: `--bg-<scheme>-card` is scheme-named and dark tokens exist only inside that media). No colour literal is added; the allowlist (`check-colour-allowlist.ts`) already requires a var() reference whose token names a SATELLITE_COLOUR_PAIRS row, which `surface.card` does.
- D3 — Foreground aliases restamp on the open menu through `.bg-surface-card .site-menu[open] { --fg-<role>: var(--fg-<scheme>-card-<role>) }` (same five-role block `.bg-surface-card` emits, primary and `both`-dark arms). The selector is required: `checkColourDecl` only accepts a `--fg-*` redefinition on a selector carrying a `.bg-surface-*` class, and `.site-menu` is always a descendant of `.site-header.bg-surface-card` or `.site-topbar.bg-surface-card`. This is a provenance no-op value-wise (same surface, same aliases), so criterion 2's toggle assertion is green at plan time; its red evidence is the deliberate break the design names (literal colour → colour-allowlist failure; wrong alias → computed-colour mismatch).
- D4 — Delete the `brand-right` and `brand-center` `align-items` overrides on `.site-menu[open]`; the toggle stays in the top row at `flex-end` for every variant (fork pick, verbatim). `inset: 0` already covers the toggle row; the opaque paint now covers the brand under it.
- D5 — `parseFrontmatter(raw, file, siteId)` keeps signature and return type. Body still comes from the `FM_RE` capture verbatim (photo hashes stable). The captured block is parsed with js-yaml `load` — add `load` to the existing `js-yaml` import (line 20). Only `YAMLException` is caught → `halt(siteId, "CONTENT_FRONTMATTER", "frontmatter parse failed in ${file}: ${e.message}")`. The loaded value must be a non-null plain object, else `CONTENT_FRONTMATTER` naming the file and that the block is not a mapping. Each of `slug`, `kind`, `url_path`, `title`, `meta_description` must be `typeof "string"` and non-empty after `trim()`, else `CONTENT_FRONTMATTER` naming file and key. Extra keys ignored. Return `{ fm: fm as PageFrontmatter, body: match[2] }`.
- D6 — Ship via `freeze-renderer.ts` only: `RENDERER_VERSION = "1.11.2"` in `scripts/render-sites.ts:79`, `renderer_version: "1.11.2"` in `modules.json`, then `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` → `renderers/1.11.2/` + `test/fixtures/renderer-expectations/1.11.2.json`. Lesson applied (2026-10-23 frozen-renderer-untested-runtime): the freeze runs on the pinned Bun `1.4.4` already installed here — `renderers/1.11.1/runtimes.json` lists `1.4.4`, so no Bun pinning action needed.
- D7 — Consumers need no edits: `resolveRendererVersion` picks `RENDERER_VERSION` for new sites; `loadVariantModuleTable("1.11.2")` resolves through the frozen `modules.json`; `verifySourceDrift` pins source output to `1.11.2` expectations; pinned sites keep their recorded bundle. `page-measure.mjs` `captureMenuOpen` reads only `open`, `controls`, `last_link_visible`, `closes.tap`, `js_off` (design open-for-plan, confirmed by reading it): the opaque surface changes none of those — Tab-walk focus and the summary-centre hit test behave identically. Stacking question resolved: `.site-menu[open]` z-60 sits inside its sticky parent's stacking context (header/topbar z-50); within it the menu is the only positioned z-60 child, so it paints above the brand; across contexts both chrome rows sit at z-50 under no competing layer.
- D8 — Fixture front-matter audit (design open-for-plan): `fixture-ctx.ts` `synthesizePageBody` writes `meta_description`/`title` through a `yamlString` double-quote escaper — every generated fixture page is `yaml.load`-clean; the only typed values are `_schema_version: 2.0.0`, `_weave_run_id`, `_weaver_seed` (strings; `2.0.0` parses as string, not number). Hand-written pages in `site-dist-client-link.test.ts` and `scheme-foreground.test.ts` are plain strings. No fixture page needs rewriting.
- D9 — Logo fixture: `fixtureCtx` gains a `mark` override for `assets.favicon` (the element `.site-mark` renders); the "logo fixture" arm uses a wide `320x48` SVG data URI while `LONG_NAME` covers the text brand.
- D10 — `tokensToStylesheet` gains a `tokens` parameter already present (signature `tokensToStylesheet(tokens, profile, faces)`); tests need a second `themeMode: both` token set — `generateSatelliteTokens({persona_id:'phone-chrome',…})` already yields `themeMode: both` (verified live), so the same TOKENS drives both arms via Playwright `colorScheme`.
- D11 — Proof boundary: new tests at the same boundary each criterion names — Playwright probes in `test/phone-chrome.test.ts` for criteria 1–2, a new `test/site-dist-frontmatter.test.ts` running the real `renderSiteDist` on minimal site roots (client-link fixture pattern, bootstrap pre-stamped) for criteria 3–4, and a new `test/renderer-release-1-11-2.test.ts` for criterion 5's static assertions. `test:renderer-expectations` (closure seal, reproduction, `verifySourceDrift`, `old-pin` scenario) carries the freeze and pinned-site clauses.

## Read-first list

- `.claude/skills/dev-render-satellite/templates/styles.ts` — phone media block, `.site-menu[open]` rules, `.bg-surface-*` emission, scheme gating.
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — `parseFrontmatter` (~line 197), `FM_RE`, `collectSources`, `loadPhotos`, `SiteRenderHalt`/`halt`.
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` — `siteMenu`, `navList` (`nav.bg-surface-card`), header/topbar carriers.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `RENDERER_VERSION`, `resolveRendererVersion`.
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` + `test/record-expectations.ts` — freeze, seal, `verifyVersion`, `verifySourceDrift`, `old-pin`.
- `.claude/skills/dev-render-satellite/scripts/check-colour-allowlist.ts` — var-only colour rule, `--fg-*` restamp needs a `.bg-surface-*` class in the selector.
- `.claude/skills/dev-render-satellite/test/phone-chrome.test.ts` — `fixtureCtx`, `PROFILE_POOL`, `HEADER_VARIANTS`/`MENU_KINDS`/`BEHAVIOURS`/`LONG_NAME`, `stylesheetFor`, tracing lifecycle.
- `.claude/skills/dev-render-satellite/test/site-dist-client-link.test.ts` — minimal `makeSiteRoot` + pre-stamped bootstrap pattern.
- `.claude/skills/dev-render-satellite/test/renderer-pair-release.test.ts` — frozen-bundle run, byte-identity vs `git ls-files`, per-version `NEW_VERSION` constants.
- `.claude/skills/dev-render-satellite/test/scheme-foreground.test.ts` — `colorScheme` context option, `expectedColor` from `tokens.yaml` (`satelliteThemeMode` for the `both` persona id).
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `serializeMarkdownDocument` (round-trip writer for criterion 3).
- `.claude/skills/_shared/libraries/page-measure.mjs` — `captureMenuOpen` field list (consumer, unchanged).
- `learnings/LESSONS.md` — 2026-10-23 frozen-renderer-untested-runtime (Bun 1.4.4 covers); 2026-09-29 new-kind-frozen-mirror-sync (expectations reproduce every shipped version).

## Needed interfaces (existing only)

- `tokensToStylesheet(tokens, profile?, faces?)` — `templates/styles.ts`.
- `parseFrontmatter(raw, file, siteId)` — `scripts/site-dist.ts` (unchanged signature).
- `load`/`dump`/`YAMLException` — `js-yaml` (already a dep: `dump` imported at site-dist.ts:20).
- `renderSiteDist({siteId, siteRoot, siteUrl, seed})`, `SiteRenderHalt`, `bootstrapStamp` — `scripts/site-dist.ts`.
- `serializeMarkdownDocument(frontmatter, body)` — `write-satellite-content/scripts/content-weaver-contract.ts`.
- `generateSatelliteTokens(persona)` / `satelliteThemeMode(personaId)` — `design-create-design-system`.
- `renderers/<v>/render.js <request.json>` — frozen bundle entry.
- `freeze-renderer.ts` — `bun <script>`, no args.
- Playwright `BrowserContext` `colorScheme` option — already used by `scheme-foreground.test.ts`.

## Checklist / waves

### Wave 1 — two independent units (≤3)

**U1 — open-menu surface + browser proofs**
- `templates/styles.ts`: D2/D3/D4 edits inside `@media (width < 70rem)` only.
- `test/phone-chrome.test.ts`: `fixtureCtx` gains `mark` (logo fixture) and `tokens` overrides; extend `htmlFor` to accept tokens. Add the criterion-1/2 describes and swap the `criterion 7` version literals to `1.11.2`/`1.11.1`.
- Owned paths: `templates/styles.ts`, `test/phone-chrome.test.ts`. No shared test resource (own Playwright browser). No prerequisites.

**U2 — front-matter parse + site-dist proofs**
- `scripts/site-dist.ts`: D5 edit (import + `parseFrontmatter` body only).
- `test/site-dist-frontmatter.test.ts`: new file, criteria 3–4.
- Owned paths: `scripts/site-dist.ts`, `test/site-dist-frontmatter.test.ts`. Disjoint from U1; no shared resource; no prerequisites.

### Wave 2 — freeze (depends on U1+U2 landing)

**U3 — version bump and freeze**
- `scripts/render-sites.ts` `RENDERER_VERSION`, `modules.json` `renderer_version` → `1.11.2`.
- Run `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`.
- `test/renderer-release-1-11-2.test.ts`: new file, criterion-5 static assertions.
- Owned paths: `scripts/render-sites.ts`, `modules.json`, `renderers/1.11.2/**`, `test/fixtures/renderer-expectations/1.11.2.json`, `test/renderer-release-1-11-2.test.ts`.
- Serial dependency: the freeze refuses on a frozen version and expectations can only record once the source carries both fixes.

Docs affected: none — no agent or human doc names `site-menu[open]` internals or `parseFrontmatter` mechanics; `SKILL.md` halt lists gain nothing (halt code already exists).

## Done-criteria proofs

| # | Criterion | Test / command | Observation | Size | Rerun trigger |
|---|-----------|----------------|-------------|------|----------------|
| 1 | Open menu paints one opaque viewport surface incl. toggle row; brand/logo hit-test returns the menu; fails on 1.11.1 CSS | `bun test -t "paints one opaque surface" ./.claude/skills/dev-render-satellite/test/phone-chrome.test.ts` | Per cell (3 kinds × 4 variants × 3 behaviours × {`LONG_NAME`, wide-logo fixture} × {320,360,390}): computed `background-color` of `.site-menu[open]` equals the card surface token with alpha 1; `getBoundingClientRect` covers `0,0,innerWidth,innerHeight`; `elementFromPoint` at brand text and `.site-mark` returns `details.site-menu` or a descendant. Baseline arm loads the 1.11.1 stylesheet (rendered via the frozen bundle's dist css read from `renderers/1.11.1/` output) and asserts the composite check fails for brand-center/`LONG_NAME`. | minutes | any change to menu CSS, header markup, or surface tokens |
| 2 | Toggle uses the open surface's stamped foreground in light and dark; closed phone + desktop headers render as 1.11.1; no colour literal | `bun test -t "stamped surface foreground" ./.claude/skills/dev-render-satellite/test/phone-chrome.test.ts` plus `bun test -t "closed phone and desktop chrome" ./.claude/skills/dev-render-satellite/test/phone-chrome.test.ts` plus `akrogon run-check --name renderer-colour -- bun run test:renderer-colour` | `themeMode: both` tokens (`persona_id 'phone-chrome'`), `colorScheme` light then dark: summary glyph `.menu-icon` and `.menu-label` computed `color` equal `resolveHex` of card `surface_foreground.link` per scheme — never the page-behind value. Snapshot arm: `getComputedStyle` dumps (background, color, padding, position, box) of `.site-header`/`.site-topbar` children identical under 1.11.1 CSS vs current CSS at 360 and 1440. `test:renderer-colour` proves zero literals in the emitted stylesheet. Existing tap-close/Escape/focusout/JS-off and longest-brand-fit describes unchanged. | minutes | menu CSS, tokens, surface classes |
| 3 | `meta_description` with apostrophe+`: ` renders once; escapes, quoted scalars, `''` pairs decode | `bun test -t "meta_description decodes" ./.claude/skills/dev-render-satellite/test/site-dist-frontmatter.test.ts` | Pages written through the real `serializeMarkdownDocument`; `renderSiteDist` output: `<meta name="description" content="A reader's checklist: license.">` and `.lede` text contain exactly one `'`. Cases: `'A reader''s checklist: license.'`, `"A \"quoted\" list: x"`, `'2024-01-15'`-like quoted strings, `men''s`-style double apostrophe → two literal `''` in output. | seconds | site-dist.ts, render-page meta emission |
| 4 | Typed/blank/non-mapping/malformed front matter halts `CONTENT_FRONTMATTER` naming file+key or parser message; extra keys ignored; photo hashes and undecoded bodies match 1.11.1 | `bun test -t "front matter halts" ./.claude/skills/dev-render-satellite/test/site-dist-frontmatter.test.ts` | Per required key `slug`/`kind`/`url_path`/`title`/`meta_description`: values `5`, `2024-01-01`, `null` (`~`), `- a\n- b`-style list under the key, `""`, `"   "` each → `SiteRenderHalt` code `CONTENT_FRONTMATTER`, message contains the filename and key. Whole-block list and `slug: [unclosed` → same code with the YAMLException message. An extra `weaver:` key renders fine. Photo arm: `photos.json` `_content_hashes` for a quoted-front-matter page → render succeeds (no `PHOTO_PLACEMENT_STALE`); body-equality arm renders the same page under 1.11.1 `render.js` and current source → identical `dist` body bytes. | seconds | site-dist.ts, photos loader |
| 5 | `RENDERER_VERSION`/`modules.json` = 1.11.2; complete reproducing freeze; 1.0.0–1.11.1 byte-identical; pinned sites unchanged | `bun test ./.claude/skills/dev-render-satellite/test/renderer-release-1-11-2.test.ts` plus `akrogon run-check --name renderer-expectations -- bun run test:renderer-expectations` | New test: `RENDERER_VERSION === "1.11.2"`; `modules.json.renderer_version === "1.11.2"`; `loadVariantModuleTable("1.11.2")` resolves; `renderers/1.11.2/closure.json` seals every file and `runtimes.json` lists `Bun.version`; `renderer-expectations/1.11.2.json` names sites 1–4; every tracked `renderers/1.0.0`–`1.11.1` file's `git hash-object` equals its committed blob. `test:renderer-expectations` reproduces all frozen expectations + `verifySourceDrift` source↔1.11.2 + `old-pin` proves a pinned site renders unchanged across source mutation. | minutes | freeze output, version constants |

Plan-time red states (recorded via `akrogon run-check`):
- U1 surface tests: 3 fail — every cell reports `bg=rgba(0, 0, 0, 0)` on `.site-menu[open]` (transparent container, variant overrides still present); the 1.11.1-baseline arm passes, proving the same composite check fails under the 1.11.1 stylesheet for brand-center/LONG_NAME. Log: `implementation/check-chrome-surface-1792843067239-3947769.log`.
- U2 front-matter tests: 9 fail — `''` stays literal (`reader''s`), typed keys (number/date/null/inline-list), whitespace-only, `[x]` on each required key and malformed YAML all render or halt with the wrong code (`SCHEMA_PAYLOAD_MISSING`) instead of `CONTENT_FRONTMATTER`. Intended-green guards that already pass on base: `slug: ""`, the non-mapping block, extra-keys render, photo-hash, and the 1.11.1 body-identity mirror. Log: `implementation/check-fm-tests-1792842934895-3935685.log` (photo-hash fix re-run clean in the same name's latest log).
- U3 release tests: 4 fail — `RENDERER_VERSION`/modules.json still `1.11.1`, `renderers/1.11.2/` and its expectations file absent; the earlier-version byte-identity check already passes. Log: `implementation/check-release-tests-1792843057554-3946916.log`.
- Criterion 2 arms green at plan time as designed (same-surface inherited aliases match the stamped value; closed/desktop snapshot already equals 1.11.1 before the edit — the red for this criterion is the deliberate break under `test:renderer-colour`). Log: `implementation/check-chrome-foreground-1792843050844-3945947.log`.

## Implementation notes

- 2026-10-24 (check.fix): proof-command corrections under `plan.synthesis`'s rule — criterion 1's filter `opaque viewport surface` matched 0 tests, corrected to `paints one opaque surface` (the describe's own words; same 4 tests, same cases); criterion 2's `open-surface foreground` and `closed and desktop chrome` matched partial/empty sets, corrected to `stamped surface foreground` and `closed phone and desktop chrome`; criterion 3's `front matter decodes` matched 0, corrected to `meta_description decodes`. Old/new commands, reasons and deliberate-break evidence are recorded in `implementation/report.md` beside each criterion. Also corrected: F1's criterion-5 preservation test now diffs the full older `renderers/` tree against the recorded branch base instead of the index, and criterion 3 gains a hand-authored double-quoted-escape case through the existing `makeSite`/`renderSiteDist` fixtures.

## Notes for review

- Brief ↔ design: no conflict; design's fork picks are verbatim in D1–D5.
- Design open questions answered in D1 (CSS route), D7 (`last_link_visible`/tap-close unaffected, stacking settled), D8 (no fixture page carries non-string YAML).
- Standing dissent carried from the chart: C (R3) on moving #381 to chart `satellite-scrim-rule` — noted, not reopened; this leaf changes no rubric file and no `.hero-scrim` rule.
- Known residual kept per design: `photo-targets.ts`, `photo-gate.ts` and `homepage-design-render.ts` read slugs via `SLUG_RE`; a single-quoted slug still does not match there — writer emits plain slugs, unchanged by this leaf.
- Excluded: consumer upgrades (`run-sites.ts --upgrade`), rendered-review rubric or measured fields, `render-page.ts` markup, every `renderers/<v>` before 1.11.2.
