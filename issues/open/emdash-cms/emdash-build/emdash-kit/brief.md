# Brief: emdash-kit

## What
Add the EmDash profile to the `dev-build-astro` kit as a new folder `.claude/skills/dev-build-astro/kit/emdash/`, plus two check scripts and one library. The static kit stays byte-unchanged, so declined blueprints build exactly as today.

The profile holds:
- Pinned versions: `EMDASH_BASELINE` in `kit/astro-baseline.mjs`.
- An Astro config pattern: server output, `cacheCloudflare()`, explicit `routeRules`, `trailingSlash: 'never'`, `toolbar: false`, `updateCheck: false`, the admin branding block, the GitHub auth provider and the `cloudflareEmail` slot.
- A Worker entry that checks the redirect table first, with the trailing slash normalized.
- A middleware that sets the security headers and the one-hour image cache rule.
- A settings loader that reads each setting with `getSiteSetting(key)` and tags the page `emdash:settings`.
- Route patterns for the homepage, collection entries and landing variants. They fetch menus and shared entries with `...WithCacheHint` loaders, settings through the settings loader, and set every cache hint in route frontmatter.
- A local dev helper that writes a local-only wrangler config (local binding IDs and the local site URL) and starts `astro dev` with it, for every local run that crawls, compares or signs in (A,B).
- One slug normalizer that turns an offer URL slug or `<collection>_<role>` into a valid EmDash schema slug (A,B).
- A flat sitemap route, and a 404 route for `sitemap-[collection].xml`.
- A block renderer, adapters from EmDash data to the shapes the existing components take, and an EmDash `Image` wrapper.
- A block map generated from `section-shape-contract.ts`.
- A seed check.
- A query check that enforces the cache and listing rules.

The observable outcome is a kit fixture site. It is built only from these patterns, runs locally on EmDash, serves the approved shapes, and passes both checks.

## Why
The conversion (`emdash-conversion`) needs one fixed, tested set of runtime files to write into every client project. Without them, each project would hand-write its caching, sitemap, redirects, headers and SEO head. The probes showed each of these fails quietly: a cache tag set inside a component is lost, a value-label option drops collections from the admin, a file-like redirect is skipped, and a seed with redirects blocks the import.

## Done-criteria
1. `kit/emdash/` holds every pattern named in the design's owned surfaces. `kit/README.md` and `kit/quickref.md` each list them with one usage line. `git --no-pager diff --stat` shows that no existing static kit file changed apart from those two indexes and `kit/astro-baseline.mjs`.
2. `kit/astro-baseline.mjs` exports `EMDASH_BASELINE`, which pins exact versions (no `^` or `~`) for `emdash` and `@emdash-cms/cloudflare` (the same version), `@astrojs/cloudflare`, `@astrojs/react`, `react`, `react-dom` and `wrangler` (4.143.1, the version every probe ran). The set installs with astro from `ASTRO_BASELINE` with no peer warnings (verification S8). The fixture's `package.json` and `bun.lock` resolve to exactly these versions, and a test fails when they drift. A second test fails when `EMDASH_BASELINE.wrangler` differs from `.claude/skills/dev-cf-workers-deploy/data/wrangler-emdash-version.txt`, L4's single wrangler pin (A,B,C).
3. `bun .claude/skills/dev-build-astro/scripts/generate-emdash-block-map.ts --check` exits 0 when `kit/emdash/block-map.json` equals the output generated from `_shared/schemas/section-shape-contract.ts`. It exits non-zero on a hand-edited copy. The map meets all of these:
   - It has one row per role.
   - `hero` is page fields and not a block type.
   - Every image field has a sibling `<field>_alt` string field.
   - Repeater item text is a Markdown `text` field.
   - The rows for `related-links`, `child-listing` and `service-area-grid` hold only their text fields.
4. `bun .claude/skills/dev-build-astro/scripts/verify-emdash-seed.ts <seed.json> --mode setup|fill` passes the kit fixture seeds. The script exports `checkSeed(seed, mode, registry)` and `checkSelectOptions(fields)`, and a unit test runs `checkSelectOptions` on a REST field list with a `{value,label}` option (A,C). On fixtures, it fails with these codes:
   - `SEED_OPTION_NOT_STRING` for `{value,label}` select options.
   - `SETUP_SEED_HAS_CONTENT` for a setup seed with `content`, `redirects` or `menus`.
   - `BLOCK_RENDERER_MISSING` for a block type with no registry renderer.
   - `SEO_NOT_ENABLED` for a routable collection without `seo` in `supports`.
   - `SITE_COLLECTION_ROUTABLE` for a `site` collection that is routable or has quick create on.
5. `bun .claude/skills/dev-build-astro/scripts/verify-emdash-queries.ts <project>` passes the fixture. On fixtures, it fails with these codes:
   - `CACHE_SET_OUTSIDE_ROUTE` for `Astro.cache.set` in a component or layout.
   - `SHARED_LOADER_WITHOUT_HINT` for a route that renders the menu or the `site` entry without the matching `...WithCacheHint` loader, or settings without the kit settings loader, and without `Astro.cache.set` in its frontmatter.
   - `SITE_SETTINGS_BATCH_READ` for any `getSiteSettings(` or `getSiteSettingsWithCacheHint(` call in a route, layout or component.
   - `LOCALS_DB_READ` for any `Astro.locals.emdash.db` read.
   - `UNBOUNDED_LISTING` for a `getEmDashCollection` call without an explicit `limit`.
   - `ID_ARRAY_FILTER` for a `where` filter on an ID array.
   - `FETCH_IN_LOOP` for a per-entry fetch inside a loop.
6. `bun test .claude/skills/dev-build-astro/test/emdash-kit/` passes these unit tests:
   - The Worker redirect table matches a file-like source (`/old.html`), an off-site target and a plain miss, and a miss falls through to the EmDash handler. `/legacy-about/` matches the same rule as `/legacy-about`, and the query string is kept.
   - The settings loader calls `getSiteSetting` once per key and returns the hint `{tags: ["emdash:settings"]}` from `EMDASH_SETTINGS_TAG`.
   - The menu, `site` entry and section adapters rebuild the exact data shapes the fixture components take.
   - The sitemap builder fails on a partial walk, drops drafts, noindex entries, non-canonical entries and `site`, puts the homepage at `/` by entry ID, and lists the code routes. `sitemapCacheHint` includes the tag of a collection with no published entry (A,B).
   - `toSchemaSlug` maps offer slug `spring-sale` to `spring_sale` and `spring_sale` plus role `body-prose` to `spring_sale_body_prose`, and throws `SCHEMA_SLUG_INVALID` on `2-offer` (A,B).
   - `renderLocalWranglerConfig` keeps the deployed binding names, uses only the given local ID and sets `EMDASH_SITE_URL` to the local origin (A,B).
7. `bun run test:e2e:emdash-kit` is a Playwright run (headless Chromium, trace on, no video) against the fixture started with `startLocalEmDash` on `astro dev`, filled through `GET /_emdash/api/setup/dev-bypass?token=1`. The fixture's `wrangler.jsonc` sets `EMDASH_SITE_URL` to a deployed-style address. It proves all of the following and leaves its trace under the evidence directory:
   - `/`, a `pages` entry, a family entry and a landing variant route return 200 with `<title>` from the resolved SEO and exactly one JSON-LD `@graph` script. No EmDash generic JSON-LD and no toolbar markup appear.
   - Every page response carries the configured security headers.
   - EmDash `Image` markup, given the stored `ImageValue`, has `srcset`, `sizes`, `width`, `height` and `alt`, with `fetchpriority="high"` on the hero only.
   - A media file response carries `Cache-Control: public, max-age=3600` with no `stale-while-revalidate`.
   - `/sitemap.xml` is one flat `urlset` with `/` and no `/home`, read anonymously through `getDb()`. `/sitemap-<collection>.xml` returns 404 for every collection, the empty one included (seo-surfaces S6).
   - After a publish into the empty collection, a noindex write on a page and a delete of a family entry, each through the REST API, the next `/sitemap.xml` shows the change (A,B).
   - The offer route with a hyphenated offer slug serves its entry through `entryIds.offers[toSchemaSlug(slug)]` (A,B).
   - An unknown URL returns a real 404 status.
   - The sitemap URLs, the canonical link, `robots.txt` and the anonymous `/_emdash/admin` redirect name the local origin, not the `wrangler.jsonc` address. The fixture's `wrangler.jsonc` is byte-unchanged after the run (deploy-runtime S10) (A,B).
   - A second `startLocalEmDash` with a new `localId` starts an empty site: after `dev-bypass?token=1&content=0`, `GET /_emdash/api/content/pages` has `total: 0` (A,B).
   - `/_emdash/admin` shows the configured site name, logo, favicon and footer label, and `GET /_emdash/api/admin/core-update` returns `latest: null`.
8. `bun run skills:scan --json`, `bun run hooks:typecheck` and `bun run framework:verify` pass with the new `test:emdash-kit` and `test:e2e:emdash-kit` scripts registered in `package.json`.

## Credentials
None. The fixture runs only on the local machine. The dev-bypass admin token is created per run, held in memory by the test, and never printed. The footer label and sender domain in the fixture are fixed test strings, not env values.

## Human-only prerequisites
None.
