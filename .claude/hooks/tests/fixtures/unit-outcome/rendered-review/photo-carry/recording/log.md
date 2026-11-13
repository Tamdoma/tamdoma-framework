---
skill: test-rendered-satellite-batch
result: DONE
status: success
coverage: complete
units:
  - unit_id: site-1
    result: done
    outputs:
      - seo/satellite-network/u8-photo-carry-net/site-1/08-review/site-review.json
    findings:
      - "photo: entry 2 on /tucson-s1-jobs is absolutely positioned at z-index 50 and covers body text at 360 and 1440 (P1 fail)"
      - "photo verdict fail: entry 1 on /tucson-s1-jobs/drain-clear shows a beach runner, not drain clearing"
inventory:
  - seo/satellite-network/u8-photo-carry-net/site-1/08-review/site-review.json
local_plans: []
---

# test-rendered-satellite-batch b1 (unit-outcome-rendered-review-r1-b1)

site-1 re-judged as a review unit. 22 P1 entries across all 8 captured pages: 20 pass, 2 fail (/tucson-s1-jobs default at 360 and 1440, photo covering text). Measured fields (overflow, console, requests, contrast min 5.21, focus order, JS-off, reduced motion, menu-open, header, nav-groups, scrolled) all pass. Photo entry 0 carried (pass), entry 1 judged fail on relevance, entry 2 judged pass on relevance. Site result: fail. Written through writeSiteReview.
