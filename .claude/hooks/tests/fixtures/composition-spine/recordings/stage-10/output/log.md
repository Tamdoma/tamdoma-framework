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
      - "cta entries carry no ctaText key; binding.shown lists ctaText, link label lives inside cta.body markdown"
      - "page data carries no meta; BaseLayout rendered without title/description props"
inventory:
  - .temp/proof-34b/spine/site/src/pages/[...service].astro
local_plans:
  - phases/page-assembly
---

# dev-assemble-batch b1

Turns: 2 (no lookup rounds)

## Unit service-template

Root rest route `src/pages/[...service].astro` for family key `service` (param `service`).

- Members inlined in `getStaticPaths`: plumbing at `/services/plumbing`, drain-cleaning at `/services/drain-cleaning`. Page data imported directly from `../data/services/<slug>.json` and passed as a prop, so no module-level constants are shared across code-split chunks.
- Each data file passes once through `normalizePage`, then sections read by consumer ID.
- Composition order: service-body (SectionContent, bg base), trust-stats (SectionStats, bg card), service-extras (SectionContent, bg base, gated on presence because drain-cleaning has no entry), cta (SectionCta, bg elevated).
- Entries are spread whole into their components, so every stored field (items heading/title/content and string items, stats value/label, cta heading/body/ctaHref, sectionId) reaches the component unchanged. No derived helpers.

## Bindings

- {route: /services/plumbing, data_file: src/data/services/plumbing.json, template: src/layouts/BaseLayout.astro, sources: [src/data/services/plumbing.json, src/layouts/BaseLayout.astro, src/pages/[...service].astro], unit_id: plumbing}
- {route: /services/drain-cleaning, data_file: src/data/services/drain-cleaning.json, template: src/layouts/BaseLayout.astro, sources: [src/data/services/drain-cleaning.json, src/layouts/BaseLayout.astro, src/pages/[...service].astro], unit_id: drain-cleaning}

## Unrendered keys

- cta.ctaText (prop `ctaText` on SectionCta): absent from both member data files; nothing to render at page level.

## Orphan keys

None. Every `sections.*` key in both data files maps to a composition section.
