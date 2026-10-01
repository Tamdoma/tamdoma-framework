# U11 worker return (landed as lane commit 23d833e90)

Commit: f5cb9f4cc3dea495de0ef017eb9cbea9cfe974aa (cherry-picked clean)

## Delivered (brief-11 C1-C6 hold)

- Both real chains exit 0 with zero issues (main + landing `--offer-slug spring-sale`).
- `run-gates` 16 pass on scratch crawl; e2e 3/3; skill suite 146 pass; kit suite 111 pass.

## Fixes (product bug vs fixture gap, one line of evidence each)

- write-profile bakes `dist/.build-origin.json` origin into route `seo.canonical`/`siteUrl` (product: 57 canonical issues before, 0 after).
- `compressHTML: true` in `pattern-emdash-astro-config.mjs` (product: dev output now byte-matches minified dist).
- `adapters.ts withAlt` derives `/_emdash/api/media/file/<storageKey>` from `meta.storageKey` (product: gallery img was missing).
- `.emdash/seo-plan.json` side channel build-seed to fill-local, PUT as `body.seo` when collection supports seo (product: meta title/description were dropped; canonical excluded so sitemap keeps entries).
- `serveApproved` returns 404 for `/404` body (product: status parity).
- Kit layout gains `MobileNav`, footer uses full nav (product: fixture BaseLayout renders them).
- `export.computeWrittenPaths` includes rewritten static-family routes (product: written_paths completeness).
- Fixture gaps: markdown stripped from data files + dist hand-edited; added `.indexability-intent.json`, `analytics.public.json`, `gtm.js` stub + markup, `/404` bindings/map + kit-shaped 404; `fixture_notes` keeps check-5 anchors unrendered.

## Adjacent edits beyond brief-11 owned list (accepted by A as minimal parity fixes)

- `scripts/fill-local.ts` (seo PUT), `scripts/export.ts` (written paths), `scripts/crawl-compare.ts` (404 status), `pattern-emdash-astro-config.mjs` (compressHTML), plus test assertion updates. No normalizer, CLI, or shape changes.

## Evidence (worker-pasted)

- crawl-compare main: `ok routes=7 issues=0` (~15s); landing: `ok routes=7 issues=0`.
- run-gates both: `16 pass, 0 fail` (~25s each).
- `bun test` dev-build-emdash: 146 pass (275s); kit emdash-kit: 111 pass; e2e 3 passed (46s, via `node node_modules/playwright/cli.js`).
- Section 7 green (contracts warnings pre-existing, unrelated skill).

## Limitations (accepted)

- Fixture `astro build` broken on this stack (astro 7.3.3 + vite 8.3.1 `.cjs` as ESM under node 26/bun); dist hand-maintained.
- Baked canonicals point at source build origin until re-seed.
- `/spring-sale` renders 200 live but outside `.page-map.json`, so not diffed.
