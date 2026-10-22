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
    findings:
      - "P2 chrome fail on 7 shared kinds: site-1 shares header_nav (brand-left) and footer (single-line) with site-9; assignment finding proposes header_nav nav-minimal"
inventory:
  - seo/satellite-network/u6-review-net-2026-07/site-1/08-review/site-review.json
---

# Rendered satellite review, batch b1

site-1 was re-judged from scratch as a review unit. The bindings match the capture manifest, build record and dist.

P1: all 24 captures pass. No overflow, console errors, failed requests or low contrast. JS-off and reduced-motion show no lost content. The menu-open, header and scrolled state checks all pass. The fonts that report unloaded are unused weights, and the overall font status is loaded.

P2: compared against the 14 peers (site-2 to site-15) on 7 shared kinds at 1440.
- main: pass on all kinds. site-1 uses hero-lede with a single column, and no peer shares both.
- chrome: fail on all kinds against site-9. Both sites use a brand-left header with a centered strapline and nav on the right, plus a left-stacked single-line footer. The previous review passed this pair.

Result: fail, with 1 assignment finding.
