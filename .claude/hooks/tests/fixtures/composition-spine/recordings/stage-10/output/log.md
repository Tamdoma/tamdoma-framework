---
skill: dev-assemble-batch
result: PARTIAL
coverage:
  residue:
    - "image-dimensions: service-extras images carry no width/height, so the <img> tags violate Prohibition 0 until dimensions are added to page data"
    - "layout-meta: page data has no meta/title/description field, so BaseLayout is rendered without title or description props"
    - "unverified-interfaces: SectionContent, SectionStats, SectionCta, BaseLayout, the services collection schema, sectionParts and md were not readable by this worker; the route assumes a background prop plus a default slot, a 'services' collection keyed by id, and sectionParts(entry) returning {heading, content}[]"
units:
  - unit_id: service-template
    result: done
    outputs:
      - ".temp/proof-34b/spine/site/src/pages/services/[...slug].astro"
    findings:
      - "service-extras image src values start with /public/ (stored field rendered as-is); built URLs normally drop the /public prefix"
      - "cta.body read directly per the handoff objective (stored field, no derived helper), which overrides the generic no-entry.body rule"
inventory:
  - ".temp/proof-34b/spine/site/src/pages/services/[...slug].astro"
local_plans:
  - phases/page-assembly
---

# dev-assemble-batch b1

Turns: 2 (no lookup rounds)

Unit service-template assembled as one dynamic route. getStaticPaths inlines the member list from composition pages[] (plumbing, drain-cleaning) and filters the services collection by it.

Sections render in composition order through the matching components:
1. service-body via SectionContent (background base): blocks heading + md(content), items as service/price dl pairs, rows as table cells.
2. trust-stats via SectionStats (background card): blocks (empty in both members) and stats as value/label dl pairs, read from page data.
3. service-extras via SectionContent (background base), gated by presence. Renders on plumbing only. Blocks plus images as figure/img/figcaption with caption.
4. cta via SectionCta (background elevated): headline, md(body), ctaHref/ctaText link, plus its blocks.

Block access goes through sectionParts. Orphan keys: none. Metadata keys skipped: sectionId, parseStatus, component, image slot (rendered as data-slot), image source.

Unrendered keys: none.

Bindings:
- {route: /services/plumbing/, data_file: src/data/_approved/services/plumbing.json, template: src/layouts/BaseLayout.astro, sources: [src/data/_approved/services/plumbing.json, src/layouts/BaseLayout.astro, src/pages/services/[...slug].astro]}
- {route: /services/drain-cleaning/, data_file: src/data/_approved/services/drain-cleaning.json, template: src/layouts/BaseLayout.astro, sources: [src/data/_approved/services/drain-cleaning.json, src/layouts/BaseLayout.astro, src/pages/services/[...slug].astro]}
