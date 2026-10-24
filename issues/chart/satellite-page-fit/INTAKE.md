# Intake: satellite-page-fit

## Scope

Destination: satellite pages fit the viewport at 360px and 1440px, so photos, the hero-plain banner and comparison tables never make a page scroll sideways (#320, #334, #335). Part of the autopilot handed list (#313-#341). The handed list names this chart without its seeds; A grouped these three by title on 2026-10-21 (all three are sideways-scroll defects in rendered satellite pages), and the chart's opening map confirms or regroups.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#320
- GitHub: Tamdoma/tamdoma-framework#334
- GitHub: Tamdoma/tamdoma-framework#335
- Operator: 2026-10-21 door pane wA:pMT

## Source: operator 2026-10-21 wA:pMT

A new set of issues was pulled. Give me the overview of all of them and What they are all about and if we already tackled them, remove all the issues that were already tackled in the recent merges. Then I will decide whether we go to autopilot mode.

Let's do everything. Continue using slot b and slot c consultants. Do it all on autopilot.

bring them back
it's a must

And consult with them across all charts.

## Source: Tamdoma/tamdoma-framework#320

# Satellite renderer emits photos with no width limit, so every page with a hero-image or inline photo scrolls sideways

Source: Tamdoma/tamdoma-framework#320
URL: https://github.com/Tamdoma/tamdoma-framework/issues/320

Unverified intake.

## Observation
Rendered review failed P1 on every site of a 10-site satellite network (renderer 1.8.4) because pages scroll sideways. Pages with a `hero-image` photo overflow by 1271px at 360 and 344px at 1440. Pages with an `inline` photo overflow by 1311px at 360 and 384px at 1440. The screenshots show the photo at its natural size running past the content column.

The built HTML emits `<img src="/assets/<name>.webp" width="1600" height="900" loading="lazy" ...>` inside `<figure class="photo-inline">` (inline) or with class `hero-photo` (hero-image). The generated `assets/site.<hash>.css` has no rule for `img`, `.photo-inline` or `.hero-photo`, and no `max-width: 100%` on images.

## Location
dev-render-satellite: `scripts/render-page.ts` (`heroModule` uses `photoImg(photo, 'hero-photo')`, inline photos use `<figure class="photo-inline">`), frozen `renderers/1.8.4/render.js`, stylesheet from `scripts/tokens-css.ts`. Found by test-rendered-satellite-batch in blueprint satellite-network-v2, phase network-rendered-review.

## Reproduction
1. Place a photo with placement `hero-image` or `inline` through the photo gate.
2. Build the site with renderer 1.8.4.
3. Open the page at 360px or 1440px wide. The page scrolls horizontally.

Happened on all 10 sites in the network.

## Expected behavior
Placed photos scale to their container, so no page scrolls sideways at any capture width.

## Urgency
Blocks every satellite site that uses hero-image or inline photos: rendered review fails P1 and the network cannot reach deploy. Workaround: Not provided.

## Source: Tamdoma/tamdoma-framework#334

# Satellite hero-plain banner keeps the hero photo beside the title at 360px, so pages scroll sideways and the rendered-review gate halts RENDERED_MODULE_DEFECT

Source: Tamdoma/tamdoma-framework#334
URL: https://github.com/Tamdoma/tamdoma-framework/issues/334

Origin repo: MDConsultingNY/sanara-medicine

Unverified intake.

## Observation

On satellite pages that use the `hero-plain` hero module with a hero-image photo, the photo stays beside the page title at 360px instead of moving below it. The page scrolls sideways.

Seen on network sanara-lodi-2026-q4, renderer 1.8.5:
- site-1 /contact: 44px overflow at 360
- site-10 /turlock: 41px overflow at 360
- site-10 /about-us: 30px overflow at 360

The rendered-review gate (network-review-verify, route rendered-review-verify) then halts:

`HALT: RENDERED_MODULE_DEFECT: site=site-1 slot=hero module=hero-plain url_path=/contact`

## Location

dev-render-satellite renderer: `.claude/skills/dev-render-satellite/templates/styles.ts` and `.claude/skills/dev-render-satellite/scripts/render-page.ts`. Surfaces in blueprint satellite-network-v2 at network-rendered-review and network-review-verify.

## Reproduction

1. Render a satellite site where a page gets hero module `hero-plain` and a `hero-image` photo placement.
2. Capture the page at 360px width.
3. Page width exceeds the viewport. Run the rendered-review gate: it halts RENDERED_MODULE_DEFECT on that page.

Frequency: every hero-plain page with a hero-image photo whose title plus photo is wider than the container (3 of 3 such pages on this network).

## Expected behavior

At narrow widths the hero photo wraps below the title and the page has no horizontal scroll.

## Urgency

Blocks the network at the rendered-review gate. The operator cannot clear it through assignment repair because it is a renderer defect. Workaround: edit `styles.ts` locally and freeze a new renderer version, which then shows up as a local edit on the next framework update.

## Suspected cause

`styles.ts` emits `.hero-plain > .container { display: flex; justify-content: center; }` with no `flex-wrap`. `render-page.ts:296` renders hero-plain as `<section class="hero hero-plain"><div class="container">` + title + `imageHtml`, where `imageHtml` is the `<img class="hero-photo">` elements (line 274). Title and photo are siblings in one non-wrapping flex row, so the photo cannot move to a new line. The `max-width: 100%` rule for `.hero-photo` added for #320 does not help because the row itself is wider than the viewport. Adding `flex-wrap: wrap` to that rule locally (renderer 1.8.6) is the change being tested now. Not yet confirmed by a new capture at the time of filing.

Whose view: agent.

Files read: `.claude/skills/dev-render-satellite/templates/styles.ts`, `.claude/skills/dev-render-satellite/scripts/render-page.ts` (lines 274-299), rendered-review batch log `.spec/testing/logs/test-rendered-satellite-batch/2026-10-20-rendered-review-r2-b1.md`.

Not inspected: the rendered-review gate script that classifies the defect as module_defect. Would disprove: a 360px capture of the 1.8.6 build still overflowing on these pages.

Related reports: Tamdoma/tamdoma-framework#320 (photo width limit, a different rule; its fix is in place here and these pages still overflow). Searched Tamdoma/tamdoma-framework, all states: "hero-plain styles" (limit 5, none), "table overflow", "hero-plain", "overflow 360", "flex-wrap" (limit 10), plus @me reports since 2026-10-18 (limit 30).

## Source: Tamdoma/tamdoma-framework#335

# Satellite comparison pages scroll sideways at 360px because rendered markdown tables have no width limit

Source: Tamdoma/tamdoma-framework#335
URL: https://github.com/Tamdoma/tamdoma-framework/issues/335

Origin repo: MDConsultingNY/sanara-medicine

Unverified intake.

## Observation

Comparison pages on review_or_comparison satellites scroll sideways at 360px. The overflowing element sits below the captured fold, so the rendered review could not see it in the screenshot.

Seen on network sanara-lodi-2026-q4, renderer 1.8.5 (and already on 1.8.4 before the #320 photo fix):
- site-5 comparison page: 165px overflow at 360
- site-6 comparison page: 96px overflow at 360
- site-7 comparison page: 55px overflow at 360

Every comparison page on these three sites contains a markdown `<table>` (e.g. `site-5/07-build/dist/menopause-care-practices-ranked/fezolinetant-versus-paroxetine/index.html`).

## Location

dev-render-satellite renderer: `.claude/skills/dev-render-satellite/scripts/render-page.ts` (markdown table rendering) and `.claude/skills/dev-render-satellite/templates/styles.ts` (site stylesheet). Surfaces at network-rendered-review P1 and blocks network-review-verify.

## Reproduction

1. Write a comparison page body with a multi-column markdown table (typical for "X versus Y" pages).
2. Render the site and capture the page at 360px.
3. Page width exceeds the viewport.

Frequency: 3 of 3 sites with comparison pages on this network.

## Expected behavior

Wide tables scroll inside their own box (or reflow) and the page itself has no horizontal scroll at 360px.

## Urgency

P1 rendered-review fail on every comparison page with a wide table, which blocks the network gate. Content edits to narrow the table are not a reliable workaround. Workaround used here: add a table rule to `styles.ts` locally and freeze a new renderer version, which shows up as a local edit on the next framework update.

## Suspected cause

`render-page.ts:94` renders markdown tables as a bare `<table class="text-role-body">` with no wrapper, and `styles.ts` has no rule for `table` at all. A table's minimum width is the sum of its columns' minimum content widths, so a multi-column comparison table is wider than a 360px container and widens the page. Being tested locally (renderer 1.8.6): `table { display: block; max-width: 100%; overflow-x: auto; }`. Not yet confirmed by a new capture at the time of filing. That the tables are the overflowing element is inferred from their presence on every affected page and absence of other wide elements in the captures, not measured directly.

Whose view: agent.

Files read: `.claude/skills/dev-render-satellite/scripts/render-page.ts` (lines 88-100), `.claude/skills/dev-render-satellite/templates/styles.ts`, built pages under `site-5`, `site-6`, `site-7` `07-build/dist`, rendered-review batch logs `.spec/testing/logs/test-rendered-satellite-batch/2026-10-20-rendered-review-r1-b1.md` and `-r2-b1.md`.

Not inspected: per-element bounding boxes at 360px. Would disprove: a 1.8.6 capture of these pages still overflowing.

Related reports: Tamdoma/tamdoma-framework#320 (photo width limit, different element, already fixed locally and these pages still overflow). Tamdoma/tamdoma-framework#334 (hero-plain flex row overflow, different module). Searched Tamdoma/tamdoma-framework, all states: "renderer table" (limit 5), "table overflow", "comparison table", "overflow 360" (limit 10), plus @me reports since 2026-10-18 (limit 30).
