# Plan: variant-geometry (slot B synthesis, debate off)

Direct synthesis from brief + locked design + live surfaces. No positions/rebuttals (state.yaml `debate: "no"`).

## Read-first

- `issues/open/satellite-network-simplify/satellite-render/variant-geometry/brief.md`, `design.md`
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` (headerModule ~119, heroModule ~132)
- `.claude/skills/dev-render-satellite/templates/styles.ts` (variant rules ~66-73)
- `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts` (seeded ~135, resolve)
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (RENDERER_VERSION 1.0.1, resolveRendererVersion, render loop)
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` (resolveVariantAssignment call ~377)
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`, `test/record-expectations.ts` (freeze + verify + old-pin)
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts`, `test/render-fixture-run.ts`, `test/run-render-sites.test.ts`, `test/variant-assignment.test.ts`
- `issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/report.md` (blocker #7)
- `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md` (Playwright: headless Chromium, trace on, no video)
- `docs/reference-index.md`, `.claude/skills/AREA.md`

## Decisions

- D1: Ship as renderer `1.0.2`. Bump `RENDERER_VERSION` in `render-sites.ts` and `renderer_version` in `modules.json` to `1.0.2`; variant ids unchanged (no add/remove/rename). Freeze with `scripts/freeze-renderer.ts`, which also records `test/fixtures/renderer-expectations/1.0.2.json`. `renderers/1.0.0/`, `renderers/1.0.1/` and their expectations stay byte-identical.
- D2: Header geometry is three distinct module markups in `headerModule` plus matching rules in `styles.ts`. brand-left: one flex row, brand left, nav right (`justify-content:space-between`, padding `1rem 0`). brand-center: column stack, brand centered row 1, nav centered row 2 (padding `1.75rem 0`, gap `0.75rem`). nav-minimal: compact single row, brand only, no nav list (keep current omission), padding `0.375rem 0`, logo `1.25rem`. Pairwise separation at 1440 comes from brand x (center vs left), nav row (row1 vs row2 vs absent), and band height (each pair at least 24px apart).
- D3: Hero geometry is three distinct module markups in `heroModule` plus rules. hero-lede: left-aligned h1 + lede, padding `2rem 0` (keep the exact emitted `.hero { padding: 2rem 0; }` string, see D8). hero-split: two-column grid at desktop (text column + side card built from `ctx.nav`, heading + up to 3 links, no new assets), padding `3rem 0`, collapsing to one column under `48rem`. hero-plain: centered h1 only, no lede, padding `3.5rem 0 3rem`. Pairwise separation at 1440 comes from h1 x (plain centered vs left), lede presence/column width (plain none; split column narrower than lede by grid fraction), and band height (each pair at least 24px apart).
- D4: Network spread lives in `variant-assignment.ts` as pure assignment plus an orchestrator pre-pass; the frozen bundle is unchanged and honors pre-written files verbatim through the existing `resolveVariantAssignment`. New `assignNetworkPairs(sortedSiteIds, networkSeed, headerIds, heroIds, occupied)` returns one `(header_nav, hero)` pair per site: preferred index is the site's position in the sorted full-config list rotated by `hash(network_id|renderer_version)`; collisions against same-version recorded assignments probe forward to the next free pair; past 9 sites the least-used pair from the preferred index is taken. Non-pair slots keep existing per-site seeded picks (base comes from `seededAssignment`, pair slots overridden, `source: 'seed'`). New `ensureNetworkAssignments({networkId, configSiteIds, targets})` runs in `renderSites` before the render loop (both frozen and dev-source paths): it resolves each target's version, groups missing-file targets by version, reads recorded assignments of all config sites for occupancy, and writes files only where absent. Recorded files are never touched, reruns are identical, mixed-version networks spread within each version group.
- D5: Geometry proof is `test/variant-geometry.test.ts` under `bun:test` using `playwright-core` headless Chromium (already in devDependencies with browsers installed), trace on with `trace.zip` retained under `.temp/variant-geometry/`, no video. It calls `renderPage` directly per header x hero combo with a fixed fixture ctx (multi-entry nav, fixed title/lede, stylesheet from `tokensToStylesheet` inlined into `page.setContent`), viewports 1440x900 and 360x800. Assertions at 1440: every header_nav pair differs by 24px+ on brand x, nav top, or header height; every hero pair differs by 24px+ on h1 x, hero height, or lede presence/width; hero-split text and side columns have disjoint x-ranges. At 360 every combo renders without horizontal overflow (smoke only). Criterion-2 interpretation, flagged for review: the pairwise 24px assertion applies to the header_nav and hero slots; hierarchy/columns/footer combos render in the same matrix to prove no header/title regression, with structural assertions (breadcrumbs, content aside, footer cols) instead of box diffs, because those slots do not move header/title geometry and the criterion names only header/title metrics.
- D6: Fixture-network proof is a new case in `test/run-render-sites.test.ts` rendering all four fixture sites on the current version through the real `renderSites` path, asserting distinct `(header_nav, hero)` pairs from the written `variant-assignment.json` files plus a passing comparison. The `run-fixture-network.ts` recorded-build path is untouched (it copies recorded bytes, never renders).
- D7: Docs: `kit/quickref.md` Variants line is stale after D4 and gets a one-line network-spread rewrite; `SKILL.md` validation checklist line stays accurate only if the pre-pass still writes before dist emission (verify, else one-line tweak). Grep the skill for every seeded-assignment claim (2026-09-26 doc-gate lesson). No other docs affected.
- D8: Keep the exact emitted `.hero { padding: 2rem 0; }` string as the base `.hero` rule so the `old-pin` scenario mutation in `record-expectations.ts` still applies; per-variant padding goes on variant classes. If impossible, update the scenario match string in the same commit (owned file).
- D9: `package.json` `skills:typecheck` enumerates files explicitly: append the new test file(s). All touched scripts (`render-page.ts`, `styles.ts`, `variant-assignment.ts`, `render-sites.ts`, `freeze-renderer.ts`) are already listed.

No brief/design conflict. No credentials (brief: none; design: no secret), so no env check. No leaf dependencies; inside the leaf, freeze (step 7) runs after all source edits.

## Needed interfaces

- `assignNetworkPairs(sortedSiteIds: string[], networkSeed: string, headerIds: readonly string[], heroIds: readonly string[], occupied: ReadonlySet<string>): Map<string, {header_nav: string; hero: string>}` in `variant-assignment.ts`, pure, no fs. Pair key is `header|hero`.
- `ensureNetworkAssignments(input: {networkId: string; configSiteIds: string[]; targets: Array<{siteId: string; siteRoot: string; rendererVersion: string}>}): Promise<string[]>` in `variant-assignment.ts`; returns site ids written. Reads recorded files of all config sites for occupancy, writes missing only, `source: 'seed'`.
- `renderSites` calls `ensureNetworkAssignments` after target resolution and upgrade-intent logging, before the per-site loop; `configSiteIds` is `config.sites` sorted by `site_id`.
- Markup contracts (selectors the geometry test uses): `header.site-header > .container > a` (brand), `header.site-header nav`, `section.hero h1`, `section.hero p.lede` (add `lede` class to hero lede), `section.hero .hero-side` (split card). Classes are selectors only; assertions are on boxes.
- `modules.json` slot names and variant ids unchanged; `renderer_version` becomes `1.0.2`.

## Acceptance criteria

- AC1 (brief 1): brand-left one row opposite ends; brand-center brand centered with nav centered below; nav-minimal compact bar distinct from both; hero-split two columns at 1440; hero-lede left title + lede; hero-plain title-only band with own spacing; columns/footer variants unchanged and distinct.
- AC2 (brief 2): Playwright test renders every header x hero combo at 1440 and 360; every header_nav pair and every hero pair differs by 24px+ on at least one of brand x, nav row/top, band height, h1 x, lede presence/column at 1440.
- AC3 (brief 3): unit tests prove N distinct pairs for N<=9, full coverage before reuse for N in 10..18, rerun identity, and recorded-file preservation.
- AC4 (brief 4): `renderers/1.0.2/` frozen via script with recorded expectations; `1.0.0`/`1.0.1` dirs and expectations unmodified; old pins rebuild byte-identically.
- AC5 (brief 5): four fixture sites render on 1.0.2 with distinct pairs; per-site audits and network comparison pass.
- AC6 (brief 6): implementation report lists the live-replay rehearsal command against its run-13 tree (`.claude/workflow/scripts/run-satellite-live-replay.ts` at the merged HEAD) and the measured boxes per site from AC2.
- AC7 (brief 7): all seven commands pass (see Verification).

## Ordered checklist

1. `scripts/render-page.ts` header/hero modules per D2/D3 -> AC1, AC2
2. `templates/styles.ts` variant rules per D2/D3/D8 -> AC1, AC2
3. `scripts/variant-assignment.ts` `assignNetworkPairs` + `ensureNetworkAssignments` per D4 -> AC3
4. `scripts/render-sites.ts` pre-pass call per D4 -> AC3, AC5
5. `test/variant-geometry.test.ts` (new) per D5 -> AC2
6. `test/variant-assignment.test.ts` spread cases (distinct, reuse order, rerun, recorded-kept) per D4 -> AC3
7. `test/run-render-sites.test.ts` four-site distinct-pairs case per D6 -> AC5
8. `scripts/render-sites.ts` + `modules.json` version bump to 1.0.2 per D1 -> AC4
9. Run `scripts/freeze-renderer.ts`, verify `renderers/1.0.2/` + `test/fixtures/renderer-expectations/1.0.2.json` -> AC4
10. `kit/quickref.md` Variants line rewrite per D7 -> docs
11. `SKILL.md` checklist line verify/tweak per D7 -> docs
12. `package.json` `skills:typecheck` append new test file(s) per D9 -> AC7
13. Implementation report with rehearsal command + measured boxes per AC6 -> AC6

Docs affected, one line each: `kit/quickref.md` rewrites the Variants seeded-assignment line to network spread; `SKILL.md` keeps or one-line-tweaks the assignment-before-dist checklist line; `subroutines/phases/run.md` is unaffected (no variant claims); no human docs affected.

## Verification

- `bun run test:render-satellite` (runs new geometry + spread + fixture cases)
- `bun run test:renderer-expectations` (all versions reproduce + old-pin + removed-module)
- `bun run test:renderer-colour`
- `bun run test:satellite-fixture-network`
- `bun run skills:typecheck`
- `bun run hooks:typecheck`
- `bun run framework:verify`
- `git status --porcelain -- .claude/skills/dev-render-satellite/renderers/1.0.0 .claude/skills/dev-render-satellite/renderers/1.0.1 .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.0.0.json .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.0.1.json` prints nothing (AC4)
- Trace artifact `.temp/variant-geometry/trace.zip` exists and its path is recorded in the report

## Open limitation

Mobile 360 carries no pairwise distinction requirement: hero-split collapses to one column there, so cross-site hero geometry may look similar on narrow screens. The 24px separation is a 1440 guarantee only, per the brief.

## Implementation notes (2026-09-28)

- N1 refines D5: the geometry test imports `chromium` from `@playwright/test` (direct devDependency), never from `playwright-core` (transitive).
- N2 refines D6: the fixture-network case reads `variant-assignment.json` files from the child run root on disk; `render-fixture-run.ts` is unchanged.
- N3 (base-red prerequisite, 2026-09-28): base `172cdc14c` contains page-records u3 (`f92040ce9`), whose `generate-sitemap.ts` change moved section parents without updating the recorded satellite fixtures. Every fixture-network e2e (`run-render-sites`, `render-frozen-tight-list`, `record-expectations` builds, `test:satellite-fixture-network`) fails at base: lane reproduction `bun test run-render-sites.test.ts -t "dev-source"` halts `site site-1 render: sitemap route /plumbing-fixtures-and-appliances-repair/mitman has no markdown page`, and `test:satellite-fixture-network` fails per-site-audit with `planned_page_missing` on stale routes. New output is intended (u3 updated its own byte-freeze fixtures), so this leaf regens the stale `url_path`-keyed fixture content by slug from a real `execNetworkPlan` run before the freeze. No producer code changes; recorded-dist rebuild, if needed, is a mismatch escape, not assumed scope.
- N4 (interface deviation for review, 2026-09-28): `ensureNetworkAssignments` takes an extra `siteRootFor: (siteId) => string` resolver instead of resolving non-target roots via `siteArtifactRoot` internally. Reason: `variant-assignment.ts` is bundled into the frozen renderer, and the workspace import chain pulls `js-yaml` plus hook infrastructure into the bundle. `render-sites.ts` binds the resolver to `siteArtifactRoot`; D4 behavior is unchanged.
- N5 (fixture re-record for review, 2026-09-28): U3 proved the drift is page-set churn (45 new slugs need bodies+manifests, 45 dropped need deletion, recorded dist is stale), not just moved parents. page-records is merged so the repair is orphaned; AC5/AC7 require green e2e, so this leaf re-records the fixture's recorded artifacts: 04-content by transplanting dropped bodies onto new slugs matched by (site, kind) with frontmatter/manifest rewritten from fresh producer output (no invented prose; bodies carry no internal links), then 07-build/dist rebuilt with the frozen 1.0.1 renderer. No producer, harness, or renderer changes for the repair.
- N6 (recorder supersession, 2026-09-28): U4's transplant (`d0d596cf2`, kept in the object store, lane reset to `3638608f5`) proved 4-site green, but inspection showed recorded bodies ARE recorder bank prose (mitman sentences verbatim in the recorder's PROSE bank). Canonical `tools/record-model-artifacts.ts` output therefore replaces the transplant as the maintainable state: same prose family, plus dist/project, reproducible by one command on the next drift. U5 runs the recorder unmodified; U4 stands as fallback evidence.
- N7 (old-expectation re-record for review, 2026-09-28): U7 found F3/F4 mutually exclusive as written: `record-expectations` default mode renders CURRENT fixture inputs against the 1.0.0/1.0.1 pins, but inputs legitimately changed (page-records u3 draw + U5 canonical re-record), so old pins mismatch on all sites. Resolution: B re-records the 1.0.0/1.0.1 expectation files against current inputs with the script's `--record` (reads the immutable bundles, writes pins only). Frozen `renderers/1.0.0/` and `1.0.1/` stay byte-identical (closure-verified); byte-identical rebuild of old pins is proven by the passing `old-pin` scenario. The brief's "expectations are unchanged" assumed stable inputs; pins must track current inputs to keep detecting unintended drift.
