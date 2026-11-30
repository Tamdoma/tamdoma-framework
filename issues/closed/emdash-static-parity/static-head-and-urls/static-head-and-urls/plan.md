# Plan: static-head-and-urls

## Decisions

Binding from design.md (fork `## Taken` 1a–7a plus question-8 answers, corrected by check-B E3/E4 and check-C K1/7a). Restated here only where the plan adds shape:

- D1. `src/emdash/static-build.json` shape is `{"version":1,"trailing_slash":"always"|"never"|"ignore","title_form":"suffixed"|"bare"}`. Written once by write-profile from `dist-static/.build-origin.json` plus title detection; a converter-written path in `computeWrittenPaths`; missing at build time fails the build. The kit test site (`dev-build-astro/test/emdash-kit/site/`) carries its own copy as a fixture. The worker-response tests already pin this shape.
- D2. Title detection compares the static `<title>` of every dist page against `meta.title + " | " + site title` and against `meta.title` alone. All pages one form: that form. Mixed: convert-fit finding naming the mixed pages, conversion stops. The fixture's data titles already end with the site suffix, so detection must compare the rendered title against both computed forms, never inspect the data file.
- D3. The kit SEO helper lives in `kit/emdash/adapters.ts` (no new kit file). It wraps `getSeoMeta`: passes `siteTitle` only under `title_form: "suffixed"`; renders a noindex entry as robots `noindex` with no canonical at all — even when an explicit canonical was written (the e2e writes one and expects it gone). The home, entry, rest, offer and offer-variant routes adopt it, replacing five copies.
- D4. The slash redirect is worker-side, after EmDash's own handler: GET/HEAD only, 200 only, HTML only, slashless page path only; 307 with a relative `Location` built without `Response.redirect`, query kept, no page cache headers added; never under `/_emdash`, `/_image`, `/_astro`, never on a path with a file extension. `trailingSlash` in the astro config is `'ignore'` on always-slash sites (API paths must answer at their slashless form). Never-slash sites render byte-for-byte as today.
- D5. Menu policy: the routes pass the carried `trailing_slash` to `getMenuWithCacheHint` instead of the literal `"never"`. Editor-added items of type page/post/collection resolve through that policy (check-C K1 — this is what makes them slash-correct). P10 stands: seeded custom URLs pass through unchanged, so seeded menus keep whatever slash form the static navigation had. Design limit, not a bug: an editor-added *custom* item is verbatim text and never policy-adjusted.
- D6. crawl-compare writes `<route>/index.html` + `format: "directory"` in its `.build-origin.json` when the carried policy is `always`, `<route>.html` + `file` when `never` (check-C 7a: `_shared` `fileUrl` never appends `/` to a `.html` file, so directory layout is the only way an always-slash sitemap passes the gate). Its hard-coded record fields become the carried values; the plain-text 404 fallback is deleted; the production crawl's `404.html` is already the real 404 page for the unknown-path probe (verified green this pass — production-compare delivered it).
- D7. `compare.ts` compares robots as a token set minus `index` and `follow`. Absent meta equals index/follow. `nofollow` on one side only still mismatches.
- D8. `verify-sitemap.js` emdash branch: indexable route set comes from `expectedPages` over dist-emdash; pathname comparison only (locs carry the build's site, not the crawl origin — the pass fixture now reflects that). The per-collection count block and `SITEMAP_COLLECTION_COUNT_MISMATCH` are deleted. Collection-sitemap-404 and social-image checks stay. Check-B E4 is why `expectedPages` can't be reused whole: `findLocProblems` fails locs outside `expectedUrls`, so the branch builds its own expected-url set from the same `expectedPages` result rather than reusing the static branch's.
- D9. `staticDistDir` tries `dist-static` first; build-seed calls it instead of its own loop. build-seed sets `seo.noIndex` when the route's page in dist-static carries robots `noindex` — read from the HTML, never the data file.
- D10. The four content routes answer a missing entry with `Astro.rewrite("/404")`. The plain-text bodies go.
- D11. `/_image` delivery URLs carry `q=80`; `max-age=3600` stays.
- D12. The layout's JSON-LD lookup ignores the trailing slash (key normalization), so `jsonLdRouteMap` keys match slashed and unslashed pathnames.

## Notes for review

- The brief says crawl-compare's 404 proof is "for an unknown path under the rest route". The probe is the root-level `/__emdash-unknown-404-probe`; since the rest pattern `[...rest]` owns every unmatched path, this satisfies the criterion as written. No change made.
- Design open question answered as plan decision D13: whether a page route that is also a `public/_redirects` source changes any compared answer under the production serve. Answer: no test in this leaf. No fixture ships `_redirects` (the convert fixture's `public/` holds gtm.js, images and og-image only), and the approved-map redirects are already compared as redirect answers, not pages. A page route colliding with a `_redirects` source would be an approved-static-site defect, not a conversion defect; serveApproved answers the redirect the same way the static host would. This stays a real open limitation, recorded, with no planned case.
- Held disagreement (4a, C, unanswered): the exact noindex robots string is not carried; `noindex, follow` becomes `noindex`. Stands as decided.
- The e2e spec edit deliberately places the noindex-head assertions inside the already-red 404 test rather than the sitemap test: an early failure in the sitemap test skips its `sitemapPaths` revalidation and poisons the next test's sitemap read (observed twice during red iteration). This is a test-ordering fact implementers must preserve.

## Read-first paths

- `.claude/skills/dev-build-emdash/test/static-parity.test.ts` — the three new integration tests; the conversion harness (`mutateAlwaysSlash`, `rebuildStaticDist`, `noindexAboutPage`, title-strip mutation) is the reference for how the fixtures are built.
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` (:551/:563 rewriteStaticRoute calls, :622 dist rename) and `scripts/lib/route-families.ts` (:227 hard-coded title suffix).
- `.claude/skills/dev-build-emdash/scripts/lib/convert-shared.ts` (`staticDistDir` order) and `scripts/build-seed.ts` (:160 own loop, :606 seeded settings, seo write path).
- `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts` — where the mixed-title finding lands.
- `.claude/skills/dev-build-emdash/scripts/crawl-compare.ts` (:183 fileForRoute, :366 hard-coded record fields, serveApproved `/404` handling).
- `.claude/skills/dev-build-emdash/scripts/lib/compare.ts` (:719 robots exact-string compare).
- `.claude/skills/dev-build-astro/kit/emdash/adapters.ts` (`imageDeliverySrc` without `q`, future home of the SEO helper), `pattern-emdash-astro-config.mjs` (no trailingSlash key today), `pattern-emdash-worker.ts`, `worker-redirects.ts`, `pattern-emdash-layout.astro` (canonical/og:url render whenever seo.canonical set; JSON_LD_BY_ROUTE lookup), `pattern-emdash-{home,entry,rest,offer,offer-variant}-route.astro` (five getSeoMeta copies, literal `"never"` menu policy, plain-text 404s), `sitemap-builder.ts` + `pattern-emdash-sitemap-route.ts`.
- `node_modules/emdash/src/seo/index.ts` (`getSeoMeta` :108-141: titleSeparator default `" | "`, siteTitle concatenation, canonical precedence), `node_modules/emdash/src/menus/index.ts` (:49/:62-71 trailingSlash resolution from `virtual:emdash/config`).
- `.claude/skills/dev-build-astro/scripts/verify-sitemap.js` (`expectedPages`, `verifyEmdashDist` :659, `findLocProblems`, count block) and `scripts/lib/file-route` `fileUrl`.
- `.claude/skills/dev-build-astro/test/emdash-kit/site/` — the kit test site that gains the static-build.json fixture.
- Lessons applied: miniflare `dispatchFetch` bypasses origin rewrite under bun — the redirect tests fetch the server origin directly with `MF-Original-URL` for canonical-host cases; no async-expect wrapping of browser/worker promises.

## Interfaces

- `static-build.json`: see D1. Read at build/dev time by the astro config (trailingSlash), at request time by the worker (redirect) and sitemap builder (loc form), at render time by routes (menu policy, SEO helper) and layout (nothing — layout only normalizes JSON-LD keys). Written at convert time by write-profile; read at convert time by rewriteStaticRoute (title form) and crawl-compare (record + layout).
- Menu item creation API (probed live this pass, de-risked): `GET /_emdash/api/setup/dev-bypass?token=1` → `data.token` bearer; `GET /_emdash/api/content/<collection>/<slug>` → `data.item.translationGroup` (camelCase, present on the live entry); `POST /_emdash/api/menus/primary/items` `{type:"collection", label, referenceCollection, referenceId}` → 201. The rendered menu anchor for a collection item on a never-slash site is `href="/locations/north-town"` (no slash) — the integration test asserts the slashed form on the always-slash site.
- `rewriteStaticRoute` keeps its signature; internally the title rewrite reads the detected form instead of hard-coding the suffix. Since it runs inside write-profile after detection, no file read is needed — pass the form down.
- The SEO helper's exact signature is implementation freedom; behavior is pinned by the integration and e2e tests, not by unit shape.

## Waves

Wave 1 (independent units):
- W1U1: converter write side — write-profile writes static-build.json + title detection, `export.ts` written path, convert-fit mixed-title finding, rewriteStaticRoute title flag. Turns red: static-parity tests 1+2 first failure line, test 3, write-profile static-build assertions.
- W1U2: compare.ts robots token set + verify-sitemap.js emdash branch + gate fixture expectations. Turns red: c3 lanes.
- W1U3: staticDistDir flip + build-seed (calls it; seo.noIndex from dist HTML; offer-content `seoFor` as needed). Turns red: write-profile dist-static tests; supports integration noindex half.

Wave 2 (depends on W1U1's file shape; independent of each other):
- W2U1: kit SEO helper + q=80 in adapters.ts; five routes adopt helper, pass carried menu policy, `Astro.rewrite("/404")`; 404 route. Turns red: c6, c5-e2e, integration canonical/noindex/307-adjacent assertions.
- W2U2: astro config trailingSlash 'ignore' + worker/worker-redirects 307 + layout JSON-LD slash normalization + sitemap builder/route carried policy + kit test site static-build.json fixture. Turns red: c1-worker, integration sitemap/redirect/JSON-LD halves.

Wave 3:
- W3U1: crawl-compare record/layout/404-fallback + full integration green run (depends on W1+W2 for end-to-end pass).

## Criteria proofs

Mechanical criteria only; each proof is the leaf's own test file through the repo runner `bun test` (or the configured lane script). Rerun trigger for every row: any change to the files the test or the conversion chain reads. Sizes are cold-machine estimates.

### Criterion 1 — always-slash conversion

- Observation A: `static-parity.test.ts` test 1 — mutated fixture rebuilt at `trailingSlash:'always'` + `format:'directory'`, navigation hrefs slashed, `/about` made noindex with canonical removed. Boundary: real CLI end-to-end (fixture rebuild → write-profile → build-seed → fill-local → crawl-compare) plus the production workerd serve and a dev server for the editor-menu half. Product failure it catches: #883/#884 — the conversion dropping the static build's slash policy. Asserts: static-build.json carries `always`; crawl-compare clean; sitemap-shape and page-map gates pass on the converted project; directory crawl layout + carried record; canonicals/menus/sitemap locs slashed; JSON-LD present on the slashed page; the production 404; 307 with query at `startProductionEmDash`; `/_emdash` and file-extension paths never redirected; editor-added collection menu item href slashed.
- Proof command: `akrogon run-check --name c1-convert-always-slash -- bun test ./.claude/skills/dev-build-emdash/test/static-parity.test.ts`
- Size: minutes (three conversions with rebuilds; ~30 s red, longer green). Rerun trigger: any conversion script, kit pattern, fixture.
- Observation B: `worker-response.test.ts` three redirect tests in miniflare workerd — redirect shape, exclusions (HEAD parity, POST pass-through, `/_emdash`/`/_image`/`/_astro`/extension even when the answer is HTML, non-200, non-html), never-slash negative. Product failure: the redirect missing or over-firing.
- Proof command: `akrogon run-check --name c1-worker-slash-redirect -- bun test ./.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts`
- Size: seconds. Rerun trigger: worker, worker-redirects, static-build reader.
- Never-slash regression: the existing convert fixtures pass crawl-compare unedited — proven by the existing crawl-compare/write-profile suites (c5-crawl-compare-404 green this pass at 9/9).

### Criterion 2 — title forms

- Observation: `static-parity.test.ts` test 2 — titles stripped of suffix in dist HTML *and* data files → `title_form: "bare"`, exact `<title>North Town</title>` on a collection route and `<title>Widget A</title>` on a kept storefront route, crawl parity. Product failure: #883's title doubling/divergence — EmDash re-suffixing titles the static build never suffixed.
- Refusal half: test 3 — one page stripped → write-profile exits non-zero naming `/about` and `TITLE_FORM`. Product failure: a mixed static build silently converting to one form.
- Proof command: same as criterion 1 observation A (one lane runs all three tests).
- Size: minutes. Rerun trigger: write-profile, convert-fit, route-families, adapters SEO helper.
- Default-fixture suffixed form: existing write-profile/crawl-compare suites (green lane c4's 61 passes minus the red additions).

### Criterion 3 — robots noindex

- Observation A: integration test 1's `/about` half — robots `noindex` in the crawled page, no canonical, absent from sitemap, crawl parity. Product failure: the noindex static page entering the sitemap and carrying a canonical (#883).
- Observation B: `compare.test.ts` robots cases — `noindex, follow` ≡ `noindex`, order-insensitive; `nofollow` mismatch and absent-vs-noindex mismatch stay reported. Boundary: `comparePages` as a pure function of captured state.
- Proof command: `akrogon run-check --name c3-robots-token-set -- bun test ./.claude/skills/dev-build-emdash/test/unit/compare.test.ts`
- Size: seconds. Rerun trigger: compare.ts.
- Observation C: `sitemap-emdash.test.ts` — `SITEMAP_MISSING_ROUTE` replaces both count-mismatch cases; the new `SITEMAP_NOINDEX_LISTED` case; the pass fixture's locs carry `https://fixture-static.test` proving pathname comparison. Product failure: a converted noindex page passing the sitemap gate.
- Proof command: `akrogon run-check --name c3-sitemap-emdash-gate -- bun test ./.claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts`
- Size: seconds. Rerun trigger: verify-sitemap.js, gate fixtures.
- Listed collection-sitemap-route and missing-social-image cases: existing gate tests unchanged, must stay green.

### Criterion 4 — dist-static precedence

- Observation: `write-profile.test.ts` — `staticDistDir` order unit; behavioral test with both trees present — junk `dist/` records `trailing_slash: "always"`, write-profile must still write `never` from `dist-static`. Boundary: real write-profile run over a fabricated post-conversion tree shape. Product failure: #900 — convert-fit and build-seed reading the emdash build's `dist/` as the static build.
- Proof command: `akrogon run-check --name c4-write-profile-rerun -- bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts`
- Size: minutes. Rerun trigger: convert-shared, write-profile, build-seed.
- Note: the behavioral test is red for two independent reasons on main (no static-build.json written at all; wrong tree read first) and only goes green when both land — both are this leaf's work.

### Criterion 5 — real 404 pages

- Observation A: `e2e.spec.ts` extended 404 test — body robots noindex + "Page not found" + `<header` for four unknown routes, plus the noindexed north-town head assertions. Product failure: #894 — unknown URLs answering a 9-byte text body.
- Proof command: `akrogon run-check --name c5-e2e-dev-404-final -- bun run test:e2e:emdash-kit`
- Size: minutes (~1–2 min suite). Rerun trigger: kit routes, 404 pattern, e2e fixture.
- Observation B: `crawl-compare.test.ts` pinned-crawl assertions on `dist-emdash/404.html` — already green (production-compare delivered the real-404 production serve); regression proof.
- Proof command: `akrogon run-check --name c5-crawl-compare-404 -- bun test ./.claude/skills/dev-build-emdash/test/crawl-compare.test.ts`
- Size: minutes (~3 min). Rerun trigger: crawl-compare, kit worker.

### Criterion 6 — q=80

- Observation: `adapters.test.ts` two generation expectations carry `q=80`; the passthrough input case intentionally unchanged. Boundary: `imageDeliverySrc` as a pure function. Product failure: #905 — images served at quality 85 against the static kit's 80.
- Proof command: `akrogon run-check --name c6-adapters-q80 -- bun test ./.claude/skills/dev-build-astro/test/emdash-kit/adapters.test.ts`
- Size: seconds. Rerun trigger: adapters.ts.

No proof needs new machinery: every runner exists (`bun test`, the playwright lane, miniflare harness, conversion scripts) and every command is one direct invocation.

## Condition tracing (plan.synthesis condition check)

Each condition a plan decision can reachably break, the decision, and its case or traced reason:

- C1 "never under `/_emdash`, `/_image`, `/_astro` or file paths" (D4): violation = the redirect firing on path rule alone regardless of response. Case: the worker stub answers HTML on those exact paths, so only the path rule can stop the redirect — exclusion assertions fail on any reachability break. Red shown this pass (no redirect exists).
- C1 "no redirect loop on the slash form itself" (D4): violation = redirecting an already-slashed path. Case: `/about/` answers 200 in the exclusions test.
- C1 "never-slash sites render byte for byte as today" (D1/D4): violation = the redirect firing when static-build.json carries `never`. Case: the never-slash negative test. The byte-identity half is the existing crawl-compare suite, which compares bytes of head aspects and digests of images on the never-slash fixture — any drift fails it.
- C1 "query kept" (D4): case inside the redirect test (`?utm=x` in Location).
- C1/D5 "editor-added items follow the carried policy" traced: menu resolution reads `virtual:emdash/config` `trailingSlash` at request time (`menus/index.ts` :62-71); routes pass the carried policy to `getMenuWithCacheHint`. Violation = the literal `"never"` surviving. Case: the integration test's POST-and-render assertion. No additional same-process case possible — resolution happens inside the emdash package on the request path; the HTTP assertion is the kept-state observation.
- C1/D12 "JSON-LD lookup ignores the trailing slash" traced: keys derive from `Astro.url.pathname`, which carries the slash on an always-slash request while the map keys come from route writes. Violation = lookup miss. Case: `"@type":"AboutPage"` present in the slashed about page of the crawl.
- C2 "mixed forms stop the conversion" (D2): violation = converting anyway. Case: test 3's `exitCode not 0` plus the finding naming pages. Red shown (exit 0 today).
- C3 "only the default tokens are dropped" (D7): violation = over-normalizing (dropping `nofollow`) or under-normalizing. Cases: the `nofollow`-one-side mismatch and absent-vs-noindex mismatch tests. Both pass on main today *for the wrong reason* (exact strings differ) — post-change they must pass because the token sets genuinely differ, guarded by the positive case failing unless normalization is exact.
- C3/D9 "noindex read from the HTML, never the data file" traced: build-seed reads dist-static HTML per route. Violation = reading the data file. Case: the integration's `/about` mutation edits only the built HTML (the data file carries no robots field at all), so a data-file reader cannot produce the conversion's noindex seed.
- C5 "the 404 page is the site's own" (D10): violation = any non-HTML or generic body. Cases: the three-part body assertion (robots meta + page copy + chrome) — a plain-text or framework-default body fails all three.
- D1 "a missing file fails the build": violation = treating absence as a default. Case: none added — the red state of every integration test IS the missing file (ENOENT); the failure mode is proven incidentally by the reds themselves. Traced reason: the file's readers run at build/boot, so a missing file cannot silently pass any proof in this leaf.
- D6 "record carries the carried policy" : violation = hard-coded `file`/`never` surviving. Cases: the record assertions in integration test 1.
- No case needs a temporary-edit red: every planned red is the natural state of main (missing product behavior), which the executed red runs record. No test expectation depends on wall-clock time.

## Planned reds (executed this pass)

Logs under `implementation/` in the leaf folder.

| check name | lane | result | failure point |
|---|---|---|---|
| c1-convert-always-slash | `bun test …/dev-build-emdash/test/static-parity.test.ts` | exit 1, 3 fail | ENOENT `src/emdash/static-build.json` ×2 (write-profile never writes it); mixed-title fixture converts cleanly (`Expected: not 0` — no convert-fit finding exists) |
| c1-worker-slash-redirect | `bun test …/emdash-kit/worker-response.test.ts` | exit 1, 2 fail | no 307 anywhere — redirect unimplemented; the never-slash negative passes today as expected |
| c3-robots-token-set | `bun test …/unit/compare.test.ts` | exit 1, 1 fail | `noindex, follow` vs `noindex` mismatches under exact-string compare; the two negative cases already pass (they mismatch for the wrong reason today — exact strings differ — and must keep passing for the right reason) |
| c3-sitemap-emdash-gate | `bun test …/gates/sitemap-emdash.test.ts` | exit 1, 3 fail | `SITEMAP_MISSING_ROUTE`/`SITEMAP_NOINDEX_LISTED` don't exist; count-mismatch branch still in place |
| c4-write-profile-rerun | `bun test …/write-profile.test.ts` | exit 1, 3 fail | static-build.json ENOENT in happy path; staticDistDir returns `dist` first; both-trees behavioral test fails |
| c5-e2e-dev-404-final | `bun run test:e2e:emdash-kit` | exit 1, 1 fail / 15 pass | unknown URLs answer a plain-text 404 — no robots meta, no page copy, no chrome; noindexed entry still renders canonical + `noindex, nofollow` |
| c5-crawl-compare-404 | `bun test …/crawl-compare.test.ts` | exit 0, 9 pass | **green**: production crawl already captures the real 404 page — regression proof, not a red |
| c6-adapters-q80 | `bun test …/emdash-kit/adapters.test.ts` | exit 1, 2 fail | generated `/_image` URLs lack `q=80` |

Red-iteration artifacts worth knowing: an earlier placement of the noindex assertions inside the sitemap test caused cross-test pollution (see Notes for review) — the final placement is deliberate. The integration harness itself was validated mechanically end-to-end up to the red point: fixture rebuild at directory format verified by hand (dist output `format: directory`, `trailing_slash: always`, canonicals slashed), conversion chain and menu API probed live.

## Implementation notes

- 2026-11-29 (check.repair B): D1 requires static-build.json whenever the worker pattern is bundled. The existing CSP spine stage 6 scratch worker must copy the kit fixture's static-build.json with its other EmDash inputs.

- 2026-11-29 (check.repair B): Brief criteria 1 and 5 require the real slashless API result and editor link to be observed independently of seeded links and other redirect guards, and the real rest route's 404 status/body in the kit e2e and root-routes production crawl. The existing Bun, Playwright and workerd lanes can observe these cases.

- 2026-11-29 (implement A): interface pin refining D1/D4 — consumers read `static-build.json` as a static JSON import at module scope (`import staticBuild from "../../emdash/static-build.json"` or the consumer-local relative path). This is the smallest mechanism that satisfies the design's "a missing file fails the build": the import itself throws at build/boot. The worker, the astro config, the routes' frontmatter and the sitemap builder each import it directly; no shared reader module is introduced, so wave-2's two units share no owned path. The pin refines D1/D4 without changing them.
- The planned tests are committed on the leaf branch as commit 002f47029b with one `Test-Change` trailer per existing file touched. Tests are locked from here: implementation runs them, edits nothing.
- The integration tests take ~20–30s each in red; green runs will be longer (full conversion + crawl + two server boots). Budget the c1 lane generously (10 min).
- `rebuildStaticDist` in the test harness depends on the fixture's `.cjs` build hooks rewriting `.build-origin.json` and the page map at `astro:build:done` — verified working at directory format. Do not cache the install; `bun install --backend=copyfile` is required or symlinks break the astro binary resolution.
- build-seed's seeded `settings.seo.titleSeparator` is never read by anything (fork research confirmed); the helper centralizes title logic instead. Do not add a reader.
- Astro schema default for trailingSlash is `'ignore'` and the pattern config currently omits the key. The never-slash byte-identity invariant governs whatever the config renders: on a never-slash site the redirect never fires because static-build.json carries `never`, and every rendered byte stays as today.

## Pre-existing main-state failures observed during the pass

None. All lanes touched pass on main except where this leaf's own test edits make them red. The e2e suite runs in ~47s unmodified (16/16 green, verified by stash-probe).

## Risks

- R1. The menu-item POST uses `type: "collection"` with `referenceCollection`/`referenceId` — probed live (201, correct href resolution). If the implementation changes menu resolution order, the integration test is the guard.
- R2. Sitemap e2e ordering coupling (see Notes). Any new assertion that fetches pages inside sitemap tests can shift cache revalidation timing — place assertions in already-red or terminal tests.
- R3. The mixed-title test asserts stderr contains `/locations/north-town` as a mixed-page example. If the finding only names minority-form pages, `/about` is the one certain name; the north-town assertion may need adjusting to whatever the finding contract becomes — the test pins the intent (mixed pages named), implementation defines the exact list.
- R4. `verify-sitemap` gate invocation inside integration test A assumes the gate tolerates the converted project's `.build-published.json`/dist-root assertions as crawl-compare leaves them. If the gate refuses the dist root on a technicality, that's a harness fix, not scope expansion.
- R5. Open design question on `_redirects` interaction — unproven, no fixture; do not expand scope.
- R6. P10/design limit: editor-added custom menu items never gain the slash. Acceptable per design; do not "fix".

## Restart boundaries

- The red test files are committed work-product of this pass (commit 002f47029b on the leaf branch, with the `Test-Change` trailers); re-running any red is idempotent (all harness state is per-test scratch under tmp).
- If implementation restarts mid-leaf: waves are ordered by dependency, W1U1 first. Any green conversion lane that turns red during implementation signals cross-wave interference — the never-slash byte-identity invariant is the first thing to check.
- The plan itself needs no re-synthesis if implementation reveals menu API shape drift — the probe results above are the contract; re-probe with `/tmp` scripts before changing test expectations.

## Doc impact

No agent or human doc affected: every changed surface is code, kit pattern or test file under the owned paths above. `docs/reference-index.md` and the linked AREA files describe conversion and the kit at a level these changes refine, not contradict.

## Implementation notes — check.fix round 1 (2026-11-29)

Review-B's check.repair handed F1–F4 to A. The repairs refine plan decisions within their scope; no locked decision weakens.

- **F1 (refines D9 implicitly): write-profile stages `dist` → `dist-static` only when `dist` is the static build output.** Test: `dist/.build-origin.json` exists AND `dist/server/` does not. The emdash production build leaves `dist/server/` (SSR output); the static build never does. A `dist` without the marker or with `server/` is left untouched.
- **F2 (refines D6/D1): `trailing_slash: "ignore"` is a valid carried value end to end.** Astro's schema default is `ignore`; the shared file-route library already accepts it. crawl-compare accepts it and writes file layout (`<route>.html`), recording `format: "file"` verbatim-carrying the policy, because the uniform runtime policy for an ignore build is slashless (astro config `never`, no redirect, verbatim sitemap paths — all already correct).
- **F3 (refines D8's gate input without changing the pathname comparison): the emdash gate's indexable input is the sitemap membership contract, not every crawled file.** Members: `page-entry-map.json` routes + `static-routes.json` rows. Crawled files outside membership (adapted pages like `/contact`, which are neither entries nor static rows and are omitted from the sitemap by the existing contract) are not input. A member route with no crawled file (a dynamic-route page like the offer, which the compare pass never crawls because it has no static counterpart) contributes its membership pathname as indexable expectation. A member WITH crawled html contributes its real robots answer (noindex membership still excludes). crawl-compare additionally writes the served HTML of member routes missing from `.page-map.json` (the conversion-added offer) into dist-emdash as inventory — no compare side exists for them, so they produce no compare rows.
- **F4 (extends D3/D9 to retained static routes): a noindex retained storefront page keeps robots parity and leaves the sitemap.** `noindexRoutes` moves to convert-shared as the one HTML-reading detector. write-profile passes per-route noindex into `rewriteStaticRoute`, which renders `robots: "noindex"` for those routes (canonical unchanged: the static page's canonical is the parity truth). build-seed writes `noindex` rows into `static-routes.json` as `{routes, noindex}`; the sitemap route filters noindex rows before buildSitemapUrls. `verify-sitemap`'s input validation keeps reading only `routes`, so the extension is additive.

## Implementation notes — check.fix round 2 (2026-11-29)

Review-B's round-2 entry handed F4 (remainder), F8 and F9 to A.

- **F4 remainder: retained noindex pages omit canonical too.** Round 1 pinned the canonical reasoning the static page carries it; review-B's production evidence shows the valid static noindex form is canonical-free, so parity requires omission. `rewriteStaticRoute` renders canonical null for noindexed routes (same runtime pathname-set expression as robots).
- **F8: the emdash-output test is `dist/server/wrangler.json`, not `dist/server/`.** Static sites may legitimately own `public/server/` assets that Astro copies into dist; only the SSR build emits `dist/server/wrangler.json`.
- **F9: the offer inventory write into dist-emdash is dropped.** The page-map gate is a blocking contract over the parity snapshot (`.page-map.json` routes ↔ dist-emdash html); conversion-added offers have no snapshot row, so their html cannot live in dist-emdash. The inventory fetch and manifest row stay (the served status is recorded); the gate's phantom-member fallback covers the offer's sitemap expectation. Recorded consequence, accepted in round-1 notes: a member neither crawled nor listed escapes both sides; a noindexed offer listed in the sitemap escapes SITEMAP_NOINDEX_LISTED because no crawled html carries its robots.
- The `about-team.json` fixture data repair: its `route` field now matches its `.page-map.json` route, like every other fixture data file.

## Implementation notes — check.fix round 3 (2026-11-29)

Review-B's round-3 entry handed the F8 remainder and F10 to A.

- **F8 remainder: the classifier is positive-only, on build-owned evidence.** The emdash SSR build never emits `dist/.build-origin.json` at the dist root — the cloudflare adapter layout puts client assets in `dist/client/` (where the build-origin record lands) and the worker in `dist/server/`; public assets copy into `dist/client/` in SSR mode, never to the dist root. In a static build the integration writes the root record at `astro:build:done`, after the public copy, so its content is always build-owned. Therefore the existence of `dist/.build-origin.json` is already sufficient evidence of the approved static build, and every negative filename test (`dist/server/`, `dist/server/wrangler.json`) is removable — any copied public asset can collide with a filename, but nothing public can forge the root record.
- **F10: inventory manifest rows carry the runtime robots answer.** crawl-compare parses `<meta name="robots">` from the fetched inventory html and records it as `robots` on the manifest row (absent when no meta). verify-sitemap's phantom-member fallback reads `.crawl-manifest.json` in the dist tree: a member without crawled html takes its robots evidence from the inventory row when present, falling back to indexable (`''`) otherwise. A member with crawled html keeps winning from the html itself. The offer html stays outside the parity snapshot.

## Implementation notes — check.fix round 4 (2026-11-29)

Review-B's round-4 entry handed the F10 always-slash remainder to A.

- **F10 remainder: robots evidence comes from the final HTML answer, not the first manual response.** Under always-slash the bare inventory route answers 307 to the slash form; the row keeps the first response as the manifest identity (status, location — the redirect contract the other probes record) while robots extraction follows the redirect chain to the final 2xx html. The chain is bounded (a small hop limit, same order as a browser's) and the extraction only applies to inventory rows — redirect sources, assets, collection sitemaps and the unknown-path probe keep their direct-response contracts untouched.
