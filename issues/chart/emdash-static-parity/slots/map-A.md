# Map A: emdash-static-parity (main 3349fa3e73, 2026-11-28)

All 14 reports still hold on main (tier: inspected code).

## Per report

- #883 slash: kit config `trailingSlash: 'never'` (.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs:91), menus `{ trailingSlash: "never" }` in all six routes and 404 (e.g. pattern-emdash-entry-route.astro:43-44, pattern-emdash-404.astro:31-32). The static build records its policy: pattern-build-origin.cjs:78 writes `trailing_slash` into dist/.build-origin.json. Static kit default is also 'never' (pattern-astro-config-template.mjs:98), so only sites that changed it differ.
- #883 title: routes pass `siteTitle` to `getSeoMeta` (entry-route.astro:62-67), so EmDash appends the site name. Static kit layout also appends ` | siteTitle` (pattern-layout-template.astro:49), but a consumer layout may not. Title form is per site; the static HTML `<title>` is the fact.
- #883 robots: build-seed never maps static robots to `seo.noIndex` (no noIndex in build-seed.ts). EmDash layout renders `seo.robots` (pattern-emdash-layout.astro:85).
- #883 sitemap gate: verify-sitemap.js `verifyEmdashDist` reads page-entry-map.json as the expected set (verify-sitemap.js:518); the static branch already drops noindex (verify-sitemap.js:228-246). Gate expectation is the fixed behaviour.
- #884: no slash handling in pattern-emdash-worker.ts / worker-redirects.ts. Only matters if 'always' is supported.
- #885: bucket name `schemaSlugOf(schemaSlug + "_" + parent.split("/").join("_"))` (lib/route-families.ts:785-787), no length bound. EmDash 1.0.1 caps collection slugs at 63 (`z.string().min(1).max(63)` in emdash dist entry-lock-*.mjs:89). kit schema-slug.ts `toSchemaSlug` is "the single rule every leaf uses" and has no length check.
- #886: seo-plan key from `ctx.seo` (build-seed.ts:711); key uses family collection.
- #887 capture: write-profile.ts `extractLayoutMarkup` (write-profile.ts:166-212) copies every script common to all pages, including Astro's island runtime and hoisted component scripts. compare.ts `scriptSources` (compare.ts:287) compares inline bodies exactly.
- #888: crawl-compare runs `startLocalEmDash` (crawl-compare.ts:246) = `astro dev --force` (kit local-dev.ts:150) when no --base-url.
- #890: bucket label copied from family plan (build-seed.ts:355 `toCollection(pagePlan, ...)`).
- #893: no manualChunks/cssCodeSplit in kit config.
- #894: `new Response("Not Found", { status: 404 })` in entry:59, rest:75, offer:56, offer-variant:66.
- #897: `kindOptions = ["standardna", "odredišna"]` build-seed.ts:323, default build-seed.ts:405.
- #898: `supports = urlPattern === null ? [] : ["seo"]` block-mapping.ts:253.
- #900: `staticDistDir` tries dist then dist-static (convert-shared.ts:79-85); write-profile itself moves dist/ to dist-static/ (write-profile.ts header).
- #905: `/_image?href=…&w=1920&f=webp` no q (adapters.ts:185); media `public, max-age=3600` (pattern-emdash-middleware.ts:21). Could not find the static pipeline's quality 75 in framework code (grep of quality/q=75 empty); the 75 may be consumer-side. Fact needed before a leaf.
- #910: kit EmDash config has no `@tailwindcss/vite` while the static template has it (pattern-astro-config-template.mjs:24,89); baseline already pins tailwindcssVite (astro-baseline.mjs:17). Recurs after emdash-convert-fit: that proof compared HTML only.
- Agent finding (#936 child-listing): generate-emdash-block-map.ts:27-31,117-120 drops `*href` for `child-listing` under a "locked text-only scope" carve-out. An earlier decision; changing it is a re-decide on new evidence (signpost 1).

## Shared causes (one fix each)

1. Kit hard-codes what the approved static build already records (#883 slash/title/robots, #884, #905, #900): read the approved build (.build-origin.json `trailing_slash`, static `<title>`, static robots) once at convert, carry it.
2. Kit config drifted from the static kit config (#910 Tailwind, #893 CSS split): the EmDash config should carry the static config's vite block. One fix: share the vite block, or copy the project's vite plugins.
3. Compare reads `astro dev`, not production (#888, #887 compare half, #910 not caught): crawl a production build (astro build + wrangler dev --local). Pitfall: the rolldown banner then differs per script.
4. Seed naming and fields (#885 #886 #890 #897 #898): one place, route-families/build-seed.
5. #894 404: `Astro.rewrite("/404")` in four routes.

## Open forks (A's view)

- F-slash: support 'always' (read trailing_slash; 'always' → astro 'ignore' + worker 307 for slashless page paths, #884) vs refuse 'always' in convert-fit. Pick: support; refusing blocks the reporting site. Cost: worker redirect code.
- F-title: (a) store the exact static `<title>` as seo title and drop `siteTitle` from routes (one rule, deletes an argument; new admin pages get no suffix) vs (b) detect suffix per site and pass siteTitle only when static titles carry it (keeps new-page suffix; one profile flag). Lean (b) only if editors adding pages matter; else (a).
- F-compare: replace astro dev with production build in crawl-compare (one mode) vs keep both. Pick: replace; one mode, matches production.
- F-css-check: does compare also compare the stylesheet (catch #910 class)? Cheapest: compare the set of linked stylesheet hrefs count and the served CSS bytes hash? CSS hashes differ across builds. Candidate: compare computed style of a few elements in Playwright? Heavy. Lean: compare that each static utility class used in HTML has a rule in the served CSS — check needed.
- F-bucket: name by last parent segment always vs only when over 63. Labels qualified the same way (#890).
- F-905: quality source; is static q a framework constant or consumer's?
- F-childlisting: in scope here or local-landing-services?

## External operations needing one observation at charting

- `astro build` + `wrangler dev --local` over dist/server/wrangler.json of the kit test site (.claude/skills/dev-build-astro/test/emdash-kit/site).
- `/_image?...&q=75` accepted by EmDash/Astro endpoint (local).
- EmDash applySeed refusal at 64 chars (fixture or emdash zod: inspected, max(63)).
- `Astro.rewrite("/404")` in an SSR route under @astrojs/cloudflare returns 404 status with the page body.

## Split (draft)

1. seed-fits-emdash: #885 #886 #890 #897 #898 (build-seed, route-families, block-mapping).
2. static-build-facts: #883 #884 #900 #905 (write-profile, kit routes/config/worker, build-seed robots, verify-sitemap).
3. kit-config-parity: #910 #893 (kit astro config).
4. compare-production: #888 #887 (crawl-compare, compare.ts, write-profile capture, verify-page-map).
5. kit-404-page: #894.
No real dependency except: compare-production's proof is stronger after 3; not a blocker.
