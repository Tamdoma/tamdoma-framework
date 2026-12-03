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
      - "design: site.css `.site-nav a, .cta` @media (max-width:1100px) max-width:6rem wraps inline nav labels and CTA to 2-3 lines at 1024 header (home)"
inventory:
  - seo/satellite-network/u7-navwrap-net/u7-judge/08-review/site-review.json
local_plans: []
---

Review unit u7-judge judged against phases/rendered-satellite-review. 13 P1 entries: 12 pass, home 1024 header fails. The header_fit label_lines lists all three inline nav labels and the CTA at 2-3 lines, and the PNG shows them stacked into narrow columns with free bar width to spare. The cause is the package site.css rule `.site-nav a, .cta { display:inline-block; max-width:6rem }` under max-width:1100px, routed as a `design` finding. No 06-images/photos.json and carry_path null, so no photo verdicts. Site result: fail.
