# Schema Graph Rendering

## Purpose

Render JSON-LD from the bound schema recommendations artifact when `schema_recommendations_path` is supplied by the active blueprint/handoff. This library owns consumption, token resolution, and safe emission only; the producer artifact remains the source of truth for the `@graph` content.

Use `seo-structured-data.md` for JSON-LD only when the active flow has no schema recommendations binding. Its meta tags, OpenGraph, sitemap, and robots.txt guidance remain primary in every branch.

## Branch Contract

Two assembly paths consume schema facts, and the worker's source differs between them:

- **Batch assembly (dev-assemble-batch) with `schema_recommendations_path` bound:** prep has already run the injector and written `src/data/shared/schema-facts.json`. Pages consume that file per the Selection contract below; the worker never opens `schema-recommendations.md` and never reads the facts file. A missing facts file fails the page import at build time, which is the halt: do not fall back to generic JSON-LD and do not hand-write JSON-LD from memory.
- **Direct assembly (dev-build-astro run outside the batch lane) with `schema_recommendations_path` bound and readable:** read the artifact at build time, select the page's recommended JSON-LD graph from it, resolve tokens, and emit exactly one `<script type="application/ld+json">` block containing one object with `@context: "https://schema.org"` and a single `@graph` array.
- **Direct assembly with the binding declared but absent or unreadable:** halt with the exact operator-facing message below. Do not fall back to generic JSON-LD.
- **No schema binding declared by the active blueprint/handoff** — any path, batch included: use `seo-structured-data.md` as the JSON-LD fallback. Prep writes no facts file in this branch, so no page imports one.

The declared binding signal comes from the active blueprint/handoff development edge for `schema_recommendations_path`, surfaced through `handoff.inputs.*`; it does not come from the `whole-skill-default` local input manifest.

```text
HALT: SCHEMA_SPEC_UNCONSUMED
Phase 12 (SEO / JSON-LD) expected schema_recommendations_path but it was absent.
The active blueprint declares a schema-recommendations -> dev-build-astro binding
(planning Phase 2c/2b produces schema-recommendations.md), so falling back to the generic
seo-structured-data.md library would silently ship non-spec, scope-blind JSON-LD
(flat, no @graph/@id). Build halted for operator decision:
  - supply/repair the schema_recommendations_path handoff, or
  - explicitly authorize generic-library fallback for this run.
```

## Selection

The contract in this section governs batch assembly with `schema_recommendations_path` bound. Direct assembly reads the producer artifact per the Branch Contract, and an unbound run has no facts file at all.

Prep writes every planned route's resolved facts to one data file, `src/data/shared/schema-facts.json` inside the project (offer runs: `src/offers/<slug>/data/schema-facts.json`). Every page — custom, secondary, and every template-family member — imports that file at build time and emits the graph of the entry for its own route:

- A template member's route is the writer-manifest route its data file carries.
- A custom or secondary page's route is its file position under `src/pages/`.
- Key comparison ignores a trailing slash on both sides, the same rule as the `.page-map.json` comparison in `test-verify/subroutines/verify/render-coverage.md`.
- A route with no entry emits no JSON-LD at all.

The worker never opens the facts file — not through Read, and not through shell commands, globs or loops over it or its directory: on a real build the file holds every planned route's graph and would flood the worker's context. The page code imports it as build data, which is the only consumption, so a facts change is a rebuild, never a re-dispatch, and prep rerun is the file's only refresh path. The worker needs nothing from it: the graph it emits is whatever the build-time lookup resolves, verbatim. Each entry's `graph` is the bound template's entity array with resolved token values already substituted, `token_values` records that resolved map, and `required_relationships` carries the relationships the emitted edges must satisfy. Emit exactly one JSON-LD object — `{"@context":"https://schema.org","@graph": <entry.graph>}` — where the `@graph` array is the entry's `graph` verbatim, not a graph the worker composes. Workers never open `schema-recommendations.md`. The producer-side `schema-recommendation.md` templates are the contract shape and illustrative examples, not builder-owned templates to copy here.

Render whatever entity set the bound `@graph` contains. Do not add a local-business-only type allow-list, and do not reject national-brand or ecommerce entity types solely because they differ from local-business examples.

## Token Resolution

Resolve producer tokens from existing build data before emission:

| Token(s) | Source |
|---|---|
| `[Home_URL]`, `[site-url]` | The canonical site URL from `astro.config.mjs` `site`, normalized as the homepage base URL. |
| `[Current_URL]`, `[Page_URL]` | The current route projected onto the canonical site URL. |
| `[Service_URL]`, `[Location_URL]` | The relevant service or location route projected onto the canonical site URL. |
| `[Business Name]`, `[Business description]`, `[Phone]`, `[Email]`, `[Street]`, `[City]`, `[State]`, `[ZIP]`, `[Logo_URL]`, `[Price Range]`, `[Business_Schema_Type]`, opening hours, `sameAs` URLs | Step 0.5 business-data discovery and explicit handoff inputs when supplied. |
| `[LAT]`, `[LONG]` | The schema plan's route tokens, stamped by the planner from `facts/office-coordinates.yaml`. |
| `[Service Name]` | The current service route data. |
| `[Area Name]` | The current service-area or location route data. |

The entry's `token_values` is the resolved set — the worker substitutes nothing beyond it. If a token a required entity, property, or relationship depends on has no resolved value, the page is not complete; report it rather than inventing a value.

If an optional token has no available value, omit the containing optional property. Never emit a residual `[Token]` string.

## ID Resolution

The organization `@id` always uses the homepage URL: `[Home_URL]#organization` / `[site-url]#organization`. Never derive that organization `@id` from a subpage URL.

Preserve same-page `@id` resolution. Every emitted page must define every `@id` it references within that page's single `@graph`. On subpages, keep the compact organization entity inline rather than referencing only the homepage graph.

## Emission Safety

JSON-encode every substituted value. Escape any literal `</script>` sequence inside values as `<\/script>` before embedding the JSON-LD in HTML. Validate the final emitted string with `JSON.parse()` before treating the page as complete.

After resolution and before emission, fail the build if any producer token pattern remains in the JSON-LD. The emitted page must contain exactly one JSON-LD script for the bound graph branch; suppress only the JSON-LD examples from `seo-structured-data.md`, not its meta/OpenGraph/sitemap/robots guidance.
