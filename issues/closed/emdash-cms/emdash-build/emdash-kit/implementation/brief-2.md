# Brief U2: pure kit modules

## 1. Goal

Write the six pure modules plus their unit suites. Plan decision D5; acceptance AC6. `startLocalEmDash` is proven by the U8 e2e run, not here.

## 2. Numbered acceptance criteria

- U2.1: `kit/emdash/worker-redirects.ts` exports `matchWorkerRedirect(url: URL, table: WorkerRedirectTable): { destination: string, status: 301 | 302 | 410 } | null` where `WorkerRedirectTable = { version: 1, rules: [{ source, destination, status }] }`. It strips one trailing slash (except `/`) before lookup and appends the request query string to the destination. Tests: `/old.html` match, off-site target, plain miss returns null, `/legacy-about/` matches the same rule as `/legacy-about`, query string kept.
- U2.2: `kit/emdash/site-settings.ts` exports `EMDASH_SETTINGS_TAG = "emdash:settings"` and `loadSiteSettings(keys)` returning `{ values, cacheHint: { tags: [EMDASH_SETTINGS_TAG] } }`, calling `getSiteSetting` (imported from `emdash`) exactly once per key. Tests stub `emdash` via `bun:test mock.module` and assert per-key calls plus the hint; one assertion reads the module source and fails on any `getSiteSettings(` or `getSiteSettingsWithCacheHint(` occurrence.
- U2.3: `kit/emdash/schema-slug.ts` exports `toSchemaSlug(slug: string): string`, replacing every `-` with `_` and throwing an error whose message starts with `SCHEMA_SLUG_INVALID` unless the result matches `^[a-z][a-z0-9_]*$`. Tests: `spring-sale` to `spring_sale`, `spring_sale` plus role suffix composition, invalid `2-offer` throws.
- U2.4: `kit/emdash/sitemap-builder.ts` exports `buildSitemapUrls(pages, resolver, staticRoutes, homeId)`, `sitemapCacheHint(pages)`, `renderUrlset(urls, origin)`. `CollectionPage = { collection, hint, expectedCount, entries }`; a collection whose entries fall short of `expectedCount` throws `SITEMAP_PARTIAL_WALK`. Builder drops drafts, `site`, noindex and null-resolver (non-canonical) entries, maps the home entry (matched on `dataId`) to `/`, appends static routes. `sitemapCacheHint` unions every walked collection hint including empty ones. Tests: page size 2 with 5 entries passes, early stop throws, each drop case, home at `/`, code routes listed, empty-collection tag included.
- U2.5: `kit/emdash/adapters.ts` exports `menuToNavigation(menu, panels)`, `siteEntryToChrome(entry)`, `blockToSectionProps(block)`, `heroFromEntry(entry)` rebuilding the kit contract shapes (`<field>_alt` siblings become image `alt`). Golden sample in/out tests pin each.
- U2.6: `kit/emdash/local-dev.ts` exports pure `renderLocalWranglerConfig({ localId, port })` returning `main: "../src/worker.ts"`, fixed compatibility date and flags, deployed binding names (`DB`, `SESSION`, `MEDIA`, `IMAGES`, `EMAIL`) with local-only IDs (`database_id` and KV `id` equal `localId`, bucket `<localId>-media`), and `vars.EMDASH_SITE_URL = http://127.0.0.1:<port>`; plus `startLocalEmDash({ projectPath, port, localId })` writing `<projectPath>/.emdash/wrangler.local.jsonc`, spawning `astro dev --host 127.0.0.1 --port <port>` with `EMDASH_LOCAL_WRANGLER_CONFIG` and `SITE` set, returning `{ origin, stop }` where `stop` kills the daemon and removes the file. Tests cover `renderLocalWranglerConfig` exactly (names kept, local IDs only, local origin); `startLocalEmDash` is not unit-tested here.

## 3. Read-first list

- `plan.md` D5, AC6 (leaf folder, read-only reference)
- `.claude/skills/dev-build-astro/kit/contracts.md` (target shapes for adapters)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts` (binding names, worker main)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pre-unpacked sources: `/tmp/emdash-probe/em/package` (emdash 1.0.1) and `/tmp/emdash-probe/cf/package` (@emdash-cms/cloudflare 1.0.1); check the emdash README/src for required wrangler compatibility flags and use what it requires (default `["nodejs_compat"]`), recording the evidence.
- Copy pattern: `.claude/skills/dev-build-astro/kit/section-content.ts` (small pure module style).

## 4. Change list and needed interfaces

This unit owns (no prerequisites): `kit/emdash/worker-redirects.ts`, `kit/emdash/site-settings.ts`, `kit/emdash/schema-slug.ts`, `kit/emdash/sitemap-builder.ts`, `kit/emdash/adapters.ts`, `kit/emdash/local-dev.ts`, and `test/emdash-kit/*.test.ts` for the six modules (all paths under `.claude/skills/dev-build-astro/`).

Signatures are fixed in section 2; keep them exactly. The compatibility date is a fixed literal (use `2026-09-01` unless emdash sources demand otherwise). Consumed output for U7/U8: adapter input/output TS types and `startLocalEmDash` semantics; record both in the report.

## 5. Do-not, reasons and exceptions

- Do not import `emdash` anywhere except `site-settings.ts`: only that module runs against the real package, and the framework repo does not install it. Exception: none.
- Do not unit-test `startLocalEmDash` by spawning: booting astro dev is the U8 e2e run. Exception: none.
- Do not touch `pattern-*` files, scripts, or the fixture: U4/U5/U6/U7 own them. Exception: none.
- Do not invent adapter output shapes: they must mirror `kit/contracts.md` so fixture components take them unchanged. Exception: a mismatch back to A with the contract gap quoted.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: one `emdash` import; no spawn tests; no other units' files; contract-shaped adapters; mismatches come back to A.

## 6. Ordered steps

1. Write all six test files first, run them red. (~12 files, under 48 turns.)
2. Implement `worker-redirects.ts`, `schema-slug.ts` (U2.1, U2.3), run green.
3. Implement `site-settings.ts` with the `mock.module("emdash")` test (U2.2), run green.
4. Implement `sitemap-builder.ts` (U2.4), run green.
5. Implement `adapters.ts` against `contracts.md` shapes (U2.5), run green.
6. Implement `local-dev.ts` with compat values verified from emdash sources (U2.6), run green, then section 7.

## 7. Commands

Run `bun install` at the worktree root first. Resolved changed-test command:

```sh
export AKROGON_BASE=384c2599f50283875587ec62d9128e34dddadc17
bun run hooks:parity && bun run contracts:verify
```

Targeted proof: `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/worker-redirects.test.ts ./.claude/skills/dev-build-astro/test/emdash-kit/site-settings.test.ts ./.claude/skills/dev-build-astro/test/emdash-kit/schema-slug.test.ts ./.claude/skills/dev-build-astro/test/emdash-kit/sitemap-builder.test.ts ./.claude/skills/dev-build-astro/test/emdash-kit/adapters.test.ts ./.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts`. Do not run the full suite.

## 8. Done-when, evidence and report

Done when U2.1-U2.6 hold with pasted results. Record the adapter TS signatures, the compat date/flags plus the source line that justifies them, and the `startLocalEmDash` contract for U8.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
