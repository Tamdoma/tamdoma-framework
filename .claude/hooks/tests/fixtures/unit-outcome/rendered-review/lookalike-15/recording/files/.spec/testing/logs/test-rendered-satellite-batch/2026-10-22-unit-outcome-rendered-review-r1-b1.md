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
      - "P2 fail: site-1 looks like the same site as site-2 on chrome and main for all 7 shared kinds (home, service, service_city, geo_cluster, about, contact, thank_you); 14 assignment findings with slots {} and look-alike profiles"
      - "P1: all 24 captures pass"
inventory:
  - seo/satellite-network/u6-review-net-2026-07/site-1/08-review/site-review.json
local_plans: []
---

# test-rendered-satellite-batch b1

Handoff `unit-outcome-rendered-review-r1-b1`, one review unit (site-1), re-judged fresh and the previous review overwritten.

Bindings unchanged from the prior review: capture manifest, build record and dist tree hashes match.

P1: all 24 captures pass. No overflow, console errors or failed requests. Minimum contrast 5.23. Focus order reaches every control. No JS-off or reduced-motion loss. Header fit, menu-open (controls 3, tap close keeps focus, JS-off opens and closes) and scrolled (pinned header visible, chrome plan says pinned) all pass. The `unloaded` font faces (Inter 700, Playfair 400) are faces the page never requests, not stuck loads. There is no `06-images/photos.json`, so no photo entries were judged.

P2: compared against all 14 peers. Site-2 renders as a near clone of site-1 on every shared kind. Both have a brand-left header with a centered strapline and right nav, the same open-menu layout, the same stacked left footer, the same left hero-lede and the same single-column paragraph stack. Only colour, font and a small breadcrumb on site-2 differ. Result: 14 kind/region fails against site-2. Site-9 shares the closed header and footer but its open menu puts the toggle on the left, so chrome passes. No other peer shares both slots in either region.

Previous verdict (all pass) was not reused.
