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
  - unit_id: "family:service"
    result: done
    outputs:
      - .temp/schema-spine/site/src/pages/[...service].astro
    findings:
      - "/services/pipe-repair resolved no schema-facts entry at build time and emits no JSON-LD (no-entry rule); facts file not opened, so whether the entry is intentionally absent is for the parent to confirm"
inventory:
  - .temp/schema-spine/site/src/pages/index.astro
  - .temp/schema-spine/site/src/pages/contact.astro
  - .temp/schema-spine/site/src/pages/thank-you.astro
  - .temp/schema-spine/site/src/pages/[...service].astro
local_plans: []
---

# dev-assemble-batch schema-spine-assembly-r1-b1

Turns: 2 (no lookup rounds)

## Assembly

- CUSTOM pages `/`, `/contact/`, `/thank-you/` each got a dedicated file under `src/pages/`. Each imports BaseLayout, ContentBlock, `normalizePage`/`sectionParts` from `src/utils/section-content`, and its `src/data/pages/<slug>.json`. Each normalizes the data once and renders `page.sections.body` through ContentBlock (`comp-content-block`, the only composition section). Title and description come from `data.meta`. Only thank-you passes `noIndex={true}`, per its spec.
- Family `service` got the root rest route `src/pages/[...service].astro` (param `service`). `getStaticPaths` inlines the members from `compositions/service.json` `pages[]`, each at the route in its data file: drain-cleaning at `/services/drain-cleaning` and pipe-repair at `/services/pipe-repair`. It renders `page.sections['service-body']` through ContentBlock.
- JSON-LD: every page imports `src/data/shared/schema-facts.json` as build data. The facts file was never opened. Its top-level `{ "<route>": schema_facts }` shape was taken from `.claude/skills/_shared/scripts/inject-schema-facts.ts`. Each page looks up its own route, ignoring a trailing slash on both sides, and emits exactly one `{"@context":"https://schema.org","@graph": entry.graph}` script in the head slot with the graph verbatim. Emission escapes `</script`, checks the string with `JSON.parse`, and throws `SCHEMA_TOKEN_UNRESOLVED` if any `[Token]`/`{token}` pattern is left. A route with no entry emits no JSON-LD.

## Verification

`astro build --root .temp/schema-spine/site --outDir .temp/batch-scratch/schema-spine-assembly-r1-b1/dist` passed. Counted `application/ld+json` blocks per built page without reading their content: `/` 1, `/contact/` 1, `/thank-you/` 1 (with robots noindex), `/services/drain-cleaning/` 1, `/services/pipe-repair/` 0. pipe-repair emits none because the build-time lookup found no entry for its route.

Side effects of the build outside scratch, which this worker may not delete: `site/.astro/`, `site/node_modules/` (vite cache), and `site/.build-published.json`, which now points at the scratch dist.

## Notes

- ContentBlock's Props accept only `entry`, so the consumer-id root `id` (`sectionId`) and the `bg-surface-base` background class cannot be passed without changing the component. Both are left as the component renders them.
- `sectionParts` is imported in the CUSTOM pages because their spec rules require it. ContentBlock uses it internally.

## Unrendered keys

None. Every section entry's blocks render through ContentBlock.

## Bindings

- route=/ data_file=src/data/pages/home.json template=src/layouts/BaseLayout.astro sources=[src/data/pages/home.json, src/layouts/BaseLayout.astro, src/pages/index.astro] unit_id=home
- route=/contact/ data_file=src/data/pages/contact.json template=src/layouts/BaseLayout.astro sources=[src/data/pages/contact.json, src/layouts/BaseLayout.astro, src/pages/contact.astro] unit_id=contact
- route=/thank-you/ data_file=src/data/pages/thank-you.json template=src/layouts/BaseLayout.astro sources=[src/data/pages/thank-you.json, src/layouts/BaseLayout.astro, src/pages/thank-you.astro] unit_id=thank-you
- route=/services/drain-cleaning data_file=src/data/services/drain-cleaning.json template=src/layouts/BaseLayout.astro sources=[src/data/services/drain-cleaning.json, src/layouts/BaseLayout.astro, src/pages/[...service].astro] unit_id=drain-cleaning
- route=/services/pipe-repair data_file=src/data/services/pipe-repair.json template=src/layouts/BaseLayout.astro sources=[src/data/services/pipe-repair.json, src/layouts/BaseLayout.astro, src/pages/[...service].astro] unit_id=pipe-repair
