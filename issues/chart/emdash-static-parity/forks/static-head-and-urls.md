# Converted pages keep the static URLs, titles, robots, 404 page and image weight (#883 #884 #894 #900 #905)

## Question

The approved static build already records its slash policy (`.build-origin.json` `trailing_slash`, written by `kit/pattern-build-origin.cjs:78-89`) and shows its titles and robots in its HTML. The EmDash kit ignores those and uses fixed values. This round settles how convert carries them, how the kit renders them, and the smaller kit fixes on the same page head.

### 1 · Does convert carry a static build that differs from the kit default, or refuse it?

The static kit defaults to slashless URLs, `Title | Site` and robots `noindex` with no canonical. The reporting site changed all three, and the static pipeline accepts that.

- **1a (recommended)** Carry the slash policy, the title form and noindex. Sites the static pipeline accepts convert unchanged.
- **1b** convert-fit refuses non-default sites. Less code, but those sites can never convert.

### 2 · Where do the carried values live?

Research: inspected · `convert-shared.ts:93-100` reads only `site` from `.build-origin.json` (B); `.build-published.json` is overwritten by every build and crawl (`crawl-compare.ts:376`) so it cannot be the source (B).

- **2a (recommended)** One file written once by write-profile, `src/emdash/static-build.json`, holding `trailing_slash` (from `dist-static/.build-origin.json`) and the title flag (question 3). Config, worker, routes and crawl-compare read it. Registered as a converter-written file (`export.ts` computeWrittenPaths). A missing file fails the build loudly.
- **2b** Read from the Astro config at runtime. Breaks for always-slash sites, where Astro must run in `'ignore'` (question 6).

### 3 · Title form?

Research: dependency source · emdash `seo/index.ts:128` appends ` | siteTitle` whenever `siteTitle` is passed (B,C); seeded `seo.titleSeparator` (build-seed.ts:591) is never read (B).

- **3a (recommended)** A flag: do the static `<title>`s equal `meta.title + " | " + site title`, or `meta.title` alone. The kit passes `siteTitle` only when the flag says so. A static site with mixed forms is a convert-fit finding. New admin pages keep the site's form.
- **3b** Store the full static `<title>` and never append. No flag, but filled sites whose stored titles lack the suffix would lose it at the next kit upgrade, a live-state migration (signpost 4a).

### 4 · How does a noindex page render, and how does the compare judge robots?

EmDash renders `noindex, nofollow` and keeps a canonical (seo/index.ts:152). The static kit renders `noindex` with no canonical. `noindex, follow` and `noindex` mean the same to search engines because `follow` is the default.

- **4a (recommended)** Build seeds `seo.noIndex` from the static robots value. One kit SEO helper renders a noindex page as robots `noindex` with no canonical, the static kit form. The compare reads robots as a set of tokens without the defaults `index` and `follow`. The kit e2e expectation of `noindex, nofollow` plus canonical (`e2e.spec.ts:532-533`) is an outdated expectation and is replaced, with its reason.
- **4b** Carry the static robots string and canonical rule per site. Keeps a site's exact string, but adds two stored values for a difference with no meaning, and cannot represent mixed per-page strings anyway (EmDash stores one boolean).

Pitfalls avoided: a static site whose noindex pages say `nofollow` still shows a real mismatch, because only the two default tokens are dropped.

### 5 · Where is route SEO built?

- **5a (recommended)** One kit helper, used by the home, entry, rest, offer and offer-variant routes, wraps `getSeoMeta` with the title flag and the noindex form. It replaces five copies of the same call, so lines go down.
- **5b** Edit the five routes in place. Five copies of each new rule.

### 6 · Always-slash sites: how do EmDash's slashless API paths keep working?

Astro `'always'` 404s every slashless route, EmDash's injected `/_emdash/api/...` routes included (report #884; probe P6). Workers static assets answer a slashless page path with a 307 to the slash form.

Research: dependency source · EmDash's redirect middleware runs inside its fetch handler and already tries the other slash form (`emdash/src/astro/middleware/redirect.ts:79,96,113`) (B,C) · a redirect before that handler makes stored redirects two hops · decided placement. Inspected · workerd rejects relative `Response.redirect` (`worker-redirects.ts:29`).

- **6a (recommended)** For an always-slash record the config sets Astro `'ignore'` and the worker, after EmDash's own handler, turns a GET/HEAD 200 HTML answer on a slashless page path into a 307 to the slash form (relative Location with the query kept, no page cache headers), never under `/_emdash`, `/_image`, `/_astro` or a path with a file extension. Never-slash sites keep today's behavior byte for byte. Cost: one page render per slashless hit.
- **6b** Redirect before EmDash's handler. Cheaper per hit, but stored EmDash redirects on slashless sources become two hops and unknown slashless paths become 307 then 404.

Pitfalls avoided: menus need no slash option, because build-seed writes every menu item as a custom URL copied from the static navigation and EmDash returns custom URLs unchanged (P10, `menus/index.ts:294-295`); under `'ignore'` each slash form canonicalizes to itself (P6), so the 307 is what keeps one canonical per page. The JSON-LD route map is keyed slashless (`write-profile.ts:266`) while the layout looks up the pathname (`pattern-emdash-layout.astro:53`); the leaf normalizes the lookup so always-slash pages keep JSON-LD (C). crawl-compare's own record (`crawl-compare.ts:366-368`) writes the carried policy, not `never`, so slash-aware gates judge the right form.

### 7 · What does the EmDash sitemap gate expect?

`verify-sitemap.js:525-572` expects every page-entry-map entry per collection, noindex included. Its static branch already expects only indexable crawled pages (`expectedPages`, :225-247).

- **7a (recommended)** The EmDash branch reuses `expectedPages` over dist-emdash and deletes the per-collection count block. The page-map gate already checks every map entry was crawled (verification-gates.json `page-map`). `page-entry-map.json` stays, other scripts read it (C). The `SITEMAP_COLLECTION_COUNT_MISMATCH` cases in `test/gates/sitemap-emdash.test.ts` are retired with that reason; the collection-sitemap-404 and social-image checks stay.
- **7b** Keep the counts and subtract noindex and non-200 entries. A second definition of "indexable".

### 8 · Smaller fixes on the same head (one answer each, recorded)

- #900: `staticDistDir` tries `dist-static` first and build-seed calls it instead of its own loop (build-seed.ts:160) (B,C).
- #894: the four routes return `Astro.rewrite("/404")`; P5 observed 404 text/html with the site 404 page, robots `noindex`, no-store.
- #905: the kit `/_image` URL carries `q=80` (proven by the URL the adapter renders: the local IMAGES binding returns the same bytes for any q, P7), the static kit's effective quality (the static `<Image>` passes none, so sharp's webp default 80 applies: sharp 0.35.4 `dist/constructor.cjs:358`). `max-age=3600` stays: EmDash's replace keeps the same storage key (`routes/api/media/[id]/replace.ts:87-92`), so a week-long cache would serve replaced images stale (C).

Reply `1a 2a 3a 4a 5a 6a 7a`.

Challenge check
C holds 4b: it keeps a site's exact robots string and the e2e expectation. B and A hold that the token set judges meaning and the e2e line encodes EmDash's default, not the static form. Nobody holds 6b after B withdrew it.

## Findings

Maps and rebuttals as in seed-fits-emdash.md. Tags: 1 (A,B,C); 2 (B; C same idea as seo-profile.json); 3 (B,C); 4a (B, A), 4b (C); 5 (B,C); 6a (C, B after withdrawal); 7a (B, A), 7b (C, accepts 7a if the count assertions are retired explicitly); 8 (A,B,C). Probes: see `## Charting proofs`.

## Charting proofs

Local only, no paid call. Record: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/fba5657d-014e-40f0-b686-21f978ccab50/scratchpad/ab441a7c86b6ed40a/RESULTS.md, 2026-11-28, versions as in production-compare.md.

- P5: `return Astro.rewrite("/404")` in `locations/[slug].astro`: `/locations/nope` 404 text/html, site 404 page, robots `noindex`, no-store.
- P6: under `'always'`, slashless `/_emdash/api/setup/status` and `/_emdash/admin/login` 404 and `/about` 301 to `/about/`; under `'ignore'`, API, admin and pages answer with and without the slash, and the canonical follows the pathname.
- P7: `/_image?...&w=640&f=webp` 200 image/webp, identical bytes for no q, q=80, q=75, q=10 in local workerd; `f` is required (400 without). The quality effect itself is not observable locally.
- P10: `getMenuWithCacheHint(..., { trailingSlash: "always" })` leaves custom-URL hrefs unchanged.


A's picks under full autopilot, not operator words: 1a 2a 3a 4a 5a 6a 7a, plus the recorded answers in 8.

- 1a: the static pipeline accepts these sites; refusing keeps every reported defect (signpost 3a).
- 2a: one home per fact (signpost 1).
- 3a: avoids migrating filled sites' stored titles (signpost 4a). Rejected 3b.
- 4a: judges function over form; no stored per-site strings (operator words "reducing the lines of code"). Rejected 4b. Standing dissent: C.
- 5a: one helper replaces five copies.
- 6a: matches the static site's one-hop behavior. Rejected 6b.
- 7a: deletes a second definition of indexable; the page-map gate already owns completeness. Rejected 7b.

Correction 2026-11-28, final-shape check (slots/check-B.md, check-C.md), A's under autopilot: routes pass the carried policy to `getMenuWithCacheHint` after all, because editor-added page items use it while seeded custom URLs ignore it (C; B named the same gap); crawl-compare lays out an always-slash crawl as `<route>/index.html` with format `directory`, since `file-route` `fileUrl` never adds a slash to `<route>.html` (C, `_shared/libraries/file-route/index.js:48-68`); 7a takes the indexable route set and compares pathnames, because EmDash sitemap locs carry the build's site, not the crawl origin (B); noindex is read from the route's static HTML (B, `offer-content.ts:204-207`); the SEO helper lives in `adapters.ts` (B); the 404 proof includes the production crawl, so this leaf follows production-compare (B).
