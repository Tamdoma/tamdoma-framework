---
skill: dev-assemble-batch
result: DONE
coverage: complete
units:
  - unit_id: service-template
    result: done
    outputs:
      - .temp/proof-34b/spine/site/src/pages/[...service].astro
inventory:
  - .temp/proof-34b/spine/site/src/pages/[...service].astro
local_plans:
  - phases/page-assembly
---

# dev-assemble-batch b1

Turns: 2 (no lookup rounds)

## service-template

Root rest route `src/pages/[...service].astro` for family key `service` (param `service`).

- Members inlined in `getStaticPaths`: plumbing -> `services/plumbing`, drain-cleaning -> `services/drain-cleaning` (writer-manifest routes from the spec).
- Page data imported statically from `../data/services/<slug>.json` and passed per member as a prop. No `astro:content`, no module-level member constant.
- Each file normalized once via `normalizePage`. Sections render in composition order:
  1. `service-body` -> SectionContent (items: heading/title + content)
  2. `trust-stats` -> SectionStats (stats: value + label)
  3. `service-extras` -> SectionContent, gated on presence (absent on drain-cleaning)
  4. `cta` -> SectionCta (heading, body, ctaHref)
- Entries spread whole into their components, so every stored field reaches the component. Rendering of `content`, `body` and the string image items in `service-extras.items` through `md()`/`mdInline()` is the component's obligation.
- Wrapped in BaseLayout. No `meta` in the data envelope, so no title prop passed.

## Bindings

- route `/services/plumbing`, data_file `src/data/services/plumbing.json`, template `src/layouts/BaseLayout.astro`, unit_id `plumbing`
- route `/services/drain-cleaning`, data_file `src/data/services/drain-cleaning.json`, template `src/layouts/BaseLayout.astro`, unit_id `drain-cleaning`

## Observations

- The composition `cta` binding lists `ctaText` as shown, but neither data file stores `ctaText`. The link text lives inside `cta.body` markdown. Nothing was substituted.
- `service-extras.items` mixes object items with plain markdown string items (image + caption). SectionContent must accept both shapes.
- Site components, layout and `section-content` util did not exist under the output dir at assembly time.

## Unrendered keys

None.
