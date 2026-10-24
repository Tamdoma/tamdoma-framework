# Brief: variant-pool

## What

The satellite renderer gains new layout modules so the (hero x columns) pool and the (header_nav x footer) pool each hold at least 16 pairs, every module renders visibly distinct from its slot siblings, and the result ships as a new frozen renderer version made by `scripts/freeze-renderer.ts`. It bases on `satellite-viewport-fit`'s merged renderer source and frozen version, which it consumes as its base.

## Why

Networks come in 5, 10 or 15 sites, but both pair pools hold 6 pairs, so the network spread halts `VARIANT_SPREAD_EXHAUSTED` at 10 and 15 sites and rendered review fails every site pair sharing a pair (#321). The report also says hero-plain and hero-lede look alike.

## Done-criteria

1. In the new version's `modules.json`, `hero` x `columns` and `header_nav` x `footer` each hold at least 16 pairs, and the network spread assigns 15 sites distinct pairs on both axes with no halt; the package-size guard fails when either variant pair pool is one pair short of the largest `package.size`.
2. Every module in the new table renders through `renderPage` with the generated stylesheet in headless Chromium at 360x800 and 1440x900 with document `scrollWidth` at most `clientWidth + 1`. At 1440x900, each pair of modules within the `header_nav`, `hero`, `columns` and `footer` slots differs by at least 24px in a named composition element's position or size (the existing header and hero rects, plus named columns and footer rects), with other slots and content held constant; hero separation also holds with an empty meta description; the `hierarchy` pair keeps its structural difference (breadcrumbs only under `deep-nav` below depth 0). The module lists the proof iterates come from the new version's `modules.json`. (A,B,C)
3. A new frozen version exists, the next minor version above the highest `renderers/` folder on the leaf's base; `RENDERER_VERSION` in `scripts/render-sites.ts` and `renderer_version` in `modules.json` name it; output from current source matches the new frozen version exactly; every shipped version still reproduces its recorded expectations and passes closure verification; every pre-existing `renderers/<v>/` folder and `test/fixtures/renderer-expectations/<v>.json` file is byte-identical to the base.
4. The rendered-review reviewer rule names every module of the new version where it lists header/nav, hero and footer compositions.
