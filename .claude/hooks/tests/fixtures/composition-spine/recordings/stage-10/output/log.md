---
skill: dev-assemble-batch
result: DONE
status: success
coverage: complete
units:
  - unit_id: service-template
    result: done
    outputs:
      - .temp/proof-34b/spine/site/src/pages/services/[...slug].astro
    findings:
      - "Component prop/slot interfaces for BaseLayout, SectionContent, SectionStats, SectionCta were not readable in this batch; route passes background and renders content as slot children."
      - "Gallery img width/height (800x600) are placeholder dimensions; no stored dimensions exist in page data."
inventory:
  - .temp/proof-34b/spine/site/src/pages/services/[...slug].astro
local_plans:
  - phases/page-assembly
---

# dev-assemble-batch b1

Turns: 2 (no lookup rounds).

## service-template

Route: `src/pages/services/[...slug].astro`. Branch: named template family SERVICE, legacy mode (no `content_atoms`).

- Members inlined in `getStaticPaths`: plumbing, drain-cleaning (from composition `pages[]`). Data read by static import from `../../data/_approved/services/<slug>.json`. No `astro:content`.
- Sections in composition order, joined by consumer ID `data[consumerId]`:
  1. `service-body` -> SectionContent (base): blocks heading/content via `sectionParts` + `md()`, items service/price pairs, table rows/cells.
  2. `trust-stats` -> SectionStats (card): stored `stats` value/label pairs, blocks (empty) via `sectionParts`.
  3. `service-extras` -> SectionContent (base), gated on presence (absent on drain-cleaning): blocks, images as figure/img/figcaption with captions.
  4. `cta` -> SectionCta (elevated): headline, body (`md()`), ctaText, ctaHref, blocks.
- Excluded metadata keys: `sectionId`, `parseStatus`, `component`.
- Wrapped in BaseLayout; title from first service-body block heading, description from cta body (no `meta` in data).

## Unrendered keys

None.

## Bindings

- route `/services/plumbing/`, data_file `src/data/_approved/services/plumbing.json`, template `src/layouts/BaseLayout.astro`, sources sorted: layout, data, route file.
- route `/services/drain-cleaning/`, data_file `src/data/_approved/services/drain-cleaning.json`, template `src/layouts/BaseLayout.astro`, sources sorted: layout, data, route file.

## Not verified

No `astro build` run in this batch. Component interfaces and `sectionParts` return shape were assumed (`{heading, content}`), not read.
