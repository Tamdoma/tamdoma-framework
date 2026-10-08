---
skill: test-verify
handoff_id: fsr-test-verify
route: render-minimal
blueprint: local-business-website
phase: development-render-verify
verdict: FAIL
---

# test-verify: render-minimal

## Summary

Route `render-minimal` ran `verify/render-coverage`, `verify/image-coverage` and `verify/finished-site-review` in order over the published Acme Drains fixture build (5 routes in `.build-origin.json`).

| subroutine | result |
|---|---|
| verify/render-coverage | PASS (runner exit 0; vacuous: 0 routes checked, `project/src/data` holds only `.gitkeep`) |
| verify/image-coverage | PASS (runner exit 0; 5 pages, 0 image slots, 0 img src) |
| verify/finished-site-review | FAIL (9 findings: 8 batch-producer, 1 operator) |

No sanctions matched (`sanctions-register check` returned `matched:false` for every cited scope).

## Deliverables Reviewed

- Dist: `/.claude/skills/test-verify/kit/fixtures/finished-site-review/unacceptable/dist` (build_id f9766821..., build record sha256 684bcf5f..., dist tree sha256 14713634...)
- Phase handoff: `/.temp/proof-34b/site-review-unacceptable/handoffs/assembly.json`, previous: `handoffs/compose.json`
- Design: `design/tokens.yaml`, `design/design-system.md`, `design/component-map/_component-library.html`, `_component-map.json`, `design/compositions/{custom/index.json, custom/services-drain-clearing.json, templates/service.json, manifest.yaml}`
- Writer: `content/manifest.yaml`, `content/core-pages/index.md`, `content/service-pages/{drain-clearing,water-main-repair}.md`
- Captures: `run/site-review/capture/` (10 PNG + 10 measured JSON at 360 and 1440, `capture-manifest.json`)
- Script reports: `run/test-verify.log.md.render-coverage.json`, `run/test-verify.log.md.image-coverage.json`

No page mockups were declared. Compositions are the page-level authority.

## Coverage Findings

| id | route | judgment | producer | unit | summary |
|---|---|---|---|---|---|
| F1 | / | colors | dev-assemble-batch | index | Hero brand surface renders red #d63c3c, approved is #0b3d2e. |
| F2 | /services/drain-clearing | colors | dev-assemble-batch | services-drain-clearing | Contact brand surface renders red #d63c3c. |
| F3 | /services/water-main-repair | colors | dev-assemble-batch | services-water-main-repair | Contact brand surface renders red #d63c3c. |
| F4 | / | missing-action | dev-assemble-batch | index | Approved hero action "See drain clearing" dropped in assembly. |
| F5 | /services/drain-clearing | missing-action | design-compose-batch | services-drain-clearing | Composition never declares the "Book a drain survey" booking action. |
| F6 | /services/water-main-repair | missing-action | design-compose-batch | service (template) | Service template never declares the "Book an emergency repair" booking action. |
| F7 | /services/drain-clearing | shape-fit | dev-assemble-batch | services-drain-clearing | Price list flattened to `p.price` paragraphs in assembly. |
| F8 | / | shape-fit | write-batch | index | Writer flattened the "What we fix" list into prose. |
| F9 | /404.html | status-page | operator | site-review:/404.html:status-page | German sentence in an `lang=en` page. Finalize-owned (`dev-build-astro/finalize/page-assembly-finalize`). |

Full evidence per finding: `run/site-review/site-review.json` and `run/findings.json`.

Judged clean: `/thank-you` (all judgments), `rhythm` on every route (section order matches compositions, no conditional drop-out gaps), `colors` on `/404.html` and `/thank-you` (light surfaces only).

## Repairs

- `run/findings.json` verdict `fail`, output_dir `/.temp/proof-34b/site-review-unacceptable/project`.
- Emit: `WRITTEN .../run/repairs.json 8`. Envelope carries 8 batch repair units (5 dev-assemble-batch, 2 design-compose-batch, 1 write-batch) and 1 `operator_dispositions` entry (F9).

## Final Verdict

FAIL
- [verify/finished-site-review] F1-F3 colors on `/`, `/services/drain-clearing`, `/services/water-main-repair`
- [verify/finished-site-review] F4-F6 missing-action on `/`, `/services/drain-clearing`, `/services/water-main-repair`
- [verify/finished-site-review] F7-F8 shape-fit on `/services/drain-clearing`, `/`
- [verify/finished-site-review] F9 status-page on `/404.html` (operator disposition, non-blocking)

## Coverage Basis

coverage_basis: scope=census; surface=every route in <dist_root>/.build-origin.json plus every built HTML route and every literal img src; renditions=browser captures at 360 and 1440 plus measured section_surfaces and action_inventory against the approved design inputs, extracted data paragraphs plus built HTML, built HTML plus image files
