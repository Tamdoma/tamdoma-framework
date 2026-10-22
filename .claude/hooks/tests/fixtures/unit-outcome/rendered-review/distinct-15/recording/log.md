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

# Rendered satellite review: batch b1 (unit-outcome-rendered-review-r1-b1)

## site-1 (review unit, re-judged fresh)

Result: pass. 24 P1 entries, 14 P2 entries (7 shared page kinds x chrome/main), 0 findings.

P1: every default capture has overflow_x_px 0, no console errors or failed requests, contrast ratios at or above 5.21, focus order reaching skip link, brand, nav or menu toggle, and footer links, js_off text_chars_delta 0, and no newly hidden content under reduced motion. Inter 700 and Playfair Display 400 report `unloaded` (declared weights never requested), while the weights in use are loaded and render correctly in the PNGs. Menu-open at 390: open, 3 controls, last link visible, tap closes with focus on toggle, JS-off opens and closes. Header fit at 360/390: brand not clipped, toggle visible, no overflow. Header fit at 1024 shows rows 0 (collapsed toggle) and at 1440 shows rows 1, both with no overflow. Scrolled (/contact/thank-you at 1440): pinned_visible true on a pinned header. No placed photos appear in the captures. No impeccable hard-fail rules exist, and no advisory issues stand out on these plain text-only pages.

P2: site-1 uses a brand-left header with a right-side menu toggle on mobile, a stacked left-aligned footer, a hero with heading and lede, and a single main column, and it keeps that layout on every page kind. Peers that share the header (site-3, site-4, site-13) use different footers (grid, CTA box, centered). site-7 and site-10 share the stacked footer but use different headers. site-7 is compact with a left-side menu toggle, and site-10 is brand-center. Peers with a heading-and-lede hero (site-5, site-6, site-13) use different columns. Peers with a single column (site-3, site-4) use different heroes (heading only, boxed band). No peer page looks like the same site. All 14 peers are listed in compared_with with their current manifest hashes.
