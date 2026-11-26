---
skill: dev-assemble-batch
result: DONE
status: success
coverage: complete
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
      - /.temp/schema-spine/site/src/pages/[...service].astro
inventory:
  - /.temp/schema-spine/site/src/pages/index.astro
  - /.temp/schema-spine/site/src/pages/contact.astro
  - /.temp/schema-spine/site/src/pages/thank-you.astro
  - /.temp/schema-spine/site/src/pages/[...service].astro
local_plans:
  - phases/page-assembly
---

# dev-assemble-batch schema-spine-assembly-r1-b1

Turns: 2

## Summary

- `home`, `contact`, `thank-you`: dedicated CUSTOM page files. Each passes its page data once through `normalizePage`, renders `page.sections.body` through `ContentBlock` (`entry` prop, the component's only prop), and passes `meta.title`/`meta.description` to `BaseLayout`. `thank-you` passes `noIndex={true}` per its spec.
- `family:service`: root rest route `src/pages/[...service].astro` (param `service`). `getStaticPaths` inlines the two resolved members from `compositions/service.json` `pages[]` at the routes their data files carry (`/services/drain-cleaning`, `/services/pipe-repair`). Member data loads by `unit_id` from `src/data/services/<unit_id>.json`; a missing file throws `SERVICE_DATA_MISSING`.

## Schema JSON-LD

Every page imports `src/data/shared/schema-facts.json` at build time and selects the entry whose key equals the page route with trailing slashes ignored on both sides. Custom routes come from file position (`/`, `/contact/`, `/thank-you/`); service routes come from each member's data-file `route`. A matching entry emits exactly one `<script type="application/ld+json">` in the `head` slot holding `{"@context":"https://schema.org","@graph": entry.graph}` verbatim. A route with no entry emits no JSON-LD. Emission JSON-encodes the object, escapes `</script` as `<\/script`, validates with `JSON.parse`, and throws `SCHEMA_TOKEN_UNRESOLVED` when a bracket token survives. The worker did not open the facts file; its top-level shape (`{ "<route>": schema_facts }`) was taken from the comment header of `.claude/skills/_shared/scripts/inject-schema-facts.ts`.

## Notes

- Composition `background: bg-surface-base` / `base` is not applied: `ContentBlock` takes only `entry` and has no class or `sectionId` prop, so no section root id or surface class can be passed without editing the component.
- Spec rules name a `sectionParts` import; the CUSTOM pages import it alongside `normalizePage`. `ContentBlock` calls it internally.
- No build was run: the fixture's `build-origin.cjs` writes a record into the project root on build, outside this batch's scratch folder.

## Unrendered keys

None. Every data file carries one section entry, rendered through `ContentBlock`.

## Bindings

- {route: /, data_file: src/data/pages/home.json, template: src/layouts/BaseLayout.astro, sources: [src/data/pages/home.json, src/layouts/BaseLayout.astro, src/pages/index.astro], unit_id: home}
- {route: /contact/, data_file: src/data/pages/contact.json, template: src/layouts/BaseLayout.astro, sources: [src/data/pages/contact.json, src/layouts/BaseLayout.astro, src/pages/contact.astro], unit_id: contact}
- {route: /thank-you/, data_file: src/data/pages/thank-you.json, template: src/layouts/BaseLayout.astro, sources: [src/data/pages/thank-you.json, src/layouts/BaseLayout.astro, src/pages/thank-you.astro], unit_id: thank-you}
- {route: /services/drain-cleaning, data_file: src/data/services/drain-cleaning.json, template: src/layouts/BaseLayout.astro, sources: [src/data/services/drain-cleaning.json, src/layouts/BaseLayout.astro, "src/pages/[...service].astro"], unit_id: drain-cleaning}
- {route: /services/pipe-repair, data_file: src/data/services/pipe-repair.json, template: src/layouts/BaseLayout.astro, sources: [src/data/services/pipe-repair.json, src/layouts/BaseLayout.astro, "src/pages/[...service].astro"], unit_id: pipe-repair}
