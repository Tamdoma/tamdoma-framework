# Brief: variant-geometry

## What
Every variant module in `dev-render-satellite` renders its own layout, not a colour or radius change on a shared one. The renderer spreads variant combinations across a network so no two sites share both `header_nav` and `hero` while unused combinations remain. The change ships as a new frozen renderer version.

## Why
live-replay's rehearsal reached the rendered-review gate and every site failed P2 cross-site similarity:

```text
Header band is identical in layout: 90px near-white band, logo mark plus underlined brand name left-aligned at x=168, single underlined 'Home' text link on a second row at x=168
Title band is the identical full-width white rounded card (x=0-1425, starts y=90) with H1 at y=168 and lede at y=228
```

The findings are accurate. All header variants share one markup shape (`render-page.ts:119-127`), and brand-center's only rule is `text-align: center` (`styles.ts:68`), which leaves the brand at x=168. hero-split is hero-lede plus a border radius (`render-page.ts:132-133`, `styles.ts:73`). Each site's slots come from an independent hash (`variant-assignment.ts:135`), so three of four sites drew brand-left. The evidence is in `issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/report.md`, blocker #7.

## Credentials
None. All proof runs offline on fixtures.

## Done-criteria
1. Each `header_nav` variant places brand and nav differently: brand-left puts brand and nav on one row at opposite ends, brand-center centres the brand with the nav centred below it, and nav-minimal renders a compact bar clearly different from both. Each `hero` variant differs in structure: hero-split is two columns at desktop width, hero-lede is a left-aligned title with lede, and hero-plain is a title-only band with its own spacing. `columns` and `footer` variants stay distinct.
2. A Playwright test renders every variant of every slot and measures the header band and title band boxes at 1440 and 360. For every pair of variants in a slot, it asserts at least one of brand x, nav row, band height, H1 x or lede column differs by 24px or more at 1440.
3. Assignment for a network is deterministic. For N sites it gives distinct `(header_nav, hero)` pairs while N is at most the number of pairs, and otherwise uses every pair before reusing one. A rerun gives the same assignment. A site with a recorded `variant-assignment.json` keeps it.
4. The changes ship in a new frozen renderer version through `freeze-renderer.ts`, with its fixture expectations recorded. `renderers/1.0.0/`, `renderers/1.0.1/` and their expectations are unchanged, and sites recorded on them still rebuild byte-identically.
5. The satellite fixture network renders on the new version with distinct `(header_nav, hero)` pairs on all four sites, and its network-build audit and comparison pass.
6. The implementation report lists the rehearsal command live-replay can run against its run-13 tree and the measured boxes per site from criterion 2.
7. `bun run test:render-satellite`, `bun run test:renderer-expectations`, `bun run test:renderer-colour`, `bun run test:satellite-fixture-network`, `bun run skills:typecheck`, `bun run hooks:typecheck` and `bun run framework:verify` pass.
