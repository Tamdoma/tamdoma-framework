---
skill: test-rendered-satellite-batch
result: DONE
status: success
coverage: complete
units:
  - unit_id: site-1
    result: done
    outputs:
      - seo/satellite-network/u6-review-net-2026-07/site-1/08-review/site-review.json
    findings:
      - "assignment: P2 chrome fail vs site-7 on all 7 shared kinds (brand-left header and stacked left-aligned footer both shared); proposed header_nav nav-minimal"
inventory:
  - seo/satellite-network/u6-review-net-2026-07/site-1/08-review/site-review.json
local_plans: []
---

# Rendered satellite review, batch b1

Handoff `unit-outcome-rendered-review-r1-b1`, one review unit (site-1), 14 peers (site-2 to site-15).

Bindings match the capture manifest: build record, dist tree, and capture manifest hashes recomputed and unchanged.

P1: all 24 captures pass. No overflow, console errors, or failed requests. Contrast min 5.23. Focus order reaches controls. No JS-off or reduced-motion loss. Menu-open, header, and scrolled states pass (header is pinned per chrome plan, so pinned_visible true is expected). No photos.json, so no photo checks.

P2 main: pass for all kinds. site-1 renders a left hero with lede over a single column. site-13 shares the hero but uses two columns. site-3 shares single columns but has a heading-only hero.

P2 chrome: fail for all 7 shared kinds against site-7. Both render the brand-left header and the same stacked left-aligned footer, including the open-menu presentation. The finding proposes header_nav nav-minimal because every footer option collides with some brand-left peer.

Result: fail.
