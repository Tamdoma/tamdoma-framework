This round settles the sitemap, robots.txt, redirects, security headers, per-page SEO controls and the on-page editing toolbar for an EmDash site. Paths under the EmDash clone (`packages/core/src/`) or `.claude/skills/`, read 2026-09-29.

### 1 · Who owns sitemap.xml and robots.txt?

EmDash serves `/sitemap.xml` as an index of `/sitemap-{collection}.xml` files. It builds each URL from the collection pattern plus the slug, with no homepage-at-`/` case (astro/routes/sitemap-[collection].xml.ts:100-122, api/handlers/seo.ts:154-166). Our homepage is a `pages` entry, so it would show as `/home` and `/` would be missing (B,C). A project route at the same path replaces EmDash's for that path only (guides/seo.mdx:154). The static finalizer reads `dist` HTML, which live pages don't produce (kit/pattern-sitemap-finalizer.cjs:72-84). Indexing extracts every `<loc>` from the live sitemap (dev-index-urls/subroutines/phases/index-from-sitemap.md:15-17), so an index file would submit XML URLs (B).

Research: better-than-training · sources above, seo.mdx:129-151, astro/routes/robots.txt.ts:31-49 · both peers chose a kit sitemap route and EmDash's robots.txt.

- **1a (recommended, A,B,C)** One kit route owns `/sitemap.xml` as a flat URL list. It includes the homepage at `/` by its recorded entry ID, plus every published, indexable `pages` and family entry at the URL its template renders. It uses the same resolver as the page routes and pages through all entries. It fails if listing is partial, and it excludes drafts, trash, `site`, noindex and non-canonical URLs. The kit also claims `sitemap-[collection].xml` so EmDash's copies stop answering. EmDash keeps robots.txt, which already blocks `/_emdash/` and points to the sitemap. The finalizer and `@astrojs/sitemap` leave the config under the `emdash` profile. url-indexing stays unchanged because the list is flat (C).
- **1b** Keep EmDash's sitemaps. `/` goes missing, and indexing needs to learn sitemap indexes (B,C).
- **1c** Keep the static finalizer. It can't see anything published after launch (B,C).

Pitfalls:
- The sitemap and robots.txt use the **Settings > General Site URL** first, before `EMDASH_SITE_URL` (seo.mdx:151, robots.txt.ts:31-49). The seed leaves that setting empty, a first-boot check proves it's empty, and go-live checks both files show the real domain (B,C).
- Shared caches keep robots.txt up to a day and sitemaps up to an hour. Saving and publishing clear only the `[collection, entry]` tags (api/content/[collection]/[id].ts:146-147, publish.ts:101). So the sitemap carries the tag of every listed collection, including empty ones. A warmed sitemap must refresh after publish, noindex and delete, and indexing after go-live fetches it fresh (B).

### 2 · Redirects and security headers

`_redirects` and `_headers` don't apply to responses from Worker code (Cloudflare static-assets redirects and headers docs, B,C). EmDash redirects run on every non-asset route, add a 301 on slug change, and can come from the seed (seo.mdx:175-181, astro/middleware/redirect.ts:1-13). They skip any path ending in a short extension such as `/old.html` or `/page.php`, and allow only site-relative targets (redirect.ts:29,50,95-100, B, C conceded).

- **2a (recommended, A,B,C)** The conversion script writes redirect-continuity's approved map into the seed's `redirects` section, so `site import` carries it and the client sees it in the admin next to slug-change redirects. Rules EmDash can't hold (file-like paths, off-site targets) go into one small data table checked first in the kit's `worker.ts`. Conversion fails on loops, chains and duplicate sources. Every approved old URL is checked on the deployed site for status and destination. Later rules follow the same split: supported ones through the REST redirects API (api/handlers/redirects.ts, C), and file-like or off-site ones through the Worker table and Builds (B).
- **2b** Everything goes into EmDash. It's simpler, but old `.html`, `.php` or PDF URLs lose their redirects without an error (B).
- **2c** Keep all old redirects in `worker.ts`, apart from EmDash's. That's two overlapping rule sets (B,C).

Headers, same for all options: one kit `src/middleware.ts` sets the security headers that prep writes to `_headers` today (deploy-core.ts:1146). EmDash's own admin CSP and baseline headers stay (astro/middleware.ts:518-546, middleware/csp.ts:90-100, B,C).

### 3 · Per-page SEO for client editors

SEO is off by default on 1.0.1 (schema/registry.ts:227), so the field report's "on by default" doesn't hold. The kit turns it on for routable collections (B). The panel holds title, description, OG image, canonical and "hide from search engines" (seo.mdx:40-50). EmDash has no per-field role (C). SEO saves go live immediately, with no draft (api/handlers/content.ts:1623-1629, B).

- **3a (recommended, A,C)** The SEO panel is on, and editors change title and description. Canonical and "hide from search" are agency-only by convention. The post-go-live SEO audit flags any entry whose canonical differs from its URL or that's hidden from search.
- **3b (B)** The same panel, and editors own every field in it, with the audit as the net.
- **3c** SEO off, with metas as ordinary fields. That loses the sitemap link, head tags and the SEO-fix path (C).

Pitfalls: `EmDashHead` doesn't emit `<title>`, so the layout renders it from the resolved SEO. The site keeps the framework's JSON-LD graph and doesn't add EmDash's generic WebSite or BlogPosting script alongside it (components/EmDashHead.astro:135-154, dev-build-astro/libraries/schema-graph-rendering.md:11, B).

### 4 · On-page editing toolbar

- **4a (recommended, A,B,C)** Toolbar off, set explicitly as `toolbar: false` (astro/integration/runtime.ts:679). Clients edit in the dashboard, and the public CSP stays as it is. The default is `"server"`, which injects the toolbar into HTML rendered for a signed-in editor, and that copy can leak through the shared cache (configuration.mdx:662,676). A first-boot check fetches a page signed in as an editor and confirms the anonymous cached copy is unchanged (C).
- **4b** `toolbar: "client"`, so clients can edit from the live page. It injects inline script and style (visual-editing/toolbar.ts:76,560), so the public CSP needs `'unsafe-inline'` or hashes and `connect-src 'self'`. Framing rules can stay (B). Login, uploads, editing and analytics all need a CSP test.

External operations (probed before handoff): seed `redirects` import through `site import`, `POST /_emdash/api/redirects`, cache purge of the sitemap tag, crawl of old URLs, fresh `sitemap.xml` and `robots.txt` fetches on the real domain.

Reply `1a 2a 3a 4a`, or a numbered free-text answer.

Challenge check
- 3a vs 3b is the one open split. The mechanics are the same. The difference is whether canonical and noindex are agency-only by convention (A,C) or editor-owned (B).
- C conceded 2a (file-like redirects need the Worker table) and 4a (toolbar off).
- Rebuttals (`seo-surfaces-rebuttal-{B,C}.md`) corrected: sitemap cache tags must match collection tags (B), later unsupported redirects go through code (B), toolbar needs no framing change (B), `toolbar: false` set explicitly with an editor-cache check (C).
