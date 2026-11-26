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
    findings: []
  - unit_id: contact
    result: done
    outputs:
      - /.temp/schema-spine/site/src/pages/contact.astro
    findings: []
  - unit_id: thank-you
    result: done
    outputs:
      - /.temp/schema-spine/site/src/pages/thank-you.astro
    findings: []
  - unit_id: "family:service"
    result: done
    outputs:
      - /.temp/schema-spine/site/src/pages/[...service].astro
    findings:
      - "pipe-repair route /services/pipe-repair has no schema-facts.json entry, so it emits no JSON-LD"
inventory:
  - /.temp/schema-spine/site/src/pages/index.astro
  - /.temp/schema-spine/site/src/pages/contact.astro
  - /.temp/schema-spine/site/src/pages/thank-you.astro
  - /.temp/schema-spine/site/src/pages/[...service].astro
local_plans:
  - phases/page-assembly
---

# dev-assemble-batch schema-spine-assembly-r1-b1

Turns: 2 (no lookup rounds).

All four units assembled through BaseLayout + ContentBlock. Each page passes its data file once through `normalizePage`, then renders the composition's single `comp-content-block` section (`body` on custom pages, `service-body` on family members) with `ContentBlock entry={...}`, which matches the component's Props.

JSON-LD: each page imports `src/data/shared/schema-facts.json` as build data and selects the entry whose key matches its route, ignoring a trailing slash. Custom pages use their file position (`Astro.url.pathname`). Family members use the route their data file carries. The page emits one `<script type="application/ld+json">` in the head slot holding `{"@context":"https://schema.org","@graph": entry.graph}` with the graph verbatim. `</script` is escaped, residual `[Token]` patterns throw, and the string is checked with `JSON.parse`. A route with no entry emits no script.

- `/` emits the HOME-NO-GEO graph.
- `/contact/` emits the SECONDARY-CONTACT-NO-GEO graph.
- `/thank-you/` emits the SECONDARY-OTHER-NO-GEO graph and passes `noIndex={true}` (spec noindex true).
- `/services/drain-cleaning` emits the SERVICE-NO-GEO graph.
- `/services/pipe-repair` has no schema-facts entry and emits no JSON-LD.

Family route: `src/pages/[...service].astro`, param `service` (family key `service`). `getStaticPaths` inlines the two resolved members from `compositions/service.json` `pages[]` and loads data by `unit_id` from `src/data/services/<unit_id>.json`.

## Page bindings

- route: `/`, data_file: `src/data/pages/home.json`, template: `src/layouts/BaseLayout.astro`, unit_id: `home`, sources: [`src/data/pages/home.json`, `src/layouts/BaseLayout.astro`, `src/pages/index.astro`]
- route: `/contact/`, data_file: `src/data/pages/contact.json`, template: `src/layouts/BaseLayout.astro`, unit_id: `contact`, sources: [`src/data/pages/contact.json`, `src/layouts/BaseLayout.astro`, `src/pages/contact.astro`]
- route: `/thank-you/`, data_file: `src/data/pages/thank-you.json`, template: `src/layouts/BaseLayout.astro`, unit_id: `thank-you`, sources: [`src/data/pages/thank-you.json`, `src/layouts/BaseLayout.astro`, `src/pages/thank-you.astro`]
- route: `/services/drain-cleaning`, data_file: `src/data/services/drain-cleaning.json`, template: `src/layouts/BaseLayout.astro`, unit_id: `drain-cleaning`, sources: [`src/data/services/drain-cleaning.json`, `src/layouts/BaseLayout.astro`, `src/pages/[...service].astro`]
- route: `/services/pipe-repair`, data_file: `src/data/services/pipe-repair.json`, template: `src/layouts/BaseLayout.astro`, unit_id: `pipe-repair`, sources: [`src/data/services/pipe-repair.json`, `src/layouts/BaseLayout.astro`, `src/pages/[...service].astro`]

## Notes

- The fixture ContentBlock accepts only `entry`. It renders no `id={sectionId}` root and takes no background class, so the composition `bg-surface-base` / `base` backgrounds are not applied. That is a component limit, not a page change.
- The custom pages import `sectionParts` as the specs require. ContentBlock calls it internally.
- No forms, overflow triggers, islands, or fidelity_sources apply to these units.

Unrendered keys: none.
