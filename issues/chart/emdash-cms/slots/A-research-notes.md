# A research notes (2026-09-29)

## Docs (better-than-training; docs source repo HEAD 3c11cfb, emdash 1.0.1 released 2026-09-28)
- Runs inside the Astro app; needs output:"server" + adapter + @astrojs/react; prerendered pages miss edits until rebuild. Admin fixed at /_emdash/admin/, API /_emdash/api/*.
- Cloudflare: Workers (not Pages), D1 `DB`, R2 `MEDIA`, optional KV object cache, optional worker_loaders `LOADER` (Workers Paid, sandboxed plugins), cron `* * * * *` (scheduling, backups). src/worker.ts exports handler + scheduled + PluginBridge. compat 2026-02-24, nodejs_compat.
- Peers: astro >=6, @astrojs/react >=5, node >=22.16, @astrojs/cloudflare >=12, wrangler >=4.99.
- Existing project: install emdash @astrojs/react react react-dom @astrojs/cloudflare @emdash-cms/cloudflare; src/live.config.ts with emdashLoader.
- Schema lives in DB, not code. Edited via admin, seed (first bootstrap only), CLI/REST/MCP. 17 field types incl blocks, repeater, reference, image, portableText. Supports drafts/revisions/preview/scheduling/search/seo.
- No singletons (#2450 open: no way to designate homepage; settings strips unknown keys). Pages collection with slug `home`. Marketing template: getEmDashEntry("pages","home").
- Site settings fixed keys (title, tagline, logo, favicon, url, social{...}, seo{...}); no custom settings.
- Menus (getMenu), widget areas (footer), sections (copied PT). Blocks: versioned blockTypes, no references/nested blocks inside.
- SEO: per-entry panel with seo support, EmDashHead/getSeoMeta, built-in sitemap.xml, robots.txt, redirects admin, 404 log. Sitemap omits homepage (#3426).
- Seeds: .emdash/seed.json; apply once; changed seed does nothing on existing DB. `emdash seed` local SQLite only. Remote: `emdash content create|update|publish`, `emdash schema create|add-field` (add-field cannot add blocks), `emdash media upload`, `emdash login` (device flow), `emdash site export/import`. applySeed/validateSeed programmatic. REST writes need Bearer + X-EmDash-Request: 1. $media no local paths (#3606).
- White-label: admin {logo, siteName, footerLabel, favicon} only. No colors, fixed path, tab title "EmDash Admin" (#3476), setup wizard says "Welcome to EmDash" (#3599).
- Auth: passkeys default; magic link needs email plugin; GitHub/Google OAuth; Cloudflare Access (exclusive in prod). Roles fixed 10..50, no custom (#2332). PAT ec_pat_.
- Email: no default delivery on Workers; cloudflareEmail plugin needs send_email binding.
- Caching: cacheCloudflare() + routeRules; cached pages shared with logged-in editors -> toolbar:"client". Images Free 5,000 transforms/mo then error 9422. R2 publicUrl exposes backups/.
- Backups: daily JSON to R2 but no restore implemented; real restore = D1 Time Travel, wrangler d1 export (fails with FTS5 #2055), site transfer.
- CI migrations: emdash migrate --check with CLOUDFLARE_API_TOKEN D1 Edit.
- CSP: /_emdash strict CSP from middleware; public site strict CSP must hash toolbar script; middleware.outer for nonces.
- MCP at /_emdash/api/mcp (PAT/OAuth); no widget/section tools. Docs MCP https://docs.emdashcms.com/mcp. Agent skills emdash-cms/skills.
- i18n: prefixDefaultLocale:true makes admin 404.
- create flags: --template blog|starter|marketing|portfolio --platform cloudflare.
- 1.0.1: breaking changes only in new major.

## Practitioners
- S1 Cloudflare Blog (Carneiro, Dutton, 2026-08-24): PlanetScale via Hyperdrive not D1, Workers Cache + KV, cookie-split rollout, scheduling bugs until 0.19, CSP/SEO/i18n work needed.
- S3 Gohan-mada #3232: WXR image `id` vs `_ref` dropped 57 images silently; custom page cache + purge; sitemap only from D1.
- S4 marks-zyz (3 client sites): #2929 setup takeover window (first visitor to /_emdash/admin/setup becomes admin; CT logs expose hostnames); site_url write-once -> passkey origin must be final domain; #2933 email:deliver no-op; #2631 settings collection "+New" -> second entry ignored; #3159 media max-age=0, 6.3s LCP, use /cdn-cgi/image; #2959 no manual reorder.
- S5 eisenbruch: KV cache writes $25/mo from bots; cold start 165-346ms CPU (#3199 fix).
- S6 havenswift: no indexes on user fields; EMDASH_SITE_URL behind proxy.
- S7 AeroLaunch: homepage sections as field groups + repeaters; seed never deletes fields; "View on site" guesses /pages/home.
- S9 Liberogic: seed creates no revisions -> use content create.
- S13: singleton needs one-per-locale; not in core.
- S16: #3599 white-label incomplete.
- No CVEs/GHSAs; XSS fixes shipped as PRs.
