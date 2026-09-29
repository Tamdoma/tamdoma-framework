# What header and nav behaviour does the renderer offer?

## Question
Q1 · What header behaviour does the v2 renderer vary?
- A Static or small pinned-nav variants, accessible mobile nav and short labels, reviewed with long titles, an open menu and scrolling. No compact-on-scroll animation.
- B Add compact-on-scroll and more interaction variants.

### Carries
- satellite-build header variants (render-page.ts:107-126) and satellite-review cross-site chrome judgment.
- satellite-update-loop Q40-44: fixes ship as a new frozen renderer version.

## Findings
- Nav comes from depth-0 pages only (site-dist.ts:397, generate-sitemap.ts:480), so sections are missing. This is a defect whatever the answer. (B)
- Nav wraps (styles.ts:69), no mobile menu, shared nav and 404 copy. (A,B,C)
- Research: practitioner · Page Laubheimer, Nielsen Norman Group, Sticky Headers, 2021-04-04, accessed 2026-09-28 (B) · stickiness depends on the task and is not a default.

## Taken
Blind round 2026-09-28: slots/header-nav-A/B/C, merged, rebuttals.
Operator 2026-09-28: "1a"

- QX-O1: three CSS header behaviours, whole header pinned, top bar pinned, static. Static on about one site in five, allocated per network with peers reserved first. No shrink-on-scroll.
- Settled in the round (both): nav holds section roots by kind, short labels authored per site, three mobile menu presentations (drawer, overlay, sheet) that open with JS off, per-site chrome copy with a repeat check, 404 noindex with no canonical, open-menu and scrolled review captures, a new frozen renderer version.
