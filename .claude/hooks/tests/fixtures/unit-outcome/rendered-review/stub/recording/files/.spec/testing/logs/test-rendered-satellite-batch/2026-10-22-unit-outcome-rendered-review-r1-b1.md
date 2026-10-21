---
skill: test-rendered-satellite-batch
result: DONE
status: success
coverage: complete
units:
  - unit_id: u7-judge
    result: done
    outputs:
      - seo/satellite-network/u7-review-net/u7-judge/08-review/site-review.json
inventory:
  - seo/satellite-network/u7-review-net/u7-judge/08-review/site-review.json
local_plans: []
---

# Rendered satellite review batch b1

u7-judge re-judged fresh (review unit). Hashes recomputed: capture 2e15ecbb..., build e827b4df..., dist 6df96849....

P1: 12 captures judged, all pass. Default captures show overflow 0, no console errors or failed requests, fonts loaded, focus order present, no JS-off or reduced-motion loss. menu-open, header (360/390/1024/1440), and scrolled (pinned_visible false, no pinned surface) state fields all pass. Captures are stub fixtures (1x1 PNGs, `stub: true`).

P2: home and service compared against u7-peer (capture a62faada...) for chrome and main. No nameable hero/columns or header_nav/footer pair overlap, so all pass.

Result: pass, no findings. Written through writeSiteReview (exit 0).
