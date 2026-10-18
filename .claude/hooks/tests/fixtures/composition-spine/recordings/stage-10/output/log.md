---
skill: dev-assemble-batch
result: PARTIAL
coverage:
  residue:
    - "chrome zones comp-header-main and comp-footer-main not rendered: no component map or layout path bound in the handoff"
    - "section components comp-section-content, comp-section-stats, comp-section-cta rendered as inline markup in the route: no component file paths bound in the handoff"
    - "gallery img tags lack width/height: service-extras images carry no dimensions"
units:
  - unit_id: service-template
    result: done
    outputs:
      - ".temp/proof-34b/spine/site/src/pages/services/[...slug].astro"
inventory:
  - ".temp/proof-34b/spine/site/src/pages/services/[...slug].astro"
local_plans:
  - phases/page-assembly
---

# dev-assemble-batch b1

Turns: 2 (no lookup rounds).

Unit `service-template` (SERVICE family) written to `src/pages/services/[...slug].astro`.

- getStaticPaths inlines the resolved members `plumbing` and `drain-cleaning` from composition `pages[]`. No module-level constants. Data imports point at `src/data/_approved/services/<slug>.json`.
- Joins by consumer ID: `data['service-body']`, `data['trust-stats']`, `data['service-extras']`, `data.cta`, in composition order 1-4.
- `service-extras` is gated by presence. drain-cleaning has no entry and renders no extras region.
- Fields rendered: service-body blocks (via `sectionParts`), items service/price, rows cells. trust-stats value/label. service-extras blocks, images src/alt/caption (slot as `data-slot`). cta headline, body (stored field, `mdInline`), ctaText, ctaHref, plus cta blocks.
- Backgrounds: base, card, base, elevated as `bg-surface-<name>`.

Bindings:
- `{route: /services/plumbing/, data_file: src/data/_approved/services/plumbing.json, template: null, sources: [src/data/_approved/services/plumbing.json, src/pages/services/[...slug].astro]}`
- `{route: /services/drain-cleaning/, data_file: src/data/_approved/services/drain-cleaning.json, template: null, sources: [src/data/_approved/services/drain-cleaning.json, src/pages/services/[...slug].astro]}`

Unrendered keys: none. Metadata keys `sectionId`, `parseStatus`, `component` are not render-eligible.
