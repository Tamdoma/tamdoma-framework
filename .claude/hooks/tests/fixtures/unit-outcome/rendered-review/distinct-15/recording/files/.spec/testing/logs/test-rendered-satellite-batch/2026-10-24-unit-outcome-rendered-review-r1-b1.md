---
skill: test-rendered-satellite-batch
result: DONE
status: success
coverage: complete
units:
  - unit_id: site-1
    result: done
    outputs:
      - seo/satellite-network/u6-review-net-2026-07/site-1/08-review/site-review.json
    findings: []
inventory:
  - seo/satellite-network/u6-review-net-2026-07/site-1/08-review/site-review.json
local_plans: []
---

# Rendered satellite review, batch b1

## site-1 (review unit, re-judged fresh)

Result: pass. 24 P1 entries and 14 P2 entries (7 shared page kinds x chrome/main), each compared against site-2 through site-15 at their current manifest hashes. No findings.

P1: every default capture has overflow_x_px 0, no console errors or failed requests, minimum contrast 5.21, focus order reaching the header, menu toggle, and footer controls, js-off text delta 0, and no newly hidden content under reduced motion. Fonts show `unloaded` only for weights the page never requested (overall status `loaded`). Menu-open at 390: open, 3 controls, last link visible, tap closes with focus on toggle, opens and closes with JS off. Header at 360/390: brand not clipped, toggle visible. Header at 1024 (rows 0, collapsed to the menu toggle) and 1440 (rows 1) have no overflow. Scrolled thank-you at 1440 reports pinned_visible true at scroll_y 0 (page too short to scroll). The handoff item carries no `pinned_modules`, so the header mode could not be cross-checked. Judged pass. No photos.json exists and the captures show no placed photos. No impeccable rule match on the plain single-column renders.

P2: the closest peer is site-3. It shares the logo-left/tagline-center/nav-right header and a single-column main, but its hero has no lead line and its footer is two-column where site-1's is stacked. That is at most one shared slot per region, and the renders do not look like the same site. All other peers differ in header arrangement, sidebar/Explore columns, or carded heroes.
