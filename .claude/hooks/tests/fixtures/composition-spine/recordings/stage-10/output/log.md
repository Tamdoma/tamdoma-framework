---
skill: dev-assemble-batch
result: DONE
status: success
coverage: complete
units:
  - unit_id: service-template
    result: done
    outputs:
      - .temp/proof-34b/spine/site/src/pages/[...service].astro
    findings: []
inventory:
  - .temp/proof-34b/spine/site/src/pages/[...service].astro
local_plans:
  - phases/page-assembly
---

# dev-assemble-batch b1

Turns: 2 (no lookup rounds).

## service-template

Root rest route `src/pages/[...service].astro`, param `service` (family key `service`). Members inlined inside `getStaticPaths`: plumbing at `/services/plumbing`, drain-cleaning at `/services/drain-cleaning`. Page data imported directly from `../data/_approved/services/<slug>.json` and passed as props. No content collections, no module-level member constants.

Sections in composition order, joined by consumer ID on `data[consumerId]`:

1. `service-body` via SectionContent (background base): blocks heading + content, items service/price, rows cells.
2. `trust-stats` via SectionStats (background card): stored `stats` value/label pairs from page data, blocks (empty).
3. `service-extras` via SectionContent (background base), gated on presence (absent on drain-cleaning): blocks, plus images as figure/img/figcaption with caption, slot and source as data attributes.
4. `cta` via SectionCta (background elevated): headline, body, ctaText, ctaHref, plus blocks.

Block access goes through `sectionParts` from `src/utils/section-content.ts`. Prose renders through `md()`, table cells through `mdInline()`.

Bindings:

- `{route: /services/plumbing, data_file: src/data/_approved/services/plumbing.json, template: src/layouts/BaseLayout.astro, sources: [src/data/_approved/services/plumbing.json, src/layouts/BaseLayout.astro, src/pages/[...service].astro], unit_id: plumbing}`
- `{route: /services/drain-cleaning, data_file: src/data/_approved/services/drain-cleaning.json, template: src/layouts/BaseLayout.astro, sources: [src/data/_approved/services/drain-cleaning.json, src/layouts/BaseLayout.astro, src/pages/[...service].astro], unit_id: drain-cleaning}`

Assumptions (component sources were not in the read set):

- SectionContent, SectionStats and SectionCta accept a `background` prop and render the default slot. Section markup is passed as slot children.
- BaseLayout is called with no props. The page data has no `meta` entry to supply a title.

Unrendered keys: none. `sectionId`, `parseStatus` and `component` are metadata.
