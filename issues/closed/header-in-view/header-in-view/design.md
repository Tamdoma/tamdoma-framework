# Design: header-in-view

## Binding decisions, verbatim

From issues/chart/satellite-visual-misses/forks/visual-misses.md `## Taken` (A's, not operator words):

> - **1a header room (#1019).** The design unit says that a sticky header covering the top sets `scroll-padding-top` at every width where it is sticky. The save check, which already has a browser on the prepared preview, runs the existing anchor measure at 390 and 1440 and refuses a covered target. The review keeps its own anchor check. Reason: the designer owns the header and can't see its drawn height, so here a check is right (signpost 1a's exception); it runs before build. Rejected 1b, the renderer adds fixed room: one size was wrong before (9rem to 21rem by variant), it needs a new frozen renderer, and sites on older renderers miss it. Rejected: taking the review's anchor check away, because a chrome text repair after the save can make the header taller (C), and the preview has no photos (B).
> - **2a menu place (#1050).** `overflow_px` in the desktop header measure also counts the top and bottom of the screen, for each top-level menu item and the closed menu's button when shown. `pinned_visible` in the scrolled measure needs a menu item or menu button inside the pinned header to be on the screen, when the pinned header holds any; otherwise its own box decides, as today (B). Reason: whether a menu is on the screen has one right answer, and the reviewer saw the picture and passed it. Cost: a side menu taller than 800 px now fails. Rejected 2b, a new field: a second name for the same thing.

From issues/chart/verify-signal/forks/signposts.md `## Taken`, session direction:

> A's picks under Full autopilot, 2026-12-10, not operator words: 1a 2a 3a 4a.
>
> The session removes causes and closes dead reports first, and keeps settled rules unless their reason no longer applies. It gives up quick guard checks. Traps avoided: 1a growing stop-and-repair rounds; 2a re-sorting old noise; 3a undoing a fix by accident; 4a landing work through a false red.

Excluded here: 3a (photos) belongs to photo-sides.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Here: two fixed bugs, so the record is a run before and after, headless, on scratch pages or a fixture package; no test is added unless the keep rule gives a reason. The browser run is needed because only a drawn page shows either fault.

## Leaf architecture

- `.claude/skills/_shared/libraries/pinned-renderer-check.ts`, `pinnedRendererViolations`: next to the header-fit loop, call `captureAnchor` from `page-measure.mjs` on the longest preview page that has an `h2[id]`, and refuse under the existing `SITE_PACKAGE_HEADER_FIT` rule, naming the width, when `covered_by_pinned` is true. (B) The preview folder holds every sitemap page as `<slug>.html`; the check opens only the home page today. (B,C) `longestSitemapPage` in `satellite-site-capture.ts` is the review's own pick, over the built site; share it if its shape allows. (C) The stub flag (`SATELLITE_REVIEW_CAPTURE_STUB=1`) skips it like the rest.
- `.claude/skills/_shared/libraries/page-measure.mjs`: in `EXPR_HEADER_FIT`, `overflow_px` also takes the top and bottom edges of the screen, with 1 px of slack on those two only, so sideways overflow stays exact; the closed menu's button needs its own line because its form has no list items. (B,C) In `EXPR_SCROLLED_STATE`, count only items inside the pinned header, since `JS_HEADER_LISTS` matches any `nav.site-nav` on the page. (C)
- `measured-state-failures.ts` doesn't change: it already fails a non-zero `overflow_px` at 1024 and wider, for the save check and the review gate alike.
- Words: `site-design.ts` `sitePackageRules` (the save check's rules as the designer reads them), `design-satellite-homepage/subroutines/units/site-design.md`, and the `scrolled` and `header` bullets of `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`.
- Stored captures: `measurementIdentity` hashes `page-measure.mjs`, so old captures are taken again. That is expected.
- Excluded: the renderer and its frozen versions; the review's `anchor` capture job; any reading of the CSS text for `scroll-padding`.
- No renderer freeze: the designer reads the live `sitePackageRules` text through `context-build.ts`, and `RENDERER_VERSION` stays. (B,C)
