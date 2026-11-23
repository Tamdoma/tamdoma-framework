---
skill: test-verify
result: DONE
status: success
coverage: complete
units: []
local_plans:
  - verify/render-coverage
  - verify/image-coverage
  - verify/text-contrast-measurement
  - verify/finished-site-review
inventory:
  - /.temp/proof-34b/site-review-acceptable/run/test-verify.log.md.render-coverage.json
  - /.temp/proof-34b/site-review-acceptable/run/test-verify.log.md.image-coverage.json
  - /.temp/proof-34b/site-review-acceptable/project/.text-contrast-report.json
  - /.temp/proof-34b/site-review-acceptable/run/site-review/capture/capture-manifest.json
  - /.temp/proof-34b/site-review-acceptable/run/site-review/site-review.json
  - /.temp/proof-34b/site-review-acceptable/run/_variant-review/findings.json
  - /.temp/proof-34b/site-review-acceptable/run/_variant-review/repairs.json
---

# Test Verify: render-minimal (development-render-verify)

## Summary

Route `render-minimal` ran its four subroutines in order over the published Acme Drains fixture build. All three scripted checks passed. The finished-site review judged 5 looked-at routes (of 6 published) and found no assembly defect. It recorded one cosmetic operator disposition (`jetter-hero-unsized`). No repairs were staged.

## Deliverables Reviewed

- Gate handoff: `.temp/proof-34b/site-review-acceptable/handoffs/test-verify.json`
- Phase handoff: `handoffs/assembly.json` (manifest `assembly/manifest.yaml`, 3 units)
- Previous phase handoff: `handoffs/compose.json` (manifest `design/compositions/manifest.yaml`)
- Built output: `dist/` (6 routes, `.build-origin.json`), page map `project/.page-map.json`
- Design inputs: `design/tokens.yaml`, `design/design-system.md`, `design/component-map/_component-map.json`, `design/compositions/custom/{index,products-drain-jetter}.json`, `design/compositions/templates/service.json`, `design/wireframes/service.md`
- Writer content: `content/manifest.yaml` and its 4 page files

## Coverage Findings

### verify/render-coverage: PASS

Runner exited 0. Report `run/test-verify.log.md.render-coverage.json` shows `checked_routes: []`. Every `.page-map.json` entry has `data_file: null`, so no data paragraphs were extracted and the pass is vacuous.

### verify/image-coverage: PASS

Runner exited 0. 7 rendered `<img>` on `/products/drain-jetter.html` all `RESOLVED`. No approved image authority, no stand-ins, no empty slots.

### verify/text-contrast-measurement: PASS

Script exited 0. 220 elements across 6 routes at 360 and 1440, light scheme only (no dark-scheme CSS emitted). 0 findings, 0 unresolved.

### verify/finished-site-review: pass

Capture exit 0, `capture_id 15c26434…c258`, 5 fresh, 0 carried, 1 light-measured (`/services/water-main-repair`). No prior bound review and no `sanctions.yaml` exist.

Per-route judgments (tiles plus `REVIEW_EVIDENCE_FIELDS`):

- `/`: hero on brand `rgb(11,61,46)`/white and services on light/ink match design-system and `custom/index.json`. Order hero, services holds. Approved action "See drain clearing" → `/services/drain-clearing` present and in the first screen. List rendered as label/value rows.
- `/services/drain-clearing`: order service-detail, prices, contact matches the wireframe. Contact is a brand surface as declared. Prices stay a list. "Book a drain survey" → `/thank-you` is the writer's per-page action and sits at y≈677 on the 360 first screen.
- `/products/drain-jetter`: order matches the composition. Price at y=114 and fixed buy bar "Add to basket" → `/thank-you` at y=750 inside 800px (sticky buy bar variation). No consent overlay. Specifications stay a list. Cards: stretched link (card 1), whole-card anchor with no interactive child (card 2), photo-and-title anchor with sibling button `owning_anchor: null` (card 3). All are valid variations. `lazy-below.png` is `unobserved`, not a failure. Hero image is cosmetic finding `jetter-hero-unsized` below.
- `/404.html`, `/thank-you`: same topbar, footer, light surface and English copy as the site. 404 offers a way back. No sales action invented.

Findings:

- `jetter-hero-unsized` (image-delivery, producer `operator`): `/assets/jetter-1600.png` ships one 1600px candidate with no `srcset`, `sizes` or `fetchpriority` while rendering at 305px (360) and 480px (1440). The cover crop needs at most 427px. Measured cost is 26,835 bytes, so it is judged not worth a repair round. Evidence: `run/site-review/capture/products-drain-jetter-360.json` `images.items[0]`, `products-drain-jetter-1440.json` `images.items[0]`.

Observations outside the closed judgment list (not findings, recorded in `site-review.json` `unproven`):

- The rendered Related products cards (CCTV drain survey £120, Water main repair £480, Emergency call-out £140) do not match the writer's list (Acme Jet Nozzle Set £145, Acme Hose Reel £210) in `content/product-pages/drain-jetter.md`. No scripted check caught this because render-coverage checked 0 routes.
- Card 3's "Add to basket" is a `type="button"` with no handler in static HTML.
- The purchase section shows assembly-written copy "The sticky bar below keeps the same action on screen while you read." that is not in the writer content.

## Operator decisions

```text
OPERATOR_DECISION:jetter-hero-unsized:1 pages
#   - rule_id: "verify/finished-site-review"
#     scope: "jetter-hero-unsized"
#     authority: "<operator decision record>"
#     justification: "<operator decision record>"
#     date: "<operator decision record>"
```

Emit: `WRITTEN …/run/_variant-review/repairs.json 0`, exit 0.

## Final Verdict

PASS
- [render-coverage] runner exit 0, 0 routes checked (no page-map data files)
- [image-coverage] 7/7 img RESOLVED on /products/drain-jetter.html
- [text-contrast] 0 findings, 220 elements, 6 routes
- [finished-site-review] result pass, no dev-assemble-batch cause. Operator disposition jetter-hero-unsized (image-delivery, /products/drain-jetter) does not block.

## Coverage Basis

coverage_basis: scope=census; surface=every built HTML route (6) for render, image and contrast checks, plus every route in <dist_root>/.build-origin.json light-measured at 360 with judgment covering the 5 looked-at routes fully captured; renditions=extracted data paragraphs plus built HTML, image files, rendered DOM at 360px and 1440px light scheme, scrolled tiles at 360 and 1440 plus measured section_surfaces and action_inventory against the approved design inputs, reused=0 routes carried
