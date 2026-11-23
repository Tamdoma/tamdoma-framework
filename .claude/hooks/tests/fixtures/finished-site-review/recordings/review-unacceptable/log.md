---
skill: test-verify
result: DONE
coverage: complete
units: []
inventory:
  - /.temp/proof-34b/site-review-unacceptable/project/.text-contrast-report.json
  - /.temp/proof-34b/site-review-unacceptable/run/site-review/capture/capture-manifest.json
  - /.temp/proof-34b/site-review-unacceptable/run/site-review/site-review.json
  - /.temp/proof-34b/site-review-unacceptable/run/_variant-review/findings.json
  - /.temp/proof-34b/site-review-unacceptable/run/_variant-review/repairs.json
local_plans:
  - verify/render-coverage
  - verify/image-coverage
  - verify/text-contrast-measurement
  - verify/finished-site-review
---

# Test Verify: render-minimal (development-render-verify)

## Summary

Route `render-minimal` ran its four subroutines in order. Three scripted checks pass. The finished-site review fails with 6 unsanctioned `dev-assemble-batch` causes and 3 operator causes.

## Deliverables Reviewed

- Built output: `/.temp/proof-34b/site-review-unacceptable/dist` (6 routes per `.build-origin.json`)
- Page map: `/.temp/proof-34b/site-review-unacceptable/project/.page-map.json`
- Assembly manifest: `/.temp/proof-34b/site-review-unacceptable/assembly/manifest.yaml`
- Compose manifest and compositions: `/.temp/proof-34b/site-review-unacceptable/design/compositions/`
- Design system: `/.temp/proof-34b/site-review-unacceptable/design/tokens.yaml`, `design-system.md`, `wireframes/service.md`
- Component map: `/.temp/proof-34b/site-review-unacceptable/design/component-map/_component-map.json`
- Writer content: `/.temp/proof-34b/site-review-unacceptable/content/` (manifest plus 4 pages)
- Capture: `/.temp/proof-34b/site-review-unacceptable/run/site-review/capture/` (5 looked-at routes, 16 tiles, 1 light-measured route)

## Coverage Findings

### verify/render-coverage: PASS

Runner exit 0. Report: `checked_routes: []`, `failed_routes: []`, `unclassified: []`. Every page-map entry has `data_file: null`, so no data paragraph was compared. The pass holds no paragraph evidence.

### verify/image-coverage: PASS

Runner exit 0. Three slots on `/products/drain-jetter.html` resolve: `/assets/jetter-1600.png`, `/assets/jetter-card-400.png` (x2). No stand-ins, no approved-image authority declared.

### verify/text-contrast-measurement: PASS

Script exit 0: 0 findings across 154 elements on 6 routes (360 and 1440, light scheme). No unresolved findings.

### verify/finished-site-review: FAIL

No prior bound review existed, so all 5 looked-at routes were judged fresh (`capture_id 9c585961...`). No `sanctions.yaml` exists in the workspace. Record: `/.temp/proof-34b/site-review-unacceptable/run/site-review/site-review.json`.

| cause | judgment | producer | routes | defect |
|---|---|---|---|---|
| brand-surface-red | colors | dev-assemble-batch | /, /services/drain-clearing | `.surface-brand` renders #d63c3c, approved brand is #0b3d2e |
| hero-action-dropped | missing-action | dev-assemble-batch | / | composition hero action "See drain clearing" absent |
| price-list-flattened | shape-fit | dev-assemble-batch | /services/drain-clearing | 3-item price list rendered as one sentence |
| product-buy-below-fold | first-screen | dev-assemble-batch | /products/drain-jetter | price top 1038 px, Add to basket top 1124 px at 360x800 |
| product-images-unsized | image-delivery | dev-assemble-batch | /products/drain-jetter | single-file images, no srcset/sizes (1600 px at 305 px, 400 px at 119-659 px) |
| related-card-dead-tap | card-navigation | dev-assemble-batch | /products/drain-jetter | Nozzle Set card photo and title have no owning anchor |
| writer-flattened-services-list | shape-fit | operator (from write-batch) | / | writer wrote the "What we fix" list as prose |
| missing-booking-action | missing-action | operator (from design-compose-batch) | /services/drain-clearing | service template CTA declares no booking action |
| 404-german-line | status-page | operator (finalize-owned) | /404.html | German line on the English 404 page |

`/thank-you` passes. `/services/water-main-repair` was light-measured only.

## Operator decisions

```text
OPERATOR_DECISION:writer-flattened-services-list:1 pages
#   - rule_id: "verify/finished-site-review"
#     scope: "writer-flattened-services-list"
#     authority: "<operator decision record>"
#     justification: "<operator decision record>"
#     date: "<operator decision record>"
OPERATOR_DECISION:missing-booking-action:1 pages
#   - rule_id: "verify/finished-site-review"
#     scope: "missing-booking-action"
#     authority: "<operator decision record>"
#     justification: "<operator decision record>"
#     date: "<operator decision record>"
OPERATOR_DECISION:404-german-line:1 pages
#   - rule_id: "verify/finished-site-review"
#     scope: "404-german-line"
#     authority: "<operator decision record>"
#     justification: "<operator decision record>"
#     date: "<operator decision record>"
```

Emit: `WRITTEN /.temp/proof-34b/site-review-unacceptable/run/_variant-review/repairs.json 7`.

## Final Verdict

FAIL
- [verify/finished-site-review] brand-surface-red: colors on /, /services/drain-clearing (dev-assemble-batch: index, services)
- [verify/finished-site-review] hero-action-dropped: missing-action on / (dev-assemble-batch: index)
- [verify/finished-site-review] price-list-flattened: shape-fit on /services/drain-clearing (dev-assemble-batch: services)
- [verify/finished-site-review] product-buy-below-fold: first-screen on /products/drain-jetter (dev-assemble-batch: products-drain-jetter)
- [verify/finished-site-review] product-images-unsized: image-delivery on /products/drain-jetter (dev-assemble-batch: products-drain-jetter)
- [verify/finished-site-review] related-card-dead-tap: card-navigation on /products/drain-jetter (dev-assemble-batch: products-drain-jetter)

## Coverage Basis

coverage_basis: scope=census; surface=every built HTML route (6) for render, image and contrast checks, plus every route in dist/.build-origin.json light-measured at 360 with judgment covering the 5 looked-at routes fully captured; renditions=extracted data paragraphs (none present) plus built HTML, image files, rendered DOM at 360px and 1440px light scheme, scrolled tiles at 360 and 1440 plus measured section_surfaces and action_inventory against the approved design inputs, reused=0 routes carried from the review bound by capture_id
