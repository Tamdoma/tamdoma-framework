# Brief: satellite-viewport-fit

## What

The satellite renderer stops three elements from widening the page: placed photos (hero-image and inline), the hero-plain banner's title-plus-photo row, and markdown tables. The fix is a global image size cap, a wrapping hero-plain row, and a scroll wrapper around each table, then a new frozen renderer version. Rendered pages have no horizontal scroll at 360px and 1440px.

## Why

Rendered review fails P1 on every satellite page with a hero-image or inline photo (#320), every hero-plain page whose title plus photo is wider than the container (#334), and every comparison page with a wide table (#335), which halts networks at the rendered-review gate. Consumers have been working around it with local styles.ts edits and local renderer freezes.

## Done-criteria

Each photo below has loaded and decoded a real 1600x900 image (`naturalWidth` 1600) before its geometry is measured, and "no horizontal overflow" means document `scrollWidth` is at most `clientWidth + 1`. (A,B,C)

1. Rendered through `renderPage` with the generated stylesheet in headless Chromium at 360x800 and 1440x900, a hero-lede page and a hero-split page each with a 1600x900 hero-image photo, and a page with a 1600x900 inline photo, have no horizontal overflow; each photo's rect lies inside its content container, its rendered width equals the width that container allows, and its rendered width-to-height ratio matches 1600:900 within 1px of height. (A,B,C)
2. A hero-plain page with a hero-image photo and a title long enough to fill the 360px container: at 360x800 the photo's top is at or below the title's bottom, neither rect extends past the container, and the page has no horizontal overflow; at 1440x900 the title and photo share one row (their rects overlap vertically), neither rect extends past the container, and the page has no horizontal overflow. (A,C)
3. A page whose body holds a wide multi-column markdown table below the first viewport has no horizontal overflow at 360x800 and 1440x900; at 360x800 the table's `.table-scroll` wrapper has `scrollWidth` greater than `clientWidth` and every source cell's text appears in the rendered table. On a page with both a markdown table and a placed inline photo, the complete table stays inside its scroll wrapper, the photo stays outside the table and wrapper at its requested block position, and the page has no horizontal overflow at either viewport. (A,B)
4. The site logo, loaded from a real image, renders at the same height at 360x800 and 1440x900 for each header variant as it does on the base, and the generated stylesheet declares no `overflow` property on `html`, `body` or `.container`. (A,B)
5. A new frozen renderer version exists, produced by `scripts/freeze-renderer.ts`, numbered the next patch above both the highest `renderers/` folder on the leaf's base and 1.8.6; `RENDERER_VERSION` in `scripts/render-sites.ts` and `renderer_version` in `modules.json` name it; every shipped renderer version still reproduces its recorded fixture hashes and passes closure verification, and output from current source matches the new frozen version exactly; every pre-existing `renderers/<v>/` folder and `test/fixtures/renderer-expectations/<v>.json` file is byte-identical to the base. (A,B,C)
