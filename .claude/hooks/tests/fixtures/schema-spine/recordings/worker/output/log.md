---
skill: dev-assemble-batch
result: PARTIAL
status: partial
coverage:
  residue:
    - "service-body items render: ContentBlock reads only entry.blocks via sectionParts; drain-cleaning and pipe-repair carry their body under sections.service-body.items, so both service pages render an empty content block"
units:
  - unit_id: home
    result: done
    outputs:
      - /.temp/schema-spine/site/src/pages/index.astro
  - unit_id: contact
    result: done
    outputs:
      - /.temp/schema-spine/site/src/pages/contact.astro
  - unit_id: thank-you
    result: done
    outputs:
      - /.temp/schema-spine/site/src/pages/thank-you.astro
  - unit_id: "family:service"
    result: done
    outputs:
      - "/.temp/schema-spine/site/src/pages/[...service].astro"
    findings:
      - "Unrendered keys: sections.service-body.items (heading, content) on drain-cleaning and pipe-repair; ContentBlock needs an items-reading path (or the data needs blocks[]) to show them"
      - "pipe-repair route /services/pipe-repair has no schema-facts entry; page emits no JSON-LD per schema-graph-rendering.md"
inventory:
  - /.temp/schema-spine/site/src/pages/index.astro
  - /.temp/schema-spine/site/src/pages/contact.astro
  - /.temp/schema-spine/site/src/pages/thank-you.astro
  - "/.temp/schema-spine/site/src/pages/[...service].astro"
local_plans:
  - phases/page-assembly
---

# dev-assemble-batch schema-spine-assembly-r1-b1

Turns: 2 (no lookup rounds)

## Assembly

- Each page passes its data file once through `normalizePage`, renders the single composition section (`comp-content-block`) through `ContentBlock` with `entry={page.sections[<consumer>]}`, and passes `meta.title`/`meta.description` to `BaseLayout`.
- `thank-you` passes `noIndex={true}` (spec `noindex: true`). Others omit it.
- JSON-LD: every page imports `src/data/shared/schema-facts.json`, looks up its route with trailing slashes ignored on both sides, and emits exactly one `<script type="application/ld+json">` in the `head` slot containing `{"@context":"https://schema.org","@graph": entry.graph}` with the graph verbatim and `</script` escaped. A route with no entry emits nothing.
- Service family: root rest route `[...service].astro`, param `service`, `getStaticPaths` inlines members `drain-cleaning` -> `/services/drain-cleaning` and `pipe-repair` -> `/services/pipe-repair` (routes from each member's data file). Data loads by `unit_id` via `import.meta.glob` over `src/data/services/*.json`.
- Composition backgrounds (`bg-surface-base` / `base`) are not passed: `ContentBlock` declares only an `entry` prop.

## Unrendered keys

- `sections.service-body.items` on `drain-cleaning` and `pipe-repair`: needs `ContentBlock` to read `items` (heading, content), or content extraction to store the body as `blocks[]`. Page files may not re-shape entries locally, so this is returned to the parent.

## Bindings

- `{route: "/", data_file: "src/data/pages/home.json", template: "src/layouts/BaseLayout.astro", sources: ["src/data/pages/home.json", "src/layouts/BaseLayout.astro", "src/pages/index.astro"], unit_id: "home"}`
- `{route: "/contact/", data_file: "src/data/pages/contact.json", template: "src/layouts/BaseLayout.astro", sources: ["src/data/pages/contact.json", "src/layouts/BaseLayout.astro", "src/pages/contact.astro"], unit_id: "contact"}`
- `{route: "/thank-you/", data_file: "src/data/pages/thank-you.json", template: "src/layouts/BaseLayout.astro", sources: ["src/data/pages/thank-you.json", "src/layouts/BaseLayout.astro", "src/pages/thank-you.astro"], unit_id: "thank-you"}`
- `{route: "/services/drain-cleaning", data_file: "src/data/services/drain-cleaning.json", template: "src/layouts/BaseLayout.astro", sources: ["src/data/services/drain-cleaning.json", "src/layouts/BaseLayout.astro", "src/pages/[...service].astro"], unit_id: "drain-cleaning"}`
- `{route: "/services/pipe-repair", data_file: "src/data/services/pipe-repair.json", template: "src/layouts/BaseLayout.astro", sources: ["src/data/services/pipe-repair.json", "src/layouts/BaseLayout.astro", "src/pages/[...service].astro"], unit_id: "pipe-repair"}`

## Forms

None. No section in this batch renders a provider-backed form.
