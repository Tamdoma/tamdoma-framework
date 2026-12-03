---
skill: test-rendered-satellite-batch
result: DONE
coverage: complete
local_plans:
  - phases/rendered-satellite-review
units:
  - unit_id: site-1
    result: done
    outputs:
      - seo/satellite-network/u8-photo-carry-net/site-1/08-review/site-review.json
    findings:
      - "photo: entry 2 on /tucson-s1-jobs renders position:absolute z-index:50 and covers body text at 360 and 1440 (P1 fail)"
      - "photo verdict fail: entry 1 on /tucson-s1-jobs/drain-clear shows a beach runner, a generic wellness association, not drain clearing"
inventory:
  - seo/satellite-network/u8-photo-carry-net/site-1/08-review/site-review.json
---

Batch b1 reviewed site-1 (review unit). Hashes recomputed and unchanged from the prior review. 22 P1 entries judged across every manifest capture: 20 pass, 2 fail (/tucson-s1-jobs default at 360 and 1440, photo covering text). All measured fields passed on every capture. Photos: entry 0 carried (pass), entry 1 judged fail on relevance, entry 2 judged pass on relevance. Site result is fail. Written through writeSiteReview, exit 0. Scratch file and photo conversions deleted.
