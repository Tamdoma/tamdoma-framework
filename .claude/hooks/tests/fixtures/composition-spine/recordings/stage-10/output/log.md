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
      - "BaseLayout receives no title/description: page data carries no meta entry"
      - "Component prop contracts (SectionContent, SectionStats, SectionCta, sectionParts) were not readable in this batch; route passes the stored fields by name"
inventory:
  - .temp/proof-34b/spine/site/src/pages/services/[...slug].astro
local_plans:
  - phases/page-assembly
---

# dev-assemble-batch b1

Turns: 2 (no lookup rounds)

## service-template

Route: `src/pages/services/[...slug].astro`, SERVICE family, members `plumbing`, `drain-cleaning` inlined inside `getStaticPaths`. Data loads from `src/data/_approved/services/<slug>.json` through an eager `import.meta.glob` scoped inside `getStaticPaths`. A member without a data file throws.

Sections in composition order, joined on `data[consumerId]`:

1. `service-body` -> SectionContent (background base): `blocks` via `sectionParts`, `items`, `rows`, `images`.
2. `trust-stats` -> SectionStats (background card): stored `stats` value/label pairs. Entry `blocks` is empty.
3. `service-extras` -> SectionContent (background base), gated on presence. Absent on drain-cleaning. Plumbing renders `blocks` and `images` (with captions).
4. `cta` -> SectionCta (background elevated): `headline`, `body`, `ctaText`, `ctaHref`, plus `blocks` via `sectionParts`.

Metadata keys not rendered: `sectionId`, `parseStatus`, `component`.

## Unrendered keys

None in the route. Rendering of `items`, `rows`, `images[].caption` and `cta.blocks` depends on SectionContent / SectionCta accepting those props.

## Not verified

No astro build or typecheck ran. The site tree held no layout, components, or utils at write time.
