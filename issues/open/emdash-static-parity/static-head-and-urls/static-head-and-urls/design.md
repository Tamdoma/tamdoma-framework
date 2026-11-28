# Design: static-head-and-urls

## Binding decisions, verbatim

### Static head and URLs (/home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-static-parity/forks/static-head-and-urls.md, `## Taken`)

A's picks under full autopilot, not operator words: 1a 2a 3a 4a 5a 6a 7a, plus the recorded answers in 8.

- 1a: the static pipeline accepts these sites; refusing keeps every reported defect (signpost 3a).
- 2a: one home per fact (signpost 1).
- 3a: avoids migrating filled sites' stored titles (signpost 4a). Rejected 3b.
- 4a: judges function over form; no stored per-site strings (operator words "reducing the lines of code"). Rejected 4b. Standing dissent: C.
- 5a: one helper replaces five copies.
- 6a: matches the static site's one-hop behavior. Rejected 6b.
- 7a: deletes a second definition of indexable; the page-map gate already owns completeness. Rejected 7b.

Recorded answers (question 8): #900 `staticDistDir` tries `dist-static` first and build-seed calls it; #894 the four routes return `Astro.rewrite("/404")` (P5: 404 text/html, the site 404 page); #905 `q=80`, `max-age=3600` stays.

Avoidance mechanisms chosen with these options (binding): the carried values live in one converter-written file and a missing file fails the build; never-slash sites render byte for byte as today; the slash redirect runs after EmDash's handler, GET/HEAD 200 HTML only, relative Location built without `Response.redirect`, no page cache headers, never under `/_emdash`, `/_image`, `/_astro` or file paths; routes pass the carried policy to `getMenuWithCacheHint` (editor-added page items use it; seeded custom URLs are returned unchanged, P10); crawl-compare lays out an always-slash crawl as `<route>/index.html` with format `directory` (`_shared/libraries/file-route` `fileUrl` never adds a slash to `<route>.html`); the JSON-LD lookup ignores the trailing slash; crawl-compare's record writes the carried policy; only the default robots tokens `index` and `follow` are dropped in the compare; noindex is read from the route's static HTML; the EmDash sitemap branch compares pathnames (its locs carry the build's site, not the crawl origin); the SEO helper lives in `adapters.ts`, so no kit file is added; the e2e `noindex, nofollow` plus canonical expectation (`e2e.spec.ts:532-533`) and the `SITEMAP_COLLECTION_COUNT_MISMATCH` cases are outdated by this decision and change with that reason; `page-entry-map.json` stays (other scripts read it).

### Signposts (/home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-static-parity/forks/signposts.md, `## Taken`, items that apply)

- 1a: one home per fact; remove the cause and delete what it makes redundant, add only what removal cannot prevent; fix once at the layer that owns the invariant; a deterministic test at the real boundary over fixtures and recorded output; new walks and builds only, no migration of live state.
- 4a: framework fixes reach new builds and walks; repairing a consumer's live state or records is consumer work, recorded only.
- 5a: done-criteria run over recorded responses or local wrangler/workerd; an outside contract a leaf relies on is observed once at charting by the smallest read-only call; no live change.
- 6a: every fork checks main first.

Operator instruction in force (door message 2026-11-28, whole handed list): "Come up with the easiest, most elegant solutions that will solve most of the problems. Always lean towards reducing complexity and reducing the lines of code instead of adding on top of them. Simplicity, clarity, and elegance."

/home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Corrections at the final-shape and leaf check (slots/check-B.md, check-C.md): menu policy restored for editor-added items (C, B named the gap); crawl-compare directory layout and the sitemap and title owners (C); pathname sitemap compare, noindex from HTML, helper in adapters.ts, production 404 proof and order (B).

Interpretation: the `q=80` fix is proven by the rendered URL because local workerd ignores quality (P7); each bug fix shows its case red on main first (criteria 2-6); the slash carry and redirect are new behavior with one passing and one refusing case (criterion 1). The worker redirect is proven in workerd by the existing worker test harness, not by a deploy. Every rule has one right answer; nothing here judges quality.

## Held disagreements

- not a decision, the decision stands: against 4a, C would carry each site's exact noindex robots string and canonical rule so `noindex, follow` stays byte-identical and the e2e default expectation stays. Consequence of 4a: a consumer layout that keeps a canonical on noindex pages shows a compare mismatch. Raised by C (slots/map-rebuttal-C.md), unanswered.

## Leaf architecture

- Owned: `dev-build-emdash/scripts/write-profile.ts` (static-build.json), `scripts/lib/route-families.ts` (`rewriteStaticRoute` title only), `dev-build-astro/kit/emdash/sitemap-builder.ts` and `pattern-emdash-sitemap-route.ts`, `dev-build-astro/test/emdash-kit/site/` (its `static-build.json` and synced routes and worker), `scripts/export.ts` (written path), `scripts/lib/convert-shared.ts` (`staticDistDir`), `scripts/lib/convert-fit.ts` (mixed-title finding), `scripts/build-seed.ts` (calls `staticDistDir`), `scripts/lib/offer-content.ts` (`seoFor` noIndex), `scripts/lib/compare.ts` (robots tokens), `scripts/crawl-compare.ts` (its record, its file layout and the dead plain-text 404 fallback), `dev-build-astro/kit/emdash/` astro config, the five content routes and the 404 route (menu policy), layout (JSON-LD lookup), worker and `worker-redirects.ts`, `adapters.ts` (`q=80` and the SEO helper, or one new kit file the routes import), `dev-build-astro/scripts/verify-sitemap.js` (EmDash branch) and the tests named in the criteria.
- Consumers of the changed state: every gate that reads `dist-emdash/.build-origin.json` through `_shared` file-route now sees the carried policy; the kit upgrade path copies kit files; the helper lives in `adapters.ts`, so no copy list changes.
- The route query checker's fetch-placement rules (`pattern-emdash-rest-route.astro` header comment) still pass: the helper shapes values and makes no fetch.
- Order: blocked by production-compare, because criterion 5 and the crawl-compare passes in criteria 1 and 3 are proven over the production crawl (B).
- Open for the plan: whether a page route that is also a `public/_redirects` source changes any compared answer under the production serve (C; no fixture has `_redirects`).
- Exclusions: bucket naming, labels, SEO row keys, kind options and supports belong to seed-fits-emdash; the production compare, Tailwind and stylesheet chunking belong to production-compare; media `max-age` stays 3600; filled consumer sites are consumer work.
