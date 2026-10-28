# Brief: package-chrome-measure

## What

Rendered-review measurement (`page-measure.mjs`) finds chrome only through renderer-owned elements: menu links `details.site-menu a[href]`, the toggle `details.site-menu > summary`, and the header that holds the menu. Frozen pooled pages keep their current `.site-topbar` / `.site-header` lookup. On package pages the brand is the `img.site-logo` box plus the rendered text in that header outside the menu, excluding script, style and other non-rendered text (A,B). Phone header, desktop header fit, scrolled and anchor measurements share this lookup. A header is pinned when its computed position is sticky or fixed. A missing chrome target is reported as a failure, never as a clean or zero result. The hand-bumped `CAPTURE_CONTRACT_VERSION` is deleted. One hash over `page-measure.mjs`, `satellite-site-capture.ts` and `prepare-rendered-review.ts` replaces it, recorded in each capture manifest and compared by the request fingerprint and by peer-capture reuse.

## Why

Every renderer 1.12.0 site failed rendered review on menu and phone-header fields that its screenshots show passing, because the measurement still targets pooled markup (#435). Verify would turn those false failures into design repairs and spend the one repair. A measurement fix alone also resumed the old capture request, because the fingerprint does not cover the measurement code.

## Done-criteria

1. On a renderer 1.12.0 package page whose header has its own class, a utility link before the brand and the menu exactly as the renderer's menu emitter writes it (its script included) (A,B), the menu-open capture reports the last link visible, and the toggle tap closes the menu with focus on the toggle. The phone header captures at 360 and 390 report the toggle visible and the header's rendered brand text, with no script text in it (A,B).
2. On package pages with a covered toggle, clipped brand text (text-only brand and logo with text outside its link), an unreachable last menu link, and a sticky header covering the anchor target, the measurement reports each one as failing.
3. A page whose renderer menu sits in no header reports its header measurements as failing, not as a clean or zero result.
4. A frozen pooled renderer page (1.11.x markup: `.site-header` or `.site-topbar`, brand link with `img.site-mark` and `span.brand-text`) measures the same values as before the change.
5. Changing only the measurement source, with build, dist and package bytes unchanged, makes review prep recapture both the planned sites and the peer sites. A second run with nothing changed resumes the request.
