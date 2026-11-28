---
skill: test-rendered-satellite-batch
result: DONE
coverage: complete
units:
  - unit_id: u7-judge
    result: done
    outputs:
      - seo/satellite-network/u7-navwrap-net/u7-judge/08-review/site-review.json
    findings:
      - "design: / header at 1024 - site.css .site-nav a, .cta max-width:6rem (@media max-width:1100px) breaks inline nav and CTA labels onto 2-3 lines"
inventory:
  - seo/satellite-network/u7-navwrap-net/u7-judge/08-review/site-review.json
local_plans: []
---

Batch b1 judged one review unit, u7-judge, against phases/rendered-satellite-review. All 13 captures were judged across home, service and not_found.

12 captures pass. The home header capture at 1024 fails: header_fit.label_lines lists the three inline nav labels and the CTA at 2-3 lines, and the PNG shows them stacked in a narrow column while the header row has wide empty space. The 1440 capture shows the same bar on one line. The cause is the site.css rule `@media (max-width:1100px){.site-nav a,.cta{display:inline-block;max-width:6rem}}`, so this is routed as a `design` finding. Site result: fail.

The site has no 06-images/photos.json and carry_path is null, so no photo verdicts were written. No hard-fail impeccable rules exist in the contract. The review was written through writeSiteReview, and the scratch file was deleted.
