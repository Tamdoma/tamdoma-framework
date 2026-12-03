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
      - "photo verdict fail: entry 1 on /tucson-s1-jobs/drain-clear shows a beach runner, a generic wellness association on a service page"
inventory:
  - seo/satellite-network/u8-photo-carry-net/site-1/08-review/site-review.json
---

site-1 reviewed as a review unit. Hashes recomputed and matched the prior review. 22 P1 entries judged across all manifest captures: 20 pass, 2 fail (/tucson-s1-jobs default at 360 and 1440, inline photo overlays body text). Photo verdicts: entry 0 carried (pass), entry 1 judged fail (relevance), entry 2 judged pass (relevance) with a separate photo finding for the overlay. Site result: fail.
