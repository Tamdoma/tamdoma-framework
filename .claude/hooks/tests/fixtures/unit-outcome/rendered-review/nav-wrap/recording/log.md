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
      - "design: home header at 1024 — '.site-nav a, .cta' max-width:6rem (@media max-width:1100px) wraps all inline-bar labels and the CTA word-per-line"
inventory:
  - seo/satellite-network/u7-navwrap-net/u7-judge/08-review/site-review.json
local_plans: []
---

# test-rendered-satellite-batch b1

Review unit u7-judge re-judged fresh (previous pass verdict not reused). 13 P1 entries across home, service and 404. 12 pass. The home header at 1024 fails: header_fit.label_lines shows every inline nav label and the CTA on 2-3 lines and the PNG confirms a stacked, broken bar. Cause is the stylesheet rule `@media (max-width:1100px){.site-nav a,.cta{display:inline-block;max-width:6rem}}`. One `design` finding emitted. No 06-images/photos.json exists for this site, so no photo verdicts. Review written through writeSiteReview with result fail.
