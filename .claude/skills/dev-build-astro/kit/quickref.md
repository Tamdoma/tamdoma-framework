---
version: "1.0.0"
skill: dev-build-astro
bindings:
  - path: libraries/astro-syntax-quickref.md
  - path: libraries/content-collections-guide.md
  - path: libraries/content-separation-patterns.md
  - path: libraries/csp-security-guide.md
  - path: libraries/islands-patterns.md
  - path: libraries/middleware-auth-patterns.md
  - path: libraries/mockup-to-components-guide.md
  - path: libraries/performance-checklist.md
  - path: libraries/seo-structured-data.md
  - path: libraries/tailwind-integration.md
  - path: libraries/testing-setup.md
  - path: libraries/view-transitions-guide.md
---

# dev-build-astro Quick Reference

Default-loaded context for `dev-build-astro`.

## Critical Rules (Always Apply)

### Text Rendering
- `{prop}` = HTML-escaped plain text. ONLY for titles, labels, button text
- `set:html={mdInline(prop)}` = inline markdown (inside `<p>`/`<span>`)
- `set:html={md(prop)}` = block markdown (inside `<div>`, NEVER inside `<p>`)
- Props named body, text, description, answer, content, paragraphs → always `set:html`
- Copy `kit/pattern-markdown-guard.ts` to `src/utils/markdown-guard.ts` byte-unchanged; `mdInline()` routes through `inlineMarkdown()` and refuses block markdown — architecture check enforces exact kit parity

### Islands
- `client:visible` FAILS on zero-height elements (behavior-only islands)
- Prefer native `<details>/<summary>` over Svelte for accordions
- Only use Svelte islands when the component renders unique visible content

### Tailwind Preflight
- `<ul>`/`<ol>` rendered via `md()` lose bullets (preflight resets `list-style`)
- Every `md()` container needs scoped `:global()` list/link styles or `prose` class

### CSS Cascade Layers
- All global element selectors must be inside `@layer base` — unlayered styles silently defeat Tailwind utilities
- See `libraries/tailwind-integration.md` § CSS Cascade Layer Discipline for full rule

### Data Completeness
- Every JSON data field MUST be rendered. No silent omissions
- All prose fields must use `set:html` — never bare `{prop}`

### JavaScript Asset URLs
- Copy `kit/pattern-asset-base.js` to `src/scripts/asset-base.js`
- Route every JavaScript-emitted local asset URL through `assetUrl()` with a path that has no leading slash
- Never derive the mockup prefix inside a component; `dev-build-astro` owns the carrier, transform, and verification contract end to end
- Copy `kit/pattern-page-url.ts` to `src/scripts/page-url.ts` byte-unchanged; layouts derive canonical, og:url, and twitter:url from `pageUrl` only

## EmDash Kit

Patterns and pure modules for EmDash-backed projects (EmDash on Cloudflare Workers). Copy destinations are relative to the project root; see `libraries/emdash-runtime-guide.md` for when each piece is used.

### Patterns
- `kit/emdash/pattern-package.emdash.json` → merge into `package.json`: EmDash dependency block pinned to `EMDASH_BASELINE` + `astro` (no `@astrojs/sitemap`)
- `kit/emdash/pattern-emdash-astro-config.mjs` → `astro.config.mjs`: server output on Workers, the kit cache provider (`src/emdash/cache-provider.ts`) + route rules, `emdash()` integration; fill `[EMAIL_FROM]`/`[SITE_NAME]`/`[LOGO_PATH]`/`[FAVICON_PATH]`/`[FOOTER_LABEL]` + per-collection route rules; [SITE_NAME] fills both the sender name and the admin siteName.
- `kit/emdash/pattern-live-config.ts` → `src/live.config.ts` byte-unchanged: the `_emdash` live collection every loader needs
- `kit/emdash/pattern-emdash-worker.ts` → `src/worker.ts` byte-unchanged: redirect table first, then the EmDash handler, as a `WorkerEntrypoint` class whose `scheduled` routes through the default entrypoint's `sweep` RPC method; the Worker response wrapper sets the merged security headers outside `/_emdash`, the compiled CSP (an upstream CSP on `/_emdash` is kept, the site CSP set there only when the response has none), and `X-Robots-Tag: noindex` on non-canonical hosts from `canonical-host.json`
- `kit/emdash/pattern-emdash-middleware.ts` → `src/middleware.ts` byte-unchanged: cache media/image responses 1 h, 404 `no-store`; does not merge security headers
- `kit/emdash/pattern-emdash-layout.astro` → `src/layouts/BaseLayout.astro`: render route-supplied `SeoMeta`; emit each JSON-LD block captured per route via `JSON_LD_BY_ROUTE[Astro.url.pathname]`; never sets cache tags
- `kit/emdash/pattern-emdash-sections.astro` → `src/components/Sections.astro` byte-unchanged: render `blocks[]` + `hero` through `block-registry.ts`; unknown `_type` throws
- `kit/emdash/pattern-emdash-image.astro` → `src/components/EmDashImage.astro` byte-unchanged: wrap EmDash `<Image>` with ImageValue + paired size + `priority` for the hero only; unwrap the adapter's `/_image` delivery `src` to its `href` so core transforms it once
- `kit/emdash/pattern-emdash-home-route.astro` → `src/pages/index.astro`: home entry + site + menus + settings, cache-tagged in frontmatter; fill `NAV_PANELS`
- `kit/emdash/pattern-emdash-entry-route.astro` → `src/pages/<prefix>/[slug].astro` per routable collection (or `src/pages/[slug].astro` for `/{slug}`); fill `[COLLECTION]` + `NAV_PANELS`
- `kit/emdash/pattern-emdash-rest-route.astro` → `src/pages/[...route].astro` once on a rule-built conversion; replaces the entry-route copies and root `[slug].astro`, walks `route-collections.json` candidates per parent
- `kit/emdash/pattern-emdash-offer-route.astro` → `src/pages/<offer-slug>.astro` per offer; fill `[OFFER_SLUG]` + `NAV_PANELS`
- `kit/emdash/pattern-emdash-offer-variant-route.astro` → `src/pages/<offer-slug>/v/[variant].astro` per offer; fill `[OFFER_SLUG]` + `NAV_PANELS`; unknown variant 404s
- `kit/emdash/pattern-emdash-404.astro` → `src/pages/404.astro`: real 404 with chrome, noindex, no canonical
- `kit/emdash/pattern-emdash-sitemap-route.ts` → `src/pages/sitemap.xml.ts` byte-unchanged: one flat urlset walked via `getDb()`, tagged per collection; entry paths resolve from `route-collections.json`
- `kit/emdash/pattern-emdash-sitemap-collection-route.ts` → `src/pages/sitemap-[collection].xml.ts` byte-unchanged: 404 the per-collection sitemap index

### Pure modules (copied to `src/emdash/`, byte-unchanged)
- `cache-provider.ts` — the cache provider registered as `cloudflare`: stock `setHeaders`, `invalidate` purges once and logs exactly one structured error when Cloudflare refuses a purge, never retries
- `adapters.ts` — `menuToNavigation`, `siteEntryToChrome`, `blockToSectionProps`, `heroFromEntry`: EmDash shapes back into kit `src/data` shapes, snake_case → camelCase, `_alt` fold, media `src` as the `/_image` delivery URL `/_image?href=<file route>&w=1920&f=webp`
- `site-settings.ts` — `loadSiteSettings(keys)`: per-key settings reads plus the `emdash:settings` cache hint; batch readers are never used
- `sitemap-builder.ts` — `buildSitemapUrls`/`sitemapCacheHint`/`renderUrlset`: flat URL list, `SITEMAP_PARTIAL_WALK` on a short walk
- `schema-slug.ts` — `toSchemaSlug`: URL slug → `^[a-z][a-z0-9_]*$` schema slug, hyphens become underscores
- `worker-redirects.ts` — `matchWorkerRedirect`: exact path match, query carried, 301/302/410
- `local-dev.ts` — `renderLocalWranglerConfig` + `startLocalEmDash`: local-only bindings, `EMDASH_SITE_URL` = local origin, `astro dev` against `.emdash/wrangler.local.jsonc`

### Data
- `kit/emdash/block-map.json` — generated role → blockType/fields map the conversion reads; regenerate via script, never hand-edit
- `kit/emdash/labels/en.json`, `kit/emdash/labels/hr.json` — flat slug → label catalogs for emitted collections and block types

### Scripts
- `scripts/generate-emdash-block-map.ts` — write `block-map.json` from the section-shape contract; `--check` fails on drift
- `scripts/verify-emdash-seed.ts` — `bun <script> <seed.json> --mode setup|fill [--registry <block-registry.ts>]`: seed-shape check, exit 1 on issues
- `scripts/verify-emdash-queries.ts` — `bun <script> <project-path>`: cache/query check over `src/**`, exit 1 on findings

## When To Load Full Libraries

Load the relevant `libraries/*` file only when deeper reference is needed beyond this quickref.
