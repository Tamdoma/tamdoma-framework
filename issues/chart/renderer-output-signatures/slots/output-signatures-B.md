# Slot B: independent fork notes

Inspected 2026-10-29. Paths below are relative to `.claude/skills/` unless stated otherwise. These are recommendations, not settled contracts.

## Q1: renderer-owned output

### 1. Pick, reason and cost

**D1: Pick 1a, with an explicit missing-chrome rule.** Remove the four renderer-inserted CSS banners, consume `not_found.{heading,body,return_link}` for the 404, and use the sitemap page slug for photo basenames, including WebP derivatives. Preserve content hashes, semantic carriers, accessibility hooks, head order, robots/sitemap syntax and font notices. Preserve package CSS verbatim, including its comments. This removes unnecessary output and reuses existing data without another processing stage.

For the intake's promise covering every site on the next version, require `04-content/chrome.json` at the package input boundary and halt clearly when it is missing, before deleting dist. Do not emit blank or invented 404 copy. This deliberately changes the previously supported chromeless-package contract for the new version. Cost: affected sites must supply the existing content artifact before upgrading. Historical pinned bundles remain supported. If retaining chromeless builds is a lock, the alternative is the existing English 404, and the outcome must explicitly permit that conventional default. A claim that every new-version build uses per-site 404 copy cannot coexist with an optional absent input and no substitute source.

Use one 404 source construction for dist and `checkPackagePagesRender`. The current `07-build/preview` loop does not emit a 404 at all, and prepare mode only emits sitemap sources. Do not describe these as already equivalent preview paths. Adding a preview 404 needs an explicit scope choice.

**D2: Include the existing build-record chrome input in this change.** Package sites currently replace its hash with the empty hash. Once not-found copy affects output, a chrome-only edit must invalidate the build through that existing slot. Adding another freshness mechanism is unnecessary.

### 2. Rejected options

- **O1: 1b, seeded output variation.** Renaming carriers/tokens requires coordinated CSS and audit changes. Random tag order or hash formats adds moving parts without demonstrated functional benefit. A seeded implementation remains a shared implementation.
- **O2: 1c, post-render rewriting.** Adds a second output owner and can desynchronize asset references, build hashes and checks. The source emitters already own every proposed correction.
- **O3: Delete notices, automatically subset declared fonts, or fabricate sitemap dates.** Notices have a distribution purpose. Face selection belongs to the package manifest. A useful `lastmod` requires accurate modification data. None is a signature-removal fix.

### 3. Evidence, tier, source and date

- **E1, operator-placed material, 2026-10-29:** `issues/chart/renderer-output-signatures/INTAKE.md`, Scope and #503. The report proves shared output, not a measured ranking penalty from ordinary shared web syntax.
- **E2, primary code, 2026-10-29:** `dev-render-satellite/templates/styles.ts:102–135` inserts all four banners. `scripts/site-package-render.ts:675` and `:827` duplicate the English 404 source in build and save-check rendering. `scripts/site-dist.ts:270–287` makes chrome optional. Its `runPipeline` reaches `renderSitePackage` without a chrome prerequisite.
- **E3, primary code plus executed check, 2026-10-29:** `dev-render-satellite/test/menu-photo-release.test.ts:274` explicitly builds a package after deleting chrome.json through frozen **1.13.1**. The focused test passed, 1 pass / 0 fail. This proves that historical contract, while current loader inspection establishes the same optional-input mechanism today.
- **E4, primary code, 2026-10-29:** `dev-render-satellite/scripts/site-dist.ts:834–892` derives source and derivative basenames independently from the source filename. Change both. `PlacedPhoto.page` is a URL path, not a sitemap slug (`templates/context.ts:12`), so reuse the existing sitemap mapping rather than assume these values are interchangeable.
- **E5, practitioner documentation, checked 2026-10-29:** [Google image SEO](https://developers.google.com/search/docs/appearance/google-images#descriptive-filenames) recommends short descriptive image filenames and calls their subject signal slight. A page-derived basename is a modest naming improvement, not proof of anonymity or a ranking gain.
- **E6, practitioner documentation, checked 2026-10-29:** [Google sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap#additional-notes-about-xml-sitemaps) requires accurate significant-update dates when supplying `lastmod`. [SIL OFL condition 2](https://openfontlicense.org/open-font-license-official-text/) requires copyright and license information with redistributed font copies. Keep the existing notice delivery.

### 4. Pitfalls and what removes each

- **R1: Unsupported claim that package chrome is variety-checked.** `test-audit-satellite-network/scripts/chrome-repeat.ts:93–101` expressly skips package sites. Reusing chrome fixes ownership, but that checker does not prove package 404 variety. Correct the stated coverage and prove actual rendered 404 copy. Do not add a universal sameness census.
- **R2: Rebuilt output silently stays fresh after a chrome edit.** `_shared/libraries/build-record.ts:98–100` suppresses package chrome hashing. Restore tracking in the existing hash slot and exercise a package not-found-only edit. Existing chrome freshness tests use the non-package path.
- **R3: Save checks approve different content from the build.** Reuse the same not-found source in both consumers and retain noindex, no canonical, an empty schema graph and a real homepage return link. Escape authored text, including quotes, ampersands and Markdown-sensitive characters.
- **R4: Historical behavior changes accidentally.** Freeze a new renderer and record its expectations. Do not edit old bundles or old-version expectations. New tests must distinguish old chromeless support from the proposed next-version requirement.

### 5. Questions missing from the fork

- **Q3:** Does the all-next-version promise authorize requiring chrome.json, or must previously valid chromeless package builds keep working with their conventional default? My pick is the explicit new-version prerequisite, not an implicit fallback.
- **Q4:** Should preview gain a 404, or is the deliverable dist plus the existing in-memory save check? My pick is the latter unless preview output is explicitly required.
- **Q5:** Should the breadcrumb homepage label reuse the existing homepage display title? My pick is yes. `packageBreadcrumbs` hardcodes visible **"Home"** at `site-package-render.ts:197`, despite already receiving `titleByPath`. This is another renderer-owned public string the candidate misses. Its fixed **"Breadcrumb"** accessible label at `:212` and the absent-chrome **"Menu"** at `:577` are additional conventional labels. Keep semantic accessibility wording unless localization is separately requested. The already-listed "Skip to content" remains functional. Shared `site.*.css`, `logo.*.svg`, `/favicon.png` and the menu script are also implementation signatures, not grounds for another anonymization system.

## Q2: share metadata

### 1. Pick, reason and cost

**D3: Pick 2a.** Use the first photo on that page whose placement is `hero-image` or `hero-background`, in existing placement order, and emit its copied source asset as an absolute `og:image` URL. Include `og:type=website` and `og:site_name` from the same business name already used in the head. Omit `og:image` when no such photo exists, including photo-free previews. Do not select another page's hero, an inline photo, or a section background merely because it appears first globally.

Cost: a small head-emitter change plus image-present/image-absent coverage. Image-less pages lose a declared share image. This is intentionally partial Open Graph metadata on those pages, not full protocol compliance.

### 2. Rejected options

- **O4: 2b.** Retains the 96px favicon as a generic substitute unrelated to page content and leaves the missing object type unresolved.
- **O5: 2c.** Preserves the known inappropriate image choice even when an existing relevant hero is available.
- **O6: Generate another image or add a new fallback-image setting.** Requires new assets or inputs for a problem already answerable from placed photos. No such machinery is needed for this scope.

### 3. Evidence, tier, source and date

- **E7, primary code, 2026-10-29:** `dev-render-satellite/scripts/site-package-render.ts:269` emits the favicon URL on every page. `renderPackagePage` already filters placed photos to `source.urlPath`; `heroFigures` recognizes the two hero placements. Reuse that selection contract. `SiteInputs.siteUrl` and copied asset hrefs already provide the absolute URL inputs.
- **E8, practitioner documentation, checked 2026-10-29:** [Google image SEO](https://developers.google.com/search/docs/appearance/google-images#choose-representative-images) recommends representative images and avoiding generic site logos in `og:image`. [Open Graph basic metadata](https://ogp.me/#metadata) lists `og:type` and `og:image` among its four required properties, while [optional metadata](https://ogp.me/#optional) defines `og:site_name`. Therefore omitting image on hero-less pages is a deliberate limit, not a standards requirement. The recommendation to prefer omission over the favicon is my judgment from those sources.
- **E9, source-access limit, 2026-10-29:** Meta's sharing-image documentation returned HTTP 429, and a domain-restricted search found no usable result. No Meta-specific image-size claim is relied on here.

### 4. Pitfalls and what removes each

- **R5: A different page's hero leaks into metadata.** Select within the current page's placed photos, then match the two existing hero placement kinds. Resolve against the public site origin and keep hash-bearing asset references intact.
- **R6: The fixture has no hero, so a passing test proves nothing about image choice.** Exercise a real placed hero, a competing inline image, another page's hero and a page with no hero. Check absolute URL, actual emitted asset existence and absence of favicon substitution.

### 5. Questions missing from the fork

- **Q6:** Is omission on a hero-less page acceptable despite the Open Graph requirement for an image? My pick is yes for this scope, with that limitation explicit. Requiring complete share cards would need a separately chosen representative-image source.

## Existing consumers and verification

- **F1: Direct photo-name readers.** `dev-render-satellite/test/site-dist-photos.test.ts:248–249` expects `hero.*` and `drain.*`; `:385–405` expects source basenames and `<base>-<width>w` candidates; `:426` expects `small.*`. The section-background assertion at `:271` also names `wall.*`. These must follow the new naming contract while still proving source/derivative existence, correct widths and matching HTML URLs.
- **F2: Exact output coverage.** `dev-render-satellite/test/record-expectations.ts:186,369,682` records whole-dist tree hashes. Banners, head tags, 404 text and filenames all affect those hashes. Freeze the new version's expectations. `package-freeze.test.ts` exercises pinned rendering; it does not authorize rewriting historical expected output. The inspected renderer tests contain no direct assertions on the four banner texts or `og:image`/type/site-name, so freezing alone would not establish the intended semantics.
- **F3: Chrome and save-check coverage.** `_shared/libraries/chrome-copy.ts:parseChromeJson` checks nonblank not-found fields only when the file is loaded. `chrome-repeat.test.ts:197` explicitly asserts the package exemption. `checkPackagePagesRender` runs the existing semantic-carrier, client-link and reachability checks over its emitted 404. Those checks must continue to see the same source as dist. `_shared/libraries/build-record.test.ts:144,154` has chrome-only freshness checks, but needs the package case for D2.
- **F4: Executed evidence.** `bun test --isolate ./.claude/skills/dev-render-satellite/test/menu-photo-release.test.ts -t 'recordless package site with no chrome.json'`: **1 pass, 0 fail**. `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/chrome-repeat.test.ts -t 'skips a package site'`: **1 pass, 0 fail**. A disposable Bun probe called `currentBuildInputHashes` before/after changing only chrome.json on a root recognized as a package: both `chromeHashUnchanged` and `allInputHashesUnchanged` were **true**. Its synthetic manifest establishes the hash mechanism only, not a valid full build. The probe root was deleted. No renderer implementation was changed or claimed tested.
