# Implementation report: static-head-and-urls

Mode: delegated (`implement: subagents`; wave 1 held 3 units). Wave 1: W1U1+W1U2+W1U3 parallel. Wave 2: W2U4+W2U5 parallel. Wave 3: W3U6 solo. Base: `ce5386cbb1bf6a007a0e7366b0c20a74df1d7409`. Final head: `33d6160336c654a42efaf987bcabc528215baf29`. No refresh moved the branch: origin/main stayed at base for the whole implement pass (two fetch+rebase cycles, both no-ops).

## Worker runs

All worker launches through `akrogon run-check` with `timeout 2400` (40 minutes) as the budget stop, one pi session each, matching the production-compare leaf's sizing (largest unit unknown-but-bounded; far above observed worker durations).

- W1U1 `u1-converter-write-side` — exit 0, worker commit `958779a86` cherry-picked `1a717d1ba3`. Wall ~14 min.
- W1U2 `u2-robots-sitemap-gate` — exit 0, worker commit `5b1ea45491` cherry-picked `d075321e40`. Wall ~7 min.
- W1U3 `u3-diststatic-seed` — exit 0, worker commit `be9cb71ac3` cherry-picked `c545dab5c8`. Wall ~8 min.
- W2U4 `u4-kit-seo-routes` — exit 0, worker commit `37e1e2613d` cherry-picked `1bcd2a0642`. Wall ~14 min.
- W2U5 `u5-worker-slash-sitemap` — exit 0, worker commit `d615d9f0ae` cherry-picked `01445de4cd`. Wall ~8 min.
- W3U6 `u6-crawl-compare` — exit 0, worker commit `8b3a8b8379` cherry-picked `074e9f2543`. Wall ~25 min.

All cherry-picks applied clean; every worker worktree removed (`git worktree list` shows only the leaf worktree).

## Changed files and reasons (product code)

- `scripts/write-profile.ts` — writes `src/emdash/static-build.json` (`{version:1,trailing_slash,title_form}`) through `put`; passes the detected title form into both `rewriteStaticRoute` calls. (W1U1)
- `scripts/lib/convert-fit.ts` — `detectStaticTitleForm` comparing rendered `<title>` against `meta.title + " | " + siteTitle` and `meta.title` alone per page keyed by `.page-map.json` data files; `TITLE_FORM_MIXED` convert-fit finding naming every mixed page grouped by form. (W1U1)
- `scripts/lib/route-families.ts` — `rewriteStaticRoute` takes the title form; `bare` emits `title: pageTitle`, `suffixed` is byte-identical to before. (W1U1)
- `scripts/export.ts` — `computeWrittenPaths` enumerates the new converter-written file. (W1U1)
- `scripts/lib/compare.ts` — robots compared as token sets minus `index`/`follow`. (W1U2)
- `dev-build-astro/scripts/verify-sitemap.js` — emdash branch: indexable route set from `expectedPages` over dist-emdash, pathname compare; per-collection count block and `SITEMAP_COLLECTION_COUNT_MISMATCH` deleted; collection-sitemap-404 and social checks untouched. (W1U2)
- `scripts/lib/convert-shared.ts` — `staticDistDir` tries `dist-static` first. (W1U3)
- `scripts/build-seed.ts` — uses `staticDistDir` instead of its own loop; seeds `seo.noIndex` when the route's dist HTML carries robots noindex (HTML is the source). (W1U3)
- `scripts/lib/offer-content.ts` — seo fold carries the noindex write. (W1U3)
- `dev-build-astro/kit/emdash/adapters.ts` — `kitSeoMeta` helper (siteTitle only under `title_form: "suffixed"`; noindex → robots `noindex`, canonical null even when written); `imageDeliverySrc` gains `q=80`. (W2U4)
- `dev-build-astro/kit/emdash/pattern-emdash-{home,entry,rest,offer,offer-variant,404}*.astro` — adopt `kitSeoMeta`, pass carried `trailing_slash` to `getMenuWithCacheHint`, answer missing entries with `Astro.rewrite("/404")`. (W2U4)
- `dev-build-astro/kit/emdash/static-build.json` — default `{never,suffixed}` so the kit's own pinned static import resolves; conversion overwrites it per project. (W2U4)
- `dev-build-astro/kit/emdash/pattern-emdash-worker.ts` + `worker-redirects.ts` — post-handler slash redirect: GET/HEAD 200 HTML on a slashless page path → hand-built relative 307 to the slash form, query kept, no page cache headers, never under `/_emdash`/`/_image`/`/_astro` or extension paths, only when `trailing_slash` is `"always"`. (W2U5)
- `dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs` — `trailingSlash` `'ignore'` when always, `'never'` otherwise. (W2U5)
- `dev-build-astro/kit/emdash/sitemap-builder.ts` + `pattern-emdash-sitemap-route.ts` — sitemap locs carry the trailing slash on always-slash builds. (W2U5)
- `dev-build-astro/kit/emdash/pattern-emdash-layout.astro` — JSON-LD lookup strips one trailing slash. (W2U5)
- `scripts/crawl-compare.ts` — reads the carried policy from `src/emdash/static-build.json`; directory layout + `format`/`trailing_slash` record under `always`; plain-text 404 fallback deleted — `404.html` is the probe's answered bytes. (W3U6)
- `test/emdash-kit/site/` mirror copies + new `src/emdash/static-build.json` fixture — byte-identity/semantic mirrors, each with its `Test-Change` trailer in the worker commits. (W2U4/W2U5)
- `package.json` — new `test:static-parity` lane wired into `framework:verify:rest-c`. (A, verify repair — see below)

## Test corrections by A under the implement exception (2)

1. `024c16a027` (before wave 1): the bare-titles fixture mutation stripped one suffix from dist titles, leaving rendered equal to the new `meta.title` plus the suffix — the suffixed form, never the bare build criterion 2 names. Second strip added. Mismatch found by A at plan review time.
2. `e5457a1c1f`: mismatch returned by W1U1 and W1U3 independently — the criterion-4 behavioral test used `writeFileSync` without destructuring it from `node:fs`, failing with ReferenceError before any product behavior. Import added.
3. `5882375e80`: mismatch returned by W3U6 with a controlled replication — `rebuildStaticDist` inherited `NODE_ENV=test` from bun test; vite-plugin-svelte dev-compiles islands for any non-production value, so the rebuilt static chunks diverged from the production-compiled EmDash build by construction and every page mismatched on navigation. The rebuild env drops NODE_ENV. U6's corrected-env replication passed the crawl and every downstream assertion of test 1 before the fix landed.
Each in its own commit with a `Test-Change:` trailer; no assertion was changed in any of the three.

## Criterion proof results

- Criterion 1+2+3 integration: `akrogon run-check --name c1-static-parity-proof -- bun test ./.claude/skills/dev-build-emdash/test/static-parity.test.ts` — **exit 0, 3/3 pass, 58.2 s**, run at `5882375e80` (the only later commit is the package.json verify wiring, which no test input reads). Proves: always-slash conversion end-to-end (slashed canonicals/menu hrefs/sitemap locs, directory crawl layout, carried record, 307 with query, exclusions, editor-added menu item slashed, noindex no-canonical, real 404, sitemap+page-map gates green); bare titles exact on collection and storefront routes; mixed titles stop at convert-fit naming pages.
- Criterion 1 worker half: `worker-response.test.ts` inside `w2-emdash-kit-merged` — exit 0, 82/82 across the six emdash-kit lanes at `1bcd2a0642..01445de4cd` merged head (redirect shape, exclusions, never-slash negative).
- Criterion 3 unit half: `w1-compare-merged` — exit 0, 34/34. Gate half: `w1-sitemap-gate-merged` — exit 0, 12/12.
- Criterion 4: inside `w1-write-profile-merged` — exit 0, 64/64 including `staticDistDir prefers dist-static` and the both-trees behavioral test.
- Criterion 5 dev half: `c5-e2e-proof` (`bun run test:e2e:emdash-kit`) — exit 0, 16/16, 28.5 s: unknown URLs answer the site's real 404 page; the noindexed entry renders robots noindex with no canonical.
- Criterion 5 production half + never-slash regression: `final-crawl-compare` — exit 0, 9/9, 172.5 s at the final head.
- Criterion 6: `adapters.test.ts` inside `w2-emdash-kit-merged` — exit 0.
- `w1-build-seed-merged` — exit 0, 19/19.

## akrogon verify

- First run at `5882375e80`: red — `verify-aliases` closure check named `static-parity.test.ts` unwired. The `dev-build-emdash/test/` directory lane is deliberately outside `framework:verify` (60 files incl. multi-minute chains), so the leaf's new file had no coverage. Repair: new `test:static-parity` script wired into `framework:verify:rest-c` (commit `33d6160336`) — the leaf's integration proof now runs in merge verification; `verify-aliases` 37/37 green. Recorded here because the change is verify wiring, not a test edit.
- Second run at `33d6160336`: **green** — `verify cheap: 0`, `verify leaf 33d6160336c654a42efaf987bcabc528215baf29: green`.

## Wall times for minutes-sized commands

crawl-compare suite 172.5 s; static-parity suite 58.2 s; e2e lane 28.5 s; write-profile suite 30.1 s; build-seed suite 18.3 s. Worker sessions as above. `akrogon verify` cheap stage ~35 s.

## Known limitations

- Pages whose rendered title matches neither meta-derived form are excluded from title detection (W1U1 record: dedicated custom `.astro` pages render literal titles; including them would refuse every fixture-root-routes conversion). Their rewritten titles are form-correct under either form.
- A build with zero participating pages records `title_form: "suffixed"`; a missing `trailing_slash` in `.build-origin.json` records `"ignore"`.
- crawl-compare treats `trailing_slash: "ignore"` as malformed input (hard error naming the file): the kit runtime only implements `never`/`always`.
- `_redirects` interaction stays the open limitation the plan recorded — no fixture ships one.
- U5 noted: the production-build compile of `sitemap.xml.ts`/config with the JSON import is proven through the crawl-compare integration lanes (which production-build converted sites end-to-end), not by a standalone astro build test.

## Unverified criteria

None. Every done-criterion has green proof on the final head or the head recorded above whose only delta is verify wiring.

## check.fix round 1 (2026-11-29)

Input: review-B's `## 2026-11-29 check.repair` entry handed F1–F4 to A (B repaired F5–F7 itself in `474b68d1ca`/`5b2f1421f1`/`1e082b6812`, already ancestors of this round's base). Reviewed head at handoff: `33d6160336`.

### Reproduction tests written by A first (rule: one reproduction test per proven product bug, red on the head before the fix)

- F1: `cce938f14e` — write-profile.test.ts, rerun with emdash build output in dist/. Red: rerun clobbered `dist-static` (`dist-static/about.html` gone). Wall ~9 s.
- F2: `5890d6314e` — crawl-compare.test.ts, `--base-url` synthetic server serving the static tree under `trailing_slash: "ignore"`. Red: exit 1, confirmed manually as exactly `CRAWL_COMPARE_FAILED: malformed ... trailing_slash "ignore"`. Wall <1 s.
- F3: `82a0d4c60c` — gates/sitemap-emdash.test.ts, the root-routes offer conversion shape on the pass fixture. Red with exactly B's pair: `SITEMAP_MISSING_ROUTE:/contact` + `SITEMAP_EXTRA_ROUTE:/spring-sale`. Wall <1 s.
- F4: `0d3fe3910a` — static-parity.test.ts, noindex on the real retained product path. Red: crawl exit 1, confirmed manually as exactly `COMPARE_MISMATCH: route "/products/widget-a" aspect "robots": robots null != "noindex, follow"` (`implementation/check-repro-f4-red-*.log`). Wall 19 s.

### Repairs (delegated wave, one wave of two parallel workers)

- W1U7 (worker commit `995372a640` cherry-picked `1cf94baa48`, wall ~27 min): crawl-compare accepts `"ignore"` (file layout, verbatim carry), writes page-entry-map inventory routes (offer) into dist-emdash, retries the file form when a file-layout runtime answers the bare route non-200; verify-sitemap's emdash input follows the membership contract (page-entry-map ∪ static-routes, slashless-normalized) with phantom records for uncrawled members.
- W1U8 (worker commit `d351bc93da` cherry-picked `70b0fdcecd`, wall ~20 min): write-profile stages dist→dist-static only for static output (`.build-origin.json` present, no `server/`); noindexRoutes moved to convert-shared; rewriteStaticRoute emits per-render robots noindex for noindexed routes (canonical pinned); build-seed writes `{routes, noindex}`; sitemap route + mirror filter noindex rows.

### Green evidence at head `1cf94baa48`

- `check-lane-write-profile-after-u8-*`: 65/65 pass (includes F1 repro green + the pre-existing both-trees test).
- `check-lane-crawl-after-u7-*`: full crawl-compare lane pass (includes F2 repro green + the root-routes offer conversion still clean).
- `check-lane-gate-after-u7-*`: gate lane pass (includes F3 repro green).
- `check-lane-build-seed-after-u8-*`: pass; `check-lane-emdash-kit-after-u8-*`: full isolated emdash-kit lane pass.
- `check-fix1-static-parity-full-*`: **4/4 pass** including the F4 reproduction.
- `check-fix1-e2e-proof-*`: 16/16 pass.
- `akrogon verify` at `1cf94baa482be6cfcd081a07bebfceb20c6a0927`: green (`verify cheap: 0`).

Branch was never moved by refresh: origin/main remained `ce5386cbb1` through the round (two fetches). No `Handed to A` items remain. No operator actions are open. Budgets: two paid worker sessions of at most 40 minutes each through run-check, matching the implement-pass sizing.

## check.fix round 2 (2026-11-29)

Review-B round-2 handed F4 (remainder), F8, F9 to A. All three repaired; verify green at `504f536b3a5582c40ee6297c780b01c2d25bc11d` (`implementation/check-cheap-1795963575502-2372672.log`).

### Reproductions (red-first, one commit each)

- F8 repro `1f04d7c62a`: write-profile.test.ts "a write-profile rerun with a public server asset in the static dist still stages the approved tree" — red because the round-1 `dist/server/` marker treated a site-owned `public/server/` asset directory as emdash SSR output. Red evidence: `dist-static/about.html` missing after rerun.
- F4 round-2 correction `c960854c5d`: the valid static noindex form is robots noindex with **no canonical** (review-B production evidence); the repro input strips the canonical and asserts the crawled product page carries robots noindex and no canonical. Red evidence: crawl exits 1 at line 420.
- F9 repro `66fb4385a4`: crawl-compare root-routes test now runs both gates over the same real crawl output; verify-sitemap passes, verify-page-map exits 1 (offer html written inside the parity snapshot). Also repaired fixture data `about-team.json` route field (`/about` → `/about/team`) to match its page-map row like every other fixture data file.

### Implementation

- **W2U10** (`dd46864d0c`, worker `3872b6e448`): crawl-compare inventory loop keeps the fetch and the `.crawl-manifest.json` row but no longer writes the offer html into dist-emdash — conversion-added offers have no `.page-map.json` row, so their html can never live inside the parity snapshot the blocking page-map gate walks. The sitemap gate's phantom-member fallback covers the offer's sitemap expectation.
- **W2U9** (`504f536b3a`, worker `ab136d1039`): write-profile emdash-output marker narrowed to `dist/server/wrangler.json` (the cloudflare adapter's emitted worker config — the precise SSR contract; static sites may legitimately own `public/server/` assets). route-families `rewriteStaticRoute` resolves noindex membership once per render and drives both robots and canonical from it: noindexed routes render `robots: 'noindex'` and `canonical: null` (the layout omits canonical, og:url and twitter:url for null); routes outside the noindex set and callers with no noindexed routes keep byte-identical output.

### Evidence

- Merged-head lanes: `check-lane-crawl-after-u10-1795963147178-2335148.log` (full pass incl. both-gates root-routes test), `check-lane-gate-after-u10-1795963166839-2347095.log` (pass incl. round-1 F3 repro), `check-lane-write-profile-after-u9-1795963433600-2354454.log` (66/66 incl. both rerun tests), `check-fix2-static-parity-full-1795963513811-2363369.log` (pass incl. corrected F4 test), `check-fix2-e2e-proof-1795963551452-2370762.log` (16/16), `check-lane-served-rest-after-fixture-1795963605073-2387698.log` (pass).
- origin/main re-fetched before verify: unchanged at `ce5386cbb1bf6a007a0e7366b0c20a74df1d7409`.

### Known limitation outside leaf scope

`add-offer-publish.test.ts` (lane `test:emdash-offer-join`, wired nowhere in `framework:verify`) fails on base worse than on the leaf head: on `ce5386cbb1` the file dies in setup with `FIRST_OFFER_CHANGED` (`check-base-offer-lane-1795964180379-2408174.log`, 0 passes); on the leaf head setup passes and 109 tests pass, but `FIRST_OFFER_CHANGED` (app.css bytes differ between the before/after hub rebuilds — tailwind content-scan output changes when the second offer's sources join the build) and `PREVIEW_MISMATCH` (emdash SSR render emits module script chunks the is:inline-rewritten approved static side inlines — a harness asymmetry in script capture normalization) remain (`check-fix2-offer-join-lane-1795964691126-2412269.log`). The leaf diff touches no input of this lane: no fixture src, no add-offer fixtures, no script tags in kit patterns. Recorded here as pre-existing bit-rot; not a leaf regression.

## check.fix round 3 (2026-11-29)

Review-B round-3 handed the F8 remainder and F10 to A. Both repaired; verify green at `d7079657e5ca6f15be5cb4bd94589ff929d14939` (`implementation/check-cheap-1795966776024-2536162.log`).

### Reproductions (red-first)

- F8 remainder repro `b33e296ae1`: write-profile.test.ts "a write-profile rerun with a public worker config download in the static dist still stages the approved tree" — the real shape from Astro's own docs (a sample Worker config as a public asset) copied to `dist/server/wrangler.json`. Red evidence `implementation/check-repro-f8r2-red-1795965678375-2482669.log`: nothing stages.
- F10 repros `3547e602c6`: gate pair in sitemap-emdash.test.ts (accept the omitted noindex offer, reject it when listed — review-B's proof obligation verbatim) plus the crawl-side recording test in crawl-compare.test.ts. Red evidence `implementation/check-repro-f10-gate-red-1795965678566-2482937.log` (omitted case exits 1 with `SITEMAP_MISSING_ROUTE:/spring-sale`; listed case exits 0 where `SITEMAP_NOINDEX_LISTED` is required) and `implementation/check-repro-f10-crawl-red-1795965704286-2483775.log` (inventory row carries no robots evidence).

### Implementation

- **W3U11** (`b03af9dd0b`, worker `30aeec2d6c`): the static-output classifier is positive-only on the root `dist/.build-origin.json` — every negative filename test removed. The emdash SSR build never emits a root record (client assets and the record land in `dist/client/`, the worker in `dist/server/`, public assets copy into `dist/client/` in SSR mode); in the static build the integration writes the root record at `astro:build:done` after the public copy, so presence is build-owned evidence no copied asset can forge. This removes the whole collision class instead of playing filename whack-a-mole.
- **W3U12** (`d7079657e5`, worker `c16f71e4dd`): crawl-compare inventory rows record the runtime robots answer parsed from the fetched html (`robots` key present only when a robots meta exists); verify-sitemap's phantom-member fallback reads `.crawl-manifest.json` in the dist tree and takes robots evidence from the slashless-matching inventory row, falling back to the indexable default. Members with crawled html keep winning from the html itself; the offer html stays outside the parity snapshot.

### Evidence

- Merged-head lanes: `check-lane-write-profile-after-u11-1795966567245-2519404.log` (67/67 incl. all three rerun tests), `check-lane-gate-after-u12-1795966567948-2524636.log` (15/15 incl. both F10 gate cases and the round-1 offer-conversion case), `check-lane-crawl-after-u12-1795966743889-2525050.log` (full pass incl. the F10 crawl repro and the root-routes both-gates test).
- origin/main re-fetched before verify: unchanged at `ce5386cbb1bf6a007a0e7366b0c20a74df1d7409`.

## check.fix round 4 (2026-11-29)

Review-B round-4 handed the F10 always-slash remainder to A. Repaired; verify green at `67bd97e6c99a5637aafc2a18d49c165d24f06e86` (`implementation/check-cheap-1795968789097-2631987.log`).

### Reproduction (red-first)

`18e70a7f23`: the real always-slash conversion proof review-B required — fixture-root-routes mutated to always-slash directory output, rebuilt with astro, converted `--offer-slug spring-sale`, the offer editor-noindexed through the seo plan fill-local applies (the same entry seo write an editor save sends), then both gates plus the incorrect-listing negative. Red evidence `implementation/check-repro-f10r2-red2-1795967521236-2583388.log`: the manifest row carries `status: 307` with robots undefined — exactly review-B's production reading. The fixture repair in the same commit: `.page-bindings.json` was vestigial from a different site (widget-a/north-town routes) while the fixture src and shipped `.page-map.json` are the pest-control site, so any rebuild regenerated the wrong map and conversion-fit refused — the wall review-B hit on its first probe. Repaired to match the shipped map; a rebuild now reproduces it.

### Implementation

**W4U13** (`67bd97e6c9`, worker `9e8c5ca96a`): the inventory row's identity stays the runtime's first manual answer (status, location); the robots evidence is extracted from the final 2xx html of a bounded same-origin redirect walk (5 hops, cross-origin or non-html ends the chain with no robots key). Direct 2xx answers keep the exact previous behavior with no extra fetches. `fetchManual` and the direct-response contracts of redirect sources, assets, collection sitemaps and the unknown-path probe are untouched.

### Evidence

- Merged-head lane: `check-lane-crawl-after-u13-1795968748191-2618299.log` (full pass incl. the always-slash reproduction and the round-3 bare-200 inventory test).
- origin/main re-fetched before verify: unchanged at `ce5386cbb1bf6a007a0e7366b0c20a74df1d7409`.
