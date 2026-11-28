# Map B: emdash-static-parity

Slot B, 2026-11-28, main at 3349fa3e73. Read-only except this file.
Tiers: [read] = seen on main at the cited line. [dep] = seen in installed dependency source (emdash 1.0.1, astro 7.3.3 under node_modules). [inferred] = reasoned from read code, not run. [unobserved] = needs one real observation at charting.
Paths: K = `.claude/skills/dev-build-astro/kit/emdash`, S = `.claude/skills/dev-build-emdash/scripts`, A = `.claude/skills/dev-build-astro`.

## 0. Three causes cover 11 of 14 reports

- C1. The kit fixes values the approved static build already holds. Slash policy is recorded (`A/kit/pattern-build-origin.cjs:66-67,88-89` writes `format` and `trailing_slash` into `.build-origin.json`) and never read by convert (`S/lib/convert-shared.ts:93-100` reads `site` only). Covers #883 (slash, title), #884, #905.
- C2. The compare reads `astro dev`, and the dev-only tuning hides production defects. `S/crawl-compare.ts:246` starts `startLocalEmDash`, which runs `astro dev` (`K/local-dev.ts:150`). `S/lib/normalize.ts:85-106` strips dev script forms, which is what hides duplicated scripts. No check reads CSS. Covers #888, #887, #910 (detection), #893 (detection).
- C3. Bucket identity is derived three times from the family, not from the bucket. Slug (`S/lib/route-families.ts:786-788`), label (`S/build-seed.ts:355,359`), SEO key (`S/lib/offer-content.ts:262`). Covers #885, #886, #890, and #883's noindex half (it rides the same SEO row).
- Alone: #894, #897, #898, #900, the child-listing agent finding.

A fact the reports do not state: the static kit template itself fixes `trailingSlash: 'never'` (`A/kit/pattern-astro-config-template.mjs:98`), `${title} | ${siteTitle}` (`A/kit/pattern-layout-template.astro:49`) and robots `noindex` with no canonical (`:64,87`). The reporting site deviated from the static kit on all three. So #883 is "convert does not carry a static build that differs from the kit default", not "the kit default is wrong". This decides fork Q1.

## 1. Per report

### #883 slash policy [true, read]
- `K/pattern-emdash-astro-config.mjs:91` fixed `'never'`. Twelve menu calls fixed `"never"`: entry `:43-44`, rest `:60-61`, home `:36-37`, offer `:41-42`, offer-variant `:51-52`, 404 `:31-32`. `S/crawl-compare.ts:366-368` writes `format: "file", trailing_slash: "never"` into the `dist-emdash` record.
- Cause: C1.
- Smallest change: write-profile copies `trailing_slash` and `format` from `dist-static/.build-origin.json` into one converted-time file (pick in Q2), the config reads it, the six routes read it, crawl-compare copies it into its record. `getMenu` accepts `"always" | "never" | "ignore"` (`node_modules/emdash/src/menus/index.ts:35` [dep]).
- `.build-published.json` cannot be the source: every later build and crawl-compare overwrite it (`S/crawl-compare.ts:376`).

### #883 title form [true, read]
- All five routes pass `siteTitle` to `getSeoMeta` (entry `:63-64`, rest `:79-80`, home `:53-54`, same in offer and offer-variant). Core appends `" | " + siteTitle` whenever `siteTitle` is set (`node_modules/emdash/src/seo/index.ts:128` [dep]). Seed stores `meta.title` as `seo.title` (`S/lib/offer-content.ts:205`).
- Matches the static kit layout, differs from a site whose layout renders `meta.title` alone.
- The seeded `seo.titleSeparator: " | "` (`S/build-seed.ts:591`) is never passed to `getSeoMeta` by any route. It is dead data today.
- Smallest change: fork Q3.

### #883 robots noindex [true, read]
- `seoFor` maps title and description only (`S/lib/offer-content.ts:204-207`). No `noIndex` anywhere in `S/build-seed.ts`.
- Core renders `"noindex, nofollow"` for `noIndex` (`seo/index.ts:152` [dep]) and still returns a path canonical. Static kit renders `noindex` and no canonical. So seeding `noIndex` alone gives a robots and a canonical mismatch in the compare (`S/lib/compare.ts:397-406` compares both as exact strings).
- Smallest change: `seoFor` sets `noIndex` from the data file's robots value. One kit helper (Q4) turns a noindex result into robots `noindex` and canonical `null`, the same shape `K/pattern-emdash-404.astro:44-52` already builds by hand.
- The sitemap route already drops noindex entries (`K/pattern-emdash-sitemap-route.ts:163` [read]). Nothing to add there.

### #883 sitemap-shape gate [true once noindex is seeded, read]
- `A/scripts/verify-sitemap.js:540-572` expects every page-entry-map entry per collection and fails `SITEMAP_COLLECTION_COUNT_MISMATCH` when a noindex entry is absent.
- The static branch already has the right rule: `expectedPages` (`:225-247`) reads each built page's robots and skips noindex.
- Smallest change: fork Q5. My pick deletes the bucket count block.

### #884 always-slash breaks EmDash API paths [unobserved on main, plausible]
- No slash handling in `K/pattern-emdash-worker.ts:91-105`. `K/worker-redirects.ts:34` strips one trailing slash for table lookup only.
- Cause: Astro `'always'` applies to injected EmDash routes [unobserved, report text only].
- Smallest change: for an always-slash record the config sets Astro `'ignore'` and the worker redirects a slashless page path to the slash form, after the redirect table, skipping `/_emdash`, `/_image` and paths with a file extension. Never-slash sites keep today's behaviour byte for byte.
- workerd rejects relative `Response.redirect` targets (`K/worker-redirects.ts:29` comment [read]). Build the destination with `new URL`, as `matchWorkerRedirect` does.

### #885 collection slug over 63 [true, read + dep]
- `S/lib/route-families.ts:786-788` joins every parent segment, no bound. No length finding in `S/lib/convert-fit.ts` (code list `:99-979`).
- Core refuses `slug.length > 63` (`node_modules/emdash/src/schema/registry.ts:2341` [dep]).
- Smallest change: fork Q6.

### #886 SEO plan keyed by family collection [true, read]
- Key written: `plan.collection.slug + "/" + slug` (`S/lib/offer-content.ts:262`). Key read: `collection.slug + "/" + item.slug` where `collection` is the stored bucket (`S/fill-local.ts:423-424`). Bucket slug differs from the plan slug (`S/build-seed.ts:356,360` override `slug: bucket.collection`). Same-slug entries in two buckets overwrite one map key.
- Smallest change: `buildPageEntry` takes the storage collection slug. One parameter, three call sites (`S/build-seed.ts:405,437,455`), one more in `offer-content.ts:304`.

### #887 capture copies Astro's own scripts [true, read]
- `S/write-profile.ts:185-191` collects every `script,noscript` common to all pages, skipping only JSON-LD.
- The kit layout itself carries a processed script (`K/pattern-emdash-layout.astro:163-177`). In a production build Astro emits it, and the capture emits the static copy again [inferred]. `astro dev` serves it as a `?astro&type=script` URL that `S/lib/normalize.ts:89-90` strips, so the dev compare sees one copy. This is why no test caught it.
- Smallest change: fork Q7. Compare half (rolldown banner): `S/lib/compare.ts:287-300` compares inline bodies as text. Belongs to the production-compare leaf.

### #888 compare crawls astro dev [true, read]
- `S/crawl-compare.ts:242-249`.
- Smallest change: without `--base-url`, run `astro build` and serve the built worker with `wrangler dev --local` over the filled local bindings. Delete the dev-only strip rules in `S/lib/normalize.ts:85-106` once nothing reads dev output.
- Follow-ons: redirect sources are already read from `src/emdash/redirect-sources.json` (`S/crawl-compare.ts:206-212,336`). `A/scripts/verify-page-map.js` has no runtime branch (grep `emdash|runtime|404|redirect` returns nothing [read]), so the kit 404 page and redirected routes need a rule there. Check first whether the default-404 gate already requires `dist-emdash/404.html` (`S/../verification-gates.json`, gate `default-404` [read]): if the crawl already writes 404.html, page-map already tolerates it and only redirected routes are new.

### #890 bucket labels repeat [true, read]
- `S/build-seed.ts:337` uses `plan.collection.label` for every bucket of a family.
- Smallest change: fork Q6 (same derived value as the slug).

### #893 two stylesheets [unobserved on main, plausible]
- No chunk rule in `K/pattern-emdash-astro-config.mjs`. `K/pattern-emdash-404.astro` imports the layout but not Sections, kept static routes do the same [read], so Vite splits shared CSS [inferred].
- Smallest change: the report's `manualChunks` rule in the kit config. Fork Q8 asks whether to chart it at all.

### #894 plain-text 404 [true, read]
- `new Response("Not Found", { status: 404 })` at entry `:59`, rest `:75`, and the same line in offer and offer-variant.
- Kit e2e checks status only (`A/test/emdash-kit/e2e.spec.ts:573-578`). That is why it passed.
- Smallest change: `return Astro.rewrite("/404")` in the four routes. The middleware already marks 404 responses `no-store` (`K/pattern-emdash-middleware.ts:33-36`).

### #897 Croatian kind options [true, read]
- `S/build-seed.ts:323` and `:405`. `:405` has a ternary whose last two branches both return `"standardna"`.
- No other reader of the two words outside tests (grep over `.claude/skills` [read]).
- Smallest change: two keys in the existing label catalogs (`K/labels/en.json`, `K/labels/hr.json`, which already hold `kind` at line 32). build-seed reads them through `labelFor`. The catalog is already picked by `detectLang` (`S/build-seed.ts:244-245`). No new language branch.

### #898 supports ["seo"] only [true, read]
- `S/lib/block-mapping.ts:253`. Core knows `drafts` and `revisions` (`node_modules/emdash/src/schema/registry.ts:135-136` [dep]).
- One-line change, wide effect. Fork Q9.

### #900 staticDistDir order [true, read]
- `S/lib/convert-shared.ts:80` tries `dist` first. Callers: `S/write-profile.ts:403`, `S/lib/convert-fit.ts:234`.
- `S/build-seed.ts:160` already has its own loop in the right order (`dist-static`, then `dist`).
- Smallest change: swap the order in `staticDistDir`, and make `build-seed.ts:160` call it. One home, one loop deleted. First run still works: `dist-static` does not exist yet.

### #905 image quality and cache age [true, read + dep]
- `K/adapters.ts:185` builds `/_image?href=…&w=1920&f=webp`. The endpoint reads `q` (`node_modules/emdash/src/media/image-endpoint.ts:182`) and defaults to 85 (`:32`).
- `K/pattern-emdash-middleware.ts:21` sets `max-age=3600`.
- The static values (quality 75, `max-age=604800`) are not in the framework: grep for `604800` over `.claude/skills` non-test files returns nothing, and no quality constant was found in the static image template or shared libraries [read, negative]. They come from the consumer site or a tool default [unobserved].
- Smallest change: add `&q=75` at `adapters.ts:185`. Cache age: fork Q10.

### #910 no Tailwind plugin [true, read]
- `K/pattern-emdash-astro-config.mjs` has no `vite` key. The static template has `tailwindcss()` (`A/kit/pattern-astro-config-template.mjs:24,89`). `K/pattern-package.emdash.json` adds no Tailwind dependency, the merge keeps the project's own (`S/write-profile.ts:566-575`).
- Why emdash-convert-fit missed it: its config check reads the allowed surface from the static template (`S/lib/convert-fit.ts:47,698`), so a Tailwind project passes the fit. Then `S/write-profile.ts:386-392` replaces the project config with the EmDash pattern, which lacks the plugin. Nothing compares the EmDash pattern to the static template. The design left "the comparison source" open and picked the static template (`issues/closed/emdash-convert-fit/convert-fit-check/design.md:52`). The kit e2e site has no Tailwind (`A/test/emdash-kit/site/astro.config.mjs`, grep [read]). The three convert fixtures do use Tailwind (`S/../test/fixture/astro.config.mjs:23,86`), but the compare reads HTML only.
- Smallest change: add the plugin to the EmDash pattern. Remove the cause of the drift with one unit test: the EmDash pattern's Vite plugins equal the static template's, read by the existing `readKitAstroSurface` parser on both files.

### Agent finding: child-listing hrefs [true, read]
- `A/scripts/generate-emdash-block-map.ts:117-121` puts `child-listing` in `TEXT_ONLY_ROLES` and drops `*href`. The header comment calls this a "locked text-only scope" because list data "arrives from menus, collections or code" (`:27-32`).
- So the drop is a decision, not a slip. Whether it breaks #936 depends on how the new services-directory section gets its links. That section is charted in local-landing-services. Fork Q11.

## 2. Open forks

Q1. Carry a static build that differs from the kit default, or refuse it in convert-fit?
- O1 (pick): carry slash policy, title form and noindex. The static pipeline already records and honours the slash policy (`pattern-build-origin.cjs:89`, `_shared/libraries/file-route` reads it), so the framework treats it as a legal choice.
- O2: convert-fit refuses non-default sites. Fewer lines, but it blocks sites the static pipeline accepts. Could break later: every always-slash site stays static forever.
- O1 could break later: each carried value needs a compare aspect that proves it, or it drifts again. The compare already covers title, canonical and robots.

Q2. Where the carried values live.
- O1 (pick): one file `src/emdash/static-build.json`, written by write-profile, holding the approved record's `trailing_slash` and `format` plus the title flag from Q3. Config, worker, routes and crawl-compare import it. One home, converted-time snapshot.
- O2: a slot in the astro config, routes read `trailingSlash` from `astro:config/client` (exported at `node_modules/astro/dist/manifest/virtual-module.js:43` [dep]). Fails for always-slash sites, because Q-#884 sets Astro to `'ignore'` there, so the config no longer holds the real policy.
- O3: the report's `seo-profile.json` with three values including robots. One value more than needed (see Q4).
- O1 could break later: a site rebuilt statically after conversion gets a stale file. Conversion replaces the static config, so that path does not exist today.

Q3. Title form.
- O1 (pick): a boolean in the Q2 file: does the static `<title>` equal `meta.title + " | " + siteTitle`, or `meta.title` alone. build-seed already holds both inputs. A third form is a convert-fit finding. The kit helper (Q4) passes `siteTitle` only when the flag is set.
- O2: store the full static `<title>` as `seo.title` and never append. Removes the flag and fits any title form. Breaks filled sites on the next kit upgrade: their stored titles have no site name, and upgrade rewrites kit routes. That is a migration of live state, which the signposts exclude.
- O1 could break later: a site with mixed title forms fails the fit and needs a hand decision.

Q4. Where route SEO is built.
- O1 (pick): one kit function in `K/adapters.ts` (or a new small kit file) that takes the entry, settings and `Astro.url`, calls `getSeoMeta`, applies the title flag, and on noindex returns robots `noindex` with canonical `null`. It replaces five copies of the same 6-line call. Net lines go down.
- O2: edit the five routes in place. Five copies of the new rule, and the next rule change must be made five times.
- Robots string: the compare should compare robots as a token set without the defaults `index` and `follow`, so `noindex, follow` equals `noindex`. This replaces a stored per-site robots string. A site with `noindex, nofollow` pages then shows a real mismatch, which is correct.
- O1 could break later: the query checker's rules on fetch placement (`rest-route.astro:10-11` comment) must still pass. The helper makes no fetch, it only shapes values.

Q5. Sitemap gate on EmDash.
- O1 (pick): the EmDash branch expects the crawled pages that are indexable, by reusing `expectedPages` over `dist-emdash` (which carries a `.build-origin.json` by contract, `S/crawl-compare.ts:361-375`). Delete the per-collection count block (`verify-sitemap.js:525-572`) and the page-entry-map and static-routes inputs it needs. Keep the collection-sitemap-404 check.
- O2: keep the bucket counts and subtract noindex and inactive entries. More code, and a second definition of "indexable".
- O1 could break later: it loses the check "an entry in the map was never crawled". The page-map gate already owns that (`verification-gates.json`, gate `page-map`: "every entry has a crawl route").
- Needs: `S/../test/gates/sitemap-emdash.test.ts` rewritten against the new rule.

Q6. Bucket slug and label.
- O1 (pick): label is `family label + ": " + parent path`, unique by construction because a parent is unique within a family. No duplicate-label check. Slug stays the full join when it fits. A slug over 63 is a convert-fit finding `COLLECTION_SLUG_TOO_LONG` that names the bucket. No shortening rule.
- O2: the report's rule: last parent segment, a hash on a clash, plus two new findings. Adds a second naming mode and a clash path.
- O3: always name by last segment. Shorter, but renames buckets of sites already converted, and clashes when two parents end in the same segment.
- O1 could break later: a site with a deep family cannot convert until someone shortens its URL or the framework adds a rule. The report says this already happened on one site. If A wants that site to convert unchanged, take O2's shortening without the hash: last segment, and a clash is the finding.

Q7. Which scripts the layout capture keeps.
- O1 (pick): skip scripts Astro emits itself: `type="module"` scripts (Astro's processed and bundled scripts) and the island runtime. Tag-manager and consent scripts are classic inline scripts.
- O2: skip nothing and dedupe at compare. Leaves the duplicate on the live page.
- Needs one observation: the exact form of the island runtime tags in a static build of the convert fixture [unobserved]. The skip rule is written from that output, never from memory.
- O1 could break later: an analytics subroutine that emits a `type="module"` script would be dropped. The production compare catches it as a script mismatch.

Q8. One stylesheet (#893).
- O1 (pick): chart it inside the Tailwind leaf, proved by the production compare's stylesheet count.
- O2: leave it. One extra 7 KB request is a cost, not a wrong result.
- O1 could break later: `manualChunks` in Astro's build is not a documented Astro contract [unobserved]. Observe once on the fixture before the leaf is written. If one chunk needs more than the config rule, take O2.

Q9. Drafts and revisions (#898).
- O1 (pick): its own leaf, last, with `supports: ["seo", "revisions", "drafts"]` and one observation first: run the existing fill-local, content-update and first-boot tests against a seed with the new list. Expected behaviour is "Not provided" in the report, and the change alters what every save does.
- O2: fold the one-line change into another leaf. Risks red tests in files the launch-fleet chart owns (`content-update.ts`, `run-acceptance.ts`, `verify-first-boot.ts`).
- O3: do not chart, ask the operator. The report shows a real wrong result (no undo for client edits), so signpost 3a says chart it.
- O1 could break later: core promotes old import revisions on publish (report text, a core defect) [unobserved]. The observation must include one publish after import.

Q10. Media cache age (#905).
- O1 (pick): add `q=75` only. Leave `max-age=3600`.
- O2: raise to 604800. Safe only if a replaced image always gets a new storage key [unobserved]. The static value is not a framework fact, so there is no recorded value to carry.

Q11. child-listing hrefs.
- O1 (pick): no leaf here. Record it as a need on local-landing-services: its services-directory leaf states where the links come from on EmDash. If they are stored per item, that leaf removes `child-listing` from `ROLE_LEAF_DROPS`.
- O2: remove the drop here. Changes `K/block-map.json` and every seed's schema for a section this chart does not own.

Q12. CSS check in the compare (#910 "some check notices").
- O1 (pick): per route, every class name that the page's HTML uses and the static stylesheets define must be defined in the EmDash stylesheets, and the stylesheet link count must match. Deterministic, reads served bytes.
- O2: stylesheet count only. Would not have caught #910: the unstyled site still linked a stylesheet.
- O3: screenshot diff. Slow and flaky.
- O1 could break later: class names differ when a build hashes scoped classes. Compare only classes present in both HTML documents.

## 3. Proof per outcome

- Slash policy: convert fixture variant built with `trailingSlash: 'always'` and directory format. Compare passes on canonical and menu hrefs. Worker unit test beside `A/test/emdash-kit/worker-redirects.test.ts` for the slash redirect and the `/_emdash` skip.
- Title, noindex, SEO key: `S/../test/build-seed.test.ts` for the seeded rows per bucket, `fill-local.test.ts` for the row reaching the stored entry, compare for the rendered head. Sitemap: `test/gates/sitemap-emdash.test.ts`.
- 404 page: extend the kit e2e test at `e2e.spec.ts:573` to assert HTML content type and the 404 heading.
- Production compare: `S/../test/crawl-compare.test.ts`, plus one fixture with a page-specific component script.
- Tailwind: the surface-equality unit test, plus the Q12 check on a Tailwind fixture.
- Bucket slug and label: `convert-fit.test.ts` negative case for the long slug, `build-seed.test.ts` for labels.
- #897, #900: `build-seed.test.ts`, `convert-fit.test.ts` with a project holding both `dist` (EmDash shape) and `dist-static`.
- #905: `A/test/emdash-kit/adapters.test.ts` for the URL.

External operations that need one real observation at charting:
- X1. Astro `'always'` answers a slashless `/_emdash/api/...` path with 404. Smallest call: kit e2e site, config set to `'always'`, one `fetch`.
- X2. Astro `'ignore'` plus the worker redirect keeps `Astro.url.pathname` with the slash, so the canonical has it. Same site, one page fetch.
- X3. `Astro.rewrite("/404")` from a route returns status 404 with the 404 page body under the Cloudflare adapter. One fetch on the kit e2e site.
- X4. `astro build` writes a wrangler config under `dist/server/` that `wrangler dev --local` serves with the local D1 and R2 state that fill-local wrote. Not found on disk here (no built `dist/server` in the kit e2e site [read]). One build and one fetch. This is the largest unknown in the chart: if the built worker cannot reach the filled local state, the production compare needs a fill step against the built worker.
- X5. The static build's exact island runtime and hoisted script tags (Q7). One static build of the fixture, list the scripts common to all pages.
- X6. `applySeed` refusal text for a 64-character slug. One unit call against `registry.ts:2341`.
- X7. `/_image?…&q=75` returns smaller bytes than no `q`. One local request pair.
- X8. Stylesheet link count before and after `manualChunks` on the fixture (Q8).
- X9. Seed with drafts and revisions: fill, publish once, read the page (Q9).

## 4. Leaf split

- L1 `production-compare`: crawl-compare builds and serves the production worker, dev strip rules deleted, script compare tolerant of the bundler banner, Q12 CSS check, page-map rule for redirected routes. Closes #888, the compare half of #887. Depends on X4.
- L2 `astro-scripts-once`: capture skips Astro's own scripts (Q7). Closes #887. Depends on L1 for its proof.
- L3 `tailwind-and-one-stylesheet`: plugin in the EmDash pattern, surface-equality test, chunk rule. Closes #910, #893. Depends on L1 for its proof.
- L4 `static-slash-policy`: Q2 file, config, routes, worker redirect, crawl-compare record. Closes #883 (slash), #884.
- L5 `seo-rows-per-entry`: storage-collection key, noindex seed, title flag, the kit SEO helper, robots token compare, sitemap gate rule. Closes #886, #883 (title, noindex, sitemap).
- L6 `bucket-names`: label by parent path, long-slug finding. Closes #885, #890.
- L7 `page-404-rewrite`: closes #894.
- L8 `convert-small-fixes`: `staticDistDir` order, kind options from the label catalog, `q=75`. Closes #900, #897, #905. Three one-file edits with no shared cause, grouped only to save lifecycle cost. Split if A prefers one outcome per leaf.
- L9 `drafts-and-revisions`: closes #898. Last, after X9.

Real dependencies only: L2 and L3 need L1. L5 touches the same five routes as L4 and L7, so L4, L5, L7 must run in sequence, or L5 lands the helper first and L4 and L7 follow. L5 and L6 both edit `build-seed.ts` bucket code, run them in sequence. Everything else is independent.

Overlap with emdash-launch-fleet (open leaves, design.md file lists):
- `launch-doc-rules` names `convert-fit.ts` and `write-profile.ts`. Collides with L2, L3, L4, L6, L8.
- `gate-token-proof` names `run-upgrade.ts` and `spine.ts`. No leaf here edits them, but L4's new kit file must be on the upgrade's kit file list, wherever that list lives.
- `first-boot-acceptance` names `content-update.ts`, `run-acceptance.ts`, `verify-first-boot.ts`. Collides with L9's blast radius.
- `fleet-app-root` names `launch-core.ts`. #900's preflight symptom runs through it, but the fix is in `convert-shared.ts`.

## 5. Pitfalls

- P1. A new kit default drifts from the static template again. Removed by the surface-equality test (L3) and by reading carried values from the approved record (L4), not by a second literal.
- P2. The production compare is slower than `astro dev` and tests time out. Keep `--base-url` as is, build once per compare, and observe the wall time in X4 before setting gate timeouts.
- P3. Filled sites pick up changed kit routes on upgrade. L4 and L5 must render the same bytes as today for a never-slash, suffixed-title site. The existing convert fixtures are exactly that case, so their compare must stay green with no fixture edit. A missing Q2 file on an upgraded site must fail loudly at build, not fall back.
- P4. Deleting the dev strip rules while something else still reads dev HTML. Grep the callers of the normalize function before deleting. The kit e2e keeps using `astro dev` for editing tests and does not use the compare.
- P5. `crawl-compare.ts:368` keeps saying `never` after L4. Every gate that reads `dist-emdash/.build-origin.json` through `file-route` would then judge slash sites wrongly. L4's done-criteria include the href gate on the slash fixture.
- P6. The robots token compare hides a real change. It drops only `index` and `follow`, the two defaults. Every other token must match.
- P7. Building from the report's local fixes. The checkouts are not here, and several local fixes add modes (hash on clash, `seo-profile.json` with three values, per-language branch for kind). Each pick above takes the report's outcome and a smaller mechanism.
- P8. #898 changes what a save does on new sites only. The leaf states that filled sites keep `["seo"]` and that the rollout is consumer work.
