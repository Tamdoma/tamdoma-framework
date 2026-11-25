# EmDash Runtime Guide

## Purpose

When each `kit/emdash/` pattern and module is used inside a generated EmDash site, and which check codes guard it. Codes are cited by name only; their detection rules live once in `scripts/verify-emdash-seed.ts` and `scripts/verify-emdash-queries.ts`, never here.

The runtime is Astro `output: 'server'` on Cloudflare Workers. Content comes from one `_emdash` live collection; every page render is a Worker request, edge-cached per `routeRules` and purged by the cache tags each route sets; a purge Cloudflare refuses is logged by the kit cache provider.

## Setup-time pieces

Used once per project when the conversion writes the site:

- `pattern-package.emdash.json` — pins the EmDash dependency set (merged into `package.json`).
- `pattern-emdash-astro-config.mjs` — `astro.config.mjs`: adapter on Workers, the kit cache provider (`src/emdash/cache-provider.ts`, registered under the name `cloudflare`), `routeRules` for cached anonymous routes, the `emdash()` integration with d1/r2/github/email/admin branding. `EMDASH_LOCAL_WRANGLER_CONFIG` is set only by local dev; builds and deploys read `wrangler.jsonc`.
- `pattern-live-config.ts` — `src/live.config.ts`: without it every EmDash loader throws `LiveCollectionError` at boot.
- `block-map.json` + `labels/{en,hr}.json` — read by the conversion to emit block types, page fields and labels into the seed; not shipped to runtime.
- `pattern-emdash-worker.ts` — `src/worker.ts`: on every request it checks the worker redirect table first (file-like sources, off-site targets, 410s) and falls through to the EmDash handler; the entry is a `WorkerEntrypoint` class: `scheduled` awaits `ctx.exports.default.sweep(cron)`, and `sweep` runs EmDash's `createScheduledHandler()` behind a collecting `waitUntil`, because a direct cron invocation cannot purge cached pages.
- `pattern-emdash-middleware.ts` — `src/middleware.ts`: on every response it merges security headers the handler did not set and pins media/image responses to a 1-hour cache.

## Per-request pieces

Used on every page render:

Every route frontmatter loads the entry/site/menus/settings, calls `Astro.cache.set` with each loader's cache hint, and passes resolved props to the layout:

- `pattern-emdash-home-route.astro` — `src/pages/index.astro`: renders the recorded home entry.
- `pattern-emdash-entry-route.astro` — one copy per routable collection at its URL pattern; 404s unknown slugs and the recorded home entry.
- `pattern-emdash-rest-route.astro` — `src/pages/[...route].astro` on rule-built conversions: one handler for every served collection, splitting the path into literal parent + last segment and walking the parent's `route-collections.json` candidates.
- `pattern-emdash-offer-route.astro` — one copy per offer at `src/pages/<offer-slug>.astro`; resolves the entry via `entryIds.offers[toSchemaSlug(slug)]`.
- `pattern-emdash-offer-variant-route.astro` — `src/pages/<offer-slug>/v/[variant].astro`: same entry plus approved copy from `src/offers/<slug>/variants`; unknown variants 404.
- `pattern-emdash-404.astro` — `src/pages/404.astro`: real 404 with chrome, noindex, no canonical.
- `pattern-emdash-sitemap-collection-route.ts` — `src/pages/sitemap-[collection].xml.ts`: exists only to 404 EmDash's per-collection sitemap index.
- `pattern-emdash-layout.astro` — renders the route's `SeoMeta`; canonical/og:url/twitter:url are SeoMeta-driven and emit whenever `seo.canonical` resolves (explicit canonical or `siteUrl + path`), including noindex entries. Only the 404 route, which passes `canonical: null`, emits none. Never touches the cache.
- `pattern-emdash-sections.astro` — renders `blocks[]` (and `hero`) through the generated `block-registry.ts`; an unmapped block type fails the render loudly.
- `pattern-emdash-image.astro` — the only way sections emit images: stored `ImageValue`, required alt, paired dimensions, `priority` on the hero image only.
- `pattern-emdash-sitemap-route.ts` — `/sitemap.xml` on request: walks every routable SEO collection through `getDb()` in cursor pages, resolves each entry's path from `route-collections.json` (the served-route record), emits one flat urlset, tags the response with every walked collection's hint so a first publish purges it.

## Helper modules

Used inside the patterns above:

- `adapters.ts` — routes call `menuToNavigation`/`siteEntryToChrome`/`blockToSectionProps`/`heroFromEntry` to rebuild the static `src/data` prop shapes from EmDash values.
- `site-settings.ts` — routes call `loadSiteSettings(keys)` instead of the package batch readers; returns values plus the `emdash:settings` hint to tag.
- `sitemap-builder.ts` — the sitemap route's pure half: URL assembly, home-ID mapping, `entryPattern` over `route-collections.json`, `SITEMAP_PARTIAL_WALK` on a short walk.
- `schema-slug.ts` — conversion and routes share `toSchemaSlug` to derive collection slugs from URL slugs.
- `worker-redirects.ts` — the worker entry's matcher.
- `local-dev.ts` — local dev sessions only: `startLocalEmDash` writes `.emdash/wrangler.local.jsonc` (local bindings, local `EMDASH_SITE_URL`) and runs `astro dev` against it, leaving deployed `wrangler.jsonc` byte-unchanged.

## Check codes

Cited by name; the checkers own the detection rules.

### Seed (`scripts/verify-emdash-seed.ts`)

| Code | Flags |
|------|-------|
| `SEED_OPTION_NOT_STRING` | select option shape the seed writer cannot carry |
| `SETUP_SEED_HAS_CONTENT` | content keys left in a setup-mode seed |
| `BLOCK_RENDERER_MISSING` | seed block type with no registry renderer |
| `SEO_NOT_ENABLED` | routable collection missing SEO support |
| `SITE_COLLECTION_ROUTABLE` | `site` collection made routable or quick-creatable |

### Queries (`scripts/verify-emdash-queries.ts`)

| Code | Flags |
|------|-------|
| `CACHE_SET_OUTSIDE_ROUTE` | cache tag set outside `src/pages/**` |
| `SHARED_LOADER_WITHOUT_HINT` | route reads shared loaders without tagging the page |
| `SITE_SETTINGS_BATCH_READ` | package batch settings read instead of `loadSiteSettings` |
| `LOCALS_DB_READ` | database read off `Astro.locals` |
| `UNBOUNDED_LISTING` | collection listing without a limit |
| `ID_ARRAY_FILTER` | ID-array filter in a where clause |
| `FETCH_IN_LOOP` | per-entry fetch inside a loop or map callback |

## Tests

- `bun run test:emdash-kit` — unit suites over the pure modules and checkers (`test/emdash-kit/`, fixture site under `test/emdash-kit/site/`).
- `bun run test:e2e:emdash-kit` — Playwright run of the fixture site; output lands in `test/emdash-kit/.e2e-evidence/`, with a trace per test only under `TAMDOMA_DIAGNOSTIC_RERUN=1`.
