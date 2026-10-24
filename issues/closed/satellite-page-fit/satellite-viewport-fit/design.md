# Design: satellite-viewport-fit

## Binding decisions, verbatim

From issues/chart/satellite-page-fit/forks/fit-rules.md, Taken (A's pick under autopilot, 2026-10-21):

- Q1: 1a, global `img { max-width: 100%; height: auto; }`. Reason: removes the defect class for hero, inline and any future image emitter with one rule. Rejected: scoped photo selectors (reopens the defect for each new emitter). Removes the trap: done-criterion that the site logo's rendered height is unchanged at 360 and 1440. No standing dissent (B withdrew).
- Q2: 2a, no page-level overflow backstop. Reason: fixes causes instead of hiding them from the review gate. Rejected: `overflow-x: hidden/clip` on html/body. Binding: the leaf adds no `overflow` rule on `html`, `body` or `.container`.
- Q3: 3a, `.hero-plain > .container` gains `flex-wrap: wrap` and a row gap, and its direct children get `min-width: 0`, so the desktop row stays when it fits and the photo wraps below the title when it does not. Rejected: breakpoint column (changes tablet layout); wrap alone (fails flexbox automatic minimum). Removes the trap: element-rect done-criteria at 360 and 1440 with a long title.
- Q4: 4a, `createMarkdown` emits `<div class="table-scroll">` before `<table class="text-role-body">` and `</div>` after `</table>`; styles.ts adds `.table-scroll { max-width: 100%; overflow-x: auto; }`. Reason: table keeps native display and semantics, scrolling lives on the wrapper. Rejected: CSS-only `display:block` (unproven semantics), `table-layout: fixed` reflow (unreadable columns, still overflows on long cells), clipping or shortening content.

From issues/chart/satellite-page-fit/forks/release.md, Taken (A's pick under autopilot, 2026-10-21):

- Q1: 1a. The leaf runs `freeze-renderer.ts` after the fixes; generated files (`renderers/<v>/` bundle, copied JSON, closure/runtime metadata, `renderer-expectations/<v>.json`) are in leaf scope and are never hand-edited. The version is the next patch number strictly above both the highest `renderers/` folder on the leaf's base and 1.8.6 (1.8.7 when the base is still at 1.8.4), bumped in `render-sites.ts` `RENDERER_VERSION` and `modules.json` `renderer_version` together. Reason: avoids sharing a number with known consumer-local freezes at no cost. Rejected: 1.8.5 (known collision). Standing note (C): future consumer-local numbers stay a consumer-side risk outside framework.
- Q2: shipped versions and their expectation files stay byte-identical; new proof cases live in the renderer's own browser test, not the fixture network. Already-built consumer sites need their own `renderer_upgrade`; that is recorded in the close text, not leaf work.

From issues/chart/satellite-page-fit/forks/proof.md, Taken (A's pick under autopilot, 2026-10-21):

- Q1: browser geometry in the renderer's own Playwright test, at 360 and 1440, on pages rendered through `renderPage` with the generated stylesheet: hero-image photo, inline photo, hero-plain with photo and a long title, and a wide multi-column table placed below the fold; assertions on document overflow, element rects and the wrapper's own scroll range. New cases sit outside the pairwise separation matrix. Reason: the defect is geometry and this catches it before a freeze. Rejected: CSS string assertions alone, screenshot judgment.
- Q2: no gate integration in this leaf. Reason: the gate judges findings and cannot see CSS geometry. Standing dissent (B): reuse the existing gate path as a downstream-evidence check; A keeps it out because a gate fed pass records proves nothing about fit.

/home/ivan/.akrogon/releases/92dddada7b2d0a1b37fcb3b1bce9993d535bb62b/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the proof is the smallest test at the real boundary, a headless Chromium page built by `renderPage` plus `tokensToStylesheet`, because CSS geometry cannot be shown by a smaller check. It uses the repo's existing Playwright setup and `launchTestBrowser`, with trace on and no video; no runner or new machinery is built. Each new behavior shows one deliberate break turning its test red (for example, removing the wrap rule fails criterion 2, removing the wrapper fails criterion 3). No model or outside call is involved. Tests read the generated stylesheet and rendered DOM, never a hand-copied list of rules. Shipped frozen versions are recorded test inputs and stay untouched.

## Leaf architecture

Owned surfaces, all under `.claude/skills/dev-render-satellite/`:

- `templates/styles.ts::tokensToStylesheet`: add `img { max-width: 100%; height: auto; }`; extend the hero-plain rules with `flex-wrap: wrap`, a row gap, and `min-width: 0` on `.hero-plain > .container > *`; add `.table-scroll { max-width: 100%; overflow-x: auto; }`. Existing `.site-logo` rules stay and win height by class specificity.
- `scripts/render-page.ts::createMarkdown`: `table_open` returns `<div class="table-scroll"><table class="text-role-body">` and `table_close` returns `</table></div>`. `parseBodyBlocks` relies on table tokens forming one block whose HTML concatenates back to `markdownBodyToHtml`; the wrapper opens and closes inside that group. `bodyWithPhotos` inserts inline figures between blocks and is unaffected as long as the table block stays whole.
- `scripts/render-sites.ts` `RENDERER_VERSION` and `modules.json` `renderer_version`: bumped together to the new version.
- `renderers/<new>/` and `test/fixtures/renderer-expectations/<new>.json`: generated by `scripts/freeze-renderer.ts::main`, never hand-edited.
- Browser proof: new cases in the renderer's own tests (extend `test/variant-geometry.test.ts` outside its pairwise matrix, or a sibling test using the same `launchTestBrowser` and `setContent` pattern). Photo and logo fixtures must decode real images: route-fulfill the `/assets/` requests, or give the fixture `PlacedPhoto` a data-URI href with 1600x900 intrinsic size. A failed load collapses the box to the 24x18 broken-image size (C's probe, 2026-10-21: `naturalWidth` 0, `scrollWidth` 360 = `clientWidth` 360), so assertions on unloaded photos pass vacuously and removing the image cap turns nothing red. Scroll lazy inline photos into view and wait for decode before measuring. `PageContext` photo fields come from `templates/context.ts` `PlacedPhoto`. (A,B,C)
- Inline insertion is exercised through `renderPage` with a `PlacedPhoto` targeting the block before or after the table, because `bodyWithPhotos` inserts figures around `parseBodyBlocks` blocks; the existing markdown/block HTML parity check (`parseBodyBlocks` concatenation equals `markdownBodyToHtml`) stays green separately. (A,B)
- Hero-image photos sit in three containers: direct child of `.container` (hero-lede), inside `.hero-text` in a `minmax(0, 2fr)` grid track (hero-split), and a flex item (hero-plain); criterion 1 covers the first two, criterion 2 the third. (A,C)
- Version and drift verification uses the existing `test/record-expectations.ts` default run (closure match, per-version hash reproduction, source drift). (A,B,C)

Consumers of changed state:

- Every page emitted by the new version gets the image cap; hero-background and section-background photos are CSS backgrounds and are unaffected.
- Built HTML from older versions is unchanged; `scripts/render-sites.ts::resolveRendererVersion` keeps pinned sites on their recorded version.
- Open for the plan: whether any satellite gate or test reads emitted body HTML expecting `<table` as a direct child of the body container (search `.claude/skills/test-*` and `.claude/skills/write-satellite-content` before freezing).

Exclusions: rendered-review gate scripts (owned by test-audit-satellite-network, untouched); `srcset`; `<pre>` and long unbreakable words; upgrading already-built consumer sites; any `overflow` rule on `html`, `body` or `.container`; any path under `issues/`.
