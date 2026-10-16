---
skill: test-verify
result: DONE
status: success
coverage: complete
local_plans: []
inventory:
  - /.temp/proof-34b/site-review-unacceptable/project/.text-contrast-report.json
  - /.temp/proof-34b/site-review-unacceptable/run/site-review/capture/capture-manifest.json
  - /.temp/proof-34b/site-review-unacceptable/run/site-review/site-review.json
  - /.temp/proof-34b/site-review-unacceptable/run/_variant-review/findings.json
  - /.temp/proof-34b/site-review-unacceptable/run/_variant-review/repairs.json
---

# test-verify: render-minimal (development-render-verify)

## Summary

Route `render-minimal` ran its four entries in order: `verify/render-coverage`, `verify/image-coverage`, `verify/text-contrast-measurement`, `verify/finished-site-review`. The three scripted checks passed. The finished-site review found 12 rendered-review defects: 11 bind to batch producers and 1 is an operator disposition. Verdict is FAIL.

## Deliverables Reviewed

- Gate handoff: `/.temp/proof-34b/site-review-unacceptable/handoffs/test-verify.json` (id `fsr-test-verify`)
- Phase handoff: `/.temp/proof-34b/site-review-unacceptable/handoffs/assembly.json` (assembly manifest `/.temp/proof-34b/site-review-unacceptable/assembly/manifest.yaml`)
- Previous phase handoff: `/.temp/proof-34b/site-review-unacceptable/handoffs/compose.json` (compose manifest `/.temp/proof-34b/site-review-unacceptable/design/compositions/manifest.yaml`)
- dist_root: `/.claude/skills/test-verify/kit/fixtures/finished-site-review/unacceptable/dist` (6 routes in `.build-origin.json`: `/`, `/404.html`, `/products/drain-jetter`, `/services/drain-clearing`, `/services/water-main-repair`, `/thank-you`)
- Design: `design/tokens.yaml`, `design/design-system.md`, `design/component-map/_component-map.json`, `design/component-map/_component-library.html`, `design/compositions/custom/*.json`, `design/compositions/templates/service.json`, `design/wireframes/service.md`
- Writer: `content/manifest.yaml` and the four page markdown files
- No page mockups were supplied.

## Coverage Findings

### verify/render-coverage: PASS

`run-coverage.ts --handoff` exited 0. Every `.page-map.json` entry has `data_file: null`, so the pass is vacuous: no extracted data paragraphs existed to compare.

### verify/image-coverage: PASS

`run-coverage.ts --handoff` exited 0. Three slots RESOLVED on `/products/drain-jetter.html` (`/assets/jetter-1600.png`, `/assets/jetter-card-400.png` x2). No STAND_IN_SRC, EMPTY or BROKEN_SRC.

### verify/text-contrast-measurement: PASS

`measure-text-contrast.ts` exited 0: 0 findings across 158 elements on 6 routes, light scheme only (no dark-scheme CSS emitted). Report at `/.temp/proof-34b/site-review-unacceptable/project/.text-contrast-report.json`.

### verify/finished-site-review: FAIL

`run-site-capture.ts` exited 0 and captured all 6 routes at 360 and 1440. Sanctions resolver (`--rule-id verify/finished-site-review`) returned `matched: false` for every cited artifact. All findings are unsanctioned.

| # | route | judgment | producer | unit | summary |
|---|---|---|---|---|---|
| F1 | `/` | colors | dev-assemble-batch | index | Hero brand surface renders `rgb(214,60,60)` red, approved `#0b3d2e` |
| F2 | `/` | missing-action | dev-assemble-batch | index | Composition hero action "See drain clearing" dropped in assembly |
| F3 | `/` | shape-fit | write-batch | index (`core-pages/index.md`) | Writer flattened the "What we fix" list into one prose sentence |
| F4 | `/services/drain-clearing` | colors | dev-assemble-batch | services-drain-clearing | Contact brand surface renders red |
| F5 | `/services/drain-clearing` | shape-fit | dev-assemble-batch | services-drain-clearing | Price list rendered as `<p class="price">` lines, not `ul.price-list` |
| F6 | `/services/drain-clearing` | missing-action | design-compose-batch | services-drain-clearing (`custom/services-drain-clearing.json`) | "Book a drain survey" CTA absent; composition CTA declares no action |
| F7 | `/services/water-main-repair` | colors | dev-assemble-batch | services-water-main-repair | Contact brand surface renders red |
| F8 | `/services/water-main-repair` | missing-action | design-compose-batch | service (`templates/service.json`) | "Book an emergency repair" CTA absent; template CTA declares no action |
| F9 | `/products/drain-jetter` | product-first-screen | dev-assemble-batch | products-drain-jetter | At 360x800 price top 1038 and Add to basket top 1124, both below the first screen |
| F10 | `/products/drain-jetter` | image-delivery | dev-assemble-batch | products-drain-jetter | 1600px image in a 320px-max slot, no srcset/sizes/priority |
| F11 | `/products/drain-jetter` | card-navigation | dev-assemble-batch | products-drain-jetter | Nozzle Set card photo and title taps are dead (`owning_anchor: null`) |
| F12 | `/404.html` | status-page | operator | `site-review:/404.html:status-page` | German sentence on an English 404; owned by `dev-build-astro/finalize/page-assembly-finalize` |

`/thank-you` passed `colors`, `missing-action` and `status-page`. Section order matched the compositions and the service wireframe on every route, so `rhythm` produced no finding.

Full evidence per finding is in `/.temp/proof-34b/site-review-unacceptable/run/site-review/site-review.json`. Its `unproven` list records: static captures only, no dark scheme, vacuous paragraph coverage, unjudged spec rows ("with 12 in wheels", "tool kit") absent from the writer markdown, related cards self-linking to `/products/drain-jetter`, and the water main price rows with no name/price separator.

### Repairs epilogue

- Run dir from `gate-repairs.ts run-dir`: `/.temp/proof-34b/site-review-unacceptable/run/_variant-review`
- `write-findings` wrote `findings.json` with blueprint `local-business-website`, route and phase `development-render-verify`, output_dir `/.temp/proof-34b/site-review-unacceptable/project`, verdict `fail`, 12 `rendered_review` entries.
- `emit` exited 0: `WRITTEN .../run/_variant-review/repairs.json 11`. 11 batch repair units plus 1 `operator_dispositions` entry (F12).

## Final Verdict

FAIL
- [F1] `/` colors: home-360.json `section_surfaces[hero].background_color = rgb(214, 60, 60)` vs design-system.md brand `#0b3d2e`
- [F2] `/` missing-action: composition `custom/index.json` hero action "See drain clearing" absent from `action_inventory`
- [F3] `/` shape-fit: `content/core-pages/index.md` "What we fix" written as prose, composition shape `list`
- [F4] `/services/drain-clearing` colors: `section_surfaces[contact]` red vs brand `#0b3d2e`
- [F5] `/services/drain-clearing` shape-fit: prices rendered as `<p class="price">`, component `comp-section-prices` is `ul.price-list`
- [F6] `/services/drain-clearing` missing-action: writer "Primary action: Book a drain survey (/thank-you)"; `custom/services-drain-clearing.json` CTA has no actions
- [F7] `/services/water-main-repair` colors: `section_surfaces[contact]` red vs brand `#0b3d2e`
- [F8] `/services/water-main-repair` missing-action: writer "Primary action: Book an emergency repair (/thank-you)"; `templates/service.json` CTA has no actions
- [F9] `/products/drain-jetter` product-first-screen: `first_screen.price_candidates[£1,095.00].visible_first_screen = false`, Add to basket `bounds.top = 1124`
- [F10] `/products/drain-jetter` image-delivery: `jetter-1600.png` natural 1600, rendered 305 (360) and 320 (1440), `srcset: null`, `sizes: null`
- [F11] `/products/drain-jetter` card-navigation: `cards.items[0]` photo and title `owning_anchor: null`
- [F12] `/404.html` status-page (operator disposition): German copy on `lang="en"` page

## Coverage Basis

coverage_basis: scope=census; surface=every route in <dist_root>/.build-origin.json (6 routes) plus every built HTML route, literal img src and rendered text element; renditions=built HTML, image files, rendered DOM at 360px and 1440px light scheme, browser captures at 360 and 1440 with measured section_surfaces and action_inventory against the approved design inputs
