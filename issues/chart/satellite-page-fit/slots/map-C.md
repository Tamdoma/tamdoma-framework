# Territory map: satellite-page-fit (slot C, blind)

Destination: satellite pages fit the viewport at 360px and 1440px. Photos (#320), the hero-plain banner (#334), and comparison tables (#335) never make a page scroll sideways.

Evidence tiers used below: `operator` = intake words, unverified. `better-than-training` = read in this repo or a primary web source on 2026-10-21, source named. `practitioner` = experienced judgment. `model-knowledge` = from training, no primary source fetched.

## 1. Grouping and already-fixed status

- F1: None of the three is fixed on framework main. `tokensToStylesheet` in `.claude/skills/dev-render-satellite/templates/styles.ts` emits no rule for `img`, `.hero-photo`, `.photo-inline`, or `table`, and no `overflow-x` anywhere. `.hero-plain > .container` is `display: flex; justify-content: center;` with no wrap, gap, or min-width handling. [better-than-training: styles.ts `tokensToStylesheet`, read 2026-10-21]
- F2: Main is at renderer 1.8.4. The 1.8.5/1.8.6 fixes named in #334 and #335 are local edits in the sanara-medicine repo and do not exist here. [better-than-training: `RENDERER_VERSION = "1.8.4"` in scripts/render-sites.ts, `renderer_version` in modules.json, `renderers/` directory tops at 1.8.4, read 2026-10-21; operator: INTAKE.md #334/#335]
- F3: The three belong in one chart. Same destination, same two source files, same freeze event, same proof method. They are three different mechanisms, so one chart does not mean one leaf (see section 5):
  - #320: `photoImg` emits `width`/`height` attributes (1600px class) and nothing caps the rendered size, in `heroModule` (class `hero-photo`) and `bodyWithPhotos` (`figure.photo-inline`). [better-than-training: scripts/render-page.ts `photoImg`, `heroModule`, `bodyWithPhotos`, read 2026-10-21]
  - #334: hero-plain puts the title and the photo as siblings in one non-wrapping flex row. [better-than-training: render-page.ts `heroModule` hero-plain branch; styles.ts hero-plain rules, read 2026-10-21]
  - #335: markdown tables emit as a bare `<table class="text-role-body">` with no wrapper and no table CSS. [better-than-training: render-page.ts `createMarkdown` `table_open` rule, read 2026-10-21]
- F4: Current tests cannot catch any of the three. The browser geometry test's fixture context carries no photos and its body is one line with no table, and it asserts overflow only at 360px while the 1440px checks assert pairwise separation, not overflow. [better-than-training: test/variant-geometry.test.ts `fixtureCtx`, `SOURCE`, `runMatrix`, read 2026-10-21]

## 2. Material forks

### D1: Scope of the image rule (#320)

- O1: One general rule, `img { max-width: 100%; height: auto; }`. Covers hero photos, inline photos, the site logo, and markdown-authored images (markdown-it's default image rule emits bare `<img>`), plus any future placement. Removes the whole class of defect.
- O2: Scoped rules only for `.hero-photo` and `.photo-inline img`. Smaller blast radius now. Every future image emission reopens the defect.
- What breaks: `.site-logo` sets its own height and width with class specificity, which beats an element rule, so O1 should not disturb the logo. `height: auto` is required so a capped width does not keep the attribute height. The emitted width/height attributes give the box its aspect ratio before load. [better-than-training: styles.ts `.site-logo` rule, render-page.ts `photoImg`, read 2026-10-21; MDN aspect-ratio, `auto` uses the intrinsic ratio of replaced elements, https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/aspect-ratio, read 2026-10-21]
- Recommendation: O1. [practitioner]

### D2: Page-level containment backstop

- O1: Add `overflow-x: hidden` or `clip` on `html`/`body` as a safety net. Hides every present and future sideways scroll.
- O2: No backstop. Fix each cause.
- What breaks: O1 masks the rendered-review signal instead of removing the defect, clips content a visitor then cannot reach, and `overflow` on an ancestor is known to interfere with `position: sticky`, which the pinned header and topbar rely on. I found no primary source for the sticky interaction today, so that part is unverified. [model-knowledge; better-than-training for sticky use: styles.ts `header.site-header[data-behaviour="pinned"], .site-topbar { position: sticky; ... }`, read 2026-10-21]
- Recommendation: O2. [practitioner]

### D3: Hero-plain fix shape (#334)

- O1: `flex-wrap: wrap` only on `.hero-plain > .container`. This is the local change in #334, unconfirmed by a capture at filing time. [operator: INTAKE.md #334]
- O2: Wrap plus `min-width: 0` discipline on the items and a row gap, following the header rules already in styles.ts (`.site-header:not(.brand-center) > .container { flex-wrap: wrap; row-gap: 0.25rem; }` plus `min-width: 0` on header items). [better-than-training: styles.ts header rules, read 2026-10-21]
- O3: Stack to one column under a breakpoint, like `.hero-split .hero-split-grid` does at 48rem. [better-than-training: styles.ts, read 2026-10-21]
- Why O1 alone is not proven: a flex item's automatic minimum size is content-based when overflow is not scrollable, so a single item wider than the container (an uncapped photo, or a title with one long unbreakable word) can still overflow its line after wrapping. Wrap only helps once D1 caps the photo, and the title case needs `min-width: 0` or a stack. [better-than-training: CSS Flexible Box Layout spec section 4.5, Automatic Minimum Size of Flex Items, https://www.w3.org/TR/css-flexbox-1/, read 2026-10-21; MDN flex-wrap, items forced onto one line or allowed to wrap onto multiple lines, https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/flex-wrap, read 2026-10-21]
- What breaks: at 1440px the photo beside the title is the current design and #334 only asks for below-title at narrow widths, so any option must keep the desktop row when it fits. O1 and O2 do. O3 changes layout at tablet widths too.
- Recommendation: O2, proven by browser measurement with a long title, not by trusting the intake's local test. [practitioner]

### D4: Table containment (#335)

- O1: CSS-only, `table { display: block; max-width: 100%; overflow-x: auto; }`. The local change in #335, unconfirmed at filing time. No HTML change. [operator: INTAKE.md #335]
- O2: Wrapper markup. `createMarkdown` emits a scroll wrapper div around the table, and styles.ts gives the wrapper `overflow-x: auto; max-width: 100%`. The table keeps its own display and layout.
- O3: Reflow with `table-layout: fixed` plus word breaking. Comparison columns become narrow and hard to read, and long unbreakable cell content can still overflow. [practitioner]
- Tradeoffs: O1 is one rule, but `display: block` on a table is reported to drop table semantics for assistive technology in some browsers. I found no primary source for that today, so treat it as unverified. O2 avoids needing that proof, at the cost of changing emitted HTML for every table page. The byte-concatenation invariant in `parseBodyBlocks` (concatenating block html reproduces `markdownBodyToHtml`) survives O2 only if the wrapper opens and closes inside the table's own token group, which `table_open`/`table_close` emission does. [model-knowledge for the assistive-technology claim; better-than-training: render-page.ts `createMarkdown`, `parseBodyBlocks`, read 2026-10-21]
- Open probe for either option: does anything downstream select or count emitted tables (the satellite audit skills)? Grep before choosing O2. I did not inspect the audit's table handling.
- Recommendation: O2. O1 is acceptable only if the leaf proves the semantics concern false. [practitioner]

### D5: Frozen renderer version and shipped versions

- Mechanics: bump `RENDERER_VERSION` in scripts/render-sites.ts and `renderer_version` in modules.json, then run scripts/freeze-renderer.ts. It refuses to overwrite an existing `renderers/<version>/render.js`, bundles the current TypeScript, writes closure.json, and records expectations only when the expectations file is absent. Shipped versions are self-contained bundles and stay untouched. The default expectations run replays every shipped version against the fixture network and must keep passing byte-for-byte. [better-than-training: scripts/freeze-renderer.ts `main`, test/record-expectations.ts header and default mode, read 2026-10-21]
- Existing sites do not get the fix by merging. A site with a prior build record keeps its recorded renderer version, fresh sites get the current version, and only an explicit renderer_upgrade intent moves a built site. [better-than-training: scripts/render-sites.ts `resolveRendererVersion`, read 2026-10-21]
- Fork: which number? Framework's next is 1.8.5, but sanara-medicine already froze local 1.8.5 and 1.8.6 with different content, and #334/#335 say those local edits surface on the next framework update. Shipping a different framework 1.8.5 into a repo that has its own 1.8.5 needs an answer from whoever runs that update path. I cannot resolve this from framework code.
- Risk control: never edit `renderers/*/render.js` (also a brief lock: TypeScript only). Prefer proof fixtures that render in memory over adding sites or pages to the fixture network, because changing the fixture network changes every shipped version's expected hashes and forces re-recording across all versions. [practitioner; mechanism: record-expectations.ts default mode verifies every shipped version, read 2026-10-21]

### D6: How the fix is proven

- O1: String assertions that the stylesheet and HTML contain the new rules. Cheap, and proves nothing about layout.
- O2: Extend the renderer's own browser geometry test. Render pages with a 1600px hero-image photo, an inline photo, a hero-plain photo with a long title, and a wide multi-column table. At 360px and 1440px assert page overflow is zero, the hero-plain photo sits below the title at 360px, and the table's scroll box is wider than its visible box while the page does not overflow.
- O3: Rely on the downstream rendered-review gate. That gate already measures overflow at both widths through the shared page-measure library, but it runs outside this repo's renderer tests, which is how all three defects escaped. [better-than-training: .claude/skills/_shared/libraries/page-measure.mjs `VIEWPORTS = [360, 1440]`, `EXPR_OVERFLOW`, read 2026-10-21]
- Measurement caution: `scrollWidth - clientWidth` has a blind spot for overflow inside `overflow: visible` flex rows, where content rects must be compared against the container rect instead. Page-measure already contains that pattern for the header. The hero-plain probe should assert element rects, not page width alone. [better-than-training: page-measure.mjs `EXPR_HEADER_FIT` and its comment, read 2026-10-21]
- The repo lesson points the same way: run rendered-review checks in the renderer's tests and run a thin real pipeline from the first leaf, instead of deferring integration to the last leaf. [better-than-training: learnings/LESSONS.md, 2026-09-29 integration-deferred line, read 2026-10-21]
- Recommendation: O2 as the leaf gate, with the existing expectations and site-nav suites as regression cover. String assertions may be added but cannot be the proof. [practitioner]

## 3. Practitioner questions

- Q1: Responsive image files. `PlacedPhoto` carries one href plus width and height, and `photoImg` emits no `srcset` or `sizes`. Capping display width still ships the 1600px file to phones. That is a performance defect, not a fit defect. Keep it out of this chart. [better-than-training: templates/context.ts `PlacedPhoto`, render-page.ts `photoImg`, read 2026-10-21; MDN Responsive images on `srcset`/`sizes`/`<picture>`, https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Responsive_images, read 2026-10-21]
- Q2: Are there other intrinsic-width emitters? Yes. Fenced code emits `<pre>` with no overflow rule, so a long code line overflows the same way. Long unbreakable words and URLs in prose are the same class. Raw HTML, iframes, and video cannot enter, since page markdown halts on raw tags and markdown-it runs with `html: false`. The destination names photos, the banner, and tables only, so `<pre>` is a scope question for slot A, not an assumption. [better-than-training: render-page.ts `createMarkdown` fence rule, `assertNoRawHtml`, styles.ts (no `pre` rule), read 2026-10-21]
- Q3: Do hero-background and section-background photos overflow? They are CSS background images, which do not size their box, so they cannot widen the page. No work needed. [practitioner; better-than-training for emission: render-page.ts `heroModule` backgroundAttr, `bodyWithPhotos` section wrapper, read 2026-10-21]
- Q4: Tables and photos inside the two-column layout. The grid tracks already use `minmax(0, ...)`, so tracks cannot grow, but content can spill out of a track visually. D1 and D4 fix the content inside the column. Include one two-column case in the D6 proof, or state why the single-column case covers it. [better-than-training: styles.ts `.layout-two-col`, read 2026-10-21; practitioner for the spill behavior]
- Q5: Does D4 option O2 (wrapper markup) break any downstream reader of emitted table HTML in the audit or review skills? Uninspected. Probe in the leaf before choosing.
- Q6: Which renderer version number, given sanara-medicine's local 1.8.5 and 1.8.6? See D5. Needs an answer outside the leaf.
- Q7: If the geometry fixture gains photos for every header and hero combination, photo height changes hero heights and can disturb the pairwise 24px separation assertions at 1440px. Keep the new photo and table cases separate from the pairwise matrix. [better-than-training: test/variant-geometry.test.ts separation tests, read 2026-10-21; practitioner]

## 4. Pitfalls and what removes each

- R1: Fix merges but built sites stay pinned to 1.8.4 and keep failing review. Remover: a chart done-criterion naming the operator step, a renderer_upgrade for affected networks. Mechanism in D5.
- R2: `flex-wrap: wrap` alone still overflows with a long title or before D1 lands. Remover: D3 option O2 plus the long-title browser probe as a done-criterion.
- R3: `display: block` tables lose semantics or layout quirks appear months later. Remover: D4 option O2 (wrapper), which never changes the table's own display.
- R4: The overflowing table sits below the fold, so screenshot review misses it, as #335 reports. Remover: numeric overflow and rect assertions in D6, never screenshot judgment. [operator: INTAKE.md #335]
- R5: A version bump in only one of render-sites.ts and modules.json, or a freeze attempted over an existing version. Remover: leaf done-criterion to grep both literals and run the freeze fresh. The freeze script halts on overwrite, which catches half of this. [better-than-training: freeze-renderer.ts `main`, read 2026-10-21]
- R6: New fixture-network content forces re-recording expectations for every shipped version. Remover: keep new cases in the in-memory geometry test (D5).
- R7: Proof only at 360px. #320 overflows at 1440px too, because a 1600px photo exceeds the 68rem container. Remover: assert overflow at both widths in D6. [operator: INTAKE.md #320; better-than-training: styles.ts `.container { max-width: 68rem; ... }`, read 2026-10-21]
- R8: A page-level `overflow-x: hidden` gets added later as a shortcut and silently hides the next defect from the review gate. Remover: settle D2 as no backstop in this chart, in writing.

## 5. Recommended leaf split

Two leaves. One leaf for all three was considered and rejected: the table wrapper changes emitted HTML and has downstream readers to check (Q5), while the photo and hero fixes are CSS-only. Holding the photo fix, which blocks every photo page at P1, behind the table decision buys nothing.

- L1: Photo fit (#320 and #334 together). D1 general image rule, D3 hero-plain wrap with min-width handling, browser proof cases per D6 for hero-image and inline photos across hero variants at 360px and 1440px, hero-plain photo below the title at 360px, then freeze the new renderer version. #334 depends on #320's rule (wrap without the width cap still overflows, and the cap without wrap still overflows per #334), so they are one leaf and one independently checkable outcome: no photo page scrolls sideways.
- L2: Table fit (#335). Settle D4 (recommend wrapper), emit wrapper markup and CSS, prove a wide table scrolls inside its box at 360px with zero page overflow and a narrow table is unchanged at 1440px, keep the `parseBodyBlocks` byte-concatenation tests green, freeze the next version. Independently checkable outcome: no table page scrolls sideways.
- Dependency: code-independent, freeze-serialized. Both leaves bump the renderer version and freeze, and the freeze refuses to overwrite, so the second leaf to land bumps again. Run L1 first because it unblocks more pages. If slot A insists on one freeze, merge into one leaf with three done-criteria and sequence the work photo, hero, table with the browser probe after each step.

## 6. Evidence index

All repo sources read 2026-10-21 on framework main.

- Intake, operator words and GitHub #320, #334, #335 verbatim: issues/chart/satellite-page-fit/INTAKE.md [operator]
- `.claude/skills/dev-render-satellite/templates/styles.ts`, `tokensToStylesheet`: no img, photo, or table rule; hero-plain flex row; header wrap and min-width precedent; sticky chrome; 68rem container [better-than-training]
- `.claude/skills/dev-render-satellite/scripts/render-page.ts`, `createMarkdown`, `photoImg`, `heroModule`, `bodyWithPhotos`, `parseBodyBlocks`, `assertNoRawHtml`: emission shapes for tables, photos, heroes [better-than-training]
- `.claude/skills/dev-render-satellite/scripts/tokens-css.ts`: contrast and token parsing only, contains no layout rules, so the fix surface is styles.ts, not tokens [better-than-training]
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts`, `RENDERER_VERSION`, `resolveRendererVersion`: current version 1.8.4, per-site version pinning [better-than-training]
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`, `main`: freeze mechanics and overwrite refusal [better-than-training]
- `.claude/skills/dev-render-satellite/test/record-expectations.ts`, header and default mode: every shipped version replayed against fixtures [better-than-training]
- `.claude/skills/dev-render-satellite/test/variant-geometry.test.ts`, `fixtureCtx`, `SOURCE`, `runMatrix`: the existing 360px overflow smoke and why it misses all three defects [better-than-training]
- `.claude/skills/_shared/libraries/page-measure.mjs`, `VIEWPORTS`, `EXPR_OVERFLOW`, `EXPR_HEADER_FIT`: downstream gate measurement at 360/1440 and the flex-row scrollWidth blind spot [better-than-training]
- `learnings/LESSONS.md`, 2026-09-29 integration-deferred line: run rendered-review checks in the renderer's tests from the first leaf [better-than-training]
- MDN flex-wrap, https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/flex-wrap, read 2026-10-21 [better-than-training]
- CSS Flexible Box Layout spec section 4.5, https://www.w3.org/TR/css-flexbox-1/, read 2026-10-21 [better-than-training]
- MDN aspect-ratio, https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/aspect-ratio, read 2026-10-21 [better-than-training]
- MDN Responsive images, https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Responsive_images, read 2026-10-21 [better-than-training]
- No primary source found today for two claims, marked model-knowledge where used: `display: block` on tables dropping assistive-technology semantics, and ancestor `overflow` interfering with sticky positioning.

Bottom line: none of the three reports is fixed on framework main, all three belong in this chart, and the work is two leaves (photo plus hero-plain, then tables) serialized only by the renderer freeze. The proof that matters is browser measurement inside the renderer's own tests at 360px and 1440px.
