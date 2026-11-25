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
      - "photo: entry 2 (/tucson-s1-jobs) renders absolutely positioned and covers body text at 360 and 1440; P1 fails both default captures"
      - "photo verdict fail: entry 1 (/tucson-s1-jobs/drain-clear) shows a beach runner, not drain clearing"
inventory:
  - seo/satellite-network/u8-photo-carry-net/site-1/08-review/site-review.json
local_plans: []
---

# Rendered satellite review, batch b1

site-1 re-judged fresh from the capture manifest (22 captures across 8 pages, including the 404 and the downtown scrolled state). Review result: fail.

- P1 fails on /tucson-s1-jobs at 360 and 1440: the inline photo carries `position:absolute; z-index:50` and paints over the following paragraphs. Emitted as a `photo` finding on photos.json entry 2.
- All other captures pass: no overflow, no console or request failures, contrast at or above 5.21, focus order reaches controls, no JS-off or reduced-motion loss. Menu-open, header, nav-groups and pinned scrolled states pass their measured fields. Inter 700 and Playfair 400 faces report unloaded but are unused weights, and the overall font status is loaded.
- Photos: entry 0 carried (pass). Entry 1 fails rule 1.1.0 as a generic fitness scene on a service page. Entry 2 passes relevance (a tool on a pipe joint).
