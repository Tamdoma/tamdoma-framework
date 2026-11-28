---
skill: test-rendered-satellite-batch
result: DONE
coverage: complete
units:
  - unit_id: site-1
    result: done
    outputs:
      - seo/satellite-network/u8-photo-carry-net/site-1/08-review/site-review.json
    findings:
      - "photo entry 1 (/tucson-s1-jobs/drain-clear) fails relevance rule 1.2.0: beach runner, generic wellness association, not drain clearing"
inventory:
  - seo/satellite-network/u8-photo-carry-net/site-1/08-review/site-review.json
---

Batch b1, one review unit (site-1). Rewrote site-review.json through writeSiteReview (exit 0).

All 22 P1 captures pass. That covers 7 pages plus the menu-open, header, nav-groups and scrolled states. Measured fields are clean: no overflow, console errors or failed requests, minimum contrast 5.21, and no JS-off or reduced-motion loss. The only unloaded font faces are the unused weights (Inter 700, Playfair 400). The site is pinned (sticky header) and pinned_visible is true.

Photos: entry 0 is carried as a pass. Entry 1 (beach-runner, drain-clear service page) fails relevance. Entry 2 (pipe tee with red handle, jobs page) passes. The site result is fail because of the entry 1 photo verdict. No findings were emitted because the photo renders intact.
