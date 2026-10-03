# Plan: emdash-kit

Direct synthesis (debate off). Brief and design agree; no conflicts found. Design would win on conflict.

## Read-first

- `.claude/skills/dev-build-astro/kit/astro-baseline.mjs` (pin pattern to extend)
- `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs` (static config to mirror, not edit)
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` (layout base)
- `.claude/skills/dev-build-astro/kit/pattern-sitemap-finalizer.cjs` (what the emdash config drops)
- `.claude/skills/_shared/schemas/section-shape-contract.ts` (13 roles; sole block-map source)
- `.claude/skills/dev-cf-workers-deploy/data/wrangler-emdash-version.txt` (single wrangler pin, `4.143.1` at base)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts` (binding names `DB SESSION MEDIA IMAGES EMAIL`, worker main `./src/worker.ts`)
- `learnings/history/2026-09-13-bun-test-path-needs-dot-slash.md` (run `bun test ./...` with `./` prefix)
- `learnings/history/2026-09-13-leaf-artifacts-authoritative-checkout.md` (artifacts go to the registered checkout, not the worktree `issues/` tree)

Live facts used: `emdash@1.0.1` and `@emdash-cms/cloudflare@1.0.1` both exist on npm; `@astrojs/cloudflare@14.3.3` peers `astro ^7.2.0` + `wrangler ^4.125.0` (pin `4.143.1` satisfies it); `@astrojs/react@7.0.0` peers react 17/18/19; `@playwright/test 1.63.0` is a framework devDependency; `blocked-by emdash-deploy-profile` is already merged so the pin file exists at base.

## Decisions

- D1: `EMDASH_BASELINE` pins exact versions (no ranges): `emdash` and `@emdash-cms/cloudflare` equal (start at `1.0.1`), `@astrojs/cloudflare` 14.x with peer `astro ^7.2.0`, `@astrojs/react` 7.x, `react`/`react-dom` one exact 19.x, `wrangler` exactly the content of L4's pin file. Implementation resolves the exact numbers by installing astro 7.3.3 from `ASTRO_BASELINE` plus the set in a scratch dir with zero peer warnings (S8), then freezes them. Two committed tests guard drift: fixture `package.json`+`bun.lock` resolve to exactly these versions, and `EMDASH_BASELINE.wrangler` equals the pin file.
- D2: `generate-emdash-block-map.ts` reads `SECTION_SHAPE_VOCABULARY` as its sole source and applies this fixed mapping: `hero` gets `blockType: null` plus page fields; every image field gains a sibling `<field>_alt` string field; repeater item text becomes a Markdown `text` field; `related-links`, `child-listing`, `service-area-grid` keep only text fields; every other role gets `blockType: <role>` with its contract fields. Output row shape is `{ role, blockType, pageFields, fields: [{ name, type, required, markdown? }] }`. `--check` regenerates and byte-compares against `kit/emdash/block-map.json`.
- D3: `verify-emdash-seed.ts` is a TypeScript module exporting `checkSeed(seed, mode, registry)` and `checkSelectOptions(fields)` over the REST field shape `{slug, type, validation}`; the CLI (`<seed.json> --mode setup|fill [--registry <block-registry.ts>]`) is a thin wrapper. Detection: non-string select option → `SEED_OPTION_NOT_STRING`; setup seed containing `content`, `redirects` or `menus` → `SETUP_SEED_HAS_CONTENT`; block type absent from registry → `BLOCK_RENDERER_MISSING`; routable collection without `seo` in `supports` → `SEO_NOT_ENABLED`; routable `site` collection or quick-create on → `SITE_COLLECTION_ROUTABLE`.
- D4: `verify-emdash-queries.ts` uses the TypeScript compiler API over `src/**/*.{ts,astro}`; for `.astro` files it extracts the frontmatter fence and parses that as TS. Path classifies the file: `src/pages/**` is a route, `src/layouts/**` a layout, `src/components/**` a component. Detection: `Astro.cache.set` outside `src/pages/**` → `CACHE_SET_OUTSIDE_ROUTE`; route rendering menu/`site`/settings without the matching `...WithCacheHint` loader or kit settings loader and without `Astro.cache.set` in its frontmatter → `SHARED_LOADER_WITHOUT_HINT`; any `getSiteSettings(` or `getSiteSettingsWithCacheHint(` call → `SITE_SETTINGS_BATCH_READ`; any `Astro.locals.emdash.db` read → `LOCALS_DB_READ`; `getEmDashCollection` without explicit `limit` → `UNBOUNDED_LISTING`; `where` filter on an ID array → `ID_ARRAY_FILTER`; per-entry fetch inside a loop → `FETCH_IN_LOOP`.
- D5: All testable logic lives in pure kit modules (`worker-redirects.ts`, `site-settings.ts`, `sitemap-builder.ts`, `schema-slug.ts`, `local-dev.ts`, `adapters.ts`); `pattern-*` files are thin wiring. Unit tests import the pure modules only, never `.astro` patterns.
- D6: The fixture site (`test/emdash-kit/site/`) is checked in as literal files copied from the patterns with fixed test values (setup seed, fill seed, two `pages` entries, one family collection with two entries, one hyphenated-slug offer collection with variant, one empty routable collection, `site` entry, menu, file-like redirect, one image, `wrangler.jsonc` with a deployed-style `EMDASH_SITE_URL`). No automated pattern↔fixture drift test; the seed/query checks plus the e2e run prove the fixture.
- D7: `local-dev.ts` splits pure `renderLocalWranglerConfig({localId, port})` from effectful `startLocalEmDash({projectPath, port, localId})`, which writes `<projectPath>/.emdash/wrangler.local.jsonc`, spawns `astro dev --host 127.0.0.1 --port <port>` with `EMDASH_LOCAL_WRANGLER_CONFIG` pointing at it and `SITE` set to the local origin, and removes the file plus stops the daemon on `stop()`. `site/.gitignore` ignores `.emdash/` so runs never dirty git status.
- D8: The e2e run is one spec file with no playwright config, mirroring the satellite specs: `playwright test <spec> --trace=on --output=<evidence>` (headless Chromium default, video off by default). Evidence goes to `test/emdash-kit/.e2e-evidence/`, ignored by a `test/emdash-kit/.gitignore` entry.
- D9: `pattern-package.emdash.json` holds the full dependency block derived from `EMDASH_BASELINE` plus the `astro` entry from `ASTRO_BASELINE`, with `@astrojs/sitemap` absent. One test asserts deep equality against the baselines.
- D10: `kit/emdash/labels/en.json` and `hr.json` are flat maps keyed by block/field slug, the label catalogs the conversion reads.
- D11: `kit/README.md` and `kit/quickref.md` each gain one usage line per new pattern; `libraries/emdash-runtime-guide.md` describes when each pattern is used and cites check codes by name without restating their logic.
- D12: Criterion 1 (static kit byte-unchanged) has no committed test; its proof is the `git diff --stat` command at review time, since it asserts worktree-diff state, not file content.

## Needed interfaces

Consumed by `emdash-conversion`, `emdash-offer-join`, `emdash-content-fixes`, `emdash-launch`:

- `checkSeed(seed: EmDashSeed, mode: "setup" | "fill", registry: ReadonlySet<string>): SeedIssue[]`
- `checkSelectOptions(fields: readonly SchemaField[]): SeedIssue[]` where `SchemaField = { slug: string, type: string, validation?: { options?: unknown } }`
- `toSchemaSlug(slug: string): string`, throws `SCHEMA_SLUG_INVALID` unless `^[a-z][a-z0-9_]*$` after `-`→`_` replacement
- `EMDASH_BASELINE: { emdash, emdashCloudflare, astroCloudflare, astroReact, react, reactDom, wrangler }` (all exact strings)
- `renderLocalWranglerConfig(input: { localId: string, port: number }): LocalWranglerConfig`
- `startLocalEmDash(input: { projectPath: string, port: number, localId: string }): Promise<{ origin: string, stop: () => Promise<void> }>`
- `loadSiteSettings<K>(keys: readonly K[]): Promise<{ values: Pick<SiteSettings, K>, cacheHint: { tags: ["emdash:settings"] } }>` with `EMDASH_SETTINGS_TAG = "emdash:settings"`
- `matchWorkerRedirect(url: URL, table: WorkerRedirectTable): WorkerRedirect | null`
- `buildSitemapUrls(pages, resolver, staticRoutes, homeId): string[]`, `sitemapCacheHint(pages): CacheHint`, `renderUrlset(urls, origin): string`
- `block-map.json` rows plus `labels/<lang>.json`
- Project files the patterns read: `src/emdash/entry-ids.json` (`{ home, site, offers }`), `src/emdash/worker-redirects.json`, `src/emdash/security-headers.json`, `src/emdash/static-routes.json` (`{ routes }`), `src/emdash/block-registry.ts`

## Acceptance criteria

- AC1: `kit/emdash/` holds every owned surface; both kit indexes list each with one usage line; diff stat shows no other static kit file changed.
- AC2: `EMDASH_BASELINE` pins exact versions, installs clean with astro 7.3.3, fixture lockfile matches, wrangler equals the L4 pin.
- AC3: block-map `--check` passes on the committed map, fails on a hand edit, and the map meets the five shape rules.
- AC4: seed check passes the fixture seeds and fails each of the five codes on fixtures.
- AC5: query check passes the fixture and fails each of the seven codes on fixtures.
- AC6: unit tests cover redirect match, settings loader, adapters, sitemap builder, slug normalizer, local wrangler render.
- AC7: Playwright run proves routing, SEO head, headers, Image markup, media cache, flat sitemap + collection 404, sitemap refresh after publish/noindex/delete, offer slug routing, real 404, local-origin naming with byte-unchanged `wrangler.jsonc`, fresh-ID empty site, admin branding, `latest: null`.
- AC8: `skills:scan`, `hooks:typecheck`, `framework:verify` pass with both new scripts registered.

## Ordered checklist

1. Add `EMDASH_BASELINE` to `kit/astro-baseline.mjs`; resolve exact versions via a scratch clean install; write `kit/emdash/pattern-package.emdash.json` plus the two drift tests. (AC2)
2. Write pure modules `worker-redirects.ts`, `site-settings.ts`, `schema-slug.ts`, `sitemap-builder.ts`, `adapters.ts`, `local-dev.ts` with their `bun test` suites. (AC6)
3. Write `scripts/generate-emdash-block-map.ts`, generate `kit/emdash/block-map.json`, add `labels/en.json` + `labels/hr.json`, prove `--check` both ways. (AC3)
4. Write `scripts/verify-emdash-seed.ts` with exported functions, add one negative fixture per code under `test/emdash-kit/negative/seed/`, add the `{value,label}` REST unit test. (AC4)
5. Write `scripts/verify-emdash-queries.ts`, add one negative fixture per code under `test/emdash-kit/negative/queries/`. (AC5)
6. Write the `pattern-*` config, worker, middleware, route, layout, sections, and image files. (AC1)
7. Build `test/emdash-kit/site/` from the patterns; prove both checks pass on it. (AC4, AC5)
8. Write `test/emdash-kit/e2e.spec.ts`; prove every AC7 claim with trace evidence. (AC7)
9. Update `kit/README.md`, `kit/quickref.md`, add `libraries/emdash-runtime-guide.md`, register `test:emdash-kit` + `test:e2e:emdash-kit` in root `package.json`. (AC1, AC8)
10. Run the full verification map below. (AC8)

## Docs affected

- Agent doc `.claude/skills/dev-build-astro/kit/README.md`: one usage line per new pattern.
- Agent doc `.claude/skills/dev-build-astro/kit/quickref.md`: one usage line per new pattern.
- Agent doc `.claude/skills/dev-build-astro/libraries/emdash-runtime-guide.md` (new): when each pattern is used, check codes cited by name.
- Human docs: none affected.

## Verification map

| Criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| AC1 | `git --no-pager diff --stat -- .claude/skills/dev-build-astro/kit/` shows only `README.md`, `quickref.md`, `astro-baseline.mjs` among pre-existing files, plus new `kit/emdash/` | Accidental static-kit edit that changes declined-blueprint builds | seconds | Any kit file edit |
| AC2 | scratch `bun install` of astro 7.3.3 + `EMDASH_BASELINE` set shows zero peer warnings; `bun test ./test/emdash-kit/baseline.test.ts` | Version drift, range pins, wrangler/L4 pin mismatch | minutes | Any baseline or fixture dependency edit |
| AC3 | `bun .claude/skills/dev-build-astro/scripts/generate-emdash-block-map.ts --check`; rerun after a one-line hand edit to `block-map.json` expecting non-zero | Hand-edited map, generator/source drift, shape-rule break | seconds | Any generator, map, or contract edit |
| AC4 | `bun .../verify-emdash-seed.ts ./test/emdash-kit/site/seed-setup.json --mode setup` and `--mode fill` on the fill seed (exit 0); each `negative/seed/*` fixture exits non-zero with its code; `bun test ./test/emdash-kit/seed.test.ts` | Bad select options, content in setup seed, missing renderer, SEO off, routable `site` | seconds | Any seed script or seed-shape edit |
| AC5 | `bun .../verify-emdash-queries.ts ./test/emdash-kit/site` (exit 0); each `negative/queries/*` fixture exits non-zero with its code | Cache tags lost in components, stale settings batch, `locals.db` reads, unbounded/ID-array/loop fetches | seconds | Any query script or fixture route edit |
| AC6 | `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/` (all unit suites) | Redirect miss, settings batch reuse, adapter shape drift, sitemap walk gaps, slug/ID mismatch, local config leak | seconds | Any pure-module edit |
| AC7 | `bun run test:e2e:emdash-kit` (Playwright, headless Chromium, trace on, no video); trace left under `test/emdash-kit/.e2e-evidence/` | Broken route, wrong SEO head, missing headers, bad image markup, wrong media cache, sitemap override miss, stale sitemap, offer 404, deployed-URL leak, dirty `wrangler.jsonc`, non-empty fresh ID, branding miss | minutes | Any pattern, fixture, or local-dev edit |
| AC8 | `bun run skills:scan`, `bun run hooks:typecheck`, `bun run framework:verify` | Skill-shape break, type error, any repo-wide contract break | minutes | Any file edit before done |

Not a slow-run leaf: nothing calls Cloudflare, so no restart boundaries are needed.

## Open limitation

Local runs cannot prove edge-cache purge (needs a real Cloudflare zone): the e2e run proves sitemap content changes after publish, noindex, and delete, but the warm-sitemap refresh timing is proven by `emdash-launch` criterion 8 on the deployed site. Same deferral applies to the settings-edit purge timing (10 s proof in `emdash-launch` acceptance) and to `/_image` resize bytes, whose local URL points at the deployed domain per probe S3 limits.

## Dependency and credentials

- `blocked-by emdash-deploy-profile` is already merged; its pin file exists at base with `4.143.1`, so execution needs no ordering and reads the file as ground truth.
- Credentials: none. This leaf never reads env. The agency variables named in the design (`<LABEL>_EMDASH_FOOTER_LABEL`, `<LABEL>_EMAIL_SENDER_DOMAIN`, `<LABEL>_EMDASH_ADMIN_EMAIL`) are filled by `emdash-conversion` and `emdash-launch`, so no env presence check applies here.

## Implementation notes (2026-09-30)

- N1 refines D2: block-map `blockType` keeps the plain role string (for example `body-prose`); `hero` keeps `blockType: null`. Collection-scoped slug derivation stays solely in `toSchemaSlug`. The design fixes the row shape but not the blockType format, and deriving slugs in the generator would duplicate the single rule.
- N2 refines D4: `SHARED_LOADER_WITHOUT_HINT` fires iff a `src/pages/**` file contains `getMenu(` or `getEmDashEntry(` with first argument `"site"` or `getSiteSetting(` without `loadSiteSettings`, and contains no `Astro.cache.set` in its frontmatter. `FETCH_IN_LOOP` is a `getEmDash*` call inside a loop or `forEach`/`map` callback (AST ancestors). `ID_ARRAY_FILTER` is a `where:` initializer containing an array literal.
- N3: fresh worktrees have no `node_modules`; run `bun install` at the worktree root before any test. Playwright Chromium is already in `~/.cache/ms-playwright`; no browser download needed.
- N4: the e2e spec imports kit `.ts` through Playwright's TS transform; site deps install from the committed lockfile.
- Verified import surface (emdash@1.0.1 and @astrojs/cloudflare@14.3.3 tarballs, unpacked under `/tmp/emdash-probe/` as `em/` and `cf/`): loaders (`getEmDashEntry`, `getEmDashCollection`, `getMenu`, `getMenuWithCacheHint`, `getSiteSetting`, `getSeoMeta`) from `emdash` root; `getDb` from `emdash/runtime`; `Image` from `emdash/ui`; integration default from `emdash/astro`; `github` from `emdash/auth/providers/github`; `d1`/`r2` from `@emdash-cms/cloudflare`; `cloudflareEmail` from `@emdash-cms/cloudflare/plugins/cloudflare-email`; worker default plus `createScheduledHandler` plus `PluginBridge` from `@emdash-cms/cloudflare/worker`; `cacheCloudflare` from `@astrojs/cloudflare/cache`; adapter accepts `configPath`; astro 7 `routeRules` is `Record<string, { maxAge?, swr?, tags? }>`; seed `SeedFile` carries `version: "1"` with `collections[]`, `blockTypes[]`, `menus[]`, `redirects[]`, `content`; EmDash config takes `toolbar: false`, `updateCheck: false`, `authProviders[]`, `admin { siteName, logo, favicon, footerLabel }`.

## Implementation notes (2026-09-30, repair R1)

- R1 refines the U2 adapter contract: EmDash field slugs are lowercase snake_case (`^[a-z][a-z0-9_]*$`) while composition-data-v1 section props are camelCase, so `blockToSectionProps` and `heroFromEntry` translate snake_case keys to camelCase on output (`cta_text` to `ctaText`, `media_path` to `mediaPath`, `_alt` folding before translation). Fixture components take camelCase-only props. Reason: without translation every converted component would need rewritten props; the adapter is the single bridge.
- R2 repairs the U7 fixture: the offer route is parametric (`src/pages/[offer_slug].astro`, proving `entryIds.offers[toSchemaSlug(slug)]` on a real param); a static `src/pages/about.astro` serves the second pages entry; `pages` and `spring_sale` are routable with `urlPattern /{slug}` (offer entry gains slug `spring-sale`) so the sitemap walk covers them and the home-by-ID path is live; `static-routes.json` keeps only the code route `/spring-sale/v/alt` (`buildSitemapUrls` does not dedupe, so walked URLs must leave the static list). Fallback if seed-apply or boot rejects routable: revert to non-routable plus static `["/", "/spring-sale", "/spring-sale/v/alt"]` and report the error.

## Implementation notes (2026-09-30, repair R3)

- R3 adds `kit/emdash/pattern-live-config.ts` (`src/live.config.ts`, one `_emdash` live collection via `emdashLoader()` from `emdash/runtime`). It is absent from the design's owned surfaces, but the U7R boot smoke proved every loader throws `LiveCollectionError` without it, so the conversion must write it and the kit owns the pattern. Recorded as a design gap for review; AC1 (every named surface present) still holds.
- R4 records the U7R fallback as final: routable `pages`/`spring_sale` is rejected at emdash 1.0.1 (`validateSeed` demands a slug on every content entry of a routable collection, and any slug breaks the `data.id === homeId` home mapping). `pages`/`spring_sale` stay non-routable; `/`, `/about`, `/spring-sale` come from `static-routes.json`; the walk covers `locations`/`blog`. The U8 noindex proof therefore targets a `locations` entry.

## Implementation notes (2026-09-30, repair R5)

- R5a: the sitemap route reads noindex from SQL (`SELECT content_id FROM _emdash_seo WHERE collection = ? AND seo_no_index = 1` per walked collection, batched with the counts) and drops walked entries whose `data.id` is in the set, in the route before `buildSitemapUrls`. Reason (verified in emdash 1.0.1 `src/loader.ts` + `src/content-list-query.ts`): `foldedSeoSelect` runs only on the single-entry path, so walked entries never carry `data.seo` and the builder's noindex check cannot fire for them. The builder is unchanged.
- R5b: every content route passes `siteUrl: Astro.site?.origin` to `getSeoMeta` (verified in emdash 1.0.1 `src/seo/index.ts`: canonical emits only from explicit `seo.canonical` or `siteUrl + path`). The 404 route keeps `canonical: null` by design.

## Implementation notes (2026-09-30, check.fix R6)

- R4 is reversed by finding B-F3 (verified in emdash 1.0.1 `src/seed/apply.ts:1018`: slugged entries get persisted ULIDs, the loader matches slug or ID, `data.id` carries the persisted ID). Fixture `pages`/`spring_sale` are routable with `urlPattern /{slug}`; the e2e setup records persisted home/offer ULIDs into `entry-ids.json` post-fill and restores the committed bytes in `afterAll` (the import-recording step, same contract as conversion); `static-routes.json` keeps code routes only. The locked design (routable collections, home by recorded ID) stands; only the R4 note was wrong.
- N2 is revised by finding B-F7: `ID_ARRAY_FILTER` covers array literals and in-file `const`/`let` identifiers initialized to array literals (`as const` unwrapped, scope-correct). Imports, call returns and member access are a documented ceiling, not coverage.
- D2 is extended by findings B-F5/B-F6 (verified: EmDash `repeater` type with `validation.subFields`, no nesting; `blocks` is not a reserved field slug): contract `X[]` paths group by `X` into `{name, type: "repeater", required, items: [{name, type, required, markdown?}]}`; `blocks[].shape` is preserved as a `shape` sub-field and shape-only groups are omitted; the three text-only roles keep scalar text fields; hero `pageFields` is `string[]` (design interface) with full defs in `fields[]`; `_alt` folding and camelCase translation apply inside repeater rows. Markdown sub-fields render via the existing Markdown parsing per locked 3a.
- R5a is extended by finding B-F2: the sitemap route also reads `seo_canonical` and drops walked entries whose explicit canonical differs from the rendered URL (trailing-slash-insensitive); self-canonical entries stay.
- B-F1: `matchWorkerRedirect` returns absolute destinations (`new URL(rule.destination, url)`) with request params appended via URL ops; the worker adds the missing `ExportedHandler` type import (finding A-F1).
- B-F9 is not repairable in this leaf: every `framework:verify` failure reproduces identically at clean base (evidence in the implementation report), and unrelated-area edits are out of scope. Per the recorded standing interpretation (learnings 2026-09-13, red-baseline check), AC8 is satisfied via no-new-errors: biome reports 0 errors on this diff, and every other chain step passes.

## Implementation notes (2026-09-30, check.fix R7)

- R5a refined by recheck finding F2-query: `isCanonicalLocal` compares origin + trailing-slash-normalized pathname + query string; the hash is ignored (fragments never reach the server). Query-different canonicals drop; also covered by giving the e2e elsewhere-canonical post a query string.
- N2 refined by recheck finding F10: array-identifier resolution uses a true lexical scope chain (each block, function body, and source file is a scope; parameters live in their own function scope). Unrelated declarations cannot silence an outer prohibited query; legitimate inner scalar shadows stay silent.
- F9 status: B's recheck rejects the red-baseline-lesson reading and requires passing verification or a lifecycle-owner policy change. Neither is obtainable from this seat (unrelated-area repairs are out of scope and explicitly disclaimed by the finding; no operator channel exists in this environment). Code repair is complete on every other finding; F9 awaits lifecycle adjudication with full base-parity evidence in the implementation report.
