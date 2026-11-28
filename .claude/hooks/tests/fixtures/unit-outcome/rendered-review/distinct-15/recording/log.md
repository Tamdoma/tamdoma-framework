---
skill: test-rendered-satellite-batch
result: DONE
coverage: complete
units:
  - unit_id: site-1
    result: done
    outputs:
      - seo/satellite-network/u6-review-net-2026-07/site-1/08-review/site-review.json
    findings: []
inventory:
  - seo/satellite-network/u6-review-net-2026-07/site-1/08-review/site-review.json
---

Batch b1 judged one review unit, site-1, under phases/rendered-satellite-review.

site-1 has 24 P1 entries across 9 captured pages (home, service, geo_cluster, service_city, about, contact, thank_you, depth-2 service, not_found). The states covered are default, menu-open, header at 360/390/1024/1440, and scrolled. All 24 pass. Measured fields are clean: overflow 0, no console errors or failed requests, minimum contrast 5.21, no JS-off text loss, nothing newly hidden under reduced motion. The menu opens, closes, and keeps focus with JS on and off. Header forms are collapsed at 1024 and inline at 1440 with no wraps or broken labels. The site is pinned and pinned_visible is true. The PNGs show readable layouts with no hero photos. Inter 700 and Playfair Display 400 report `unloaded` but the overall font status is `loaded`, and the PNGs render both families correctly, so these faces are unused rather than stuck. No impeccable hard-fail match.

The site has no 06-images/photos.json and carry_path is null, so `photos` is empty. Result: pass, no findings. The review was written through writeSiteReview (exit 0) with review_session_id unit-outcome-rendered-review-r1-b1/site-1.
