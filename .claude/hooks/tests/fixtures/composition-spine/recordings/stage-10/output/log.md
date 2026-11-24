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
      - "cta entry stores heading/body/ctaHref; composition binding shows headline/ctaText, which the data file does not store (link label lives inside body markdown)"
inventory:
  - .temp/proof-34b/spine/site/src/pages/[...service].astro
---

# dev-assemble-batch b1

Turns: 2 (no lookup rounds)

## Unit service-template

Root rest route `src/pages/[...service].astro` for the SERVICE family (param `service`).

- getStaticPaths inlines both members with their data imports: plumbing -> `services/plumbing`, drain-cleaning -> `services/drain-cleaning`.
- Data read by static import from `../data/services/<slug>.json`, normalized once with `normalizePage`. No `astro:content`.
- Sections in composition order: service-body (SectionContent, base), trust-stats (SectionStats, card), service-extras (SectionContent, base, presence-gated; absent on drain-cleaning), cta (SectionCta, elevated).
- Each entry spread whole into its component, so every stored field (items heading/title/content and markdown string items, stats value/label, cta heading/body/ctaHref, sectionId) reaches the component.
- BaseLayout rendered without props: the page-data envelope carries no meta/title field.

## Bindings

- {route: /services/plumbing, data_file: src/data/services/plumbing.json, template: src/layouts/BaseLayout.astro, sources: [src/data/services/plumbing.json, src/layouts/BaseLayout.astro, src/pages/[...service].astro], unit_id: plumbing}
- {route: /services/drain-cleaning, data_file: src/data/services/drain-cleaning.json, template: src/layouts/BaseLayout.astro, sources: [src/data/services/drain-cleaning.json, src/layouts/BaseLayout.astro, src/pages/[...service].astro], unit_id: drain-cleaning}

## Unrendered keys

- cta.headline / cta.ctaText (SectionCta props `headline`, `ctaText`): declared in composition binding.shown, not stored in either data file.
