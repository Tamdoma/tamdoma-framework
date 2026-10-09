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
      - "service-extras images[] carry no width/height; route renders <img> without dimensions (Prohibition 0) until the data supplies them or an OptimizedImage wrapper exists"
      - "image src '/public/heater.png' rendered as stored; '/public/' prefix will not resolve in Astro output"
      - "site/ was empty at assembly time; imports assume BaseLayout, Header, Footer, sections/SectionContent|SectionStats|SectionCta, utils/section-content, utils/markdown, utils/inner-content-styles, and data mirror src/data/_approved/services/<slug>.json"
inventory:
  - .temp/proof-34b/spine/site/src/pages/services/[...slug].astro
local_plans:
  - phases/page-assembly
---

# dev-assemble-batch b1

Turns: 2

## service-template

Route `src/pages/services/[...slug].astro` for the SERVICE family. Members `plumbing` and `drain-cleaning` are inlined inside `getStaticPaths` (no module-level constants). Data loads per member through `import.meta.glob` (eager) inside `getStaticPaths` and throws when a member has no data file.

Section joins by consumer ID on `data[consumerId]`, in composition order:

1. `service-body` (comp-section-content, bg-surface-base): blocks via `sectionParts` (heading + `md(content)`), `items` service/price pairs, `rows` cells.
2. `trust-stats` (comp-section-stats, bg-surface-card): blocks via `sectionParts`, `stats` value/label pairs from the stored entry.
3. `service-extras` (comp-section-content, bg-surface-base, conditional): gated on `data['service-extras']` presence. Absent for drain-cleaning. Blocks via `sectionParts`, `images` src/alt/caption.
4. `cta` (comp-section-cta, bg-surface-elevated): blocks via `sectionParts`, `headline`, `md(body)`, `ctaText`, `ctaHref`.

Stored fields render directly. No derived helper replaces a stored field. Metadata keys `sectionId`, `parseStatus`, `component` are not render-eligible.

Unrendered keys: none.
Orphan keys: none.

Bindings:
- route /services/plumbing/, data_file src/data/_approved/services/plumbing.json, template src/layouts/BaseLayout.astro
- route /services/drain-cleaning/, data_file src/data/_approved/services/drain-cleaning.json, template src/layouts/BaseLayout.astro

Lookups: none.
