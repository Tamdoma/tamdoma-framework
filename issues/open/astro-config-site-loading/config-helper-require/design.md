# Design: config-helper-require

## Binding decisions, verbatim

### Check strictness

Source: issues/chart/astro-config-site-loading/forks/check-strictness.md


2026-10-27, operator: "1a"

Strict: only the `createRequire` form passes; the ESM form is a named stale finding. One shared analyzer covers every helper binding in both templates, with the old form as a failing case. Reason: the only way "all the time" holds. Foreclosed: accepting both forms. Cost accepted: existing sites report stale until upgraded.

### Existing-site upgrade

Source: issues/chart/astro-config-site-loading/forks/existing-site-upgrade.md


2026-10-27, operator: "2a - that's through admin-factory-update skill, right?"

Migrator rewrites automatically, idempotent, refusing unrecognized shapes. Operator question answered in the round reply: factory update delivers the migrator, the next dev-build-astro run on the site applies it. Downstream repos are not edited by this chart. Foreclosed: detection-only with hand edits.

### Fresh-clone SITE source

Excluded from this leaf. The committed-production-site leaf owns it. This leaf changes no SITE resolution order, no `.env*` file, no `pattern-gitignore` and no helper bytes.

### Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

How it applies here:
- This is a bug fix. Criteria 1 and 2 are the red-first reproduction. The unset-SITE build shows `require is not defined` before the change and `SITE_URL_MISSING` after.
- Criteria 1 and 2 are proven by a real `astro build`, which proves the template wiring end to end. Criterion 3 and other error-path cases may instead call Astro's installed config loader directly (`astro/dist/core/config/vite-load.js` `loadConfigWithVite`, which runs the native import and then the runner fallback). It is not a public API. Open for the plan: pick the loader call or a build, weighing its upkeep against a build's cost. (A,B) Unit tests of the analyzer cover criterion 4, because analyzer logic is where the check bugs live.
- Every unset-SITE case scrubs process SITE and CF_PAGES_URL and checks for env files, following `dev-cf-workers-deploy/test/emdash-build-site.test.ts` (`{ SITE: undefined, CF_PAGES_URL: undefined }` plus `envFilesIn`). `test:mpa-navigation` builds with `SITE: 'http://localhost'` (`test/mpa-navigation/run.js`), and the migrator injects the same through `defaultSiteEnv`, so neither can show the unset-SITE error as is. (C)
- Reuse the existing runners: `test:mpa-navigation` (real static build, SITE-set case), `test:emdash-kit` and `dev-cf-workers-deploy/test/emdash-build-site.test.ts` (real EmDash build through `buildEmdashProject`), `test:site-url` and `test:sb-sitemap-finalizer` (`verify-astro-architecture.js` self-tests), `test:version-migration` (migrator origins). This leaf builds no new machinery.
- `emdash-build-site.test.ts` asserts `require is not defined` today. That expectation is false after the fix. Delete it with its reason, and replace it with the `SITE_URL_MISSING` expectation.
- Tests read the kit templates and helpers. They keep no hand-copied list of helper names.
- No outside calls, no grants, no live runs.

## Leaf architecture

Owned surfaces, all under `.claude/skills/`:

- `dev-build-astro/kit/pattern-astro-config-template.mjs`: replace the four ESM `.cjs` imports with this block, matching Stopsol commit `ea488f500`:
  ```js
  import { createRequire } from 'node:module';
  // Astro loads this config through Vite's module runner, which has no `require`.
  // Loading the CommonJS helpers with Node's own require keeps their `require` calls working.
  const require = createRequire(import.meta.url);
  const buildOrigin = require('./build-origin.cjs');
  const finalizeSitemapOutput = require('./sitemap-finalizer.cjs');
  const writePageMap = require('./page-map-writer.cjs');
  const resolveSiteUrl = require('./site-url.cjs');
  ```
- `dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs`: the same block for `buildOrigin` and `resolveSiteUrl`. `dev-build-emdash/scripts/write-profile.ts` copies this template. Its negative fixtures (`ASTRO_CONFIG_EXTRA`, `ASTRO_CONFIG_UNREADABLE`) and `dev-build-emdash/test/fixture*/astro.config.mjs` follow the template.
- `dev-build-astro/kit/README.md` and `dev-build-astro/subroutines/finalize/page-assembly-finalize.md`, the only docs that show the ESM helper import, plus `dev-build-astro/subroutines/phases/environment-check.md` (its hand-migration steps copy the template's `resolveSiteUrl` call "including its import" and name the finalizer import shape) and `dev-build-astro/subroutines/phases/post-build-gate.md` (its Check 26/27 lines say the config "imports" the helpers).
- `dev-build-astro/scripts/lib/architecture/`: one shared helper-binding analyzer used by `site-url-check.js` (Check 27, today a regex on `import resolveSiteUrl from './site-url.cjs'`) and `sitemap-finalizer-check.js` (Check 26, today `hasExactImport` counting AST ImportDeclarations). The numbers come from `verify-astro-architecture.js` `reportSitemapFinalizerCheck` and `reportSiteUrlCheck` and from `subroutines/phases/post-build-gate.md`. (B,C) The analyzer resolves each helper binding the config uses to its source: an accepted `require('./<helper>.cjs')` through the `createRequire(import.meta.url)` binding, or the stale ESM import. Today no check covers `buildOrigin` or `writePageMap` loading. The analyzer covers every helper binding.
  - Open for the plan: whether the analyzer runs as its own numbered check or inside Checks 26/27, and the finding wording. The binding decision fixes only that the ESM form fails by name and one analyzer serves every binding.
- `dev-build-astro/scripts/verify-astro-architecture.js` self-tests and `dev-build-astro/test/site-url-fixtures/`, `test/sitemap-finalizer-fixtures/`: the `current` fixtures move to the `createRequire` form. Add one ESM-import fixture per check that must fail. Keep every existing negative fixture failing for its original reason.
- `dev-build-astro/scripts/migrate-to-baseline.js`:
  - `classifySitemapShape` detects the finalizer import with `/from\s*['"]\.\/sitemap-finalizer\.cjs['"]/`. `classifySiteShape` treats any config calling `resolveSiteUrl(` as migrated. Both must accept the `createRequire` form as migrated and see the ESM form as needing the helper-loading rewrite.
  - `stepSitemapFinalizer` and `stepSiteUrl` insert ESM lines through `ensureImport`. They must emit the `createRequire` form instead. `ensureImport` only checks `text.includes(statement)`, so calling it per helper would duplicate `const require`. The rewrite therefore replaces the whole helper-loading block once, not line by line.
  - A new helper-loading step rewrites a config that already calls the helpers through ESM imports, for example Archival and the pre-fix Stopsol shape. Preflight refuses any other helper-loading shape with `PREFLIGHT_UNRECOGNIZED_SHAPE`.
  - Open for the plan: how the new step orders with `stepSitemapFinalizer` and `stepSiteUrl` so that a legacy origin ends with exactly one block.
  - `test/version-migration/origin-*` fixtures move to match. Add one ESM-import origin.
- `dev-cf-workers-deploy/test/emdash-build-site.test.ts`: the red-build expectation becomes `SITE_URL_MISSING`, with the masking comment removed.
  - Open for the plan: `deploy-core.ts` `buildEmdashProject` still records `require_is_not_defined` in the `EMDASH_BUILD_FAILED` halt context. After the fix a kit config never produces it. Keep the field as a diagnostic, or remove it with its test assertion. Either way, `buildEmdashProject`'s halt code and exit behavior stay unchanged.
- Hook fixtures under `.claude/hooks/tests/fixtures/{csp-spine/site,deferred-gates-enable/project,schema-spine/fixture-site}/astro.config.mjs`, `dev-build-astro/test/{declared-surfaces,hero-first-paint/site,mpa-navigation,emdash-kit/site}/astro.config.mjs`, `dev-cf-workers-deploy/test/fixtures/artifact-authority-project/astro.config.mjs` and `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/*/07-project/astro.config.mjs` model kit sites. Each moves to the `createRequire` form when a check or test that reads it judges helper loading. A fixture whose consumer does not judge helper loading may stay as is.
  - Open for the plan: list which consumers judge it.
- `dev-build-emdash/scripts/lib/convert-fit.ts`: `readKitAstroSurface` reads the static kit template. `importedNames` recognizes only `import <name> from '...'`, and `surfaceItems` resolves a bare integration identifier such as `buildOrigin` only through that map. With the `createRequire` block, `kitSurfaceNames` would throw `unreadable kit astro config entry: buildOrigin` on the kit template itself. `importedNames`, or a sibling, must also resolve `const <name> = require('./<helper>.cjs')` bindings, keeping its supported-surface checks on project configs unchanged. (B,C)
- `dev-cf-workers-deploy/test/deploy-core.test.ts` holds a string with the ESM import. Update it only if the analyzer's result changes its expectation.

Consumers relying on changed state:
- `write-profile.ts` copies the EmDash template unchanged. Its byte or shape checks over the copied config must accept the new block.
- `dev-cf-workers-deploy/scripts/deploy-core.ts` loads `checkSitemapFinalizer` from the architecture library and halts deploy prep on its result in `assertSitemapFinalizerPair`. The shared analyzer must keep that export's name and result shape, or this leaf updates `assertSitemapFinalizerPair` and its tests to match. (C)
- Checks 26/27 are run by the post-build gate and `verify-astro-architecture.js`. Downstream sites still on the ESM form will report stale until their next dev-build-astro run applies the migrator. That cost was accepted in the binding decision.

Exclusions:
- Helper `.cjs` bytes stay unchanged. Byte parity in `site-url-check.js`, `sitemap-finalizer-check.js`, `classifySiteShape` and `classifySitemapShape` stays as is. (C)
- No conversion of helpers to `.mjs`.
- Downstream repos (Stopsol, Archival and others) are not edited. Factory update delivers this leaf, and each site's next dev-build-astro run applies the migrator.
- Recordings and transcripts that quote the old import are evidence and stay unchanged.
- Nothing under `issues/`.
