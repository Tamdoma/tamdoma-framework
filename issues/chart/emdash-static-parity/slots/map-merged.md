# Merged map: emdash-static-parity (A, B, C), 2026-11-28, main 3349fa3e73

Returns: slots/map-A.md, slots/map-B.md, slots/map-C.md. All 14 reports hold on main (A,B,C).

## Causes

- K1 Kit fixes values the approved static build already records (A,B,C). `.build-origin.json` holds `trailing_slash` and `format` (pattern-build-origin.cjs:66-89) and convert reads only `site` (convert-shared.ts:93-100) (B). The static kit itself defaults to `'never'`, ` | siteTitle` and robots `noindex` with no canonical; the reporting site deviated on all three (B). Reports: #883 #884 #900.
- K2 Compare reads `astro dev`; dev-only normalize rules (normalize.ts:85-106) hide production defects (B,C). No check reads CSS (A,B,C). Reports: #888 #887 #910-detection #893-detection.
- K3 Bucket identity derived from the family three times: slug route-families.ts:786, label build-seed.ts:355, SEO key offer-content.ts:262 (B; A,C same lines). Reports: #885 #886 #890.
- K4 Kit EmDash astro config drifted from the static template (A,B,C): no Tailwind plugin (#910), no CSS chunk rule (#893). Why emdash-convert-fit missed #910: convert-fit allows the static template's Vite plugins (convert-fit.ts:47,697-708) but nothing checks the EmDash pattern keeps them; kit e2e site has no Tailwind; compare reads HTML only (B,C).
- Alone: #894 (A,B,C), #897 (A,B,C), #898 (A,B,C), #905 (A,B,C).

## Extra facts

- E1 #898: tests patch the bug around: `patchSeedSupports` client-acceptance.test.ts:189, `seedPatch` content-update.test.ts:182-196 (C). They also prove applySeed accepts drafts and revisions today (A, read).
- E2 #905: replace overwrites the same storageKey (emdash routes/api/media/[id]/replace.ts:87-92), so a longer max-age serves stale images (C). Endpoint default q=85, reads `q` (image-endpoint.ts:32,182) (B,C). The static kit `<Image>` passes no quality (pattern-optimized-image-template.astro:217-222) so sharp's webp default 80 applies (sharp 0.35.4 dist/constructor.cjs:358) (A). The report's 75 is the consumer's own value (A,B).
- E3 #885: emdash 1.0.1 refuses slug > 63 at applySeed (registry.ts:2341) but `validateSeed` skips collection slug length (seed/validate.ts:180-196), so `emdash seed --validate` passes and fill-local fails later (C).
- E4 #883: core renders `noindex, nofollow` and keeps a canonical for noIndex (seo/index.ts:152); static kit renders `noindex` and no canonical; compare checks both exactly (B,C). `seo.titleSeparator` seeded at build-seed.ts:591 is dead data (B).
- E5 #884: `getMenu` falls back to Astro's trailingSlash; under `'ignore'` routes must pass the policy explicitly (C). JSON-LD map keyed slashless (write-profile.ts:266) vs lookup by pathname (pattern-emdash-layout.astro:53): always-slash pages drop JSON-LD (C). workerd rejects relative `Response.redirect` (worker-redirects.ts:29) (B,C).
- E6 #900: build-seed.ts:160 already loops dist-static first; verify-sitemap.js:601 too (B,C).
- E7 #897: label catalogs K/labels/{en,hr}.json already hold `kind` (B).
- E8 #894: kit e2e checks status only (e2e.spec.ts:573-578) (B). crawl-compare.ts:347-352 has a plain-text 404 fallback that becomes dead (C).
- E9 child-listing: hrefs dropped by a locked text-only carve-out (generate-emdash-block-map.ts:27-32,117-121) (A,B,C); nested groups[].items[] also lost (C). No static site on main ships the #936 section yet.
- E10 overlap with emdash-launch-fleet: `launch-doc-rules` edits convert-fit.ts and write-profile.ts; `first-boot-acceptance` edits content-update.ts, run-acceptance.ts, verify-first-boot.ts (B,C). File overlap is not a dependency.

## Forks (questions, options with slot tags)

### F1 static-facts (#883 #884 #900)
1. Carry a non-default static build, or refuse it? carry slash/title/noindex (A,B,C); refuse in convert-fit (none).
2. Where carried values live: one converted-time file `src/emdash/static-build.json` from `.build-origin.json` + static HTML (B; C names it seo-profile.json with more fields); Astro config + `astro:config/client` (rejected B: ignore mode hides the real policy).
3. Title form: per-site flag, pass siteTitle only when static titles carry the suffix (B,C); store full static `<title>` and never append (A considered; B: breaks filled sites on kit upgrade, a live-state migration).
4. Noindex form: one kit SEO helper returns robots `noindex` + canonical null (static kit form); compare robots as tokens minus the defaults `index`/`follow` (B); carry the static robots string and canonical rule per site in the profile (C).
5. Where route SEO is built: one kit helper replacing five copies of the getSeoMeta call (B,C); edit five routes (none).
6. Sitemap gate on EmDash: reuse `expectedPages` over dist-emdash and delete the bucket count block and its inputs (B); subtract noindex and non-200 from the bucket counts (C); page-map gate already owns "every entry crawled" (B).
7. Always-slash worker redirect placement: after the redirect table, before emdashFetch, skipping `/_emdash`, `/_image`, `/_astro`, file paths (B); after emdashFetch, converting a slashless 200 to 307 (C, keeps EmDash redirects single-hop).
8. #900: swap staticDistDir order and make build-seed call it (B,C).

### F2 seed-names (#885 #886 #890 #897 #898)
1. Bucket slug: full join when <= 63, else a convert-fit finding, no shortening (B O1); last parent segment when too long, a clash is a finding (B fallback, A); shorten + hash (C).
2. Bucket label: family label + ": " + parent path, unique by construction, no duplicate check (B); last segment, escalate on clash, plus COLLECTION_LABEL_DUPLICATE (C).
3. Slug-length guard home: the 63 constant in kit schema-slug.ts and checked where names are made (C); also in verify-emdash-seed.ts to cover emdash's validate gap (C).
4. #886: storage collection passed to buildPageEntry (A,B,C).
5. #897: two keys in the label catalogs read by labelFor (B); language ternary in build-seed (C).
6. #898: change supports and delete the two test workarounds, in the seed leaf (C); own leaf last after a publish-after-import observation (B).

### F3 kit-build (#910 #893 #894 #905)
1. Tailwind: always in the pattern + plugin-parity test against the static template (B); emit only when the project depends on @tailwindcss/vite (C).
2. #893: chart it with the observed Vite 8 option (A,B,C), take it out if no simple option works (B).
3. #905: q only, keep max-age=3600 (B,C; E2). Quality value: 80, the static kit's effective value (A, E2); 75 from the report (B,C).
4. #894: `Astro.rewrite("/404")` in four routes, e2e asserts the HTML 404 (A,B,C); status needs probe.

### F4 production-compare (#888 #887 + CSS notice for #910)
1. Compare mode: replace astro dev with astro build + wrangler dev --local over filled state, delete dev-only normalize rules (A,B,C).
2. CSS check: per route, classes used in HTML and defined by static CSS must be defined in EmDash CSS, plus stylesheet count (B,C); count only (rejected B: misses #910).
3. Script capture: skip Astro-emitted scripts (`type="module"`, island runtime), rule written from an observed static build (B,C).
4. Rolldown banner: strip only the exact observed banner in compare (A,B,C).
5. page-map gate: `--runtime emdash` accepts /404 and redirected routes (C); only redirected routes are new if default-404 already covers 404 (B).

### Off route candidate
- child-listing hrefs: no leaf here; belongs to local-landing-services' services-directory leaf (B, A); fix here incl. groups (C).

## Split proposals
- A: 5 leaves (seed, static-facts, kit-config, compare-production, 404).
- B: 9 leaves with L2/L3 after L1 and routes leaves in sequence.
- C: 5 leaves in 3 waves.
