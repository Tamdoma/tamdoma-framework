Paths under the EmDash clone or `.claude/skills/`, read 2026-09-29.

### 1 · Who owns sitemap.xml and robots.txt?

Research: better-than-training · guides/seo.mdx:129-131 (sitemap index at `/sitemap.xml` plus one `/sitemap-{collection}.xml`, URLs from the collection's `urlPattern`), sitemap-[collection].xml.ts:100-114 (pattern plus slug, no root-entry case), seo.mdx:154 (a project `src/pages/sitemap.xml.ts` replaces EmDash's route for that path only), seo.mdx:137-151 (robots.txt disallows `/_emdash/` and adds the sitemap line), kit/pattern-sitemap-finalizer.cjs (prunes noindex routes from `dist`), dev-index-urls index-from-sitemap.md:8-16 (fetches the live `/sitemap.xml`).

- **1a (recommended)** One kit route `src/pages/sitemap.xml.ts` owns the sitemap. It lists the homepage entry at `/` (content-model 2a records its entry id), every published, indexable `pages` and family entry at the route the template actually renders, and nothing else. Noindex comes from each entry's SEO panel. EmDash keeps robots.txt. The finalizer and `@astrojs/sitemap` leave the config under the `emdash` profile. url-indexing changes nothing.
- **1b** Keep EmDash's sitemaps. The homepage entry appears at `/{slug}` and `/` is missing (#3426, confirmed by the URL building above), and `sitemap-shape` needs a second rule set.
- **1c** Keep the finalizer on a prerendered sitemap. It reads `dist` HTML, which no longer exists for live pages.

Pitfalls: `/sitemap-pages.xml` still answers unless the kit route also claims `sitemap-[collection].xml` (seo.mdx:154). Both files use the Site URL setting, then `EMDASH_SITE_URL`, then the request origin (seo.mdx:151). Shared caches hold sitemaps up to an hour, so the index run after go-live waits or bypasses cache.

### 2 · Redirects and headers

Research: better-than-training · developers.cloudflare.com/workers/static-assets/redirects and /headers ("not applied to requests served by your Worker code"), redirect-continuity/extension.yaml:47 (writes `public/_redirects`), astro/middleware/redirect.ts:1-13 (EmDash redirects run on every non-asset route), seo.mdx:175-181 (admin rules, 301 on slug change, seed files define redirects), astro/middleware.ts:518-546 (baseline headers set if absent, host wins), middleware/csp.ts:90-100 (strict CSP only on `/_emdash`), deploy-core.ts:1146 (prep copies `security.headers` into `public/_headers`).

- **2a (recommended)** Redirects move into EmDash. The conversion script writes the approved redirect map into the seed's `redirects` section, so `site import` carries them and the admin shows them next to EmDash's slug-change redirects and the 404 log. `_redirects` is not emitted under the `emdash` profile. Security headers move into one kit `src/middleware.ts` that sets the header set prep writes today. EmDash keeps host values (middleware.ts:531-534).
- **2b** Keep `_redirects` for asset paths and EmDash rules for pages. Two sources for one concern.
- **2c** A kit worker-level redirect table in `worker.ts`. Duplicates what EmDash already stores and edits.

Pitfalls: redirect-continuity's `redirect-rebuild` phase expects `_redirects`. On an EmDash site it writes rules through the REST redirects API (api/handlers/redirects.ts), the same authority rule as content.

### 3 · Per-page SEO and CSP

Research: seo.mdx:40-50 (SEO panel: title, description, OG image, canonical, hide from search engines; noindex also drops the entry from the sitemap), field reports (`hasSeo` on by default lets Editors change metas on day one), content-model 2a (per-page meta lives in the SEO panel), configuration.mdx:675-684 (`toolbar: "client"` for cached public HTML, bootstrap is an inline script needing `'unsafe-inline'` or a hash), analytics apply-config.md:317 (kit CSP already carries `'unsafe-inline'` for script and style).

- **3a (recommended)** SEO panel on, title and description editable by Editors, because the panel is the only per-page meta store and the SEO fix phase writes there. Canonical and noindex stay agency-managed by convention, since EmDash has no per-field role. The post-go-live SEO audit reports any entry whose canonical differs from its route or is hidden from search.
- **3b** `hasSeo` off and metas as ordinary fields. Loses the sitemap and head integration and the SEO fix path.
- **3c** SEO panel on, Editors blocked by a plugin hook. Custom code for a rule the audit already catches.

CSP: `toolbar: "client"` because pages are cached. The public CSP keeps `'unsafe-inline'` for script and style, adds `connect-src 'self'` and the media origin in `img-src`, and sets no `frame-ancestors` on public pages, since the admin previews them in an iframe. The admin CSP is EmDash's own.

External operations: none new. Redirect rules ride `site import`, later ones use `POST /_emdash/api/redirects` with the content-authority token.

Recommend 1a, 2a, 3a.
