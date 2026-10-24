# open-menu-surface (#382)

## Question

Q1. What surface should the open phone menu paint so its "× Menu" toggle never draws over the header brand, name or logo, on every menu kind (drawer, overlay, sheet) and header variant (brand-left, brand-center, brand-right, plus pinned-bar topbar)?
- (a) the open menu owns an opaque full-viewport surface that includes the toggle row, and the per-variant `align-items` overrides go;
- (b) the open panel starts below the header using a measured header offset, leaving the header visible;
- (c) another shape.

Q2. What proves it: which existing test or browser suite is extended, across which menu kinds, header variants and brand lengths (longest brand text and a logo), and which measured fields of the rendered-review `menu-open` capture judge it?

### Carries

- `.claude/skills/dev-render-satellite/templates/styles.ts` phone media query: `.site-menu[open] { position: fixed; inset: 0; z-index: 60; display: flex; flex-direction: column; align-items: flex-end; }`, brand-right/brand-center `align-items` overrides, `.site-menu > summary { position: relative; z-index: 2 }`, nav alone carries `bg-surface-card`.
- `test/phone-chrome.test.ts` checks open links vs toggle and closed brand fit, not open toggle vs brand.
- Rubric `menu-open` capture fields (rendered-satellite-review.md Step 2, "State captures") and the capture producer in `test-audit-satellite-network/scripts/prepare-rendered-review.ts`.
- Current renderer `RENDERER_VERSION = "1.11.1"` (`scripts/render-sites.ts`); leaf renderer-pair-release merged 2026-10-24, so no in-flight freeze to wait on.
- Shared opening map section "#382 phone menu toggle over brand".

## Findings

Full notes: ../slots/forks-B.md, ../slots/forks-C.md, merged ../slots/forks-merged.md section "open-menu-surface (#382)", rebuttals ../slots/forks-rebuttal-B.md, ../slots/forks-rebuttal-C.md (R2).

- better-than-training, `templates/styles.ts` `tokensToStylesheet` phone query, read 2026-10-24: `.site-menu[open]` is fixed `inset:0` z-60 with no background; only the nav (`render-page.ts` `navList`) carries `bg-surface-card`; summary is `position: relative; z-index: 2`, transparent. (A,B,C)
- better-than-training, `test/phone-chrome.test.ts`, read 2026-10-24: longest-brand fit at 320/360/390 while closed (`brandFitEval`), open-menu tap, Escape, focusout and JS-off per kind; nothing checks open toggle vs brand. (B,C)
- better-than-training, rubric "State captures" `menu-open` fields and `page-measure.mjs` `menu_open`: none measure brand under toggle. (B,C)
- practitioner-adjacent, learnings/LESSONS.md 2026-09-29 last-leaf integration lesson: run rendered-review checks in the renderer's own tests. (A)
- B rebuttal: keep 320 in the matrix; a centre hit test alone does not prove container coverage. C R2: C's pick was full opaque surface; the drawer side area was only a pitfall remover, not a seat difference.

## Taken

A's pick (autopilot), 2026-10-24.

Q1: (a). The open `.site-menu[open]` container paints one opaque viewport surface with an existing stamped surface class (no new colour literal), covering the toggle row; the brand-right and brand-center `align-items` overrides go and the toggle stays in the top row at one edge. Cost: brand hidden while the menu is open; drawer's side area turns opaque. Rejected: (b) measured header offset, which goes stale with brand wrap, logo and pinned-bar (A,B,C); (c) an opaque toggle box only, which leaves cut brand text beside it (B,C). Binding: toggle glyph and label keep a stamped foreground on the surface in light and dark; existing tap-close, Escape, focusout and JS-off tests pass unedited; pinned-bar topbar menu covered.

Q2: extend `dev-render-satellite/test/phone-chrome.test.ts` inside its existing browser fixtures, no new rendered-review measured field. With the menu open: the container's computed background is the opaque stamped surface and its box covers the viewport including the toggle row; hit tests at the brand text and logo return the open menu or its descendants, never a header or topbar node; the toggle stays readable and tappable and closing restores the brand fit. Matrix: drawer, overlay, sheet x brand-left, brand-center, brand-right, nav-minimal x static, pinned, pinned-bar x `LONG_NAME` and the logo fixture, at 320, 360 and 390. Red first on the current CSS for brand-center longest brand. Reason: the regression suite already owns this chrome; a measured field would couple the renderer to the rubric's paid re-record. (A,B,C; 320 and container coverage from B's rebuttal)

Standing dissent: none.

Clarification 2026-10-24 (A, from leaf review B and C, ../slots/leaf-review-B.md, ../slots/leaf-review-C.md): "an existing stamped surface class" means the existing stamped surface's background and foreground aliases, applied by CSS or markup; either way the closed phone header and the desktop header render as on 1.11.1. "Stamped foreground on the surface in light and dark" is judged by computed colour equal to that surface's alias, not a contrast threshold, since 1.11.1 removed the renderer's declared-pair gate.
