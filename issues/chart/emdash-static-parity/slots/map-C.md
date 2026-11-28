# Territory map, slot C: emdash-static-parity

Baseline: `main` at `3349fa3e73`. Read-only audit across kit patterns, conversion scripts, verifiers, tests, and installed `emdash@1.0.1` + `vite@8.3.0` + `astro@7.3.3` sources.

## Overlap with `emdash-launch-fleet` (`issues/open/emdash-launch-fleet`)

Checked all 5 leaves (`first-boot-acceptance`, `fleet-app-root`, `gate-token-proof`, `launch-doc-rules`, `r2-list-cursor`).
- **No overlapping edits** if `#905` keeps `MEDIA_CACHE_CONTROL = "public, max-age=3600"` (recommended in Fork F4). Changing `max-age` would collide with `first-boot-acceptance` in `scripts/verify-first-boot.ts:479` (`code`).
- **Read-only boundary touch**: `launch-doc-rules` deletes `launch-core.ts`'s duplicate logo check and relies on `convert-fit.ts` (`collectConvertFitFindings`) staying the single logo/favicon rule; our edits in `convert-fit.ts` (`#910` Vite plugin parity) and `route-families.ts` (`#885` slug length) do not touch `brandFileFindings`. `first-boot-acceptance` reads `page-entry-map.json` in `verify-first-boot.ts`; keeping `page-entry-map.json`'s existing schema preserves full compatibility.

---

## 1. Reports on `main`, grouped by shared root cause

### Group A — Kit & conversion hard-code static-build / SEO policy instead of reading what the static build recorded (`#900`, `#883`, `#884`, `#886`)

- **`#900` (`staticDistDir` prefers `dist` over `dist-static`)** — **TRUE on main** (`code`: `.claude/skills/dev-build-emdash/scripts/lib/convert-shared.ts:79-85`).
  - **Root cause**: Loops `["dist", "dist-static"]`. After `write-profile` renames `dist` -> `dist-static` (`write-profile.ts:600-606`), running `astro build` recreates `dist/` as the EmDash Worker bundle (`client/`, `server/`, no `dist/.build-origin.json`). `convert-fit` (`convert-fit.ts:234-260`) and `write-profile` reruns then read the Worker `dist/` and fail `STATIC_BUILD_EVIDENCE`. Notably, `build-seed.ts:160` and `verify-sitemap.js:601` already check `dist-static` first.
  - **Smallest change**: Swap the array to `["dist-static", "dist"]` at `convert-shared.ts:80` (1-line fix).

- **`#883` (Drops static trailing-slash policy, stored-title rule, and `robots noindex`; `sitemap-shape` expects noindex/deactivated entries)** — **TRUE on main** (`code`):
  - Slash policy hard-coded `'never'`: `pattern-emdash-astro-config.mjs:91`, all 6 kit routes (`pattern-emdash-{404,home-route,entry-route,rest-route,offer-route,offer-variant-route}.astro` pass `{ trailingSlash: "never" }` to `getMenuWithCacheHint`), `sitemap-builder.ts:152` (`entryPattern` never appends `/`), `crawl-compare.ts:182-188,368`.
  - Title form hard-coded: all 5 content kit routes pass `siteTitle: settings.values.title` to `getSeoMeta` (`emdash/src/seo/index.ts:128` (`pkg-src`) unconditionally appends ` | ${siteTitle}` when `siteTitle` is truthy), and `route-families.ts:226` (`rewriteStaticRoute`) hard-codes `pageTitle + ' | ' + siteName`.
  - `robots` noindex dropped: `offer-content.ts:198-208` (`seoFor`) maps only `meta.title` and `meta.description`, ignoring `meta.robots` / `noIndex`. Also `emdash/src/seo/index.ts:152` (`pkg-src`) emits `"noindex, nofollow"` whenever `seo.noIndex` is true, whereas static pages often emit `"noindex, follow"` (report `#883`) or `"noindex"` (`pattern-layout-template.astro:64`) and suppress `<link rel="canonical">` (`pattern-layout-template.astro:87` vs `pattern-emdash-layout.astro:91`).
  - `sitemap-shape`: `verify-sitemap.js:538-573` (`verifyEmdashDist`) expects every `page-entry-map.json` entry in `sitemap.xml`, ignoring crawled `<meta name="robots" content="...noindex...">` and non-200/deactivated/redirected routes.
  - **Smallest change**:
    1. **One home per fact**: `write-profile.ts` writes `src/emdash/seo-profile.json` from `dist-static/.build-origin.json` (`trailing_slash`) and `dist-static/` HTML (whether rendered `<title>` appends ` | <siteTitle>`, exact `noindex` robots string, and whether static noindex pages omit canonical). Add one tiny helper (in `kit/emdash/site-settings.ts` or `kit/emdash/adapters.ts`, ~20 LOC) used by all 6 kit routes, `sitemap-builder.ts`/`pattern-emdash-sitemap-route.ts`, `pattern-emdash-layout.astro`, and `pattern-emdash-worker.ts`, instead of repeating conditionals across 9 files. Register `src/emdash/seo-profile.json` in `export.ts:116-152` (`computeWrittenPaths`).
    2. Normalize trailing slash on `JSON_LD_BY_ROUTE` lookup in `pattern-emdash-layout.astro:53` (currently `write-profile.ts:266` keys slashless `/about`, so always-slash `/about/` silently drops JSON-LD).
    3. In `offer-content.ts:198-208` (`seoFor`), map `meta.robots` containing `noindex` (case-insensitive) or `meta.noIndex === true` -> `seo.noIndex = true`.
    4. In `verify-sitemap.js:538-573`, reuse the HTML files in `distPath` (`emdashHtmlFiles`, already walked at `:598`) + `.crawl-manifest.json` (already read at `:579`): drop routes whose crawled HTML has `noindex` (and emit `SITEMAP_NOINDEX_LISTED` if listed) or whose manifest status !== 200 from `expectedByBucket`. Zero new files.

- **`#884` (Always-slash sites send EmDash's slashless API paths to 404)** — **TRUE on main** (`code`, `pkg-src`):
  - `pattern-emdash-astro-config.mjs:91` has `trailingSlash: 'never'`; `pattern-emdash-worker.ts:90-105` has no slash redirect.
  - **Root cause**: `emdash/src/astro/integration/routes.ts:78-144` (`pkg-src`) registers `/_emdash/api/...` and `/_emdash/admin` slashless; Astro's `trailingSlash: 'always'` rejects every slashless route (including injected EmDash API routes) with 404.
  - **Smallest change**: When `seo-profile.json` has `trailingSlash: "always"`, `write-profile.ts` writes `trailingSlash: 'ignore'` in `astro.config.mjs` (keeping `/_emdash/*`, `/_image`, `/sitemap.xml`, `/robots.txt` working), kit routes explicitly pass `trailingSlash: seoProfile.trailingSlash` to `getMenuWithCacheHint` (because `emdash/src/menus/index.ts:49,62-71` (`pkg-src`) otherwise falls back to Astro's `'ignore'`), and `pattern-emdash-worker.ts` (via a pure helper in `worker-redirects.ts`) answers slashless page paths with a `307` relative `Location` (`pathname + "/" + search`) using `new Response(null, { status: 307, headers: { Location } })` (NOT `Response.redirect`, which workerd rejects for relative URLs — see `worker-redirects.ts:29`).

- **`#886` (`seo-plan.json` keyed by family collection, so bucket pages lose meta description and `noIndex`)** — **TRUE on main** (`code`):
  - `offer-content.ts:217-268` (`buildPageEntry`) keys `ctx.seo.set(plan.collection.slug + "/" + slug, seo)` (`:262`) and entry `id` (`:264`) by `plan.collection.slug`, not the bucket collection. `build-seed.ts:401-410,430,437` passes the shared `pagePlan`/`planForType` plan for every bucket, so `fill-local.ts:424` (`seoByEntry.get(collection.slug + "/" + slug)`) misses every bucket entry and same-slug entries across buckets overwrite each other.
  - **Smallest change**: Add optional `storageCollection = plan.collection.slug` parameter to `buildPageEntry` (`offer-content.ts:217-268`), use it for `ctx.seo`, `id`, and error `where` prefixes; pass `bucket.collection` from `build-seed.ts:430,437`.

---

### Group B — Seeded collections fail EmDash limits, repeat admin labels, hard-code Croatian `kind`, or omit drafts/revisions (`#885`, `#890`, `#897`, `#898`)

- **`#885` (Bucket collection slugs > 63 chars fail `applySeed`)** — **TRUE on main** (`code`, `pkg-src`):
  - `route-families.ts:786-788` joins `schemaSlug + "_" + group.parent.split("/").join("_")` with no length cap.
  - **Root cause**: `emdash/src/schema/registry.ts:2341-2343` (`pkg-src`) enforces `slug.length <= 63` at `applySeed`. Crucially, `emdash/src/seed/validate.ts:23,180-196` (`pkg-src`) declares `MAX_SLUG_LENGTH = 63` but **omits the length check on `collection.slug`** (checking only `relation.slug` at `:362`), so `bunx emdash seed --validate` in `build-seed.ts:724` silently passes over-length collection slugs and `fill-local` crashes later!
  - **Smallest change**: Export `MAX_SCHEMA_SLUG_LENGTH = 63` in `kit/emdash/schema-slug.ts` (one home). In `route-families.ts:782-797`, keep `schemaSlug + "_" + fullParent` when `<= 63`; if `> 63`, fall back to `schemaSlug + "_" + lastParentSegment`, and on clash or still `> 63`, truncate + `_${sha256(fullKey).slice(0, 8)}` (guaranteed `<= 63` and collision-free); emit `COLLECTION_SLUG_TOO_LONG` in `scan.findings` (surfaced automatically by `convert-fit.ts:125`) if any base/resulting slug still exceeds 63. Add the same `<= 63` check to `verify-emdash-seed.ts` (`checkSeed`) to close EmDash's `validateSeed` gap.

- **`#890` (Bucket collections repeat the family's admin label)** — **TRUE on main** (`code`):
  - `build-seed.ts:354-361` (`toBucketCollection`) copies `base.label` onto every bucket of a family without qualifying by parent.
  - **Smallest change**: When a family has multiple buckets and `bucket.parent !== ""`, qualify `label` with `humanizeLabel(lastSegment)` (e.g. `"Pages: About"`), escalating to full parent segments (`"A / B"`) if two buckets share the same last segment. Add `COLLECTION_LABEL_DUPLICATE` check in `verify-emdash-seed.ts` (`checkSeed`, called by `build-seed.ts:659`).

- **`#897` (`build-seed` writes Croatian `kind` options on every site)** — **TRUE on main** (`code`):
  - `build-seed.ts:323` hard-codes `["standardna", "odredišna"]` and `:405` defaults to `"standardna"` regardless of `lang` (already computed at `:244`).
  - **Smallest change**: Derive `[defaultKind, landingKind]` from `normalizeLang(lang) === "hr" ? ["standardna", "odredišna"] : ["standard", "landing"]` (2 lines). Update `build-seed.test.ts:154` and `acceptance-labels.test.ts:128` where English fixtures pinned the bug, and add a `lang="hr"` case.

- **`#898` (Routed collections seeded with `supports: ["seo"]` only — no drafts/revisions)** — **TRUE on main** (`code`, `test`):
  - `block-mapping.ts:253`: `const supports = input.urlPattern === null ? [] : ["seo"];` (`site` has `routable: false`, no `supports`, untouched).
  - **Smallest change**: Change `block-mapping.ts:253` to `["seo", "revisions", "drafts"]` (1 line). **Net LOC deletion**: delete the `patchSeedSupports` workaround in `dev-build-emdash/test/client-acceptance.test.ts:189` (`test`) and the `seedPatch` workaround in `dev-build-emdash/test/content-update.test.ts:182-196` (`test`), both of which existed solely to patch around this bug!

---

### Group C — Kit Astro/Vite build & runtime omissions (`#910`, `#893`, `#894`, `#905`)

- **`#910` (Kit EmDash Astro config omits `@tailwindcss/vite`; recurrence after `emdash-convert-fit`)** — **TRUE on main** (`code`):
  - `pattern-emdash-astro-config.mjs` (lines 1-92) has no `vite.plugins` / `@tailwindcss/vite`, while `pattern-astro-config-template.mjs:24,86-91` has `tailwindcss()`.
  - **Why the earlier `emdash-convert-fit` proof missed it (Signpost 6a)**:
    1. `convert-fit.ts:697-708` (`readKitAstroSurface`) allowed every Vite plugin listed in `pattern-astro-config-template.mjs` (which includes `tailwindcss()`), **without checking that `pattern-emdash-astro-config.mjs` carries it** — so `convert-fit` blessed `tailwindcss()` and `write-profile` silently dropped it.
    2. `crawl-compare.ts` / `lib/compare.ts` compared HTML only (against `astro dev`, where `normalize.ts:101-102` strips `<script src="...css">`) and never inspected built CSS.
    3. `dev-build-astro/test/emdash-kit/site` did not use Tailwind (`site/package.json` omits `@tailwindcss/vite`).
  - **Smallest change**: Add `tailwindcss()` in `pattern-emdash-astro-config.mjs` (see Fork F2 on conditional vs unconditional), add a static parity check in `convert-fit.ts` / unit test proving every Vite plugin `readKitAstroSurface` permits is preserved by `pattern-emdash-astro-config.mjs`, and add linked-CSS comparison in `crawl-compare` (Group D).

- **`#893` (EmDash build links two render-blocking stylesheets per content page)** — **TRUE on main** (`code`):
  - `pattern-emdash-astro-config.mjs` has no Vite CSS chunk consolidation; because `404.astro` imports `BaseLayout.astro` (`app.css`) without `Sections.astro`, Vite splits `src/` CSS into two chunks.
  - **Smallest change**: Add Vite build chunking in `pattern-emdash-astro-config.mjs` that groups `src/` stylesheets into one `site` chunk while leaving `node_modules/` (EmDash admin CSS) untouched. Note: `main` runs **`vite@8.3.0`** (Rolldown), so the exact option shape (`rollupOptions.output.manualChunks` vs `rolldownOptions.output.codeSplitting`) must be verified once via `astro build` at charting.

- **`#894` (Unknown URLs return 9-byte plain-text `Not Found` instead of `404.astro`)** — **TRUE on main** (`code`):
  - `pattern-emdash-entry-route.astro:59`, `pattern-emdash-rest-route.astro:75`, `pattern-emdash-offer-route.astro:56`, `pattern-emdash-offer-variant-route.astro:66` all `return new Response("Not Found", { status: 404 });`.
  - **Smallest change**: Replace all four with `return Astro.rewrite("/404");` (and set `Astro.response.status = 404;` in `pattern-emdash-404.astro` if charting probe P2 shows `Astro.rewrite("/404")` otherwise returns HTTP 200). Delete the plain-text fallback branch in `crawl-compare.ts:347-352` once real HTML 404 is returned directly.

- **`#905` (Kit `/_image` URLs omit `q` -> ~1.7x bytes; middleware `max-age=3600` vs static `604800`)** — **TRUE on main, with a critical cache-control finding** (`code`, `pkg-src`):
  - `kit/emdash/adapters.ts:185` builds `/_image?href=${encodeURIComponent(fileRoute)}&w=1920&f=webp` (no `q`). Confirmed in `emdash/src/media/image-endpoint.ts:32,147-153,181-189` (`pkg-src`): default quality is `85` and `?q=75` is parsed/applied directly. Also `emdash/src/components/EmDashImage.astro:272-285` (`pkg-src`) spreads `...attrs` onto `<AstroImage>`, so `pattern-emdash-image.astro:60-67` can pass `quality={75}` too (verify on both branches at charting).
  - **Critical finding on `max-age`**: Confirmed in `emdash/src/astro/routes/api/media/[id]/replace.ts:87-92` (`pkg-src`): **admin "Replace original" overwrites the SAME `media.storageKey` in place** (that is why EmDash core sets `MUTABLE_MEDIA_CACHE_CONTROL = "public, max-age=0, must-revalidate"` at `image-endpoint.ts:56-57`). Raising `pattern-emdash-middleware.ts:21` from `max-age=3600` to `604800` would serve stale replaced images for 7 days and force edits across `verify-first-boot.ts:479` (colliding with `emdash-launch-fleet`!), `verify-go-live.ts:418`, `e2e.spec.ts:354`, and 4 test files. See Fork F4 (pick: add `q=75`, keep `max-age=3600`).

---

### Group D — Layout script capture & `crawl-compare` running `astro dev` instead of production build (`#887`, `#888`, plus CSS check half of `#910`)

- **`#887` (Layout capture duplicates Astro island runtime + hoisted component scripts; compare breaks on `@astrojs/cloudflare` rolldown banner)** — **TRUE on main** (`code`):
  - Note on location: `extractLayoutMarkup` lives in `write-profile.ts:166-213` (not `convert-shared.ts`). Line 185 collects every common `<script>`/`<noscript>` except `application/ld+json`, sweeping up Astro's `astro-island` runtime and hoisted `<script type="module">` component bundles (including `BaseLayout.astro`'s own motion observer!) that Astro re-emits on every EmDash page.
  - `lib/compare.ts:287-312` (`scriptSources`) compares inline scripts verbatim (skipping only the motion script), so the `@astrojs/cloudflare` rolldown banner in production EmDash builds causes false `COMPARE_MISMATCH`.
  - **Smallest change**: In `write-profile.ts:185-191`, skip Astro-emitted scripts (`astro-island` runtime scripts, `<script type="module" src="/_assets/...">` / `/_astro/...`, and Astro-bundled inline `<script type="module">` component scripts — verifying consent/analytics templates never use `type="module"`). In `lib/compare.ts:298-309`, strip only the exact `@astrojs/cloudflare` rolldown banner prefix (observed once in charting probe P1).

- **`#888` (`crawl-compare` crawls `astro dev`, not production build; follow-ons: `public/_redirects` & `verify-page-map.js`)** — **TRUE on main** (`code`):
  - `crawl-compare.ts:246` calls `startLocalEmDash` (`astro dev`); lines `268-295` compare every `.page-map.json` route even when `public/_redirects` redirects it at the Cloudflare assets layer; `verify-page-map.js:65-75` has no `--runtime emdash` mode, so `dist-emdash/404.html` fails `PAGE_MAP_MISSING_ROUTE:/404` and redirected routes fail `PAGE_MAP_EXTRA_ROUTE`; `dev-build-emdash/verification-gates.json:59-64` omits `--runtime emdash`.
  - **Smallest change**:
    1. Add `startLocalEmDashBuild` in `kit/emdash/local-dev.ts` (one home for local EmDash servers): runs `astro build` and serves the built Worker (`dist/server/wrangler.json` merged/overridden with local bindings pointing at the same `.wrangler/state/v3` persistence `fill-local` populated, leaving deployed `wrangler.jsonc` untouched) via `wrangler dev --local`.
    2. In `crawl-compare.ts`: use `startLocalEmDashBuild` when `--base-url` is unset; read `public/_redirects` (reusing `dev-build-astro/scripts/lib/link-resolution.js` if applicable, else a 10-line parser) and skip non-200 redirect sources from HTML diff, recording them under `redirected: string[]` in `.compare-report.json` and status/location in `.crawl-manifest.json`; write `trailing_slash` from `dist-static/.build-origin.json` at `:368`; fetch and compare linked `<link rel="stylesheet">` CSS (`#910` guard + `#893` single-stylesheet check).
    3. In `verify-page-map.js` + `verification-gates.json:60-64`: add `--runtime emdash` (mirroring `verify-sitemap.js:658`) that exempts `/404` from `PAGE_MAP_MISSING_ROUTE` and exempts routes listed in `dist-emdash/.compare-report.json`'s `redirected` array from `PAGE_MAP_EXTRA_ROUTE`.

---

### Group E — Agent finding: `child-listing` drops hrefs in `generate-emdash-block-map.ts`

- **`child-listing` text-only carve-out drops `*href` and flattens collections** — **TRUE on main** (`code`, `test`):
  - `.claude/skills/dev-build-astro/scripts/generate-emdash-block-map.ts:117-122` lists `'child-listing'` in `TEXT_ONLY_ROLES` and `ROLE_LEAF_DROPS: { 'child-listing': ['*href'] }`, generating flat scalar fields `{ heading, intro, title, content, outro }` in `kit/emdash/block-map.json:497-530` (pinned by `test/emdash-kit/block-map.test.ts:220-230,388-411`).
  - **Subtle second defect discovered in `section-shape-contract.ts:353-365` + `offer-content.ts:116-150`**: `child-listing` has BOTH flat `items[]` AND nested `groups[].items[]` (which `local-landing-services` `#936` `comp-section-services-directory` uses!). Removing `'child-listing'` from `TEXT_ONLY_ROLES` immediately preserves `items[].{title,content,href}` as a repeater, **but `collectionItems()` (`generate-emdash-block-map.ts:131-134`) flattens nested `groups.items` into `[heading, title, content, href]` on `groups`**, while `offer-content.ts:116-150` (`mapRepeaterItems`) reads `sub.name` directly on each `group` object — silently dropping `group.items[]`! See Fork F6.

---

## 2. Open forks (only choices that change a leaf)

### F1. Worker 307 placement for `always`-slash sites (`#884`)
- **Options**:
  - **(a) Post-`emdashFetch` 307 (pick)**: Let `matchWorkerRedirect` run first, then `emdashFetch`. On GET/HEAD for a slashless non-file path outside `/_emdash`, `/_image`, `/_assets`, `/_astro`: if `emdashFetch` returns `200`, rewrite the response to `307` with relative `Location: pathname + "/" + search`; if `3xx` (an EmDash D1 redirect) or `404`, return it as-is.
  - **(b) Pre-`emdashFetch` 307**: Return `307` before calling `emdashFetch` on every slashless non-file path outside reserved prefixes.
- **Why (a)**: Matches report `#884` ("after the redirect table and EmDash's redirects"): EmDash D1 redirects on slashless sources stay single-hop `301` instead of `307 -> 301`, and unknown slashless URLs return `404` directly instead of `307 -> 404`.
- **What each could break later**:
  - (a) runs one Worker render on a slashless hit before redirecting (could cache the slashless 200 unless Astro routeRules or middleware skips caching slashless paths when `trailingSlash: "always"` — trivial 2-line guard in `pattern-emdash-middleware.ts`, or verify EmDash redirect matching first).
  - (b) breaks single-hop `301` on any EmDash D1 redirect whose source is slashless (failing `crawl-compare` redirect manifest expectations) and turns unknown slashless paths into 2-hop `307 -> 404`.

### F2. `@tailwindcss/vite` in `pattern-emdash-astro-config.mjs` (`#910`)
- **Options**:
  - **(a) Always include `tailwindcss()` in `pattern-emdash-astro-config.mjs` + ensure `@tailwindcss/vite` & `tailwindcss` are in `package.json` when absent (or in `EMDASH_BASELINE`)**
  - **(b) Conditionally emit `tailwindcss()` in `write-profile.ts` only when the source `astro.config.mjs` / `package.json` uses `@tailwindcss/vite` (pick)**
- **Why (b)**: Keeps `pattern-emdash-astro-config.mjs` runnable on non-Tailwind fixtures (`test/emdash-kit/site/package.json` does not install `@tailwindcss/vite`, and `baseline.test.ts` pins `EMDASH_BASELINE` to `pattern-package.emdash.json`), while every Tailwind static site (including `dev-build-emdash/test/fixture`, which already declares `@tailwindcss/vite`) automatically gets `tailwindcss()` carried over. Better yet: put a literal `// [VITE_PLUGINS]` or `tailwindcss()` default in `pattern-emdash-astro-config.mjs` that `write-profile` keeps iff source uses it — OR add `@tailwindcss/vite` to `test/emdash-kit/site/package.json` and choose (a) if every static site in Tamdoma uses Tailwind v4 (zero conditional template logic!).
- **What each could break later**:
  - (a) breaks any non-Tailwind static site or kit fixture that lacks `@tailwindcss/vite` unless `EMDASH_BASELINE` + `pattern-package.emdash.json` + `emdash-kit/site/package.json` also add it.
  - (b) adds a tiny branch in `write-profile.ts`; if a user later adds Tailwind post-conversion and reruns `write-profile`, detection must check `package.json` (not just the already-replaced `astro.config.mjs`) so reruns keep Tailwind. (Checking `package.json` dependencies removes that risk cleanly!)

### F3. Noindex `robots` value & canonical suppression parity (`#883`)
- **Options**:
  - **(a) Carry `noindexRobots` and `suppressCanonicalOnNoindex` in `seo-profile.json` (pick)**: `write-profile.ts` reads the static build's actual `<meta name="robots">` content on noindex pages (defaulting to `"noindex, nofollow"`) and whether static noindex pages omit `<link rel="canonical">`, and the kit layout honors both.
  - **(b) Only seed `seo.noIndex = true` and normalize `robots`/canonical differences in `lib/compare.ts`**.
- **Why (a)**: Signpost 1a ("fix once at the layer that owns the invariant") — a static site serving `noindex, follow` (which lets Google crawl links on thank-you/legal pages!) should keep serving `noindex, follow`, not silently flip to `noindex, nofollow` while `compare.ts` hides the difference. Preserves `e2e.spec.ts:532-533` default (`"noindex, nofollow"` + canonical kept) when no `seo-profile.json` override is set.
- **What each could break later**:
  - (a) adds two optional fields to `seo-profile.json`; if a static site mixes `"noindex, follow"` and `"noindex, nofollow"` across different pages, one site-wide profile value cannot represent both (per-page `robots` is not a field in EmDash `_emdash_seo`, which stores only boolean `seo_no_index`).
  - (b) silently changes `follow` -> `nofollow` on live converted sites and loosens `compare.ts` for all sites.

### F4. Media `Cache-Control` `max-age` (`#905`)
- **Options**:
  - **(a) Add `&q=75` only (`adapters.ts:185`, plus `quality={75}` in `pattern-emdash-image.astro` if confirmed), keep `MEDIA_CACHE_CONTROL = "public, max-age=3600"` (pick)**.
  - **(b) Also raise `MEDIA_CACHE_CONTROL` to `public, max-age=604800`**.
- **Why (a)**: We verified `emdash/src/astro/routes/api/media/[id]/replace.ts:87-92` overwrites the **same `storageKey` in place** (the exact unknown `#905` flagged under "Not inspected"). `max-age=604800` would serve stale replaced images for 7 days and would force edits into `verify-first-boot.ts:479` (colliding with `emdash-launch-fleet`!) plus `verify-go-live.ts` and 5 test files.
- **What each could break later**:
  - (a) Lighthouse "Serve static assets with an efficient cache policy" warns on 1 h media TTL (already accepted by `#905`: "Not a failure").
  - (b) Client replaces an image in EmDash admin and visitors see the old image for up to 7 days with no purge mechanism.

### F5. How `crawl-compare` checks CSS parity for `#910` (and `#893`)
- **Options**:
  - **(a) Fetch every `<link rel="stylesheet">` on both sides in `capturePage`, compare normalized CSS rules/utility-class coverage + assert `emdashStylesheets.length <= approvedStylesheets.length` (or `<= 1` public sheet) (pick)**.
  - **(b) Only assert non-empty CSS / presence of one Tailwind rule**.
- **Why (a)**: Comparing actual served CSS (normalized for asset hash URLs and whitespace) or verifying every Tailwind utility class used in page HTML exists in the served stylesheet catches BOTH missing `@tailwindcss/vite` (`#910`) and accidentally dropped component CSS, while checking stylesheet count catches `#893` regressions. Note: EmDash and static builds may minify/order Vite chunks slightly differently or include `EmDashImage.astro` scoped CSS (`.emdash-image-media`), so **comparing that EmDash CSS contains a superset of static CSS rules/selectors (or checking every class token on static HTML that matched a rule in static CSS also matches a rule in EmDash CSS) + checking `<link rel="stylesheet">` count** avoids brittle byte-for-byte hash/order flakes!
- **What each could break later**:
  - Exact byte-for-byte CSS equality would flake on harmless extra kit CSS (e.g. `emdash-image-media` from `emdash/ui` or different Vite chunk order); selector/class-coverage check avoids false positives while still failing immediately if Tailwind utilities vanish.
  - (b) misses dropped component/theme CSS that isn't a Tailwind utility.

### F6. `child-listing` representation for nested `groups[].items[]` (Agent finding)
- **Options**:
  - **(a) Remove `child-listing` from `TEXT_ONLY_ROLES`/`ROLE_LEAF_DROPS` AND support `groups` as a `json` field (or flat repeater with `group` column + adapter regrouping) so nested `groups[].items[]` survives conversion (pick: `items` as repeater `[{title,content,href}]` + `groups` as flat repeater with `groupHeading` or `json` — decide by checking `block-mapping.ts` schema validator!)**.
  - **(b) Only remove `child-listing` from `TEXT_ONLY_ROLES`/`ROLE_LEAF_DROPS` in `generate-emdash-block-map.ts` (fixes flat `items[].href`, leaves nested `groups[].items[]` broken)**.
- **Why (a)**: Note `block-mapping.ts:114` only allows `type: "text" | "string" | "image" | "repeater"` (not `"json"`), and EmDash repeaters forbid nesting (`generate-emdash-block-map.ts:14`). The cleanest minimal solution without adding a new block field type is:
  - Remove `'child-listing'` from `TEXT_ONLY_ROLES` and `ROLE_LEAF_DROPS` (so `items` becomes a real repeater keeping `href`), AND
  - For nested `groups[].items[]` in `offer-content.ts` + `adapters.ts`: either store flattened rows `{ group, title, content, href }` on `groups` repeater (and regroup in `adapters.ts:foldFields` or the component) OR allow `type: "json"` on block fields (check if EmDash block-type contract allows `json` in charting probe P6!).
- **What each could break later**:
  - (b) passes `block-map.test.ts` yet **silently drops every link in `comp-section-services-directory`** (`local-landing-services` `#936`) when converted to EmDash!
  - (a) with `type: "json"` would fail `emdash seed --validate` if EmDash forbids `json` inside block types (must check `node_modules/emdash/src/schema/block-type-contract.ts` — 1-second local read, zero external call!).

---

## 3. Proof per outcome & charting observations

### Cheapest deterministic proof at the real boundary

| Outcome / Reports | Boundary & Existing Suite |
|---|---|
| `staticDistDir` (`#900`), `seo-profile.json`, `trailingSlash: 'ignore'`, JSON-LD slash lookup (`#883`, `#884`), layout script capture (`#887`) | `bun test .claude/skills/dev-build-emdash/test/write-profile.test.ts` + `convert-fit.test.ts` (add always-slash + title-as-is + noindex + post-build `dist/` + island/hoisted-script fixture cases). |
| Worker 307 slashless redirect + `/_emdash/api/...` untouched (`#884`) | `bun test .claude/skills/dev-build-astro/test/emdash-kit/worker-redirects.test.ts` + `worker-response.test.ts` (real workerd/Miniflare!). |
| `verify-sitemap --runtime emdash` excluding crawled noindex & non-200 (`#883`) | `node .claude/skills/dev-build-astro/scripts/verify-sitemap.js --self-test` + EmDash runtime test cases in `crawl-compare.test.ts` or new unit test. |
| Bucket slug `<= 63` + `COLLECTION_SLUG_TOO_LONG` (`#885`), unique bucket labels + `COLLECTION_LABEL_DUPLICATE` (`#890`), bucket `seo-plan.json` + `meta.robots` (`#886`, `#883`), localized `kind` (`#897`), `supports: ["seo","revisions","drafts"]` (`#898`) | `bun test .claude/skills/dev-build-emdash/test/route-buckets.test.ts`, `build-seed.test.ts`, `unit/block-mapping.test.ts`, `unit/offer-content.test.ts`, `dev-build-astro/test/emdash-kit/seed.test.ts`, plus `client-acceptance.test.ts` & `content-update.test.ts` with workarounds deleted. |
| Tailwind Vite plugin (`#910`), single `site` CSS chunk (`#893`), real HTML 404 (`#894`), `/_image` `&q=75` (`#905`) | `bun test .claude/skills/dev-build-astro/test/emdash-kit/adapters.test.ts`, `convert-fit.test.ts` (Vite plugin parity invariant), Playwright `emdash-kit/e2e.spec.ts` (assert real 404 HTML + `q=75` + bytes smaller than `q=85`), plus one real `astro build` on the Tailwind conversion fixture asserting 1 `<link rel="stylesheet">` containing Tailwind utilities. |
| Production `crawl-compare` via `astro build` + `wrangler dev --local`, `_redirects` skipping, rolldown banner strip, CSS parity, `verify-page-map --runtime emdash` (`#887`, `#888`, `#910`) | `bun test .claude/skills/dev-build-emdash/test/unit/compare.test.ts`, `crawl-compare.test.ts`, `verify-emdash-compare.test.ts`, and `node .claude/skills/dev-build-astro/scripts/verify-page-map.js --self-test`. |
| `child-listing` block map & hrefs (Agent finding) | `bun test .claude/skills/dev-build-astro/test/emdash-kit/block-map.test.ts` + `generate-emdash-block-map.ts --check` + `build-seed` fixture case with `child-listing` items/groups. |

### External operations requiring ONE real observation at charting (smallest call)

1. **P1 (`astro build` + `wrangler dev --local` over filled `.wrangler/state/v3` + exact rolldown banner + Vite 8 CSS chunking)**:
   - On a scratch copy of `.claude/skills/dev-build-emdash/test/fixture` (which already has `tailwindcss@4.3.3` + `@tailwindcss/vite@4.3.3`), run `write-profile` -> `build-seed` -> `fill-local`, then run `bunx astro build` and `bunx wrangler dev --local --config <local-wrangler-pointing-at-dist/server/entry.mjs-and-dist/client> --persist-to .wrangler/state/v3 --port <free>`.
   - Observe in ONE run: (a) `dist/server/wrangler.json` shape emitted by `@astrojs/cloudflare@14.3.3`; (b) whether `wrangler dev --local` reads `fill-local`'s D1+R2 rows cleanly without touching `wrangler.jsonc`; (c) the exact `@astrojs/cloudflare` rolldown banner string on inline `<script type="module">` (`#887`); (d) which Vite 8 (`vite@8.3.0`) config option consolidates `src/` CSS into 1 `<link rel="stylesheet">` without touching admin CSS (`#893`); (e) Tailwind utilities present in the built stylesheet (`#910`).
2. **P2 (`Astro.rewrite("/404")` status code under Astro `7.3.3` + `@astrojs/cloudflare@14.3.3`)**:
   - In the same built scratch fixture (or `emdash-kit/site`), test `GET /no-such-page` when the route returns `Astro.rewrite("/404")`. Observe whether HTTP status is `404` or `200` (and whether `404.astro` needs `Astro.response.status = 404`), and whether `content-type` is `text/html` with `noindex` and no canonical.
3. **P3 (`trailingSlash: 'ignore'` + EmDash D1 redirect matching + `/_emdash/api/health`)**:
   - On the same scratch fixture with `trailingSlash: 'ignore'`, verify `GET /_emdash/api/health` returns `200`, and observe how EmDash's redirect middleware handles a slashless redirect source (e.g. `/old-page` vs `/old-page/`) so Fork F1's ordering is proven on real EmDash `1.0.1`.
4. **P4 (`/_image?...&q=75` byte reduction & `EmDashImage` `quality={75}`)**:
   - Against the running local EmDash server, `GET /_image?href=<media>&w=640&f=webp` vs `&q=75`; observe HTTP `200`, valid WebP decode, and smaller byte count; check whether `<Image quality={75} ... />` in `pattern-emdash-image.astro` emits `q=75` in rendered HTML.
5. **P5 (`emdash` `applySeed` with `supports: ["seo", "revisions", "drafts"]` & 63-char bucket slug)**:
   - Run `fill-local` on a scratch fixture with `supports: ["seo", "revisions", "drafts"]` and a 63-char collection slug (plus one 64-char negative probe to capture exact `applySeed` error text if needed). Observe `fill-local` succeeds and `GET /_emdash/api/content/<col>/<id>/revisions` returns `200`.
6. **P6 (Local source check only — zero runtime cost)**:
   - Read `node_modules/emdash/src/schema/block-type-contract.ts` to verify whether EmDash block types accept `type: "json"` or only scalar/repeater fields (decides Fork F6 cleanly).

---

## 4. Proposed leaf split (5 leaves, 3 waves, zero file-owner conflicts)

| Wave | Leaf | Reports | Owned surfaces (disjoint per wave) | Dependencies |
|---|---|---|---|---|
| 1 | **`kit-runtime-and-build-parity`** | `#893`, `#894`, `#905`, `#910` (kit/fit half) | `kit/emdash/pattern-emdash-astro-config.mjs` (Tailwind + single `site` CSS chunk), `kit/emdash/pattern-emdash-{404,entry,rest,offer,offer-variant}-route.astro` (`Astro.rewrite("/404")`), `kit/emdash/adapters.ts` (`&q=75`, + `pattern-emdash-image.astro` if P4 confirms), `scripts/lib/convert-fit.ts` (kit Vite plugin parity guard), `emdash-kit/{adapters.test.ts,e2e.spec.ts}`. | None |
| 1 | **`seed-schema-and-content-parity`** | `#885`, `#886`, `#890`, `#897`, `#898`, `#883` (`meta.robots` -> `seo.noIndex`) | `kit/emdash/schema-slug.ts` (`MAX_SCHEMA_SLUG_LENGTH = 63`), `scripts/lib/route-families.ts` (bucket slug shortening + `COLLECTION_SLUG_TOO_LONG`), `scripts/lib/block-mapping.ts` (`supports: ["seo","revisions","drafts"]`), `scripts/lib/offer-content.ts` (`storageCollection` param + `meta.robots` -> `seo.noIndex`), `scripts/build-seed.ts` (bucket collection pass-through, qualified labels, localized `kind`), `dev-build-astro/scripts/verify-emdash-seed.ts` (`COLLECTION_SLUG_TOO_LONG`, `COLLECTION_LABEL_DUPLICATE`), delete test workarounds in `client-acceptance.test.ts` & `content-update.test.ts`. | None |
| 1 | **`child-listing-block-map`** | Agent finding | `dev-build-astro/scripts/generate-emdash-block-map.ts`, `kit/emdash/block-map.json`, `test/emdash-kit/block-map.test.ts` (plus `offer-content.ts`/`adapters.ts` only if F6 picks repeater flattening+regrouping — if so, move to Wave 2 after `seed-schema-and-content-parity` & `kit-runtime-and-build-parity`). | None (or Wave 2 if F6 touches `offer-content.ts`/`adapters.ts`) |
| 2 | **`static-seo-and-slash-parity`** | `#883` (runtime + sitemap gate), `#884`, `#900` | `scripts/lib/convert-shared.ts` (`staticDistDir` order), `scripts/write-profile.ts` (`seo-profile.json`, `trailingSlash: 'ignore'` for `always`, `trailing_slash` + title/robots detection), `kit/emdash/{site-settings.ts,pattern-emdash-layout.astro,pattern-emdash-sitemap-route.ts,sitemap-builder.ts,pattern-emdash-worker.ts,worker-redirects.ts,pattern-emdash-middleware.ts}` + kit route helper wiring, `scripts/export.ts` (`computeWrittenPaths`), `dev-build-astro/scripts/verify-sitemap.js` (`verifyEmdashDist`). | `kit-runtime-and-build-parity` (shares `pattern-emdash-astro-config.mjs` and kit routes) |
| 3 | **`prod-build-crawl-compare`** | `#887`, `#888`, `#910` (CSS compare half) | `kit/emdash/local-dev.ts` (`startLocalEmDashBuild`), `scripts/write-profile.ts` (`extractLayoutMarkup` skip Astro island/module scripts), `scripts/crawl-compare.ts` (prod build serve, `public/_redirects` -> `redirected`, carry `trailing_slash`, linked CSS capture, remove plain-text 404 fallback), `scripts/lib/compare.ts` (strip exact rolldown banner, CSS parity + stylesheet count), `dev-build-astro/scripts/verify-page-map.js` (`--runtime emdash`), `dev-build-emdash/verification-gates.json`. | `kit-runtime-and-build-parity` (built CSS/Tailwind/404), `static-seo-and-slash-parity` (shares `write-profile.ts` and `trailing_slash` record) |

---

## 5. Pitfalls over the work's lifetime and what removes each

1. **Silent JSON-LD drop on `always`-slash sites**: `write-profile.ts:266` keys `JSON_LD_BY_ROUTE` slashless (`/about`), while `pattern-emdash-layout.astro:53` looks up `Astro.url.pathname` (`/about/`). **Removed by**: normalizing trailing slash on lookup in `pattern-emdash-layout.astro` (one line) and testing JSON-LD on an always-slash page in `write-profile.test.ts` / `crawl-compare.test.ts`.
2. **`workerd` rejects `Response.redirect()` with relative `Location`**: Noted in `worker-redirects.ts:29`. Using `Response.redirect(pathname + "/")` crashes in workerd. **Removed by**: returning `new Response(null, { status: 307, headers: { Location: pathname + "/" + search } })` and proving it in `worker-response.test.ts` (real Miniflare/workerd).
3. **`emdash seed --validate` misses `collection.slug > 63`**: Verified in `node_modules/emdash/src/seed/validate.ts:180-196` — `validateSeed` forgot the length check while `SchemaRegistry.validateSlug` (`registry.ts:2341`) throws at `applySeed`. **Removed by**: checking `MAX_SCHEMA_SLUG_LENGTH = 63` in both `route-families.ts` and `verify-emdash-seed.ts` (`checkSeed`).
4. **7-day stale replaced images if `max-age` is raised (`#905`)**: Verified in `emdash/src/astro/routes/api/media/[id]/replace.ts:88` that replace overwrites the same `storageKey` in place. **Removed by**: Fork F4a (keep `max-age=3600`, ship only `q=75`), also avoiding file collision with `emdash-launch-fleet`.
5. **`getMenuWithCacheHint` silently drops `"always"` when Astro runs `"ignore"`**: `emdash/src/menus/index.ts:49` falls back to `astro.config.trailingSlash` (`'ignore'`). **Removed by**: passing `trailingSlash: seoProfile.trailingSlash` explicitly through one shared kit helper in all 6 routes.
6. **`export.ts` & `written-hashes.json` missing `src/emdash/seo-profile.json`**: Adding a generated file without updating `export.ts:computeWrittenPaths` causes `export` to drop it from git commit scope. **Removed by**: adding `src/emdash/seo-profile.json` to `computeWrittenPaths` and asserting it in `write-profile.test.ts` / `export` tests.
7. **`wrangler dev --local` reading an empty D1/R2 instead of `fill-local`'s state**: `dist/server/wrangler.json` uses deployed binding IDs from `wrangler.jsonc`, not `localId: "emdash-src"`. **Removed by**: generating `.emdash/wrangler.build.jsonc` merging `dist/server/wrangler.json`'s `main`/`assets` with `renderLocalWranglerConfig`'s local bindings and passing `--persist-to <project>/.wrangler/state/v3`, verified in charting probe P1 + `crawl-compare.test.ts` (asserting `wrangler.jsonc` byte-unchanged).
8. **Vite 8 (Rolldown) chunking API drift**: `main` uses `vite@8.3.0`; Rollup `manualChunks` examples from Vite 6/7 may warn or behave differently. **Removed by**: charting probe P1 observing real `astro build` output before locking the `kit-runtime-and-build-parity` design.
9. **`Astro.rewrite("/404")` returning HTTP 200 instead of 404**: Rewriting to `/404` without setting status can serve 404 HTML with status 200. **Removed by**: charting probe P2 + asserting `status === 404`, `content-type: text/html`, and `noindex` in `e2e.spec.ts:573-578`.
10. **Non-Tailwind `emdash-kit/site` breaking on unconditional `@tailwindcss/vite` import**: `test/emdash-kit/site/package.json` does not install `@tailwindcss/vite`. **Removed by**: Fork F2b (conditional emission keyed on `package.json` dependencies) or adding `@tailwindcss/vite` to `emdash-kit/site/package.json` if F2a is chosen.
11. **`child-listing` nested `groups[].items[]` silently dropped**: Removing `child-listing` from `TEXT_ONLY_ROLES` alone flattens `groups.items` into a shape `offer-content.ts:116-150` cannot read. **Removed by**: Fork F6a + a `build-seed` fixture test carrying both flat `items[]` and grouped `groups[].items[]` with hrefs.
12. **Stale `patchSeedSupports` workarounds masking real seed behavior**: `client-acceptance.test.ts:189` and `content-update.test.ts:182-196` manually injected `drafts`/`revisions`. **Removed by**: deleting both workarounds in `seed-schema-and-content-parity` so those suites prove the real emitted seed directly.
