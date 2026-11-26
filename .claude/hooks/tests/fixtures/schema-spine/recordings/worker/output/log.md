---
skill: dev-assemble-batch
result: DONE
status: success
coverage: complete
units:
  - unit_id: home
    result: done
    outputs:
      - .temp/schema-spine/site/src/pages/index.astro
  - unit_id: contact
    result: done
    outputs:
      - .temp/schema-spine/site/src/pages/contact.astro
  - unit_id: thank-you
    result: done
    outputs:
      - .temp/schema-spine/site/src/pages/thank-you.astro
  - unit_id: family:service
    result: done
    outputs:
      - .temp/schema-spine/site/src/pages/[...service].astro
inventory:
  - .temp/schema-spine/site/src/pages/index.astro
  - .temp/schema-spine/site/src/pages/contact.astro
  - .temp/schema-spine/site/src/pages/thank-you.astro
  - .temp/schema-spine/site/src/pages/[...service].astro
local_plans:
  - phases/page-assembly
---

# dev-assemble-batch schema-spine-assembly-r1-b1

Turns: 2 (no lookup rounds)

## Units

- home -> src/pages/index.astro, route `/`, BaseLayout + ContentBlock(`sections.body`).
- contact -> src/pages/contact.astro, route `/contact/`, BaseLayout + ContentBlock(`sections.body`).
- thank-you -> src/pages/thank-you.astro, route `/thank-you/`, `noIndex={true}` per spec, BaseLayout + ContentBlock(`sections.body`).
- family:service -> src/pages/[...service].astro, param `service`, getStaticPaths emits members drain-cleaning and pipe-repair (template composition pages[]) at the route each member's data file carries (`/services/drain-cleaning`, `/services/pipe-repair`); renders consumer `service-body` through ContentBlock.

Every page passes its data file once through `normalizePage`, imports `src/data/shared/schema-facts.json` at build time, looks up its own route (trailing slash ignored on both sides), and emits `{"@context":"https://schema.org","@graph": entry.graph}` verbatim as the single `application/ld+json` script in the `head` slot. No entry means no JSON-LD. The emitted string escapes `</script`, is validated with `JSON.parse`, and the build throws `SCHEMA_TOKEN_RESIDUE` on any leftover `[Token]`.

The facts file was never opened. Its top-level shape (route-keyed map of `{route, template, graph, token_values, required_relationships}`) was taken from the injector script `.claude/skills/_shared/scripts/inject-schema-facts.ts`.

## Build evidence

`astro build --outDir .temp/batch-scratch/schema-spine-assembly-r1-b1/dist` built 5 pages. JSON-LD script count per page: `/` 1, `/contact/` 1, `/thank-you/` 1, `/services/drain-cleaning/` 1, `/services/pipe-repair/` 0 (no facts entry for that route). `/thank-you/` carries noindex.

## Notes

- Outside the declared read set, export and Props signatures were checked in `src/utils/section-content.ts`, `src/layouts/BaseLayout.astro`, and `src/components/ContentBlock.astro` to avoid guessing APIs.
- `sectionParts` is imported per spec rules but used only inside ContentBlock.
- The verification build created `.astro/`, `.build-published.json`, and `node_modules/` in the site folder. They were left in place because deletion outside scratch is not allowed. Scratch `dist/` could not be removed (command denied).
- ContentBlock accepts only `entry`, so the composition `background` and section root id are not passed.

## Unrendered keys

None.
