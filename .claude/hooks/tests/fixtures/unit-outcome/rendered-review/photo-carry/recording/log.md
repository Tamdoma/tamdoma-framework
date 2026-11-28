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
      - "photo: entry 2 on /tucson-s1-jobs renders position:absolute z-index:50 and covers body text at 360 and 1440 (P1 fail)"
      - "photo verdict fail: entry 1 on /tucson-s1-jobs/drain-clear shows a beach walk, not drain clearing"
inventory:
  - seo/satellite-network/u8-photo-carry-net/site-1/08-review/site-review.json
---

Batch b1, one review unit (site-1). Re-judged all 22 manifest captures fresh. 20 pass. Both /tucson-s1-jobs default captures (360, 1440) fail P1: the inline pipe photo is absolutely positioned at z-index 50 and paints over the following paragraphs. Measured fields pass on every capture. Fonts marked `unloaded` (Inter 700, Playfair 400) are unused faces, not stuck loads. Header, menu-open, nav-groups and scrolled states pass.

Photos: entry 0 carried (pass). Entry 1 judged fail on relevance (beach walker on the drain-clearing page), with the figure cropped at native pixels and no anatomy defect found. Entry 2 judged pass (tool on a pipe fitting on the plumbing services page). The writer accepted the review with result fail.
