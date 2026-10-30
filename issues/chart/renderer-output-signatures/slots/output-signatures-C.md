# Blind fork notes, slot C: output-signatures

Evidence key: `[code]` inspected in this repo at HEAD `bdea35f0c6`, 2026-10-29. `[pract]` outside practitioner source fetched 2026-10-29, named inline. `[map]` my opening map or rebuttal (design-prep-reruns slots map-C, map-rebuttal-C), 2026-10-29.

## Q1 · Which renderer-owned output does the next renderer version change, and how?

### Pick

1a, with one addition the fork does not state: `chrome.json` becomes a required input in the next version (see Checked R1). Drop the four banner comments in `templates/styles.ts` `packageStylesheetLines`. Build the 404 from `chrome.json` `not_found` using the exact mapping the pooled renderer already had: title = heading, meta description = body, body = body + `[return_link](/)`. Name photo assets from the page slug. Leave head order, robots.txt, loc-only sitemap, skip link, breadcrumbs, `text-role-*` carriers, token variable names, 16-hex hashes, the font licence and declared font faces unchanged.

Reason: the three changed items are the only ones that are renderer-only copy or names with no function. Banner comments do nothing in a browser and one ships the word "satellite". The 404 copy already exists per site, is parsed, and is variety-checked at write time. `photo` is a filename that says nothing on every page of every site, where the slug is free and descriptive. Everything left alone either is a contract other code keys on (carrier classes, token names are what package CSS and the contrast check reference), a web convention millions of unrelated sites share (robots shape, skip link, hashed assets), or a legal notice (font licence). Removal and reuse need no seed, no threshold and no new check.

Cost: one new frozen renderer version and its re-recorded expectations. Photo URLs and the stylesheet URL change once on upgrade, which hashed names already do on any content change. Chromeless package sites cannot take the new version until a `chrome.json` is written for them. Pinned sites keep their current output, so the outcome only holds per upgraded site.

### Rejected

- 1b (per-site seed varying head order, carrier and token names, asset format): the package stylesheet is authored against token variable and carrier class names, and checks key on them, so renaming per site means rewriting or constraining package CSS plus coordinated check changes across skills. Seeded names also stay a recognizable generated format, and seeded head order risks the charset and preload order for no user or crawler gain. Highest coordination cost for the items that are closest to web background.
- 1c (post-render rewrite of dist): a second writer of dist splits what was audited and captured from what ships. Every class-keyed check then needs to run after the rewrite or on both forms. It also revives a legacy contract `build-record.ts` keeps only as a legacy phase name. Slowest and most moving parts of the three.

### Evidence

- `[code]` `templates/styles.ts:111-133`: the four banners, fixed order, including "satellite design tokens". A repo search for the banner texts outside `styles.ts` and frozen bundles found no consumer that parses them, so removal breaks no reader.
- `[code]` Frozen pooled bundle `renderers/1.11.0/render.js` `render404`: title = `notFound.heading`, meta = `notFound.body`, body = body + `[returnLink](/)`, fed from `loaded.chrome.not_found`. The mapping is proven prior behavior the package path dropped, not a new design.
- `[code]` `_shared/libraries/chrome-copy.ts` header and `parseChromeJson`: `not_found.{heading,body,return_link}` are required non-blank fields when the file exists. `write-satellite-content` `verify-network.ts` `checkChrome` halts on a missing file and flags repeated chrome strings cross-site, so content-lane sites already carry checked copy.
- `[code]` Correction to the fork text: the audit's `chrome-repeat.ts` `checkChromeRepeat` skips package sites (`hasSitePackage` returns no sites). The variety check that covers package sites' chrome is the write-time gate in `verify-network.ts`, not the audit.
- `[pract]` Google Search Central, image SEO best practices (developers.google.com/search/docs/appearance/google-images): filenames give "very light clues" about image subject; short descriptive names are better than generic ones. Slug names are a small real gain, not just de-fingerprinting.
- `[pract]` Google Search Central, build a sitemap (developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap): Google uses `lastmod` only if consistently and verifiably accurate. The renderer has no honest per-page modified date, so loc-only is the correct output and adding a build-date `lastmod` would be form over function.
- `[pract]` SIL Open Font License 1.1 official text (openfontlicense.org): redistributed font software copies must each contain the copyright notice and the licence, as standalone text files or viewable metadata. `fetch-font.ts` only admits OFL-1.1 and Apache-2.0 families `[code]`, so the public licence file stays.
- `[map]` Map C §503 and C5 F1: checks key on carrier classes (`contrast-core.ts` uses text-role), comment stripping and 404-from-chrome are uncoordinated, class renaming is not. Rebuttal R6: no global sameness census; nothing in 1a needs one because each changed item is removed or sourced per site by construction.

### Pitfalls, and what removes each

- P1: A package site can reach `renderSitePackage` with no `chrome.json`, where 1a has no 404 copy (Checked R1). Removed by making the file required at the shared input boundary (`loadSiteInputs`, whose only source-tree consumers are the package render and its save check), halting with a named missing-input error like persona and sitemap already do. Keeping the hardcoded English as a fallback instead would keep the exact defect on that subset and keep two sources of 404 copy.
- P2: The hardcoded 404 exists twice today, in `renderSitePackage` and in `checkPackagePagesRender`. The fork says "dist and preview paths"; in current source the second copy is the save-check render, and the preview loops emit no 404 at all `[code]`. Changing only one copy makes the save check render a different 404 from the one that ships. Removed by one shared 404-source builder used by both.
- P3: The slug is not on the photo when names are made. `loadPhotos` holds it (`entry.page`, sitemap `page.slug`) but maps photos to `page: urlPath`, and `copyPhotosToAssets` derives the basename from the file path twice, once for the source and once per WebP derivative `[code]`. Changing one derivation leaves `slug.*` sources beside `photo-<w>w.*` derivatives, and deriving from urlPath gives an empty name for home. Removed by carrying the slug through `loadPhotos` and using one local basename in `copyPhotosToAssets`. Several photos on one page then differ only by hash, which is fine.
- P4: Sites that never upgrade keep every signature `[map]`. Removed by stating the outcome per renderer version, as carried. Nothing in this fork should promise network-wide change.
- P5: A `]` or markdown syntax inside a `not_found` string would be interpreted when the body is built as markdown. The pooled renderer took the same route and chrome strings are short plain copy, so accept; do not add escaping machinery for it.

### Questions the fork does not ask

- U1: Is rendering without `chrome.json` a contract the next version keeps? The fork assumes the file; the renderer, its SKILL.md and two tests promise the fallback today (Checked R1). My pick answers no, but the fork never asks.
- U2: When a package declares two font families, does dist carry both licences? Today no (Checked R4). Fixing that is a name change in the same copy step this fork touches for photos, but no candidate mentions it.
- U3: Intake item 4 also reports full unused font files shipped (14 + 8 files on site-1). Is trimming declared-but-unused faces part of this version, or off route? I would keep it off route: it needs usage analysis of package CSS and risks missing glyphs, for a weight gain that is not a signature. The fork classes declared faces as standard without asking.

## Q2 · What do the share tags (`og:*`) say on each page?

### Pick

2a, plus `og:image:width` and `og:image:height` from the placed photo (and `og:image:alt` when the photo is non-decorative with alt text), which are already in hand on `PlacedPhoto` at no data cost. `og:image` is the first hero photo (`hero-image` or `hero-background`, the same filter `heroFigures` uses), absolute URL, otherwise no `og:image`. Add `og:type` `website` and `og:site_name` = business name on every page.

Reason: today's `og:image` is the 96×96 favicon PNG on every page, which is below every share platform's usable size and represents no page. A page's hero photo is the image that actually represents it, already placed and already public. Pages without a hero get an honest no-image card (consumers then scrape or show text) instead of a fake one. `og:type` is one of the four required Open Graph properties and `og:site_name` puts the brand on the card, which the current `og:title` (page title only, no brand suffix) does not carry.

Cost: `packageHead` needs the page's first hero photo passed in, since it currently receives no photos. Preview and save-check renders, which run photo-free, then emit no `og:image`, so the branch is only exercised by dist renders and their tests.

### Rejected

- 2b (hero else favicon, no new tags): keeps a 96px favicon as the share image on every hero-less page, which platforms upscale, crop badly or ignore, and keeps the one identical `og:image` URL pattern this fork exists to remove. Spec-purist ("og:image is required") is weaker than function here: a consumer that insists on an image scrapes the page anyway.
- 2c (leave as is): every shared page on every site advertises the same useless favicon image and no type or site name. This is a reader-facing defect, not only a fingerprint.

### Evidence

- `[code]` `site-package-render.ts:300` `packageHead`: `og:image` = `<siteUrl>/favicon.png` unconditionally, no `og:type` or `og:site_name`. `favicon-assign.ts:451,536`: the PNG is generated at 96×96, so the linked size is the real size.
- `[pract]` ogp.me: the four required properties are `og:title`, `og:type`, `og:image`, `og:url`; `og:image` should "represent your object"; `og:site_name` is the name displayed for the overall site; `og:image:width/height/alt` are the structured properties, and a page with `og:image` should specify `og:image:alt`.
- `[pract]` Meta sharing best practices (developers.facebook.com/docs/sharing/best-practices): use images at least 600px wide (1080 for best display), and set `og:image:width` and `og:image:height` so the crawler renders immediately without asynchronously downloading the image. A 96px favicon meets none of this.
- `[code]` `heroFigures` and `renderPackagePage`: photos for the page are `ctx.photos` filtered by urlPath, hero filter is `hero-image | hero-background`, order is photos.json order. `PlacedPhoto` carries `href`, `width`, `height`, `alt`, `decorative` into the render, so the head needs no new data source, only plumbing.
- `[map]` Map C C5 F3: using real page photos for `og:image` is a reader-facing improvement, not just de-fingerprinting.

### Pitfalls, and what removes each

- P1: Preview paths and `checkPackagePagesRender` run with `photos: []` `[code]`, so head output differs between preview and dist once `og:image` depends on photos. Removed by asserting share tags only on dist renders (site-dist-photos already renders dist with real photos) and not treating preview HTML as the public contract.
- P2: A hero photo can be narrower than 600px. Removed by doing nothing: emit it anyway with its true width and height. A size gate with a favicon fallback reintroduces 2b.
- P3: The 404 gets `og:type` and `og:site_name` but no image (no photos match `/404`), and it is `noindex`. Harmless; do not special-case it.
- P4: `og:image` URL must be absolute. `photo.href` is `/assets/...` `[code]`; prefix `ctx.siteUrl` exactly as the favicon URL does today.

### Questions the fork does not ask

- U4: Is X/Twitter a share surface for these sites? No `twitter:card` exists today and no candidate adds one. Most consumers fall back to Open Graph. If X cards are never checked, OG-only is right and complete; the fork should say so rather than leave it implied.
- U5: Should a page with only inline or section-background photos (no hero) use its first placed photo? 2a says hero or nothing. I keep hero-only: inline photos can be small or incidental, and "first photo of any kind" makes the card depend on placement internals. But the fork does not ask how many pages that leaves imageless.

## Checked reports (from the brief)

### R1: A package site can reach `renderSitePackage` without `04-content/chrome.json`

Yes, deliberately today. `loadSiteInputs` loads the file only `if (existsSync(chromePath))` and returns `chrome: undefined` otherwise, with the comment "absent file -> callers fall back to the derived nav". `packageNav` then derives depth-0 plus section roots and the menu label defaults to `"Menu"` (two call sites). `dev-render-satellite/SKILL.md:72` documents the fallback. Two tests lock it in: `menu-photo-release.test.ts:274` ("a recordless package site with no chrome.json resolves and renders 'Menu' through 1.13.1") and `package-freeze.test.ts:93` (deletes chrome.json, renders through the frozen bundle) `[all code]`.

What the 404 must do then, in order of my preference: (a) not exist as a case. Make `chrome.json` a required input in the next version and halt naming the missing file. Normal-flow sites are unaffected because the write lane's verify already halts on a missing file before any build, and pinned sites keep their frozen renderer. This also deletes the derived-nav and `"Menu"` fallbacks in the same stroke. (b) If the chromeless route is judged worth keeping, the hardcoded English stays as the fallback and the fork's outcome must be scoped "sites with chrome.json". That subset then keeps the shared 404 and the shared "Menu", which is a stated exception, not an oversight. A middle option (synthesize the 404 from business name alone) invents a third template and is worse than both.

### R2: Other renderer-owned public strings identical on every site

Searched the package emitters (`site-package-render.ts`, `render-page.ts`, `templates/styles.ts`, `site-dist.ts`) for hardcoded reader-facing text `[code]`:

- `"Home"`, the root breadcrumb label (`packageBreadcrumbs`), on every page below depth 0, plus `aria-label="Breadcrumb"`. The fork lists breadcrumbs as standard-shaped markup but does not name the word. It could be sourced from the home page's `display_title` (`titleByPath` is already passed in), but on current networks that value is often the business name or "Home" itself, and home titling belongs to the archetype chart (#504). My classing: conventional navigation wording, same class as the skip link. Leave, but as a found-and-classed item, not an unnoticed one.
- `"Menu"` fallback label, only on chromeless sites. Covered by R1: deleted under my pick, a retained exception under the fallback choice.
- The inline menu `<script>` in `packageMenuHtml` is byte-identical on every page. It is behaviour, not copy. Externalizing it would produce one identically hashed asset on every site plus an extra request. Leave; it also sits in the nav-contract chart's surface.
- `site.<hash>.css`, `logo.<hash>.svg`, `favicon.png` and font file basenames are renderer-fixed names, but generic ones with no natural per-site value. The fork's photo item is the only asset name that is both content-free (`photo`) and replaceable for free (slug).
- Nothing else reader-facing turned up: photo `alt` comes from photos.json (empty only when decorative), logo `alt=""` is decorative by design, nav and item labels come from chrome.json and the sitemap. `"Skip to content"` is real shared copy but the fork already names the skip link as standard. I agree: it is an accessibility convention screen-reader users expect verbatim, and varying it per site would trade usability for cosmetics.

### R3: Tests and checks that read the strings this fork would change

Searched test and check code outside frozen bundles for the banner texts, the hardcoded 404 copy, `og:image` and `photo`-basename asset patterns `[code]`:

- No test asserts the banner comments, the package 404's hardcoded copy, `og:image` content, or photo asset basenames. The emitters are the only occurrences of those strings in the source tree. 1a and 2a break no existing string assertion.
- `run-render-sites.test.ts:281-290` asserts pooled (frozen) 404s differ per site and contain "Not found site-1" from canned chrome. That is the frozen pooled path, untouched, and it is direct evidence the chrome mapping in my Q1 pick is the established one.
- Existence-only: `site-package-render.test.ts` and `run-render-sites.test.ts` assert `404.html`, `robots.txt`, `sitemap.xml` exist; `site-dist-client-link.test.ts:187` reads `404.html` but only for the footer client link. All survive 1a unchanged.
- Version-level: any output change moves `dist_tree_hash`, recorded per version in `test/fixtures/renderer-expectations/<version>.json` at freeze time by `freeze-renderer.ts`. The new version gets a new file; earlier versions' files and frozen byte-identity tests (`renderer-pair-release.test.ts` criterion 4) are unaffected as long as frozen dirs are not edited.
- Checks on consumers: `audit-core.ts` `structuralHash` hashes the tag sequence only, so comment, copy and attribute-content changes do not move it (carried, B; re-verified at `audit-core.ts:1017` `[code]`). Its robots/sitemap check requires only `User-agent`, `<urlset>` and `<url>` presence. `satellite-site-capture.ts` captures `/404` when `404.html` exists, but rendered review excludes `not_found` from judged kinds (`prepare-rendered-review.ts:385`), so the new per-site 404 copy gets no rendered-review judgement; its only variety check remains the write-time chrome gate in R1. That is acceptable under the carried rule (narrow measure only where no check exists): a check exists, at write time.
- Photo naming touches one writer: every consumer (`photoImg` src/srcset, section backgrounds, audit existence reads) goes through `PlacedPhoto.href`/`srcset` set in `copyPhotosToAssets`. There is no second place that reconstructs a photo filename from the source basename, given P3's single-basename fix inside that function.

### R4: Missed defect next to the font licence (supports U2)

`fetch-font.ts` writes each family's licence to `fonts/<family>/LICENSE` and sets `licence_path` accordingly, typically two families per package (heading and body). `copyPackageFonts` copies each licence to `dist/assets/fonts/<basename>`, which is `LICENSE` for every family, so the second family overwrites the first. Two different OFL copyright holders collapse into one public file `[code]`. "The licence stays" is therefore only half true today. The fix shape (family-prefixed licence names) belongs to whoever takes U2; it is a legal-notice completeness bug, not a signature, which is why I list it as an unasked question instead of folding it into the Q1 pick.
