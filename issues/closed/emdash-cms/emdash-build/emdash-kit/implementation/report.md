# Implementation report: emdash-kit (slot A)

Base: `384c2599f50283875587ec62d9128e34dddadc17`
Head: `9d4b48231d82a3a57ed7f72c0baa8615187dc856`
Mode: delegated, 9 units + 2 repairs in 5 waves (U1/U2/U3, U4/U5/U6, U7, U8/U9 with U8 mismatch, U7R, U8R). All worker worktrees removed.

## Changed files and reasons (112 files, +9808)

- `kit/astro-baseline.mjs` (U1): appended `EMDASH_BASELINE` (emdash 1.0.1, @emdash-cms/cloudflare 1.0.1, @astrojs/cloudflare 14.3.3, @astrojs/react 7.0.0, react/react-dom 19.3.0, wrangler 4.143.1; proven by a scratch npm install with zero peer warnings).
- `kit/emdash/` — 14 patterns, 6 pure modules, package block, block map, labels (U1/U2/U3/U6, A live-config): config/worker/middleware/live-config patterns, 7 route patterns, layout/sections/image patterns, worker-redirects, site-settings, schema-slug, sitemap-builder, adapters, local-dev, pattern-package.emdash.json, block-map.json (13 rows), labels/en+hr.json.
- `kit/README.md`, `kit/quickref.md` (U9): one usage line per new item. These plus `astro-baseline.mjs` are the only pre-existing kit files changed (AC1).
- `scripts/{generate-emdash-block-map,verify-emdash-seed,verify-emdash-queries}.ts` (U3/U4/U5): generator with `--check`, seed checker (`checkSeed`, `checkSelectOptions`, 5 codes), query checker (TS compiler API, 7 codes).
- `libraries/emdash-runtime-guide.md` (U9): per-pattern usage, codes cited by name.
- `test/emdash-kit/` — 12 unit suites, 12 negative fixtures (5 seed + 7 query), `site/` fixture project (~50 files: routes, components, data, 3 seeds, package.json + committed bun.lock, wrangler.jsonc with deployed-style URL), `e2e.spec.ts`, `.gitignore` (U4/U5/U7/U7R/U8R).
- Root `package.json` (U9): `test:emdash-kit`, `test:e2e:emdash-kit` (2 lines only).

A-direct commits: `pageFields: null` for non-hero rows (plan interface), live-config pattern + `emdash-env.d.ts` ignore.

## Commands run with results

- `bun run test:emdash-kit` → 91 pass, 0 fail, 12 files (2.4s). Leaf unit suite, green.
- `bun run test:e2e:emdash-kit` → 11 pass (34s). Full AC7: routing+SEO head, headers, image markup, media cache, flat sitemap + 5 collection-404s, publish/noindex/delete refresh, offer slug, real 404, local-origin naming + byte-identical wrangler.jsonc, admin branding + `latest: null`, fresh-ID empty site. Traces: `.claude/skills/dev-build-astro/test/emdash-kit/.e2e-evidence/*/trace.zip` (gitignored).
- `git diff <base> --name-only -- kit/ | grep -v kit/emdash/` → only README.md, astro-baseline.mjs, quickref.md (AC1).
- `generate-emdash-block-map.ts --check` → exit 0 clean, exit 1 after one-line hand edit (AC3).
- Seed/query checkers on `site/` → both `ok`, exit 0 (AC4/AC5); every negative fixture exits 1 with its code.
- `bun run skills:scan` → compliant=90, failures=0. `bun run hooks:typecheck` → clean. `bun run hooks:parity` → 17 pass. `bun run contracts:verify` → ok. Biome scoped to new files → 0 errors.
- `bun run framework:verify` → red ONLY on pre-existing base failures (each reproduced identically on clean-base worktrees of `384c2599f`): hooks:selftest 2 tests (flaky, passed in one full run), lint 17 errors (hooks/infrastructure, integrations/verify.ts, biome.json), secret-env-index (.env.example drift from L4), and 6 suites (cf-workers-deploy, satellite-vocabulary-enums, render-satellite, renderer-colour, audit-satellite-network, satellite-update-discard). All other ~60 chain steps pass. Additionally `/tmp` has machine-wide inode exhaustion (shared host; 94–100%); leaf verification used `TMPDIR` redirect where needed.
- `git status` after all runs → clean (only committed paths).

Wall time (minutes+): framework:verify 1m33s; hooks:selftest 1m58s; verify-chain sweep ~6m total; e2e 34s.

## Known limitations

- Routable `pages`/`spring_sale` impossible at emdash 1.0.1: seed-apply demands a slug on every entry of a routable collection, and any slug breaks the `data.id === homeId` home mapping (R4 fallback final: non-routable + static `/`, `/about`, `/spring-sale`; walk covers `locations`/`blog`).
- Sitemap noindex comes from a SQL read of `_emdash_seo`, not walked `data.seo` (list loader never selects SEO; verified in emdash source). Builder unchanged.
- Sitemap pattern imports `sql` from `kysely` (transitive via emdash; resolves under flat installs, no public count API exists).
- Fixture `$media` seeds download one PNG from upload.wikimedia.org (e2e fill needs network).
- `e2e.spec.ts` carries a Bun/Node shim plus an `underBun` guard (bun matches `*.spec.ts`; Playwright APIs absent under bun).
- `test:emdash-kit` is registered, not wired into `framework:verify:core` (criterion requires registration only).
- No `.env` values used; leaf never reads env.

## Unverified criteria

- None for AC1–AC8: all hold with the evidence above. `framework:verify` as a single command stays red on the pre-existing base failures listed above; nothing in that set touches this leaf's diff (diff is dev-build-astro + package.json only).

## Findings for sibling leaves

- `emdash-conversion`: block-map `blockType` is the plain role string; field slugs in the map are camelCase vocabulary, NOT valid EmDash slugs — slugify (lowercase/snake) when writing schema; adapters translate snake_case back to camelCase at read time. `checkSeed`/`checkSelectOptions`/`toSchemaSlug` are importable. Registry contract: default or single named export of an object literal; keys are renderer names. Project mapping: kit `*.ts` to `src/emdash/*`, routes per U6 report depths, JSON data imported relatively. `src/live.config.ts` (pattern-live-config) is mandatory or every loader throws `LiveCollectionError`.
- `emdash-launch`: warm-sitemap refresh timing, 10 s settings-purge proof, and `/_image` resize bytes are deferred here as designed (criterion 8/acceptance).
- `emdash-offer-join`: call `checkSelectOptions` on REST field plans before first write; name offer collections/block types via `toSchemaSlug`.

## Repair round 1 (check.fix)

Reviewed heads: `9d4b48231` (A: 1 Fix + 1 Nit; B: 9 Fix). Repair head: `cb52861740f3da93e9778365ec84107678137de9`.

- R-A: matcher returns absolute destinations with URL-op query merge; worker + fixture copy gain the `ExportedHandler` type import (A-F1); new Miniflare worker-response test (301 + adapter-miss) using the pinned wrangler toolchain; tsc probe clean with negative control.
- R-B: repeater grouping in the block map (shape preserved, shape-only groups omitted, text-only scalars kept), hero `pageFields: string[]` with defs in `fields[]`, adapter per-row fold/camelCase, `withAlt` null passthrough (A-N1), seed blockTypes/values as repeaters, fixture FAQ/gallery/prose components on contract arrays, seed checker descends into `validation.subFields`, round-trip test (2-FAQ, 2-image gallery, sub-blocks).
- R-C: `ID_ARRAY_FILTER` resolves in-file array identifiers scope-correctly (new negative file); guide + layout comments limit the no-canonical claim to 404.
- R-D: sitemap drops canonical-divergent entries (`isCanonicalLocal` + unit tests); `pages`/`spring_sale` routable with slugs; e2e records persisted IDs post-fill, restarts same `localId`, restores placeholders (status-asserted); static routes down to `["/spring-sale/v/alt"]`; entry routes pass hero; Hero guards empty H1; `marked` declared in fixture deps; e2e at 15 tests (entry H1s, repeater content, canonical exclusion, noindex on about + home, `/home` 404).
- A micro-repairs: element access (`ids[0]`) exempt from `ID_ARRAY_FILTER` (red-green proven); explicit e2e `beforeAll` timeout (cold runs exceeded the 30s hook default — reproduced twice, green after); `noEmptyPattern` suppression on the hook signature.

Verification at repair head: unit 106 pass; e2e 15 pass cold (51.5s) and warm (42.4s) with traces; both checkers + block-map check exit 0; scans/typecheck/parity/contracts green; biome error-level clean across all 44 changed TS/MJS files; `git status` clean.

B-F9 stands as lifecycle-owned: all `framework:verify` failures reproduce identically at clean base, unrelated-area edits are out of scope, and the repo's recorded red-baseline interpretation (learnings 2026-09-13) scopes AC8 to no-new-errors, which holds (0 biome errors on this diff, all other chain steps green).

## Repair round 2 (check.fix)

Re-reviewed head: `cb5286174` (B recheck: F2-query incomplete, F10 repair-introduced, F9 held). Repair head: `7ba3588b7e0a56dce296ba4e4fa615f90f6479bc`.

- R2-A: `isCanonicalLocal` compares origin + normalized pathname + query (hash ignored); unit tests for query-drop/query-equal/hash-ignored; e2e elsewhere-canonical carries a query.
- R2-B: lexical scope chain for array bindings (block/function/file scopes, params in own function scope, `var` hoisted to function); exit-1 fixtures for the unrelated-param and unrelated-block repros, exit-0 fixture for legitimate inner scalar shadows.
- A: e2e same-origin query-canonical post (`/blog/e2e-query` with `?view=print` canonical) asserted absent from the sitemap with its head naming the canonical.

Verification at repair head: unit 111 pass; e2e 15 pass cold (47.9s) with traces; query checker exit 0 on `site/`; parity/contracts/scan green; biome error-level clean on the spec; `git status` clean.

F9 unchanged: still lifecycle-owned (see round-1 note).
