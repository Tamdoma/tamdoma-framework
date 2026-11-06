# Brief: instant-capture-scroll

## What

Rendered-review captures read the page where a scroll lands, not mid-animation. The anchor capture turns smooth scrolling off in its own capture tab before it navigates to `url#id`. The scrolled capture scrolls with an instant scroll. Each screenshot and state read then sees the destination. The real fragment navigation, scroll margin, target selection and sticky-header cover check are unchanged.

## Why

On network apollo-house-nyc-2026-q4, network-review-verify halted on site-2: the anchor check said the target heading was not visible. The site's package set `scroll-behavior: smooth`, and the capture read the page before the scroll arrived. Removing smooth scroll from the design made it pass (Tamdoma/tamdoma-framework#553). A live run shows the scrolled capture reads `scroll_y` 0 on smooth pages for the same reason.

## Done-criteria

1. On a page with `html { scroll-behavior: smooth }`, the anchor capture reports the target visible, with a screenshot taken at the destination. On a page tall enough to scroll 1.5 viewports, the scrolled capture reports the full 1.5-viewport `scroll_y`; on a shorter page it reports the browser-clamped destination.
2. A page whose target headings are all hidden still reports the target not visible, and a target covered by the sticky header without scroll margin still reports covered.
3. Pages without smooth scrolling give the same anchor and scrolled readings as before.
4. The page-measure.mjs change falls inside the existing measurement identity (`MEASUREMENT_SOURCE_FILES` already lists page-measure.mjs), so stored captures invalidate and recapture on rerun with no change to satellite-site-capture.ts. No package, renderer bundle or blepsis file changes.
