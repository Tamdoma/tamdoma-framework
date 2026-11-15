# Plan: emdash-routes

## Intent

dev-build-emdash converts a rule-built static site (named families served by root rest route files `src/pages/[...<param>].astro` from the build-routes/url-rule leaves) so each converted entry serves at its IA route. Classification reads composition membership (`templates/<type>.json` `pages[]` unit ids) plus `.page-map.json` bindings instead of `src/pages/<family>/[slug].astro` folders; converted families and deep custom pages group into literal-parent bucket collections; every conversion writes `src/emdash/route-collections.json`; one SSR handler `src/pages/[...route].astro` serves buckets; the sitemap resolves entry paths from the record only. Legacy folder-family sites keep today's classification, routes and rules.

## Read-first paths

- `.claude/skills/dev-build-emdash/scripts/lib/route-families.ts` — the one classification every convert step reads; this leaf grows it.
- `.claude/skills/_shared/scripts/family-membership.ts` — `loadCompositions(dir)` reads `templates/*.json` `pages[]`; membership is pages[] membership (LR2-8).
- `.claude/skills/_shared/libraries/page-map/index.ts` — `readPageMap(projectPath)` typed `PageMapEntry[]` (`route`, `unit_id`, `data_file`, `template`, `sources`).
- `.claude/skills/dev-build-emdash/scripts/build-seed.ts` — `urlPattern "/" + templateType + "/{slug}"` (~line 271), `src/data/<name>/*.json` entry scan (~line 390), `dataFamily` (~line 575), written outputs list.
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` — per-family entry-route writes + `routeRules` (~lines 400-430).
- `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts` — `replacedFileFindings` builds replacements from `scan.pagesRouteWritten` + collection families (~line 800).
- `.claude/skills/dev-build-emdash/scripts/fill-local.ts` — page-entry-map records from `data_file` family/slug (~line 450).
- `.claude/skills/dev-build-emdash/scripts/export.ts` — `computeWrittenPaths` (~line 90).
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-entry-route.astro` — handler shape the rest pattern mirrors.
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-sitemap-route.ts` — `resolveEntryPath` (~line 72) reads `url_pattern` from `_emdash_collections` with `/${collection}/{slug}` fallback.
- `.claude/skills/dev-build-astro/kit/emdash/schema-slug.ts` — `toSchemaSlug` throws on `/` (LR2-4: one call on the joined name).
- `.claude/skills/dev-build-astro/scripts/verify-emdash-queries.ts` — `FETCH_IN_LOOP` (~line 255) the recursive walk avoids.
- `.claude/skills/dev-build-emdash/test/write-profile.test.ts`, `test/negative/write-profile/`, `test/helpers/{index,content-fixture,offer-hub}.ts`, `test/fixture/`, `test/landing/` — fixture + negative-variant + convert harness.
- `.claude/skills/dev-build-astro/test/emdash-kit/site/` — kit fixture site whose `sitemap.xml.ts` is byte-equal to the pattern; gains `route-collections.json`.
- `.claude/skills/dev-build-emdash/subroutines/phases/page-assembly.md` — rule-built route-file shape (`[...<param>].astro`, params = route minus slashes, bindings in `.page-map.json` sources).
- `docs/reference-index.md`; `learnings/LESSONS.md` — no matching lesson.

## Decisions

### Classification (criterion 1)

- **D1** — `scanRouteFamilies` keeps today's legacy path untouched and adds a rule-built path. Page-map binding: for each `readPageMap` entry, the bound route file is the `sources` entry that is a `.astro` file under `src/pages/` (first when several). Rule-built mode is active when at least one bound route file is a root rest file `src/pages/[...<param>].astro`. In that mode every root rest file in `src/pages` is classified:
  - SSR first (same precedence as legacy `classifyFamilies`): `existingRouteIsSsr` true AND bound to a template family → `SSR_FAMILY_TEMPLATED`, classified `kept_ssr`. `existingRouteIsSsr` true otherwise → new finding `SSR_REST_ROUTE_CONFLICT` (a server-rendered rest file cannot coexist with the EmDash rest handler), classified `kept_ssr`. Both refuse before writes, so no live conflict.
  - Static and bound entirely to `unit_id`s inside one template composition's `pages[]` → `collection` family (slug `toSchemaSlug(templateType)`); the converter removes the file.
  - Static and bound entirely to entries whose `data_file` lies under `src/data/{_approved/,}{products,categories}/` (optional `_approved/` segment, LR2-6) → `storefront`; the file stays and gets `export const prerender = true` injected (D8) because `output: 'server'` treats it SSR otherwise, which would collide with the handler; probe-recorded coexistence requires the prerendered file.
  - Static and bound to zero entries, mixed members, or members of no template family → `STATIC_FAMILY_NO_TEMPLATE`, classified `kept_ssr` (refuses anyway). The criterion's exemptions hold: dedicated CUSTOM/SECONDARY `.astro` page files are not rest files and never reach this rule; storefront families never reach it because the storefront check runs before it.
- **D2** — `TEMPLATE_NO_ROUTE` (rule-built): a `templates/<type>.json` whose `pages[]` has no member bound in `.page-map.json` fires; detail/fix text updated. `SSR_FAMILY_TEMPLATED` (rule-built): per D1. Legacy keeps today's three conditions byte-for-byte (a legacy `stores` template without `pages[]` still keys members by `src/pages/stores/[slug].astro` presence). In rule-built mode the legacy dir-name `STATIC_FAMILIES` check does not apply; storefront detection is the data-file test in D1.

### Bucket plan (criterion 2)

- **D3** — The scan computes one `buckets` plan consumed by every step (LR2-8). `parent` = route minus last segment, outer slashes stripped (`/bed-bugs` → `""`, slug `bed-bugs`; `/services/termites/amherst-ny` → `services/termites`, slug `amherst-ny`). Pattern `/{slug}` at root else `/<parent>/{slug}`; entry slug = last segment.
- **D4** — Naming: a family's root bucket or its only bucket keeps `family.slug`; every other bucket = `toSchemaSlug([family.slug, ...parentSegments].join("_"))` once (`services/termites` → `service_location_services_termites`, `3d-printing` → `service_location_3d_printing`; `a-b`/`a/b` collide and `validateSeed`'s duplicate check fails `SEED_VALIDATE_FAILED`). Deep custom pages (custom compositions whose `page` has >1 segment) form `pages_<parent>` collections under the same rule with family slug `pages`, sharing the pages field plan. Root custom pages and `/` stay in `pages` (`home`). Candidate order inside a parent: `pages` first at root, then collection name ascending. Buckets hold their member `PageMapEntry`s (entry source for seed and fill-local).
- **D5** — Dedicated page files of deep custom pages are NOT removed: they follow today's kept-route flow (`KEPT_ROUTE_ADAPTED`/`KEPT_ROUTE_DROPPED` + `rewriteStaticRoute`). The seeded `pages_<parent>` entry can be shadowed by its adapted static file, identical to today's root custom-page semantics (a dedicated static file already shadows a `pages` entry at the same route). No new removal rule is introduced; only the bound non-storefront rest files are removed (D8).
- **D6** — Legacy mode also emits buckets (uniform record): one bucket per collection family named `family.slug`, pattern `/<dir>/{slug}`, parent `<dir>`; `pages` bucket pattern `/{slug}` at root when `pagesRouteWritten`. Legacy keeps per-collection `[slug].astro` routes and rules; no `[...route].astro` is written.

### The record (criterion 3)

- **D7** — `route-collections.json`: `{ "parents": { "<parent>": [{ "collection": "<slug>", "pattern": "/<parent>/{slug}" }] } }`, root parent `""`, `pages` first at root; written by `build-seed.ts` beside `static-routes.json` (`src/emdash/`, committed). `{ "parents": {} }` when nothing is served. The seed's `urlPattern`s, handler candidates, `routeRules` and the sitemap all derive from this one plan; the database `url_pattern` is never read for serving.

### Serving (criterion 4)

- **D8** — write-profile on rule-built conversions:
  - writes `src/pages/[...route].astro` from the new kit pattern (one-level imports, no `[COLLECTION]` fill) and removes every non-storefront bound rest file (the collection-family files); removals go through `writeRemovedPaths` like today's about-drop.
  - ensures `export const prerender = true` in kept storefront rest files (insert before closing `---`; absent frontmatter gets one) before `rewriteStaticRoute`; a declared `prerender` is left alone (explicit `false`/unreadable already refused by D1's SSR step).
  - writes one `routeRules` line per bucket PARENT pattern `'/[slug]'` root and `'/<parent>/[slug]'` per non-root parent (deduped by parent: `pages`+`service` at root share `'/[slug]'`) at maxAge 300 / swr 86400; legacy rules unchanged.
  - Legacy conversions: no `[...route].astro`, per-family entry-route writes and rules as today.
- **D9** — New kit file `pattern-emdash-rest-route.astro` → `src/pages/[...route].astro`, mirroring `pattern-emdash-entry-route.astro`: splits `Astro.params.route` (undefined/empty → 404) into parent + last segment, reads `route-collections.json` `parents[parent]` (absent → 404), walks candidates by recursive async `tryEntry(candidates, i)` (never a loop, per `FETCH_IN_LOOP` and the sitemap's `walkCollection` precedent) calling `getEmDashEntry(collection, slug)`; `result.error` throws; first `result.entry` wins; no hit or `entry.data.id === entryIds.home` → 404; cache.set the hit's `cacheHint` plus site/menus/settings hints; never `resolveEmDashPath`; renders `Layout` + `Sections` identically.
- **D10** — `convert-fit.ts` `replacedFileFindings` (rule-built): the replacements list substitutes `src/pages/[...route].astro`/`pattern-emdash-rest-route.astro` and each removed rest file/`pattern-emdash-entry-route.astro` pair; `entryComponents` lookup for removed files uses their bound family's `templateType` key. `src/pages/[slug].astro` is only a replacement in legacy mode (`pagesRouteWritten` stays a legacy fact). All other findings unchanged.

### Other steps (criterion 5)

- **D11** — `build-seed.ts`: family `urlPattern` comes from the bucket, one `CollectionSchemaPlan` per bucket sharing the family's sections; `pages_<parent>` collections reuse `pagePlan`'s fields with their own name/pattern. Rule-built family entries come from the bucket's bound page-map entries (`data_file` read at that path, slug = route last segment), not the `src/data/<name>/*.json` scan; legacy keeps the scan. `dataFamily` accepts the optional `_approved/` segment (`src/data/_approved/products/` → `products`). `static-routes.json` = page-map routes whose `data_file` passes the storefront test. Emits `route-collections.json`.
- **D12** — `fill-local.ts`: route → `{collection, slug}` resolves from `route-collections.json` + `.emdash/seed.json` content: parent+last segment of the route, first candidate collection whose seed entries contain the slug (handler-identical resolution, so `page-entry-map.json` names exactly what the handler serves). `/` → `pages`/`home`. Routes whose parent has no record row (storefront) are skipped like today. The legacy record shape makes this branch uniform.
- **D13** — `export.ts` `computeWrittenPaths` adds `src/pages/[...route].astro` and `src/emdash/route-collections.json`.

### Sitemap (criterion 6)

- **D14** — `pattern-emdash-sitemap-route.ts`: `resolveEntryPath` takes the collection's pattern from `route-collections.json` (collection → pattern index built once from `parents`); a collection absent from the record resolves null and drops out. The `urlPattern ?? /${collection}/{slug}` fallback and the `patterns` map from `_emdash_collections.url_pattern` are deleted. `static-routes.json` handling and `SITEMAP_COLLECTION_COUNT_MISMATCH:static` unchanged (LR2-5). Noindex/canonical filtering unchanged.

### Docs and kit fixture (criteria 1, 4)

- **D15** — `convert.md`: finding-table rows for `TEMPLATE_NO_ROUTE`, `SSR_FAMILY_TEMPLATED`, `STATIC_FAMILY_NO_TEMPLATE` state the rule-built conditions; new `SSR_REST_ROUTE_CONFLICT` row; serving paragraph names the bucket plan, record, handler, removed rest files, storefront prerender.
- **D16** — `kit/README.md`, `kit/quickref.md`, `libraries/emdash-runtime-guide.md` gain the `pattern-emdash-rest-route.astro` line beside the entry-route lines; `pattern-emdash-astro-config.mjs` route-rule comment gains one bucket example. `test/emdash-kit/site/src/emdash/route-collections.json` added matching the fixture's collections (`pages` `/{slug}`, `blog` `/blog/{slug}`, `locations` `/locations/{slug}`, `spring_sale` group offer) so the byte-synced `sitemap.xml.ts` still resolves every collection.

### Fixture and tests (criterion 7)

- **D17** — New `test/fixture-root-routes/` (copied from `test/fixture/`): `src/pages/` = `index.astro`, `404.astro`, `about.astro`, `about/team.astro`, `contact.astro`, `[...service].astro`, `[...service_location].astro`, `[...product].astro`; `src/data/_approved/{services,service_locations,products}/*.json` plus `src/data/pages/*.json`; `src/offers/spring-sale/` + `public/offers/` from `test/landing/`; `inputs/composition-maps` = `custom/{homepage,about,about-team,spring-sale}.json`, `templates/{service.json,service-location.json}` with `pages[]` membership; `.page-map.json` binds every route (offer route unbound, matching offer-hub's model — the source site carries offer data, not offer page files); `dist/` holds the approved build for the new routes. `contact.astro` is the kept adapted static page (`data_file: null`).
- **D18** — New tests:
  - `test/route-buckets.test.ts` — scan/bucket/record assertions on `fixture-root-routes` (parents, names, patterns, `pages` first, slug = last segment); `build-seed` urlPatterns + entry slugs + `route-collections.json` content + `static-routes.json` `/products/skillet`; `write-profile` handler written, bound rest files removed, storefront rest kept with `prerender = true`, `routeRules` lines; `fill-local` `page-entry-map.json` names every converted route with bucket collections and last-segment slugs; `computeWrittenPaths` includes handler + record; name-clash variant fails `SEED_VALIDATE_FAILED`; legacy `fixture` run asserts `route-collections.json` holds `/<dir>/{slug}` rows and today's routes/rules unchanged.
  - `test/negative/write-profile/` variants `ROOT_SSR_FAMILY_TEMPLATED` (`[...service].astro` `prerender = false`), `ROOT_STATIC_FAMILY_NO_TEMPLATE` (rest file bound to non-family member), `ROOT_TEMPLATE_NO_ROUTE` (`templates/blog.json` with `pages` no map member), `ROOT_SSR_REST_CONFLICT` (SSR rest bound to storefront) — asserted via `applyNegative` + `CONVERT_UNFIT` output in `write-profile.test.ts`.
  - `test/served-rest-routes.test.ts` — full convert (write-profile → build-seed → fill-local) over `fixture-root-routes`, `startLocalEmDash`, request every `.page-map.json` route + `/` + offer + `/sitemap.xml` + unknown path (criterion 7); `verify-emdash-queries.ts` exit 0 on the converted project (criterion 4 gate); sitemap assertions incl. record-drop variant (patch `route-collections.json` to remove `service_location_bed_bugs` → `/bed-bugs/amherst-ny` leaves the sitemap while other entries stay — proves record-only resolution, criterion 6); storefront + static + offer priority assertions.
  - `dev-build-astro/test/emdash-kit/baseline.test.ts` — static asserts the pattern file no longer contains the `/${collection}` fallback text (cheap guard beside the served proof).
- **D19** — `Test-Change` trailer on the test commit (existing files touched). Tests committed before product code. Served-run budget ~2-3 min per `import.test.ts` precedent (128 s).

## Criterion → decision → checked condition → case

The sweep over each done-criterion's conditions ("must stay fresh, be retried, be refused, or not happen between"):

- C3/D7 "one record, no second source": the reachable break is a leftover `url_pattern` read in the sitemap or handler → case: D18 record-drop served assertion + baseline static fallback-absence assert. Covered.
- C4/D9 "candidate order, first candidate wins": reachable break = ordering wrong → case: `/bed-bugs` resolves `service/bed-bugs` not `pages` (pages has no such slug anyway — instead assert `/about/team`-class parent hit and root multi-candidate order: place assertion on a slug present only in a non-pages collection… the fixture has no cross-collection slug collision; the record's `pages`-first ordering is asserted in D18's record-content test, and ordering semantics (first candidate) are locked by the record's list order). Condition: root candidate list order `pages` then name-ascending — covered by record assertion.
- C4 "the hit's cache hint applies": `verify-emdash-queries` `SHARED_LOADER_WITHOUT_HINT` fires if the handler lacks `Astro.cache.set` → the gate run inside the served test covers it; a hint-tag response assert is only added if the header is observable without extra machinery.
- C4 "errors throw": covered by handler parity code (design-locked), no served case (would need a failing loader — no cheap real boundary; recorded as code-parity, not a test gap claim).
- C2 "one `toSchemaSlug` on the joined name": reachable break = per-segment validation refusing `3d-printing`/`2024` parents → case: `service_location_3d_printing` parent `3d-printing` asserted in bucket-name test (fixture adds member `/3d-printing/amherst-ny`? — cost: one more page-map row + template page id + data file. Included: unit `printing-amherst-ny`, route `/3d-printing/amherst-ny`, parent `3d-printing` → bucket `service_location_3d_printing`).
- C5 "fill-local maps every converted route": reachable break = `data_file` basename ≠ route slug → the fixture deliberately mismatches: `termites-amherst-ny` entry's data file is `src/data/_approved/service_locations/termites-town.json` while its route slug is `amherst-ny` — proves slug comes from the route, not the filename. Included.
- C6 "null or edited database pattern does not change the sitemap": the record-drop case covers record-only; the DB-pattern direction is proven by the deleted `patterns` map read (baseline static assert + code review — a live DB edit has no cheap real boundary in the local server; recorded honestly).

## Criteria → proof mapping

| # | Criterion | Proof command (planned) | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | Three findings per classification rule; legacy parity; storefront + dedicated-file exemptions; `_approved` test shared with `dataFamily` | `akrogon run-check --name route-findings -- bun test .claude/skills/dev-build-emdash/test/write-profile.test.ts` (new negative variants + existing legacy cases) | minutes | classification changed |
| 2 | Bucket plan, one `toSchemaSlug`, clash → `SEED_VALIDATE_FAILED`, `build-seed` from plan alone | `akrogon run-check --name route-buckets -- bun test .claude/skills/dev-build-emdash/test/route-buckets.test.ts` | minutes | bucket/seed changed |
| 3 | `route-collections.json` per parent, `pages` first, legacy `/<dir>/{slug}`, empty map | `route-buckets` (record assertions, both fixtures) | minutes | record writer changed |
| 4 | Handler recursive walk, errors, hit hint, home+miss 404, rendering parity, removed rest files, per-bucket rules, legacy untouched | `akrogon run-check --name served-rest -- bun test .claude/skills/dev-build-emdash/test/served-rest-routes.test.ts` (includes `verify-emdash-queries` exit 0) + `route-buckets` file assertions | ~3 min | handler/write-profile changed |
| 5 | Fit treats rest files as replaced; `fill-local` maps every route; `export` lists handler + record | `route-buckets` (fill + `computeWrittenPaths` + CONVERT_UNFIT-absence case) | minutes | step readers changed |
| 6 | Sitemap from record only; fallback deleted; unrecorded collection dropped; static kept | `served-rest` (record-drop variant) + `akrogon run-check --name emdash-kit -- bun run test:emdash-kit` (baseline fallback-absence + fixture sync) | ~3 min | sitemap route changed |
| 7 | Documented steps convert the fixture; local server answers every `.page-map.json` route; entry per route; `/products/skillet` static; static + offer 200; sitemap lists C6 set; unknown 404 | `served-rest` | ~3 min | any convert step changed |

`test:emdash-conversion` (whole suite) is the regression net run at implement end; per-criterion focused commands above are the planned proof runs.

## Limits (preserved)

- Collection name > 63 chars fails at seed apply (`INVALID_SLUG`) after conversion writes; no converter refusal (LR2-9).
- Editor-created town pages for services without buckets need re-conversion; admin pattern edits don't rewire handler/sitemap; multi-locale out; already-converted sites out; `resolveEmDashPath` never used for serving.
- A slug later created in two root collections serves the first candidate.
- New limits recorded: a site-authored root `src/pages/[slug].astro` on a rule-built site shadows 1-segment root-bucket paths (treated as a kept static route like today); a static rest file bound to nothing fires `STATIC_FAMILY_NO_TEMPLATE`.

## Test reds recorded at plan.synthesis (check logs)

- `check route-buckets: 1` — 5/5 fail: missing `scan.buckets`, `CONVERT_UNFIT` TEMPLATE_NO_ROUTE under old conditions, `SCHEMA_SLUG_INVALID "_approved"` in old `dataFamily`, missing `route-collections.json`, missing `[...route].astro`/removed rest files/routeRules. Logs: `implementation/check-route-buckets-1794648141860-1855074.log` (final red state), `implementation/check-route-buckets-1794648018789-1843535.log` (first run).
- `check route-findings: 1` — 3/4 new refusal cases fail (expected codes absent); the strengthened `ROOT_TEMPLATE_NO_ROUTE` case fails on its discriminating assertion (`service.json`/`service-location.json` spuriously fire under old conditions). Logs: `implementation/check-route-findings-1794648105614-1854272.log`, `implementation/check-route-findings-1794648090632-1847820.log`. 52 existing tests pass (legacy parity baseline).
- `check served-rest: 1` — beforeAll red: `write-profile` exits 1 `CONVERT_UNFIT` (TEMPLATE_NO_ROUTE ×2) on the rule-built fixture. Log: `implementation/check-served-rest-1794648101542-1854152.log`.
- `check emdash-kit-baseline: 1` — the pattern still reads `url_pattern` and carries the `/${collection}/{slug}` fallback. Log: `implementation/check-emdash-kit-baseline-1794648098370-1854025.log`.

No temporary-edit red probes were needed beyond the above: every checked condition's violating state is the present unimplemented surface, and each case fails on that violation today. The one coincidental pass (ROOT_TEMPLATE_NO_ROUTE under old conditions) was strengthened to discriminate and rerun red. Tests committed at `8457799a1e` before product code (Test-Change trailer).

## Env/credentials

`akrogon status emdash-routes` prints no `Missing:` lines; `readiness.yaml` `env_names: []`. `TEST_EMDASH_FOOTER_LABEL`/`TEST_EMDASH_SENDER_DOMAIN` are set inside test files, not secrets.

## Implementation notes (2026-11-14)

- I1: `build-seed.ts` iterates `templates` and gates on `collectionSlugs.has(template.templateType)`. `templateType` keeps its hyphenated/cased form while collection names are schema slugs; iterating buckets (each carrying its `templateType`) instead of `collectionSlugs` avoids a silent skip when `templateType` is `service-location`. The bucket carries the owning template's `templateType` for its field-plan sections.
- I2: `fill-local` D12 resolution reads `route-collections.json` + `.emdash/seed.json` content (`collection/slug` presence). For the `pages` collection the seed content keys are `pages/about`, `pages/home`, etc. (`collection/slug` key shape already used by `seedDataByKey`).
- I3: `scanRouteFamilies` in rule-built mode must still export `converterWrites` containing the removed rest files and the written `[...route].astro` so `readKeptRoutes`/`importFindings`/`ssrOverwriteFindings`/`dataImportSkips` keep working; `src/pages/[slug].astro` enters `converterWrites` only in legacy mode.
- I4: `replacedFileFindings` `entryComponents` lookup for a removed rest file uses its bound family's `templateType` (the composition-findings collection key), not the schema slug.
- I5: The emdash-kit fixture's `route-collections.json` must list `spring_sale` at root with `/{slug}` (offer collections are root buckets); the fixture `sitemap.xml.ts` is re-synced byte-equal to the edited pattern.
- I6: `pattern-emdash-rest-route.astro` reads the record via `import routeCollections from "../emdash/route-collections.json"` (JSON import, one level deep); the sitemap route imports it at `src/emdash/` depth one (`../emdash/route-collections.json` from `src/pages/`).
- I7: `write-profile` routeRules dedupe by parent pattern (root `pages`+`service`+offer share `'/<parent>/[slug]'` shape only by pattern text; offer rules are literal paths and stay separate lines).
- I8 (2026-11-14, wave regroup): U1∥U2 cannot share a wave — they share `test/route-buckets.test.ts` (test 2 asserts both units' outputs) and U2's write-profile negative tests depend on U1's `route-families`/`convert-fit` changes. U4 depends on both. Regrouped to serial waves {U1}, {U2}, {U4}; every wave holds one unit, so this run is serial-solo under the worker protocol. Offer routes confirmed static (`<slug>.astro`, `<slug>/v/[variant].astro`); no rest-param collision with `[...route].astro`.

- I9 (2026-11-14, B check.repair, F3): the existing add-offer route writer must update and commit `src/emdash/route-collections.json` for the new served offer collection, preserving design Q2's served-route record and brief criterion 6's served indexable entry routes. No database-pattern fallback is added.
