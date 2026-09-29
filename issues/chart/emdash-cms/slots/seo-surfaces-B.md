# SEO surfaces B

Evidence: `E` = inspected EmDash 1.0.1 core checkout; `F` = `.claude/skills/`. No provider writes or runtime probes performed.

## Q1: Sitemap and robots

**O1, recommended:** a kit-owned live sitemap route using the same published-entry-to-URL resolver as page routing, including the recorded homepage ID → `/`. Enumerate all current CMS entries with pagination, not the frozen import inventory. Fail partial enumeration. Exclude drafts, trash, non-routable `site`, noindex and noncanonical URLs. Retain EmDash robots with agency-managed settings. Remove static sitemap/robots artifacts and the static finalizer from the EmDash build. Override competing collection sitemap routes if retaining their public paths.

**F1:** The homepage problem remains relevant: `E/packages/core/src/api/handlers/seo.ts:154–166` rejects empty slugs; `astro/routes/sitemap-[collection].xml.ts:109–122` derives URLs from collection patterns, not the recorded homepage ID. A nonempty `home` slug gives `/home`, not `/`, under `/{slug}`. Canonical overrides do not fix this query. Issue #3426 could not be retrieved, so this is source evidence, not a claim about its resolution.

**O2:** native sitemap routes if the route mapping can represent every entry, including home, without changing the locked content model. Require an exact route-set probe first. **O3:** static finalizer. Reject: it scans built HTML, which cannot reflect later CMS publications (`F/dev-build-astro/kit/pattern-sitemap-finalizer.cjs:72–84`).

Indexing must fetch the production sitemap, expand sitemap indexes, validate child hosts, and submit only page `<loc>` values. Today `F/dev-index-urls/subroutines/phases/index-from-sitemap.md:15–17` extracts every `<loc>` directly, so EmDash's index would submit XML URLs. Check indexability and canonical parity before paid submission.

**F2:** Native sitemap/robots prefer stored `settings.url` over configured origin; robots preserves existing custom `Sitemap:` lines (`E/packages/core/src/astro/routes/robots.txt.ts:31–49`). At cutover reconcile stored URL, `EMDASH_SITE_URL`, Astro `site` and robots, then purge and fetch. Stock TTLs are one hour/day. Explicit sitemap cache tags or no-cache behavior must prevent stale publication/noindex results.

## Q2: Redirects and headers

**O4, recommended:** convert reviewed redirect-continuity rules into EmDash redirects where semantics match. Retain only unsupported rules in a Worker-level map, checked before asset dispatch. Detect conflicting sources, loops and chains. Native slug redirects join the same CMS store; agency manages it (`E/packages/auth/src/rbac.ts:67`). Prove every approved old URL's status, destination and query behavior remotely.

**F3:** Neither `_redirects` nor `_headers` governs Worker-generated responses, although both still apply to asset responses. [Cloudflare redirects](https://developers.cloudflare.com/workers/static-assets/redirects/), [headers](https://developers.cloudflare.com/workers/static-assets/headers/). EmDash skips file-like paths and accepts only site-relative destinations (`E/packages/core/src/astro/middleware/redirect.ts:26–50,95–100`). Importing `/old.html` rules alone silently loses continuity.

**O5:** keep all legacy redirects in Worker code and native slug redirects separately. Simpler conversion, but two overlapping rule sets need precedence and conflict checks.

Set runtime security headers on responses. Preserve EmDash admin/media CSP and cookie/cache headers; retain asset-specific `_headers`. The kit CSP block is currently commented out (`F/dev-build-astro/kit/pattern-astro-config-template.mjs:140–150`), so inspect the actual project policy. EmDash already supplies baseline headers when absent (`astro/middleware.ts:519–545`).

## Q3: SEO controls and CSP

**O6, recommended:** explicitly enable SEO on routable collections. Editors control all panel fields, consistent with the lock. Default SEO remains agency-owned. The report's “on by default” claim is false (`E/packages/core/src/schema/registry.ts:227`). SEO side-writes are immediate, not draft-staged (`api/handlers/content.ts:1623–1629`); explain and test that behavior.

Keep one resolved title/meta set and the approved framework JSON-LD graph, sourcing changed values from CMS. Render `<title>` explicitly from resolved SEO; EmDashHead does not emit it. Avoid adding EmDash's generic WebSite/BlogPosting script alongside it (`F/dev-build-astro/libraries/schema-graph-rendering.md:11`; `E/packages/core/src/components/EmDashHead.astro:135–154`).

Use dashboard editing with `toolbar:false` initially (`astro/integration/runtime.ts:679`). **O7:** enable toolbar only after CSP proof: it injects inline script/style after rendering (`visual-editing/toolbar.ts:76,560`), so automatic Astro hashing cannot be assumed. Do not weaken public CSP globally. Preserve EmDash's separate admin policy (`astro/middleware/csp.ts:90–100`). Test login, uploads, editing, analytics and console violations.

External operations: approved redirect import, settings/SEO REST writes with revision checks where supported, Builds deployment, cache purge, public crawls/browser checks and authorized indexing submission. None executed here.
