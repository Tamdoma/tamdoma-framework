# Plan: variant-pool

Debate off (`debate: "no"`); synthesized directly from brief and design, both binding. Q2 `blocked-by: satellite-viewport-fit` is satisfied: this leaf's base (4be8cb1) is satellite-viewport-fit's merged renderer, highest `renderers/` = 1.8.7.

## Decisions

- D1 Module split: 4x4 on both axes — the minimal split reaching 16 pairs per pool (design Q1: "at least 16 pairs, for example 4x4"; six new modules, same count as 5x4 would need for 16 but leaves no extra axis). New drawable module ids:
  - `header_nav`: + `brand-right` (existing row flex with `flex-direction: row-reverse`, nav ordered before brand; brand x moves right)
  - `hero`: + `hero-band` (full-bleed `.bg-surface-elevated` band, left-aligned h1 inside a padded card, lede emitted below; distinct from hero-plain without a lede via band height and h1 x)
  - `columns`: + `two-col-left` (grid, aside left: `grid-template-columns: minmax(0,1fr) minmax(0,2fr)`, aside emitted first) and `cards` (top-level body blocks grouped by section into `.body-card` sections; no aside)
  - `footer`: + `centered` (container `text-align: center`, all copy lines) and `cta` (`.footer-cta` band div above the copy lines)
- D2 `cards` emits `<section class="body-card bg-surface-card">` wrappers by extending `bodyWithPhotos` with a wrap parameter: consecutive top-level blocks under the same section (and pre-section blocks) each become one card, so inline photos and section-background photos keep working inside the cards.
- D3 `two-col-left` and `cards` collapse to `minmax(0,1fr)` inside the existing `@media (max-width: 48rem)` rule (readability at 360); `hero-band` needs no grid so nothing extra. `.body-card` padding is modest (<=1rem) so 360px body text stays readable.
- D4 New header/footer/chrome selectors reuse existing emitters: `brand-right` is a class on `.site-header`/`.site-topbar` (added to the variant-class branch alongside brand-center/nav-minimal) plus one flex rule and one `body[data-behaviour="pinned"][data-header-variant="brand-right"] { --pinned-offset }` rule, measured in the existing pinned-offsets test which already iterates the new list.
- D5 Version: next minor above 1.8.7 = `1.9.0`. `RENDERER_VERSION` (scripts/render-sites.ts:72) and `modules.json.renderer_version` bump to 1.9.0 in the same commit that lands `renderers/1.9.0/` via `bun scripts/freeze-renderer.ts` — bump and freeze are atomic because `ownModulesPath()` resolves the root modules.json to the frozen copy of the version it names, so a bumped-but-unfrozen tree makes every `resolveVariantAssignment`/`loadVariantModuleTable` call halt `RENDERER_VERSION_UNAVAILABLE`.
- D6 Tests read the new-version table from the skill-root `modules.json` file directly (`loadVariantModuleFile(join(SKILL_DIR, "modules.json"))`), never `ownModulesPath()`/`loadVariantModuleTable`, which prefer the frozen copy while `renderer_version` names a shipped version.
- D7 The new `variant_modules` ids land in the TEST commit, not the product commit. `modules.json` is the table the proofs iterate (binding design); with new ids and no render cases the geometry matrix halts `VARIANT_MODULE_UNRENDERED` — the honest intended-red for every geometry test. `renderer_version` stays "1.8.7" in the test commit so `ownModulesPath()` keeps resolving frozen 1.8.7 and pre-existing suites stay green (module ids aren't render cases, so the test-commit table is config, not product code).
- D8 Geometry proofs measure per-slot, holding other slots and content at base (header_nav x hero keeps the existing cross-matrix): at 1440x900 pairwise within each slot on named rects — header {brand.x, nav.y, header.height}, hero {h1.x, hero.height, lede presence/width}, columns {main aside presence/x, first `main p` rect x/y/width}, footer {first `footer .container p` rect y/width, first `footer .container a` rect x}. Plus: hero separation rerun with `metaDescription: ""`; all modules measured at 360x800 for `scrollWidth <= clientWidth + 1`; hierarchy pair keeps breadcrumbs only under `deep-nav` at depth 2 and never at depth 0 (SOURCE clone with `depth: 0`, `parentUrlPath: null`, `urlPath: "/"`).
- D9 Pool proofs: `package-pool-size.test.ts` adds `mainPool = hero*columns` and `chromePool = header_nav*footer` from the skill-root modules.json — asserts `maxSize <=` each and a `sizeFits`-style check fails when either pool is `maxSize-1` (criterion-1 guard clause). `variant-assignment.test.ts` adds a `describe` calling `assignNetworkPairs(ids(15), seed, table.hero, table.columns, ...)` and `(..., table.header_nav, table.footer, ...)` on the root-file table, asserting 15 distinct keys on both axes — direct proof at the spread's own boundary, per design ("the 15-site spread proof calls assignNetworkPairs or the spread").
- D10 Reviewer doc proof is a new test asserting every id in the skill-root `modules.json` variant_modules appears in `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`, matched with word boundaries (`\\b`) so generic words like `cards`/`cta` can't pass on prose (criterion 4's observable result at the file boundary).
- D11 Commit order: (1) tests + `modules.json` variant-module ids — reds recorded below; (2) render cases + stylesheet; (3) RENDERER_VERSION + modules.json `renderer_version` bump, `bun scripts/freeze-renderer.ts` (creates `renderers/1.9.0/` + `test/fixtures/renderer-expectations/1.9.0.json`), reviewer doc update — all one product commit so the bumped version is never committed unfrozen. Any commit adding a case to an existing test file carries the `Test-Change` trailer.
- D12 Waves: every unit in this plan is serial — each touches `modules.json`, `render-page.ts` or `styles.ts` (shared paths) — so this run is serial-solo: A implements the plan itself, no workers.

## Read-first paths

- `.claude/skills/dev-render-satellite/scripts/render-page.ts` — `RENDERED_MODULES`, `headerModule`, `heroModule`, `contentModule`, `footerModule`, `bodyWithPhotos`, `parseBodyBlocks`
- `.claude/skills/dev-render-satellite/templates/styles.ts` — `tokensToStylesheet` component rules (48rem collapse, pinned offsets, variant classes)
- `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts` — `assignNetworkPairs`, `ensureNetworkAssignments`, `ownModulesPath`, `loadVariantModuleFile`, `modulesPathFor`
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` — freeze mechanics; `scripts/render-sites.ts` `RENDERER_VERSION` (line 72)
- `.claude/skills/dev-render-satellite/test/variant-geometry.test.ts` — matrix/`Metrics`/`separated` pattern to extend; `test/variant-assignment.test.ts`, `test/package-pool-size.test.ts`
- `.claude/skills/dev-render-satellite/test/record-expectations.ts` — `verifySourceDrift` (source==frozen), closure + per-version expectation reproduction
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` — Step 3 main/chrome module name lists
- `learnings/LESSONS.md` — 2026-09-29 frozen-mirror-sync lesson (frozen dirs + expectations re-recorded together; image mirrors untouched, no new page kind)

## Interfaces

- `loadVariantModuleFile(skillRootModulesPath) -> { rendererVersion, moduleTable }` (exists, strict parse)
- `assignNetworkPairs(sortedSiteIds, networkSeed, firstIds, secondIds, occupied, poolLabel) -> Map<siteId,{first,second}>` (exists; halts VARIANT_SPREAD_EXHAUSTED on short pool)
- `bodyWithPhotos(bodyMarkdown, photos, urlPath)` gains a wrapper option for `cards` (internal, no export contract)
- No new scripts, no fixture factories, no runner changes.

## Waves (serial-solo; order = wave)

- W1 Test pass: extend `test/variant-geometry.test.ts` (D6/D8), `test/package-pool-size.test.ts` (D9), `test/variant-assignment.test.ts` (D9), new `test/review-doc-modules.test.ts` (D10); add new ids to `modules.json` variant_modules (D7). Commit tests before product code.
- W2 Product code: `render-page.ts` render cases for the 6 new ids + `RENDERED_MODULES` update; `styles.ts` rules (D3/D4). Red->green for W1 geometry reds.
- W3 Freeze + doc: bump `RENDERER_VERSION`/`renderer_version` to 1.9.0, run `scripts/freeze-renderer.ts`, update `rendered-satellite-review.md` Step 3 lists. Green for D9/D10 proofs.

## Done-criteria -> proof

- C1 (>=16 pairs per pool; 15-site spread no halt; pool-short guard):
  - Observation: `bun test ./.claude/skills/dev-render-satellite/test/package-pool-size.test.ts` — extended `sizeFits` asserts `maxSize(15) <= 16` per pool and red when either pool is `maxSize-1`; reads live skill-root modules.json. Size: seconds. Rerun: any variant_modules change.
  - Observation: `bun test ./.claude/skills/dev-render-satellite/test/variant-assignment.test.ts` — new `assignNetworkPairs` 15-site case asserts 15 distinct keys on both axes (would halt VARIANT_SPREAD_EXHAUSTED at pool 6). Size: seconds. Rerun: table or spread-logic change.
  - Red evidence: both fail today on pools of 6 (recorded below).
- C2 (every module renders at 360x800 and 1440x900; pairwise >=24px per slot; hero empty-meta; hierarchy structural):
  - Observation: `bun test ./.claude/skills/dev-render-satellite/test/variant-geometry.test.ts` — headless Chromium (`launchTestBrowser`), measures named rects per D8 on real rendered layout; catches invisible-distinct modules, 360 overflow and hierarchy regressions. Size: minutes (matrix ~24 renders/viewport sweep). Rerun: any markup/CSS module change; model-facing inputs: none (deterministic DOM measure); recording: trace.zip + boxes.json under printed dir.
  - Red evidence: file halts VARIANT_MODULE_UNRENDERED on the first new id today (recorded below).
- C3 (new frozen 1.9.0; bumps consistent; source==frozen; shipped versions reproduce; base byte-identical):
  - Observation: `bun .claude/skills/dev-render-satellite/test/record-expectations.ts` (`bun run test:renderer-expectations`) — `verifySourceDrift` renders the fixture network through current source and diffs against recorded 1.9.0 expectations; closureCheck re-hashes every `renderers/<v>/` file against closure.json; every shipped version re-renders and reproduces its expectations file on the running Bun. Catches unfrozen drift, stale closures and broken pins. Size: minutes-hours (verify mode renders every shipped version). Rerun: any renderer-source or frozen-dir change. No model/outside calls.
  - `git status --porcelain` clean + `git diff <base> -- .claude/skills/dev-render-satellite/renderers/ test/fixtures/renderer-expectations/` showing only 1.9.0 additions proves pre-existing frozen dirs/expectations byte-identical to base. Size: seconds.
  - Red evidence: run today shows no 1.9.0 dir and `renderer_version` still 1.8.7 (the "missing behavior"); recorded below.
- C4 (reviewer rule names every new module):
  - Observation: `bun test ./.claude/skills/dev-render-satellite/test/review-doc-modules.test.ts` — asserts each modules.json id occurs in the rendered-satellite-review Step 3 text; catches a shipped module invisible to the reviewer. Size: seconds. Rerun: module list or doc change.
  - Red evidence: fails today — new ids absent from the doc (recorded below).
- checks: `bun run framework:verify:cheap` covers typecheck of every touched .ts file; the leaf's own proofs are the criterion commands above. No `merge_checks` additions (per plan rule — merge runs configured `verify` which includes `test:renderer-expectations`).

## Recorded intended-red runs (pre-product)

- C1 pools (old table, 6 pairs per pool): `check variant-pool-package-pool-size: 1` — `maxSize=15 <= mainPool=6` fails; `check variant-pool-spread15: 1` — pool>=16 fails and `assignNetworkPairs` halts `VARIANT_SPREAD_EXHAUSTED` at 15 sites on 6 pairs. Logs: `implementation/check-variant-pool-package-pool-size-1792581819846-2118079.log`, `implementation/check-variant-pool-spread15-1792581821956-2118157.log`.
- C2 geometry (new table, no render cases): `check variant-pool-geometry: 1` — `RenderPageHalt VARIANT_MODULE_UNRENDERED: hero module hero-band has no render case` fails the matrix; pinned-offsets fails `brand-right` on NaN `--pinned-offset`. Log: `implementation/check-variant-pool-geometry-1792581830664-2118956.log`. Reworked file is green on the old table (no regression in the preserved proofs): `check variant-pool-geometry-oldtable: 0`, log `implementation/check-variant-pool-geometry-oldtable-1792581825783-2118354.log`.
- C4 reviewer doc (new table, doc unedited): `check variant-pool-review-doc: 1` — 10 ids missing (hero-lede/hero-split/hero-plain/hero-band, two-col/two-col-left/cards, centered/cta, brand-right); the doc lists compositions only for header_nav/hero/columns/footer, so the test asserts those four slots and hierarchy stays the structural breadcrumb rule. Log: `implementation/check-variant-pool-review-doc-1792581851127-2121992.log`.
- C3 version/freeze: 1.9.0 does not exist yet — `modulesPathFor("1.9.0")` halts `modules.json missing for renderer 1.9.0`, `RENDERER_VERSION` is 1.8.7 (observed live). Proof command `bun run test:renderer-expectations` runs green today on 21 shipped versions; it proves 1.9.0 reproduction only after the freeze lands, so its post-freeze pass is the observation, not a pre-product red.

## Post-product evidence

- `check variant-pool-geometry: 0` — 38 tests, all pairwise separations green: `implementation/check-variant-pool-geometry-1792581940467-2123932.log`.
- `check variant-pool-review-doc: 0` — 108 tests across the five touched files: `implementation/check-variant-pool-review-doc-1792581986409-2127393.log`.
- `check variant-pool-renderer-expectations: 0` — all 22 shipped versions reproduce incl. `expectations 1.9.0` and `current source reproduces frozen 1.9.0`: `implementation/check-variant-pool-renderer-expectations-1792582001193-2127820.log`.
- `check cheap: 0` — configured cheap gate incl. typecheck of all touched .ts: `implementation/check-cheap-1792582043546-2130055.log`.
- Byte-identity of pre-existing frozen dirs: `git status` shows only 1.9.0 additions under `renderers/` and `test/fixtures/renderer-expectations/`; commits d320ed861 (tests + new ids), 732303620 (render cases + styles), 323f0fa12 (bump + freeze + doc).

## Notes

- Design/brief agreement: brief says hierarchy "breadcrumbs only under `deep-nav` below depth 0"; live code emits crumbs for `deep-nav` at depth>0 and suppresses at depth 0. Plan proves depth-0 absence + depth-2 presence (D8); flag for review if "below depth 0" was meant literally (i.e., crumbs AT depth 0 too) — that reading contradicts current behavior the design says to "keep".
- Fixture-network expectations and rendered-review fixtures do not enumerate module ids (checked `run-fixtures.ts` — hardcoded old ids pinned to old versions remain valid); no fixture re-enumeration needed beyond D10.
- `env: []` — no credentials involved; `akrogon status` shows no Missing lines.

## Implementation notes (2026-10-21)

- `ownModulesPath()` resolves the frozen copy of the version `modules.json` names, so the whole tree — tests included — must read the skill-root `modules.json` file for the new table until the freeze lands (refines D6/D7; discovered live, confirmed by `modulesPathFor` halting on the unfrozen version).
- `variant-assignment.test.ts` compared `VARIANT_MODULES` to frozen 1.2.0, which passed only while both tables were 3x2; corrected to compare against `CURRENT_VERSION` (the running renderer's own table). `render-page.test.ts` two-col stacking regex widened to a selector list once `two-col-left` joined the 48rem collapse. Both carry `Test-Change:` trailers.
- Deliberate-break evidence (design requirement) ran as CSS/DOM removals per new module; a two-col-left DOM-order break alone was insufficient because grid column widths still separated the pair — the recorded break emits `two-col`'s markup instead.
- Serial-solo per D12: no workers, no worker worktrees.
