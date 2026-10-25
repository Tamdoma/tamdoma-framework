# Design: satellite-renderer-1-11-2

## Binding decisions, verbatim

Fork `issues/chart/satellite-render-defects/forks/open-menu-surface.md` Taken:

A's pick (autopilot), 2026-10-24.

Q1: (a). The open `.site-menu[open]` container paints one opaque viewport surface with an existing stamped surface class (no new colour literal), covering the toggle row; the brand-right and brand-center `align-items` overrides go and the toggle stays in the top row at one edge. Cost: brand hidden while the menu is open; drawer's side area turns opaque. Rejected: (b) measured header offset, which goes stale with brand wrap, logo and pinned-bar (A,B,C); (c) an opaque toggle box only, which leaves cut brand text beside it (B,C). Binding: toggle glyph and label keep a stamped foreground on the surface in light and dark; existing tap-close, Escape, focusout and JS-off tests pass unedited; pinned-bar topbar menu covered.

Q2: extend `dev-render-satellite/test/phone-chrome.test.ts` inside its existing browser fixtures, no new rendered-review measured field. With the menu open: the container's computed background is the opaque stamped surface and its box covers the viewport including the toggle row; hit tests at the brand text and logo return the open menu or its descendants, never a header or topbar node; the toggle stays readable and tappable and closing restores the brand fit. Matrix: drawer, overlay, sheet x brand-left, brand-center, brand-right, nav-minimal x static, pinned, pinned-bar x `LONG_NAME` and the logo fixture, at 320, 360 and 390. Red first on the current CSS for brand-center longest brand. Reason: the regression suite already owns this chrome; a measured field would couple the renderer to the rubric's paid re-record. (A,B,C; 320 and container coverage from B's rebuttal)

Standing dissent: none.

Fork `issues/chart/satellite-render-defects/forks/frontmatter-read.md` Taken:

A's pick (autopilot), 2026-10-24.

Q1: (a). `parseFrontmatter` reads the block with js-yaml `load` (added to the existing import); the five required keys must be non-empty strings; a number, date, null, list or blank in a required key, a block that is not a mapping, and malformed YAML each halt `CONTENT_FRONTMATTER` naming file and key or the parser message; extra keys are ignored as today. Body bytes from `FM_RE` stay untouched so `loadPhotos` hashes do not move. Only the parser's own error type is caught at the boundary. Rejected: (b) hand unescaping, which reimplements YAML; importing the writer's `parseMarkdownDocument`, which pulls writer contract into the frozen bundle. (A,B,C)

Q2: only `site-dist.ts` changes. The three slug-only readers stay; the single-quoted-slug residual is recorded in the leaf design. Writer-side readers already use `yaml.load`. (A,B,C)

Standing dissent: none.

Fork `issues/chart/satellite-render-defects/forks/renderer-release-shape.md` Taken:

A's pick (autopilot), 2026-10-24.

Q1: (a) with a chart split. One renderer leaf owns #382 and #383 and freezes 1.11.2; #381 moves to its own chart `satellite-scrim-rule` (source section moved verbatim, fork scrim-rule moved with its Findings and Taken), whose single rubric leaf waits on the operator's grant approval. No blocked-by. Reason: one freeze needs one owner (`freeze-renderer.ts` refuses a frozen version); the chart, not the leaf, waits on an operator-only approval, so keeping #381 here holds the renderer fix with no dependency. Rejected: (b) two renderer leaves sharing a freeze, which forces a blocked-by (A,B,C); keeping #381 in this chart (C). This reverses the opening-map grouping on evidence the map lacked.

Q2: existing path only, `run-sites.ts --upgrade <file.json>` naming `to_version: 1.11.2`, then a fresh rendered review. No sweep, no `page_content` repair route. The handoff names that a network reviewed on 1.11.2 before the rubric leaf lands can still fail a literal reviewer on the scrim. (A,B,C)

Standing dissent: C (R3) on the split.

Excluded: fork `issues/chart/satellite-scrim-rule/forks/scrim-rule.md` (the rubric's hero-scrim pass and section-background clause). Owner: chart satellite-scrim-rule. This leaf changes no rubric file and no `.hero-scrim` rule.

Observations from `learnings/LESSONS.md` (history, not rules): 2026-09-29 last-leaf integration, run rendered-review checks in the renderer's own tests; 2026-09-29 new-kind frozen mirror sync, `record-expectations` reproduces every shipped version against current fixtures; 2026-10-23 frozen renderer untested runtime, `resolveRendererVersion` halts when `Bun.version` is absent from a frozen `runtimes.json`, so freeze and reproduce on the pinned Bun the 1.11.1 freeze used.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: no auth, secret, model or outside account is involved, and there is no live run. Every criterion is proven by the skill's own `bun:test` suites. Criteria 1 and 2 extend `test/phone-chrome.test.ts` inside its existing Playwright fixtures (headless Chromium, trace on, no video) and its existing `HEADER_VARIANTS`, `MENU_KINDS`, `BEHAVIOURS`, `LONG_NAME` and logo fixture; no new runner or fixture factory. Criterion 1 runs on one profile from the existing `PROFILE_POOL` per cell; criterion 2's dark arm uses the `themeMode: both` profile `scheme-foreground.test.ts` already uses and the Playwright `colorScheme` context option that file and `design-profiles.test.ts` already pass (B,C). Criterion 2 compares computed colours, not a contrast threshold: 1.11.1 removed the renderer's declared-pair gate (`renderer-pair-release.test.ts` criterion 1), so readability of a low-contrast palette stays the audit's judgment (`test-audit-satellite-network/scripts/contrast-core.ts` `evaluateTextStyleEvidence`), outside this leaf (B,C). Criteria 1, 3 and 4 are bug fixes and show their test red on the base and green after; criterion 2's no-literal and contrast parts show one deliberate break turning red. Criterion 3 round-trips through the real writer function, not a hand-written YAML string. Criterion 5 uses the existing `freeze-renderer.ts`, `record-expectations.ts` and source-drift checks plus the `freeze-renderer.test.ts` and `renderer-pair-release.test.ts` patterns. Criteria 1 to 4 are proven on dev source; the source-drift check and reproduced expectations carry them to the frozen bundle, with no browser harness over frozen output (C). Tests read the variant, kind and behaviour lists from their existing constants, never a hand copy.

## Leaf architecture

Owned surfaces: `.claude/skills/dev-render-satellite/templates/styles.ts` (phone media query rules for `.site-menu[open]`, its summary and nav), `scripts/site-dist.ts` (`parseFrontmatter` and its js-yaml import), `scripts/render-sites.ts` (`RENDERER_VERSION`), `modules.json`, the new `renderers/1.11.2/` freeze and `test/fixtures/renderer-expectations/1.11.2.json`, and the skill's tests for these behaviours (`test/phone-chrome.test.ts`, a site-dist front-matter test). `scripts/render-page.ts` `siteMenu` and `navList` are owned only if the surface class must move from the nav to the menu container in markup. Open for the plan: whether the container gets the stamped surface through CSS on `.site-menu[open]` or through markup, and whether the nav keeps its own `bg-surface-card`. Constraints (C): a `.bg-surface-*` class on the `<details class="site-menu">` element paints it at every width and state, so it would change the closed phone header and the desktop header, which criterion 2 keeps as on 1.11.1; the CSS route must be scheme-aware, because the surface background variables are scheme-named (`--bg-<scheme>-<surface>`) and the dark carriers are emitted only inside the dark media query when `themeMode` is `both`.

Interfaces:
- `.site-menu[open]` on phone: fixed, `inset: 0`, above the sticky header and the pinned-bar topbar, with an opaque stamped surface background and that surface's foreground aliases; one `align-items` for every header variant (the brand-right and brand-center overrides are deleted); the summary stays first, in the top row at one edge, tappable, with a stamped foreground.
- `parseFrontmatter(raw, file, siteId)` keeps its signature and its `{ fm: PageFrontmatter; body: string }` return. The body comes from the existing `FM_RE` capture unchanged. The front-matter text is parsed with js-yaml `load`; the five required keys are checked as strings that are non-empty after trimming whitespace, after parsing (C).

State changes and their consumers:
- The open menu now hides the header while open. Consumers: `test-audit-satellite-network` capture (`_shared/libraries/page-measure.mjs` `menu_open`: `open`, `controls`, `last_link_visible`, `closes.tap`, `js_off`) and `verify-rendered-review.ts` `menu_open` handling, which judge only controls, reach and closing, so they keep working; the rubric's "State captures" allows an open menu to cover page content. Open for the plan: confirm `last_link_visible` and the tap-close hit test still read true with the opaque container in `page-measure.mjs`.
- The pinned-bar topbar has its own `.site-menu` (`.site-topbar .site-menu`); its stacking context must not paint above the open surface. Open for the plan: the z-index and stacking relation between `.site-topbar`, `.site-header` and `.site-menu[open]` per behaviour.
- `parseFrontmatter` now halts on inputs the line splitter accepted (typed required values, non-mapping, malformed YAML). Consumers: `collectSources` (titles, meta descriptions into `PageSource`) and `loadPhotos` (slug and raw body for photo identity). Writer-produced pages are validated against `page-frontmatter.schema.json` before `serializeMarkdownDocument` writes them, so framework output does not hit the new halts. Open for the plan: list every fixture page under the skill's tests and confirm none carries a required key YAML types as non-string.
- `RENDERER_VERSION` moves to 1.11.2. Consumers: `render-sites.ts` `resolveRendererVersion` for new and upgraded sites, `loadVariantModuleTable` (halts `RENDERER_MODULES_MALFORMED` when `modules.json` disagrees), `verifySourceDrift`, `freeze-renderer.ts`. Sites pinned to earlier versions keep rendering their frozen bundle.

Exclusions: every existing frozen bundle under `renderers/` (never edited); `photo-targets.ts` `listPhotoTargets`, `photo-gate.ts` `pageBodiesBySlug` and `homepage-design-render.ts` `homePageBody`, which read the slug through `SLUG_RE` and keep the known residual that a single-quoted slug does not match (the writer emits plain slugs); the writer's `content-weaver-contract.ts`; the rendered-review rubric and capture contract (no new measured field); consumer upgrades of existing networks, which run through `run-sites.ts --upgrade <file.json>` with `{"to_version": "1.11.2", "site_ids": [...]}` and a fresh rendered review, outside this leaf.
