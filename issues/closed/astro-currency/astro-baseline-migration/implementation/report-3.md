# Report 3: version-migration fixtures + CI runner

Changed files and reasons:
- `.claude/skills/dev-build-astro/test/version-migration/origin-astro5/` (new): 5.18.2 origin; ViewTransitions layout, legacy `z` from `astro:content`, `experimental.csp` with googletagmanager allowlist, preload Analytics, committed bun.lock. Scripts omit `preview` so the merge step applies.
- `.claude/skills/dev-build-astro/test/version-migration/origin-astro6/` (new): 6.4.7 origin; ClientRouter layout (6.4.7 removed ViewTransitions, verified against the published package), legacy `z`, no CSP block (6.4.7 strict config rejects `experimental.csp`; dropped per brief), committed bun.lock.
- `.claude/skills/dev-build-astro/test/version-migration/origin-missing-scripts/` (new): astro dep, no `scripts.build` → PREFLIGHT_NO_BUILD_SCRIPT naming package.json.
- `.claude/skills/dev-build-astro/test/version-migration/origin-half-upgraded/` (new): astro 7.3.3 + stable security.csp + split `z`, ViewTransitions left in layout → MIGRATION_ORIGIN_UNBUILDABLE (7.3.3 has no ViewTransitions export, verified).
- `.claude/skills/dev-build-astro/test/version-migration/origin-unrecognized-config/` (new): literal `site: 'https://example.com'` → PREFLIGHT_UNRECOGNIZED_SHAPE naming astro.config.mjs.
- `.claude/skills/dev-build-astro/test/version-migration/run.js` (new): per-fixture snapshot (file list + sha256), engine invoke (dry-run), asserts applied reports (routes/sitemap/forms pass, analytics non-skipped with 1 loader hit per nav on both sides, routing note, exact step matrix + changed-file sets) and halt codes + byte-identical trees for negatives. PASS/FAIL per fixture, non-zero exit on failure.
- `.claude/skills/dev-build-astro/test/version-migration/package.json` (new): `{"private": true, "type": "module"}` marker so run.js loads as ESM under the commonjs root.
- `package.json` (root): one line — `"test:version-migration": "node .claude/skills/dev-build-astro/test/version-migration/run.js"`.
- Both origins use finalizer + resolveSiteUrl (migrated state, byte-equal kit helpers) so those steps are no-ops; the legacy shapes are covered by the engine's own transform checks. Build `format: 'file'` so the engine's static server can serve every route.

Tests run:
- `bun run test:version-migration` — green twice. Output: PASS origin-astro5 (applied, 4 files), PASS origin-astro6 (applied, 3 files), PASS origin-missing-scripts (PREFLIGHT_NO_BUILD_SCRIPT:package.json), PASS origin-half-upgraded (MIGRATION_ORIGIN_UNBUILDABLE), PASS origin-unrecognized-config (PREFLIGHT_UNRECOGNIZED_SHAPE:astro.config.mjs); all trees byte-identical after run.
- Standalone: `bun install && SITE=http://localhost bunx astro build` green in origin-astro5 and origin-astro6; origin-half-upgraded build fails standalone with the same MISSING_EXPORT (proves the defect, not the runner).
- `AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d bun run hooks:parity` — 17 pass, 0 fail. `bun run contracts:verify` — ok (only pre-existing backlink-portfolio warnings).

Known limitations:
- Analytics uses `<link rel="preload" as="script">` for the gtag/js URL instead of a `<script src>`: executing real gtag.js intermittently emits extra sampled diagnostic transport (/td, /a), which breaks the engine's exact per-navigation comparison (~1 extra hit per 10-20 loads observed). Preload emits exactly one request per navigation with no execution, so parity is structural. Documented in the component comment.
- Fixture Analytics has no `gtag('config')` call (page_view transport intentionally absent) for the same determinism reason; consent-granted defaults are still emitted to dataLayer.
- Sitemap-finalizer and site-URL migrations are no-ops on both origins (already-migrated shapes); those steps are covered by the engine's own transform checks, not these fixtures.

Unverified criteria: none.
