---
skill: test-rendered-satellite-batch
result: DONE
status: success
coverage: complete
units:
  - unit_id: u7-judge
    result: done
    outputs:
      - seo/satellite-network/u7-navwrap-net/u7-judge/08-review/site-review.json
    findings:
      - "design: home / header at 1024 fails; .site-nav a, .cta under @media (max-width:1100px) max-width:6rem breaks inline-bar labels Emergency Drain Repairs (3 lines), Water Heater Installs (3 lines), Service Area Map (2 lines) and CTA Book a Same Day Visit (3 lines)"
inventory:
  - seo/satellite-network/u7-navwrap-net/u7-judge/08-review/site-review.json
local_plans: []
---

# test-rendered-satellite-batch b1 (unit-outcome-rendered-review-r1-b1)

u7-judge was re-judged fresh as a review unit (no carry file, no photos.json entries, so `photos: []`). 13 P1 entries were judged across home, service and 404. 12 pass. The home header capture at 1024 fails: the measured `label_lines` and the PNG show the inline nav labels and the CTA broken to 2-3 lines, against the single-line inline bar at 1440. The cause is the stylesheet rule `@media (max-width:1100px){.site-nav a,.cta{display:inline-block;max-width:6rem}}`. This was emitted as a `design` finding. The site result is `fail`. The review was written through `writeSiteReview` (exit 0). No impeccable hard-fail matched.
