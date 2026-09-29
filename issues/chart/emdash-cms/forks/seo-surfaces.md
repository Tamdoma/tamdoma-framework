# SEO surfaces

## Question
Q1. Who owns sitemap and robots.txt: EmDash (homepage missing from its sitemap, #3426) or the framework's finalizer?
Q2. Do `_redirects` and `_headers` still apply under a Worker with `main`, or do redirects move to EmDash's redirect admin?
Q3. What CSP change does the editor toolbar need?

### Carries
- Locks: runtime-shape Taken (`runtime-shape.md`): 1a EmDash cache, 2a deterministic conversion, 3a after client review and before go-live (revised), 4a OAuth first admin, src/data truth until import then EmDash.
- Operator 2026-09-29 corrections, verbatim in `../INTAKE.md`.

## Findings
- Redirect-continuity extension writes `website/public/_redirects` for a static site (extension.yaml:47).
- `kit/pattern-sitemap-finalizer.cjs` owns the sitemap today.
- Field reports (A,B): `public/_headers` does not apply to Worker responses, so security headers move to middleware (Cloudflare static-assets headers docs). EmDash injects its own sitemap and robots routes, and `@astrojs/sitemap` only sees prerendered pages under SSR (B F11).
- Merged round: `../slots/seo-surfaces-merged.md`, peer rounds `../slots/seo-surfaces-{B,C}.md`, rebuttals `../slots/seo-surfaces-rebuttal-{B,C}.md`.

## Taken
Operator 2026-09-29, verbatim: "1a | 2a | 3a | 4a |"
- 1a: one kit route owns `/sitemap.xml` as a flat URL list. It has the homepage at `/` by recorded entry ID, and every published, indexable page and family entry at its rendered URL, through the same resolver as page routing. It pages through all entries and fails on a partial listing. It excludes drafts, trash, `site`, noindex and non-canonical URLs. The kit also claims `sitemap-[collection].xml`. The sitemap carries the tags of every listed collection, including empty ones, and a warm sitemap must refresh after publish, noindex and delete. EmDash keeps robots.txt. The finalizer and `@astrojs/sitemap` leave the `emdash` profile config. url-indexing is unchanged and fetches fresh after go-live. The seed leaves Settings > General Site URL empty, a first-boot check proves it, and go-live checks the sitemap and robots.txt show the real domain. Foreclosed: 1b EmDash sitemaps, 1c static finalizer.
- 2a: redirect-continuity's approved map goes into the seed's `redirects` section. File-like sources (`/\.\w{1,10}$/`) and off-site targets go into one data table checked first in the kit's `worker.ts`. Conversion fails on loops, chains and duplicate sources. Every approved old URL is checked on the deployed site. Later rules use the same split: REST redirects API or the Worker table through Builds. One kit `src/middleware.ts` sets the security headers prep writes to `_headers` today, and EmDash's admin CSP and baseline headers stay. Foreclosed: 2b all in EmDash, 2c all in the Worker.
- 3a: SEO is enabled explicitly on routable collections. Editors change title, description and OG image. Canonical and "hide from search engines" are agency-only by convention, and the post-go-live SEO audit flags entries whose canonical differs from their URL or that are hidden. The layout renders `<title>` from resolved SEO, and the framework JSON-LD graph stays without EmDash's generic script. Foreclosed: 3b editor-owned canonical and noindex, 3c SEO off.
- 4a: `toolbar: false` is set explicitly. The first-boot cache check fetches a page signed in as an editor and confirms the anonymous cached copy is unchanged. The public CSP is unchanged. Foreclosed: 4b client toolbar.

## Probes
- S1 local. Identity: local dev admin from dev-bypass (token kept in scratchpad, never printed). Version: emdash 1.0.1, @emdash-cms/cloudflare 1.0.1, astro ^7.3.2, wrangler 4.143.1, fixture = EmDash starter-cloudflare with a probe seed (`scratchpad/fixture`). Date 2026-09-29. Cleanup: local dev server and `.wrangler` state deleted at probe end.
  - Seed `redirects` applied, including `/old.html`. Served: `/old-about` 301 to `/about`. `/old.html` not redirected by EmDash (302 to `/404`), confirming 2a's Worker table for file-like sources.
  - `POST /_emdash/api/redirects` `{source, destination, type}`: 200.

## Probes
- S3 menu edit and cache (2026-09-29, deployed version `3a59decf`, `cacheCloudflare()`, `routeRules` maxAge 300 swr 86400). The operator renamed the `primary` menu item "About" to "About test" in the admin. One minute later, cached `/about` (`HIT`, age 70) and `/` (`HIT`, age 115) still showed "About", while an uncached `/about?x=<random>` (`MISS`) showed "About test".
  - EmDash does invalidate: the menu item `PUT` calls `cache.invalidate({tags: [menuTag(name)]})` (`core/src/astro/routes/api/menus/[name]/items/[id].ts:42`). The starter layout sets the menu and settings hints (`src/layouts/Base.astro:24-26`).
  - Cause: Astro applies cache headers, including `Cache-Tag`, when the route's `next()` resolves (`astro/dist/core/cache/handler.js:67-70`), before a streamed page renders its layout. Tags set inside components are lost. The entry tag set in page frontmatter works (the home edit purged in about 4 s).
  - Rule for L6: every `Astro.cache.set(...)` runs in route frontmatter under `src/pages/`. Routes fetch the menu, site settings and every shared entry they render (with `...WithCacheHint` loaders), set all hints there, and pass the data to layouts as props. Components never call `Astro.cache.set`. L8 acceptance edits a menu item and a site setting and requires cached pages that show them to change within 10 s.
