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
    findings:
      - "cta entry carries no ctaText on either member although binding.shown lists it; nothing stored to render"
inventory:
  - .temp/proof-34b/spine/site/src/pages/[...service].astro
local_plans:
  - phases/page-assembly
---

# dev-assemble-batch b1

Turns: 2 (no lookup rounds)

Unit `service-template` (TEMPLATE family `service`, param `service`): wrote one root rest route file. `getStaticPaths` inlines both members with their writer-manifest routes and static JSON imports from `../data/services/<slug>.json`. No content collections. Each file passes once through `normalizePage`. Sections render in composition order:

1. `service-body` -> SectionContent (spread typed props: sectionId, items)
2. `trust-stats` -> SectionStats (spread: sectionId, stats)
3. `service-extras` -> SectionContent, gated on presence (absent on drain-cleaning)
4. `cta` -> SectionCta (spread: sectionId, heading, body, ctaHref)

Entries are spread whole so every stored field reaches its component. No derived helper replaces a stored field.

## Bindings

- route=/services/plumbing data_file=src/data/services/plumbing.json template=src/layouts/BaseLayout.astro sources=[src/data/services/plumbing.json, src/layouts/BaseLayout.astro, src/pages/[...service].astro] unit_id=plumbing
- route=/services/drain-cleaning data_file=src/data/services/drain-cleaning.json template=src/layouts/BaseLayout.astro sources=[src/data/services/drain-cleaning.json, src/layouts/BaseLayout.astro, src/pages/[...service].astro] unit_id=drain-cleaning

## Unrendered keys

- `cta.ctaText` (SectionCta prop `ctaText`): listed in binding.shown but absent from both data files. The link label exists only inside `cta.body` markdown (`[Book a plumber](/contact/)`, `[Clear my drain](/contact/)`), which renders through `body`.

## Notes

- `service-extras.items` holds two bare markdown image strings alongside heading/content objects. They pass through to SectionContent unchanged. The component must render string items through `md()`.
