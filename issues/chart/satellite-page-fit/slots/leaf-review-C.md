# Leaf review: satellite-viewport-fit draft (slot C, implementer view)

Disagreements only. Draft lines not named here are accepted.

## D1: The no-image-server proof passes vacuously and cannot meet criterion 1

Target, design.md, Leaf architecture: "Photo boxes size from the emitted `width`/`height` attributes, so no image server is needed".

That is false once the load fails, which it always does in a `setContent` page whose photo `src` is `/assets/<name>.webp`. I probed it in headless Chromium through the repo's own `launchTestBrowser`: viewport 360x800, `.container` as generated, `img { max-width: 100%; height: auto; }`, one `<img src="/assets/nope.webp" width="1600" height="900">`. Result after load settled: rect 24x18, `naturalWidth` 0, `complete` true, `scrollWidth` 360 equal to `clientWidth` 360. The failed image collapses to the broken-image box. Three consequences:

1. Criterion 1's ratio clause ("rendered width-to-height ratio matches 1600:900 within 1px of height") can never pass for an unloaded photo.
2. Criterion 1's overflow clause passes with or without the image cap, because the box is 24px either way. The design's deliberate-break-red requirement fails for the central behavior: removing the `img` rule turns nothing red.
3. Criterion 2's wrap check is weakened the same way: a 24px photo fits beside almost any title, so "photo top at or below title bottom" depends on the fixture title alone, not on photo sizing.

Proposed replacement for the design line: "Photo fixtures must actually decode an image (route-fulfill the `/assets/` request, serve the page locally, or give the fixture `PlacedPhoto` a data-URI href with 1600x900 intrinsic size); a failed load collapses the box to 24x18 and the geometry assertions pass vacuously."

Proposed addition to brief criterion 1: "each photo has decoded (`naturalWidth` 1600) and its rendered width equals the width its container allows, so removing the size cap makes the same page overflow."

Evidence: [better-than-training] live probe, `.claude/skills/_shared/libraries/browser-owner/index.mjs` `launchTestBrowser` with `@playwright/test` chromium, `setContent` page as described, run 2026-10-21, output `{"w":24,"h":18,"naturalWidth":0,"complete":true,"scrollW":360,"clientW":360}`. [better-than-training] `.claude/skills/dev-render-satellite/scripts/render-page.ts` `photoImg` (emits `src` from `PlacedPhoto.href` plus width/height attributes), read 2026-10-21.

## D2: Criterion 5 names a test file

Target, brief.md criterion 5: "the `test/record-expectations.ts` default run passes for every shipped version and source drift".

A done-criterion must state the outcome, not the runner. Naming the file also leaves the checker guessing which of its modes and side effects count.

Proposed replacement: "every shipped renderer version still reproduces its recorded fixture hashes on the running Bun, and output from current source matches the new frozen version exactly (no source drift)".

Evidence: [operator] leaf-review-brief-C.md check list (no criterion names a test file, assertion or test count), read 2026-10-21. [better-than-training] `.claude/skills/dev-render-satellite/test/record-expectations.ts` header comment describing default mode (closure match, per-version hash reproduction, runtimes check), read 2026-10-21.

## D3: Criterion 2 never observes the binding desktop-row requirement

Target, brief.md criterion 2: "at 1440x900 the document has no horizontal overflow".

The taken fork binds more: "the desktop row stays when it fits and the photo wraps below the title when it does not". As written, an implementation that always stacks the photo below the title passes every criterion while breaking that decision. Nothing at 1440 observes the row.

Proposed replacement for the 1440 clause: "at 1440x900 the title and photo share one row (their rects overlap vertically), neither rect extends past the container, and the document has no horizontal overflow".

Evidence: [operator] issues/chart/satellite-page-fit/forks/fit-rules.md, Taken Q3, read 2026-10-21. [better-than-training] `.claude/skills/dev-render-satellite/scripts/render-page.ts` `heroModule` hero-plain branch (title and photo are siblings in one container), read 2026-10-21.

## D4: Criterion 1 demands exact scrollWidth equality; the repo's own smoke allows 1px

Target, brief.md criterion 1: "each have document `scrollWidth` equal to `clientWidth`".

`scrollWidth` is rounded up to an integer, so subpixel layout can report `clientWidth + 1` on a page that does not scroll. The existing renderer browser test encodes exactly that tolerance. Exact equality risks failing a correct implementation on rounding, and criteria 2 and 3 already use the looser "no horizontal overflow" phrasing, so the contract is internally inconsistent.

Proposed replacement: "each have document `scrollWidth` no more than `clientWidth + 1`".

Evidence: [better-than-training] `.claude/skills/dev-render-satellite/test/variant-geometry.test.ts`, mobile 360x800 smoke (`box.scrollWidth <= box.clientWidth + 1`), read 2026-10-21. [practitioner] integer rounding of scrollWidth against fractional layout widths.

## D5: Criterion 1 does not say which hero variants carry the hero-image page

Target, brief.md criterion 1: "a page with a 1600x900 hero-image photo".

Hero-image photos land in three different containers: direct child of `.container` (hero-lede), inside `.hero-text` in a `minmax(0, 2fr)` grid track (hero-split), and as a flex item (hero-plain, covered by criterion 2). As written, the implementer guesses, and testing hero-lede alone satisfies the words while the grid-track placement stays unproven.

Proposed replacement: "a page with a 1600x900 hero-image photo under hero-lede and a page with one under hero-split (hero-plain is criterion 2)".

Evidence: [better-than-training] `.claude/skills/dev-render-satellite/scripts/render-page.ts` `heroModule` (three hero branches placing `imageHtml` differently), read 2026-10-21. [better-than-training] `.claude/skills/dev-render-satellite/templates/styles.ts` `tokensToStylesheet` (`.hero-split .hero-split-grid` tracks), read 2026-10-21.
