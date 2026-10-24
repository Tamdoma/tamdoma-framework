# Plan: satellite-viewport-fit

Debate off (`debate: "no"`): direct synthesis from brief and locked design.

## Decisions

- D1: Global image cap in `tokensToStylesheet`: one line `img { max-width: 100%; height: auto; }`. Replaced elements only; `.site-logo`'s class rule (height fixed, width auto) keeps winning on specificity, so logo height is unchanged at both viewports. (design Q1=1a)
- D2: No `overflow` declaration on `html`, `body` or `.container` anywhere in the emitted stylesheet. `.table-scroll` is a new class, not `.container`. (design Q2=2a)
- D3: Hero-plain row. `.hero-plain > .container` gains `flex-wrap: wrap; column-gap: 1rem; row-gap: 1rem;`; its direct children gain `min-width: 0` and `flex: 1 1 30rem`. The `flex-basis: 30rem` is required by criterion 2, not optional styling: a headless probe (live Chromium, locked Q3 text alone) shows the h1's max-content always claims the full first line, so the photo wraps at 1440 too. With basis 30rem both items fit one 1056px container line at 1440 and the photo wraps below the title at ≤992px; no breakpoint needed. (design Q3=3a, extended to satisfy criterion 2's shared-row result; design prose "the desktop row stays when it fits" already intends this)
- D4: `createMarkdown` emits `<div class="table-scroll">` in `table_open` (before `<table class="text-role-body">`) and `</div>` in `table_close` (after `</table>`); stylesheet adds `.table-scroll { max-width: 100%; overflow-x: auto; }`. `parseBodyBlocks` groups a table's tokens into one block whose `html` already comes from the same renderer, so the wrapper lands inside the block and block-concat parity with `markdownBodyToHtml` holds. (design Q4=4a)
- D5: New frozen version is `1.8.7`: next patch above the highest `renderers/` folder on this base (1.8.4) and above 1.8.6 per the release fork. `RENDERER_VERSION` in `scripts/render-sites.ts` and `renderer_version` in `modules.json` bumped together, then `scripts/freeze-renderer.ts` generates `renderers/1.8.7/` and `test/fixtures/renderer-expectations/1.8.7.json`. Generated files are never hand-edited.
- D6: Open question answered: nothing outside `dev-render-satellite` reads emitted body HTML for `<table` as a direct child. Searched `.claude/skills/test-*` and `.claude/skills/write-satellite-content`: the only `<table` hits are markdown-source readers (`test-verify/scripts/proper-noun-core.ts`) and `cast-satellite-status-report`'s own report emitter. Wrapper is safe.
- D7: Proof lives in one new browser test file `test/viewport-fit.test.ts` beside `variant-geometry.test.ts`, using `launchTestBrowser`, `page.setContent` with the generated stylesheet inlined (same link-replacement pattern), trace on, no video. Photos and the logo are real decoding images via `data:image/svg+xml` URIs carrying `width`/`height` (an SVG with intrinsic size gives `naturalWidth` 1600; confirmed by probe). `img.decode()`/`naturalWidth` is awaited before any rect is read; the lazy inline photo is scrolled into view first. A failed load is caught by the `naturalWidth` assertion, so no assertion passes vacuously.
- D8: Criterion 5 is proved by existing machinery only (freeze script + `record-expectations.ts` + `git diff`/`git grep` observations). No new test machinery.

## Read-first paths

- `.claude/skills/dev-render-satellite/templates/styles.ts` — `tokensToStylesheet`, existing `.hero-plain > .container` and `.site-logo` rules
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` — `createMarkdown` (table_open/table_close), `parseBodyBlocks`, `bodyWithPhotos`, `heroModule`, `photoImg`, `renderPage`
- `.claude/skills/dev-render-satellite/templates/context.ts` — `PlacedPhoto`, `PageContext`, `PageSource` shapes
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `RENDERER_VERSION`
- `.claude/skills/dev-render-satellite/modules.json` — `renderer_version`
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` — freeze entry point
- `.claude/skills/dev-render-satellite/test/variant-geometry.test.ts` — browser-test pattern (`launchTestBrowser`, setContent, tracing)
- `.claude/skills/dev-render-satellite/test/record-expectations.ts` — shipped-version reproduction and source-drift verification
- `.claude/skills/_shared/libraries/browser-owner/index.mjs` — `launchTestBrowser`

## Interfaces

- `tokensToStylesheet(tokens: ParsedTokens): string` — unchanged signature; emits the new rules.
- `createMarkdown()` renderer rules `table_open`/`table_close` — emitted HTML for every table gains one wrapping element; `markdownBodyToHtml` and `parseBodyBlocks` stay byte-consistent with each other.
- `PlacedPhoto` — reused as-is (`page`, `placement: 'hero-image' | 'inline'`, `target: 'hero'` / `'<index>:after'`, `href`, `width`, `height`, `loading`, `alt`, `decorative`).

## Checklist

Serial-solo: U2 depends on U1's shipped source (the freeze bundles it); the plan's units share one wave-ordered serial run.

| Unit | Owns | Depends on |
| --- | --- | --- |
| U1: stylesheet + markdown changes | `templates/styles.ts`, `scripts/render-page.ts` | — |
| U2: version bump + freeze | `scripts/render-sites.ts`, `modules.json`, generated `renderers/1.8.7/**`, `test/fixtures/renderer-expectations/1.8.7.json` | U1 |
| (test) `test/viewport-fit.test.ts` | new file, committed before product code | — |

Docs: no agent or human doc affected; the change set is confined to the renderer skill listed above.

## Criterion → proof mapping

- C1 (hero-lede, hero-split, inline photos fit at 360/1440): `viewport-fit.test.ts` cases render each page via `renderPage`, assert `naturalWidth === 1600` after decode, `document.scrollWidth <= clientWidth + 1` at both viewports, each photo rect inside its content container (`main .container` bounds for hero-lede/inline, `.hero-text` for hero-split) with width equal to the container-allowed width, and `img.height` within 1px of `img.width * 9 / 16`. Command: `bun test ./.claude/skills/dev-render-satellite/test/viewport-fit.test.ts`. Size: minutes. Rerun trigger: any change to emitted img rules, hero markup or the test.
- C2 (hero-plain long title): same file; at 360x800 `photo.y >= title.bottom`, both rects inside `.container`, no doc overflow; at 1440x900 rects overlap vertically, inside `.container`, no doc overflow. Same command/size/trigger.
- C3 (wide table below fold; table + inline photo): same file; no doc overflow at both viewports, `.table-scroll` has `scrollWidth > clientWidth` at 360, every source cell's text present in the rendered `<table>`, `figure.photo-inline` is a sibling after the wrapper (not inside it). Same command/size/trigger.
- C4 (logo height + no overflow property): same file; `.site-logo` rect height measured at 360x800 and 1440x900 for each `header_nav` variant, equal across viewports per variant; stylesheet string scan asserts no `overflow` property inside `html`, `body` or `.container` rule blocks. Same command/size/trigger.
- C5 (new frozen version + reproduction + drift + byte-identity): `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` after the bump creates `renderers/1.8.7/` and `renderer-expectations/1.8.7.json` (halts `RENDERER_VERSION_FROZEN` on collision); `git grep` shows `1.8.7` in both `render-sites.ts` and `modules.json`; `bun run test:renderer-expectations` verifies every shipped version's closure, reproduces recorded fixture hashes and confirms current-source output matches the new frozen version; `git diff --name-only origin/main...HEAD -- .claude/skills/dev-render-satellite/renderers .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations` lists only `1.8.7` paths, proving pre-existing folders/files byte-identical to base. Size: hours for the expectations run? No — minutes (fixture network build + per-version renders, existing runner). Rerun trigger: any renderer source, fixture, or version-file change.

Proof commands use the repo's existing runner (`bun test`, `bun run test:renderer-expectations`, the freeze script, git). No new proof machinery; no model or outside calls; no env values required (`akrogon status` shows no Missing lines).

## Deliberate-break evidence

Removing `img { max-width:100% }` reddens C1 (photo rect exceeds container); removing `flex-wrap`/basis rules reddens C2 (photo beside title at 360); removing `table_open`/`table_close` wrapper or `.table-scroll` CSS reddens C3 (doc overflow at 360); the naturalWidth gate prevents vacuous passes.

Planned red, recorded 2026-10-21 (`check criterion-viewport-fit: 1 implementation/check-criterion-viewport-fit-1792579886262-919260.log`): 10 fail / 2 pass. C1 fails as `hero-lede@360 img width 1600 must equal container-allowed 328` (same shape at 1440, hero-split and inline). C2 fails as `photo top 120 must be at or below title bottom 998.5625` at 360 and `title rect outside container` at 1440. C3 fails as `table-page@360 scrollWidth 487 > clientWidth 360` and `table+photo@360 scrollWidth 1656 > clientWidth 360`. C4's two tests pass on the base, proving only that the base logo and stylesheet were already correct.

## Note for review

Brief/design vs criterion tension resolved by D3: locked Q3 text alone (`wrap` + `min-width: 0`) cannot produce the criterion-2 shared row at 1440 — verified live in headless Chromium. `flex: 1 1 30rem` on children is the minimal addition that yields the criterion's observable result while keeping wrap + min-width:0 from Q3.
