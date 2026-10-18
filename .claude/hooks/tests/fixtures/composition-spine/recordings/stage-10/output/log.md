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
      - "Gallery image has no stored dimensions; img carries width=800 height=600 to satisfy Prohibition 0 (CLS). Replace with real dimensions when the image pipeline supplies them."
      - "Component file paths (src/components/sections/SectionContent|SectionStats|SectionCta.astro) and BaseLayout title/description props are assumed from comp-section-content / comp-section-stats / comp-section-cta; components are used as wrapper shells with a default slot."
inventory:
  - .temp/proof-34b/spine/site/src/pages/services/[...slug].astro
local_plans: []
---

# dev-assemble-batch b1

Turns: 2 (no lookup rounds).

## service-template

Route `src/pages/services/[...slug].astro` for the SERVICE family. `getStaticPaths` inlines the resolved members `['plumbing', 'drain-cleaning']` and loads `src/data/_approved/services/<slug>.json` via `import.meta.glob` inside the function, so no module-level constants exist and the route survives code-splitting. A missing member data file throws.

Composition sections, in order, joined by consumer ID on `data[consumerId]`:

1. `service-body` (comp-section-content, bg base): blocks heading + content (md), rows cells (table), items service/price pairs.
2. `trust-stats` (comp-section-stats, bg card): blocks (empty in both members), stored stats value/label pairs. Rendered from the stored entry, not composition props.
3. `service-extras` (comp-section-content, bg base, conditional present_in_content): gated on `data['service-extras']` presence. Blocks heading + content, images src/alt with captions. drain-cleaning has no entry and skips the section.
4. `cta` (comp-section-cta, bg elevated): blocks heading + content, headline, body (md), ctaText, ctaHref.

Block access goes through `sectionParts` only. Metadata keys excluded: sectionId, parseStatus, component.

Bindings:
- route `/services/plumbing/`, data_file `src/data/_approved/services/plumbing.json`, template `src/layouts/BaseLayout.astro`
- route `/services/drain-cleaning/`, data_file `src/data/_approved/services/drain-cleaning.json`, template `src/layouts/BaseLayout.astro`

Unrendered keys: none.
