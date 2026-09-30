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
  - Fix proven (2026-09-29, deployed version `23c64f91`, menu and settings hints set in `src/pages/index.astro` and `src/pages/[slug].astro` frontmatter). Cached `/` and `/about` were confirmed cached after the deploy (ages 233-234 s). The operator renamed "About" to "About test". A poll every 2 s saw the rename on `/about` at 00:09:23 and `/` at 00:09:24, both `MISS` (purged). The operator then toggled the name several times and saw each change on the site almost at once. Limits: the exact edit time was not logged, so the purge delay is bounded only by the operator's report and the 2 s poll. A site-setting edit was not probed. It uses the same tag mechanism (`getSiteSettingsWithCacheHint`).
- S4 Settings edits and cached pages (2026-09-30). Identity: `admin`-scoped token (editor-access S6), anonymous fetches, Worker `emdash-probe-drill` on workers.dev, emdash 1.0.1.
  - Menu: with `/about` cached (HIT), `PUT /menus/primary/items/{id}` `{label}` showed on the next anonymous fetch after 0.3 s (MISS).
  - Settings with the starter's `getSiteSettingsWithCacheHint()`: `POST /settings` `{tagline}` 200, but cached `/about` kept the old tagline for 30 s. After the menu purge re-rendered it, the page had the new menu label and the old tagline. A cache-busting query showed the new tagline. Cause: `getSiteSettings()` keeps its value in isolate memory for the isolate's life, and a write clears only the isolate that took it. The code says "Other isolates still serve their own cached copy until they expire" (`core/src/settings/index.ts:103-107`). The edge purge works (`astro/routes/api/settings.ts:65` invalidates `emdash:settings`), but another isolate re-renders with stale settings. The redirect cache has the same shape (`redirects/cache.ts:78`).
  - Fix (deployed version `102a2613`): routes read settings only with `getSiteSetting(key)`, one call per key. That call reads the database once per request (`settings/index.ts:178-199`). The route tags the page with the literal `emdash:settings`, because `siteSettingsTag()` is not exported (`cache/chrome-tags.ts:10`). No route or layout calls `getSiteSettings()`. Otherwise `getSiteSetting` reuses the stale batch primed in the same request. Three rounds: cached `/about` (HIT) showed each new tagline after 0.8 s, 1.9 s and 1.4 s (MISS).
  - Rule for L6: the kit's settings loader reads each needed key with `getSiteSetting(key)`, sets the hint `{tags: ["emdash:settings"]}` from one kit constant, and never calls `getSiteSettings()` or `getSiteSettingsWithCacheHint()`. The kit check fails any route, layout or component that calls them. L8 acceptance keeps the settings edit within 10 s as the proof.
  - Local (2026-09-30, `wrangler dev --local` on the built Worker): pages carry `cache-tag: <entryId>,emdash:settings,emdash:menu:primary,astro-path:/about` and `cloudflare-cdn-cache-control: public, max-age=300, stale-while-revalidate=86400`, with `Cache-Control: no-cache` to browsers. `astro dev` sets no tags and no CDN cache.
  - Rule for L8 first-boot check 3: visitors never see `Cache-Tag`, and public pages send `cache-control: no-cache` while the edge still caches them. The check reads `cf-cache-status` (MISS, then HIT) on the deployed site, and reads tags only from `wrangler dev --local` responses.
  - Limits: `EmDashHead` and plugins may still call `getSiteSettings()` for their own output (favicon, SEO defaults), so those parts can lag across isolates. Only title, tagline and logo were measured.
- S5 Worker redirect table (2026-09-30, local, `astro build` then `wrangler dev --local`, emdash 1.0.1). A custom `src/worker.ts` answered table paths before the EmDash handler: `/legacy-about` 301 to `/about` with the query string kept, `/promo` 302, and POST redirected as well. Other paths reached EmDash, and its own seed redirect `/old-about` still returned 301.
  - Matching is exact. `/legacy-about/` fell through to EmDash's 302 `/404`, which `routeRules` marks CDN-cacheable (`public, max-age=300, stale-while-revalidate=86400`).
  - Rule for L6: the table stores each old path in both slash forms, or normalizes the trailing slash before the lookup.
- S6 Project routes replace EmDash's sitemap (2026-09-30). Setup: local `astro dev --host 127.0.0.1` on the probe fixture `scratchpad/a13b898fb051bd5b3/site-c`, the dev-bypass admin (role 50, token never printed), bun 1.4.2, no deploy and no Cloudflare call. Evidence: `scratchpad/a3dc3e6134a7f2328/evidence/`, no tokens.
  - Method: added the project routes `src/pages/sitemap.xml.ts` and `src/pages/sitemap-[collection].xml.ts`.
    - `sitemap.xml.ts` returns one `<url>` and a `probe-project-sitemap` comment with the request origin and the env site URL.
    - `sitemap-[collection].xml.ts` returns 404.
    - The routes were present when the server started.
  - Results:
    - `/sitemap.xml` returned 200 `application/xml` with the project marker.
    - `/sitemap-pages.xml` and `/sitemap-offer_a.xml` returned 404 from the project route. EmDash's own index and per-collection sitemaps did not answer.
    - The same routes answered on the imported target (verification S9) with the target origin.
  - Limits:
    - Local `astro dev` only.
    - A route added while the server runs was not tested.
  - Cleanup: dev servers stopped with `astro dev stop`, the fixture's `package.json`, `bun.lock`, seed and `astro.config.mjs` restored, probe routes, the local config and all `local-*` state deleted. Full list: `scratchpad/a3dc3e6134a7f2328/probes.md`.
- S7 `getSeoMeta` and a live SEO write (2026-09-30). Setup: local `astro dev --host 127.0.0.1` on the probe fixture `scratchpad/a13b898fb051bd5b3/site-c`, the dev-bypass admin (role 50, token never printed), bun 1.4.2, no deploy and no Cloudflare call. Evidence: `scratchpad/a3dc3e6134a7f2328/evidence/`, no tokens.
  - Method: a probe route `src/pages/probe-seo.json.ts` returned `getSeoMeta(entry, {siteTitle: "EmDash Probe", siteUrl: url.origin, path: "/about"})` for `getEmDashEntry("pages", "about")`.
  - Before the SEO write the route returned `{"title":"O nama | EmDash Probe","description":null,"ogTitle":"O nama","ogDescription":null,"ogImage":null,"canonical":"http://127.0.0.1:4621/about","robots":null}`.
  - `PUT /_emdash/api/content/pages/01M3QYQNDSKCZC5ZVN8G659ABG` `{seo: {title: "SEO naslov", description: "SEO opis", noIndex: true}, _rev}` returned 200. No publish call followed.
  - After the write:
    - The route returned `{"title":"SEO naslov | EmDash Probe","description":"SEO opis","ogTitle":"SEO naslov","ogDescription":"SEO opis","ogImage":null,"canonical":"http://127.0.0.1:4621/about","robots":"noindex, nofollow"}`.
    - The served `/about` head carried `<title>SEO naslov | EmDash Probe</title>` and `robots` `noindex, nofollow`.
  - Limits:
    - Local only.
    - `seo.canonical` and `seo.image` were not set.
  - Cleanup: dev servers stopped with `astro dev stop`, the fixture's `package.json`, `bun.lock`, seed and `astro.config.mjs` restored, probe routes, the local config and all `local-*` state deleted. Full list: `scratchpad/a3dc3e6134a7f2328/probes.md`.
