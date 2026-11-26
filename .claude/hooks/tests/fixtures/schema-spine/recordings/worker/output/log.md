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

Turns: 2 (no lookup rounds)

## Units

- home: dedicated `src/pages/index.astro`, route `/`. BaseLayout (meta title/description) + ContentBlock `entry={page.sections.body}`.
- contact: dedicated `src/pages/contact.astro`, route `/contact/`. Same shape.
- thank-you: dedicated `src/pages/thank-you.astro`, route `/thank-you/`, `noIndex={true}` per spec `noindex: true`.
- family:service: root rest route `src/pages/[...service].astro` (family key `service`, param `service`). `getStaticPaths` inlines the composition `pages[]` members at the routes their data files carry: drain-cleaning `/services/drain-cleaning`, pipe-repair `/services/pipe-repair`. Data loads by unit_id from `src/data/services/<unit_id>.json`; renders `page.sections['service-body']` through ContentBlock.

Every page passes its data once through `normalizePage`.

## Structured data

Each page imports `src/data/shared/schema-facts.json` at build time and selects the entry whose route key matches its own route, ignoring a trailing slash on both sides (custom pages: file position route; family members: the data file `route`). The emitted object is `{"@context":"https://schema.org","@graph": entry.graph}` verbatim, in one `<script type="application/ld+json" slot="head">`. `</script` is escaped, the string is `JSON.parse`-checked, and the build throws if a `[Token]` pattern remains. A route with no entry emits no JSON-LD. The facts file was never opened by the worker; its map-of-route shape was taken from `.claude/skills/_shared/scripts/inject-schema-facts.ts`.

## Build check

`astro build --root .temp/schema-spine/site --outDir .temp/batch-scratch/schema-spine-assembly-r1-b1/dist` passed, 5 pages. One ld+json script each on `/`, `/contact/`, `/thank-you/`, `/services/drain-cleaning/`. `/services/pipe-repair/` emits none (no facts entry for that route resolved). `/thank-you/` carries robots noindex.

The build also created `.astro/`, `node_modules/.astro|.vite` and `.build-published.json` under `.temp/schema-spine/site/`. They are outside the scratch folder and were left in place.

## Bindings

| route | data_file | template | sources | unit_id |
|---|---|---|---|---|
| / | src/data/pages/home.json | src/layouts/BaseLayout.astro | src/data/pages/home.json, src/layouts/BaseLayout.astro, src/pages/index.astro | home |
| /contact/ | src/data/pages/contact.json | src/layouts/BaseLayout.astro | src/data/pages/contact.json, src/layouts/BaseLayout.astro, src/pages/contact.astro | contact |
| /thank-you/ | src/data/pages/thank-you.json | src/layouts/BaseLayout.astro | src/data/pages/thank-you.json, src/layouts/BaseLayout.astro, src/pages/thank-you.astro | thank-you |
| /services/drain-cleaning | src/data/services/drain-cleaning.json | src/layouts/BaseLayout.astro | src/data/services/drain-cleaning.json, src/layouts/BaseLayout.astro, src/pages/[...service].astro | drain-cleaning |
| /services/pipe-repair | src/data/services/pipe-repair.json | src/layouts/BaseLayout.astro | src/data/services/pipe-repair.json, src/layouts/BaseLayout.astro, src/pages/[...service].astro | pipe-repair |

## Unrendered keys

None. Each data file's only section entry renders through ContentBlock; `meta` feeds BaseLayout. `slug`, `route`, `pageType` and `derived` are metadata.
