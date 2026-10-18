---
skill: dev-assemble-batch
result: PARTIAL
status: partial
coverage:
  residue:
    - "component-import: comp-section-content, comp-section-stats, comp-section-cta have no resolved .astro paths (no component map in the handoff, site/src/components absent); sections render inline in the route"
    - "chrome: comp-header-main and comp-footer-main not rendered (no resolved component paths); route wraps in src/layouts/BaseLayout.astro, which does not exist yet"
    - "image-dimensions: service-extras images carry no width/height, so <img> renders without dimensions (Prohibition 0)"
units:
  - unit_id: service-template
    result: done
    outputs:
      - .temp/proof-34b/spine/site/src/pages/services/[...slug].astro
    findings:
      - "Section components unresolved; inline section markup used"
      - "Chrome components unresolved; BaseLayout import is unverified"
      - "Image width/height missing from page data"
inventory:
  - .temp/proof-34b/spine/site/src/pages/services/[...slug].astro
local_plans: []
---

# dev-assemble-batch b1

Turns: 2 (no lookup rounds).

Route: `/services/<slug>/` from `src/pages/services/[...slug].astro`. `getStaticPaths` inlines the resolved members `['plumbing', 'drain-cleaning']` from composition `pages[]`, loads `src/data/_approved/services/<slug>.json` via an eager `import.meta.glob` inside the function, and throws on a missing member file. No module-level constants are shared with `getStaticPaths`.

Joins (template mode, `data[consumerId]`):
1. `service-body` (order 1, bg base): blocks via `sectionParts` (heading + `md(content)`), `items` service/price pairs, `rows` cells.
2. `trust-stats` (order 2, bg card): blocks via `sectionParts`, `stats` value/label pairs.
3. `service-extras` (order 3, bg base, conditional): gated on presence. Blocks via `sectionParts`, `images` with src, alt, slot, source and caption. drain-cleaning has no entry and skips the section.
4. `cta` (order 4, bg elevated): blocks via `sectionParts` (heading "Ready When You Are"), plus stored `headline`, `body`, `ctaText`, `ctaHref` rendered directly.

Bindings:
- `{route: /services/plumbing/, data_file: src/data/_approved/services/plumbing.json, template: src/layouts/BaseLayout.astro, sources: [src/data/_approved/services/plumbing.json, src/layouts/BaseLayout.astro, src/pages/services/[...slug].astro]}`
- `{route: /services/drain-cleaning/, data_file: src/data/_approved/services/drain-cleaning.json, template: src/layouts/BaseLayout.astro, sources: [src/data/_approved/services/drain-cleaning.json, src/layouts/BaseLayout.astro, src/pages/services/[...slug].astro]}`

Orphan keys: none. Metadata keys `sectionId`, `parseStatus`, `component` are not rendered.

Unrendered keys: none.

Forms: none. Schema facts: none supplied.
