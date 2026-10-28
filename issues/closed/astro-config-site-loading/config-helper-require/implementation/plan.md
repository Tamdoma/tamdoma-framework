# Implementation Brief

Series: `issues/open/astro-config-site-loading/` - parent chart intent and the two upstream bug reports (#421, #422).
Leaf root: `issues/open/astro-config-site-loading/config-helper-require/`
Branch: `config-helper-require`. Test commit landed before product code: `abf8fc15a` (all committed fixture configs, run.js/test.ts red-first edits, new fixtures).

## Inherited Intent Snapshot

- Requested change: every kit-built `astro.config.mjs` binds the kit CommonJS helpers (`build-origin.cjs`, `sitemap-finalizer.cjs`, `page-map-writer.cjs`, `site-url.cjs`; two in the EmDash template) through one `createRequire(import.meta.url)` block, never ESM `import` lines.
- Execution outcome sought: an unset-SITE `astro build` halts with `SITE_URL_MISSING`, a helper sentinel throw halts with its own message, the architecture checks enforce the strict form, and the migrator rewrites ESM-bound origins idempotently.
- Binding decisions (design.md): check strictness "1a" (only `createRequire` passes; ESM is a named stale finding; one shared analyzer); existing-site upgrade "2a" (migrator auto-rewrites, idempotent, refuses unrecognized).
- Root cause (verified in installed `astro/dist/core/config/vite-load.js`): native `import()` of the config throws on any error; Astro retries through Vite's module runner where `.cjs` helpers inlined as ESM have no `require`, so the retried load dies with `require is not defined` at `build-origin.cjs:4` and masks the real error.

## Scope

- `dev-build-astro/kit/pattern-astro-config-template.mjs`, `kit/emdash/pattern-emdash-astro-config.mjs` — the two pattern configs.
- `dev-build-astro/scripts/lib/architecture/{site-url-check,sitemap-finalizer-check}.js` plus new `helper-loading-check.js` — Checks 26/27 binding rules and new Check 28.
- `dev-build-astro/scripts/verify-astro-architecture.js` — Check 28 report, self-test dispatch, exports line.
- `dev-build-astro/scripts/migrate-to-baseline.js` — binding-neutral classifiers and a new `helperLoading` step.
- `dev-build-emdash/scripts/lib/convert-fit.ts` — binding resolution for `require`-bound helpers.
- Docs: `kit/README.md`, `subroutines/finalize/page-assembly-finalize.md`, `subroutines/phases/{environment-check,post-build-gate,version-migration}.md`.
- Test surface committed at `abf8fc15a` (see `## Test Commit`).

## Non-Goals

- Helper `.cjs` bytes: unchanged, byte-parity assertions stay.
- SITE resolution order, `.env*` files, `pattern-gitignore`: owned by the committed-production-site leaf.
- Downstream repos (Stopsol, Archival): factory update delivers; not edited here.
- `deploy-core.ts` `require_is_not_defined` halt-context field: kept as a diagnostic; the test now asserts `false`.
- Recordings/transcripts quoting the old import: unchanged. `schema-spine/recordings/worker/output/site/astro.config.mjs` was flipped by mistake during planning and reverted.
- No new dependency: `@babel/parser`/`@babel/traverse` are already required by `sitemap-finalizer-check.js`.

## Inputs Reviewed

`brief.md`, `design.md`, every live surface under `## Grounding Anchors`, and red-run logs under `implementation/check-*.log` (recorded below per criterion).

## Decisions

- **D1 — One analyzer, one new numbered check.** New module `dev-build-astro/scripts/lib/architecture/helper-loading-check.js` parses the config once (`@babel/parser`, `sourceType: 'module'`) and exports `analyzeHelperLoading(config)` and `checkHelperLoading(projectPath)`. It maps each binding of the four kit helpers to its form: ESM `import`, `require` through the `createRequire(import.meta.url)` binding, or unbound `require` call. `verify-astro-architecture.js` reports it as Check 28 (`HELPER_LOADING_STALE`) and `--self-test-helper-loading` runs `helper-loading-fixtures/`. Checks 26/27 source their binding judgment from `analyzeHelperLoading`. Separate check because `buildOrigin`/`writePageMap` have no pair check to live inside.
- **D2 — Strict binding in Checks 26/27.** `checkSiteUrl` requires `resolveSiteUrl` bound via `require` through the bound `createRequire`; ESM import is the stale-binding finding (code stays `SITE_URL_PAIR_STALE`). `checkSitemapFinalizer` same for `finalizeSitemapOutput` (`SITEMAP_FINALIZER_STALE`). `deploy-core.ts` `assertSitemapFinalizerPair` sees unchanged export names and `{ok, files, message}` shape.
- **D3 — The analyzer judges the bindings the config carries.** Two-helper configs pass when both are `createRequire`-bound; a bound-but-unused helper passes; a config binding none of the four helpers returns `ok`. Findings: each ESM helper import, each bare `require('./<helper>.cjs')`, `createRequire(import.meta.url)` called without the `node:module` import, more than one `const require` binding, `createRequire` imported but never bound while helpers are required.
- **D4 — Migrator: steps keep emitting ESM; one normalizing step owns the final block.** `classifySitemapShape` treats `require(['"].\./sitemap-finalizer.cjs['"])` as the binding. `classifySiteShape` needs no change (classifies on `resolveSiteUrl(`). New regex-based `classifyHelperLoadingShape` runs in preflight (`esm` | `migrated` | `absent` | `unrecognized`; `unrecognized` halts `PREFLIGHT_UNRECOGNIZED_SHAPE` on `astro.config.mjs`). `stepSitemapFinalizer`/`stepSiteUrl` keep `ensureImport`; new `stepHelperLoading` between them and `stepRouter` rewrites every ESM helper import into the single block — one `import { createRequire } from 'node:module';` (merged into an existing `node:module` import when present), one `const require = createRequire(import.meta.url);`, one `const <origName> = require('./<spec>');` per imported binding in original order.
- **D5 — `stepHelperLoading` classifies the live temp-copy text, not the frozen preflight shape**, because steps before it may inject fresh ESM imports. `applied` = it rewrote at least one ESM helper import.
- **D6 — `convert-fit.ts` resolves `require` bindings.** Extend `importedNames` (same `<name> -> specifier` map) with `const <name> = require('./<helper>.cjs')` entries so `surfaceItems` resolves bare `buildOrigin` from the `createRequire` form. The helper set is consumed from `dev-build-astro/scripts/lib/architecture/helper-loading-check.js` via `createRequire` (the `deploy-core.ts` cross-skill precedent), not a copied list. Supported-surface checks unchanged.
- **D7 — Fixture flip rule: same bindings, same names, same order.** Every committed `astro.config.mjs` that ESM-imported kit helpers now binds exactly the names it imported through one `createRequire` block — none added (missing file would throw at config load), none dropped (negatives like `missing-hook-call`, `ASTRO_CONFIG_UNREADABLE` keep failing for their own reason).
- **D8 — New fixtures seeded** at `abf8fc15a`: `helper-loading-fixtures/` (current, emdash, esm-import, bare-require, no-create-require, missing-create-require-import, unused-helper), `esm-import` under both pair-check fixture roots, `version-migration/origin-{astro5-esm,migrated,bare-require}` (ESM origin; fully-migrated no-op origin at astro 7.3.3; bare-`require` origin that must halt unrecognized).
- **D9 — `emdash-build-site.test.ts` and `mpa-navigation/run.js` prove criteria 1–3 with real `astro build`s.** Standing design's open item resolved for the build, not the `vite-load.js` loader call: the runners already exist, install cost is one extra `createFixtureRoot`, and the loader's retry contract is exactly what the proof must exercise end to end.

## Read First

- `dev-build-astro/scripts/lib/architecture/sitemap-finalizer-check.js` — `analyzeConfig` (`hasExactImport`), `checkSitemapFinalizer` result shape, `EXPECTED_FINALIZER_CONTRACT_VERSION`.
- `dev-build-astro/scripts/lib/architecture/site-url-check.js` — the `import\s+resolveSiteUrl` regex binding check.
- `dev-build-astro/scripts/verify-astro-architecture.js` — `runSitemapFinalizerSelfTest`/`runSiteUrlSelfTest` tables, `runArchitectureSelfTest` dispatch, `module.exports` line 1051.
- `dev-build-astro/scripts/migrate-to-baseline.js` — `classifySitemapShape:185`, `classifySiteShape:211`, `ensureImport:421`, `fail`/`halt`, step list ~line 1084, `buildPatch`/`lockfileIn`.
- `dev-build-emdash/scripts/lib/convert-fit.ts` — `importedNames:714`, `surfaceItems`, `astroConfigFindings`, `readKitAstroSurface`.
- `dev-cf-workers-deploy/scripts/deploy-core.ts` — `assertSitemapFinalizerPair`, the `createRequire`-loaded `sitemap-finalizer-check.js` import, `require_is_not_defined` context write.
- `dev-build-astro/test/version-migration/run.js`, `test/mpa-navigation/run.js`, `test/helper-loading-fixtures/` — as committed.
- Installed `astro/dist/core/config/vite-load.js` in any fixture's `node_modules` — the retry contract being fixed.

## Test Commit

`abf8fc15a` lands, before any product code:

- Both pair-check `current` fixtures and all committed kit-model `astro.config.mjs` files flipped per D7: hook fixtures `csp-spine/site`, `deferred-gates-enable/project`, `schema-spine/fixture-site`; `dev-build-astro/test/{declared-surfaces,hero-first-paint/site,mpa-navigation,emdash-kit/site}`; `site-url-fixtures/{current,missing-helper}`; `sitemap-finalizer-fixtures/{current,comment-only-call,decoy-exported-config,misplaced-call,missing-helper,missing-hook-call,stale-helper}`; `version-migration/origin-{astro5,astro6,half-upgraded,missing-scripts,unrecognized-config}`; `dev-build-emdash/test/{fixture,fixture-simple-banner,negative/write-profile/ASTRO_CONFIG_EXTRA/files,negative/write-profile/ASTRO_CONFIG_UNREADABLE/files}`; `dev-cf-workers-deploy/test/fixtures/artifact-authority-project`; `satellite-network/test/fixture-network/sites/site-{1..4}/07-project`.
- `mpa-navigation/run.js`: red-build phase at the top of `main()` — second `createFixtureRoot`, `.env*` absence assertion, unset-SITE `bunx astro build` asserting `SITE_URL_MISSING` and no `require is not defined` (`RED_BUILD_MISSING_SITE_URL_MISSING`, `RED_BUILD_MASKED_ERROR`, `RED_BUILD_UNEXPECTED_PASS`), then sentinel `build-origin.cjs` (`require('node:fs');\nthrow new Error('SENTINEL_CONFIG_HELPER_THROW');`) with a SITE-set build asserting the sentinel (`SENTINEL_MISSING`, `SENTINEL_MASKED`, `SENTINEL_BUILD_UNEXPECTED_PASS`).
- `version-migration/run.js`: `helperLoadingApplied` on positives, `origin-astro5-esm` positive (`cspApplied: false`), `NOOP` (`origin-migrated`), `origin-bare-require` negative, `checkNoop`, `runApply` (two apply rounds on a clone, then `checkSitemapFinalizer`/`checkSiteUrl` on the result, ESM-helper sweep, `createRequire` count exactly 1), `runNoop`.
- `emdash-build-site.test.ts`: red build expects `SITE_URL_MISSING`, `require_is_not_defined` false; sentinel block via `writeFile`; the old `createRequire` proof block removed.
- `deploy-core.test.ts`: `writeNoindexAstroConfig`'s embedded config uses the `createRequire` block.
- New fixture dirs per D8.

## Waves

Two units, one wave each — serial-solo is not required, but each unit depends on the previous.

### Unit U1 — Kit templates, shared analyzer, strict Checks 26/27/28

Owns: `kit/pattern-astro-config-template.mjs`, `kit/emdash/pattern-emdash-astro-config.mjs`, `scripts/lib/architecture/helper-loading-check.js` (new), `scripts/lib/architecture/{site-url-check,sitemap-finalizer-check}.js`, `scripts/verify-astro-architecture.js`, `kit/README.md`, `subroutines/finalize/page-assembly-finalize.md`, `subroutines/phases/{environment-check,post-build-gate}.md`.
Shared test resources: none (self-tests read committed fixture dirs; no shared live fixture).
Prerequisites: none.

Checklist:

- [ ] Flip both pattern files to the `createRequire` block (work already staged in worktree; landing here).
- [ ] Write `helper-loading-check.js`: `analyzeHelperLoading(config)` → `{ createRequire: { imported, bound, count }, bindings, findings }`; `checkHelperLoading(projectPath)` → `{ok, files, message}`; failure code `HELPER_LOADING_STALE`; per D3.
- [ ] `site-url-check.js`: replace the import regex with the analyzer; `resolveSiteUrl` must be in `requireBound` for `./site-url.cjs`.
- [ ] `sitemap-finalizer-check.js`: replace `hasExactImport` with the analyzer equivalent; keep `hasExactBuildDoneCall`, contract version, byte parity.
- [ ] `verify-astro-architecture.js`: `reportHelperLoadingCheck` (Check 28) in the sequence, `runHelperLoadingSelfTest` + `--self-test-helper-loading` flag, `checkHelperLoading` added to `module.exports` (line ~1051). Self-test expectations: current/emdash/unused-helper true; esm-import/bare-require/no-create-require/missing-create-require-import false.
- [ ] `runSiteUrlSelfTest`/`runSitemapFinalizerSelfTest` tables: add `['esm-import', true, false]`; `current` stays `[..., true, true]` against the flipped fixture.
- [ ] Docs: the four files above as already edited in the worktree (wording: "binds through `createRequire`", the Check 28 line, `environment-check.md` rules 3B-2/3C-3).

Verify: `akrogon run-check --name site-url-self-test -- node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-site-url`, same with `--self-test-sitemap-finalizer` and `--self-test-helper-loading` — all `[PASS]` (seconds).

### Unit U2 — Migrator helper-loading step, convert-fit bindings

Owns: `scripts/migrate-to-baseline.js`, `subroutines/phases/version-migration.md`, `dev-build-emdash/scripts/lib/convert-fit.ts`.
Shared test resources: none.
Prerequisites: U1 — `version-migration/run.js::runApply` asserts `checkSitemapFinalizer`/`checkSiteUrl` pass on the rewritten clone (P2's strict binding must exist first), and D6 requires `helper-loading-check.js` to exist for convert-fit to consume.

Checklist:

- [ ] `classifySitemapShape`: binding detector matches `from './sitemap-finalizer.cjs'` or `require('./sitemap-finalizer.cjs')`.
- [ ] `classifyHelperLoadingShape` per D4; wire into preflight; `unrecognized` halts `PREFLIGHT_UNRECOGNIZED_SHAPE` naming `astro.config.mjs`.
- [ ] `stepHelperLoading(configPath)` per D4/D5, inserted after `steps.siteUrl` and before `steps.router`; `report.steps.helperLoading` populated.
- [ ] `version-migration.md`: the two inserted lines (work staged).
- [ ] `convert-fit.ts` per D6.
- [ ] Confirm `origin-bare-require` halts `PREFLIGHT_UNRECOGNIZED_SHAPE` and leaves the tree byte-identical.

Verify: `akrogon run-check --name version-migration -- node .claude/skills/dev-build-astro/test/version-migration/run.js` — all PASS (minutes); `akrogon run-check --name convert-fit -- bun test --timeout=120000 ./.claude/skills/dev-build-emdash/test/convert-fit.test.ts` and `./.claude/skills/dev-build-emdash/test/write-profile.test.ts` — all pass (seconds/minutes).

## Criteria Proof Map

| # | Criterion (brief) | Observation that proves it | Boundary / before→after | Command | Size | Rerun trigger |
|---|---|---|---|---|---|---|
| 1 | Static-kit unset-SITE build halts `SITE_URL_MISSING`, no `require is not defined`; SITE-set build passes | `mpa-navigation/run.js` red-build phase: unset-SITE build output contains `SITE_URL_MISSING` and not `require is not defined`; main suite then passes | real `bunx astro build` on a clean fixture clone; before: `require is not defined` at `build-origin.cjs:4` (masked); after: `SITE_URL_MISSING` | `node .claude/skills/dev-build-astro/test/mpa-navigation/run.js` | minutes (fixture install + build + e2e gates) | rerun on any change to kit patterns, helpers, checks, or mpa fixture |
| 2 | Same for the EmDash template through `buildEmdashProject` | `emdash-build-site.test.ts`: red build's `DeployHalt` carries `SITE_URL_MISSING`, `require_is_not_defined` is `false`; SITE-set build passes | real spawned build via `buildEmdashProject`; before: message `require is not defined`, context true; after: `SITE_URL_MISSING`, false | `bun test --timeout=120000 ./.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts` | minutes (real install + build) | rerun on pattern-emdash config, deploy-core, or emdash fixture change |
| 3 | Helper sentinel throw surfaces its own message | `mpa-navigation` sentinel block (`SENTINEL_MISSING`/`SENTINEL_MASKED`) and `emdash-build-site.test.ts` sentinel block | a throwing `build-origin.cjs` with a leading `require('node:fs')`; before: masked as `require is not defined`; after: `SENTINEL_CONFIG_HELPER_THROW` | same two commands as criteria 1/2 | minutes | same as 1/2 |
| 4 | Check 28 passes `createRequire`; ESM is named stale; existing negatives still fail | `--self-test-helper-loading` fixture table; `--self-test-site-url`/`--self-test-sitemap-finalizer` with `esm-import` rows failing and every pre-existing negative failing for its reason | static analysis of committed fixture configs; before: flipped `current` fails `SITE_URL_PAIR_STALE`/`SITEMAP_FINALIZER_STALE` and `esm-import` rows pass; after: `current` passes, `esm-import` fails named | `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-helper-loading` (+ the two pair self-tests) | seconds | rerun on analyzer, checks, or fixture changes |
| 5 | Migrator rewrites ESM to one block, idempotent, refuses unrecognized | `version-migration/run.js`: `origin-astro5-esm` applies `helperLoading` + `astro.config.mjs` in `changedFiles`; `runApply` two rounds end with pair checks green and `createRequire` count 1; `origin-migrated` is a no-op with `comparison.pass`; `origin-bare-require` halts `PREFLIGHT_UNRECOGNIZED_SHAPE` | the migration transaction on temp copies; before: `createRequire` origins halt `partial finalizer shape`, `helperLoading` step absent; after: ESM origin ends in one block, no-op origin untouched, bare-require refused | `node .claude/skills/dev-build-astro/test/version-migration/run.js` | minutes (install+build per origin) | rerun on migrator, checks, or origin fixture changes |
| 6 | convert-fit reads `buildOrigin` etc. from the `createRequire` form | `convert-fit.test.ts`: flipped `fixture` produces zero findings; `write-profile.test.ts` 47 pass; negatives keep `ASTRO_CONFIG_UNREADABLE`/`ASTRO_CONFIG_EXTRA` | `convert-fit` static analysis of the kit template and flipped fixtures; before: `ASTRO_CONFIG_UNREADABLE: cannot identify integration entry buildOrigin`; after: zero findings | `bun test --timeout=120000 ./.claude/skills/dev-build-emdash/test/convert-fit.test.ts` (+ `write-profile.test.ts`) | seconds/minutes | rerun on convert-fit, analyzer, or fixture flips |
| 7 | No kit template, migrator output, or builder instruction emits an ESM helper import | grep sweep over kit/, subroutines/, migrate-to-baseline.js emission helpers, plus `runApply`'s ESM sweep on the applied clone | text-level; before: patterns/README/phase docs and `ensureImport` emitted ESM; after: none | `grep -rn "import \(buildOrigin\|finalizeSitemapOutput\|writePageMap\|resolveSiteUrl\) from '\./" .claude/skills/dev-build-astro/{kit,subroutines,scripts}` returns nothing | seconds | rerun on doc or migrator-emission change |

Red evidence (each logged via `akrogon run-check`, logs under `implementation/`):

- C1: `check-red-mpa-redbuild-1793098123258-1809019.log` — red-build phase runs before the flip lands; later suite fails `astro-architecture` gate against the flipped fixture under ESM-only checks.
- C2: `check-red-emdash-build-1793097778857-1780512.log` — pre-rewrite expectation failed when temporarily flipped.
- C4: `check-red-site-url-1793098105551-1808580.log`, `check-red-sitemap-finalizer-1793098105734-1808647.log` — `[FAIL] SITE_URL_PAIR_STALE`/`SITEMAP_FINALIZER_STALE` on flipped `current`; `check-red-helper-loading-1793098224353-1813615.log` — flag absent.
- C5: `check-red-version-migration-1793098618681-1825330.log` — `helperLoading` `undefined`, `astro.config.mjs` absent from `changedFiles`, four `createRequire` origins halt `PREFLIGHT_UNRECOGNIZED_SHAPE`, `origin-bare-require` already correctly halts.
- C6: `check-red-convert-fit-1793098132979-1811003.log` (2 fails: `ASTRO_CONFIG_UNREADABLE` on `buildOrigin`), `check-red-write-profile-1793098235777-1813676.log` (20 fails, same cause).

Decision-condition cases (skill §conditions): the conditions each decision can reachably break — D1's "ESM named stale" is case-covered by `esm-import` fixtures; D3's "unbound require refuses" by `bare-require`/`no-create-require`/`missing-create-require-import`; D3's "unused binding passes" by `unused-helper`; D5's "steps injecting ESM get normalized" by `origin-astro5-esm` apply rounds 1–2; D7's "negatives fail for their own reason" by the unmodified negative fixture table; D2's "`deploy-core.ts` consumer shape" by `assertSitemapFinalizerPair` type-check (`bun run hooks:typecheck` + `test:cf-workers-deploy`). Each was shown red above or is structurally impossible to break silently: a check that stopped finding ESM would flip `esm-import` to PASS in the self-test table.

## Doc Checklist

- `.claude/skills/dev-build-astro/kit/README.md` — step-3 binding wording (edited).
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` — page-map binding wording (edited).
- `.claude/skills/dev-build-astro/subroutines/phases/environment-check.md` — 3B-2/3C-3 wording (edited).
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` — 26/27 wording plus Check 28 line (edited).
- `.claude/skills/dev-build-astro/subroutines/phases/version-migration.md` — preflight shape list plus step list (edited).
- No other agent or human doc references the ESM helper-import form (grep-verified over `.claude/`).

## Constraints

- Framework-contract change only; helper `.cjs` bytes, SITE resolution order, `.env*` handling, `pattern-gitignore` untouched.
- ESM form is a named stale finding everywhere; accepting both forms is foreclosed (decision 1a).
- Migrator refuses unrecognized helper-loading shapes; never normalize silently (decision 2a).
- `checkSiteUrl`, `checkSitemapFinalizer`, `buildEmdashProject`, `runBringUp` export names and result shapes preserved.
- Do not revert `abf8fc15a` or the staged product edits; the committed tests are the red evidence.

## Verification

The `akrogon run-check` commands in the Criteria Proof Map plus `bun run hooks:typecheck`. Broader sweeps after both units land:

- `akrogon run-check --name mpa-navigation -- node .claude/skills/dev-build-astro/test/mpa-navigation/run.js`
- `akrogon run-check --name cf-workers-deploy -- bun run test:cf-workers-deploy`
- `akrogon run-check --name emdash-conversion -- bun test --timeout=120000 ./.claude/skills/dev-build-emdash/test/`
- `akrogon run-check --name emdash-kit -- bun test ./.claude/skills/dev-build-astro/test/emdash-kit/`
- `akrogon run-check --name satellite-network -- bun test ./.claude/workspaces/seo/satellite-network/test/`
- `akrogon run-check --name hooks-fixtures -- bun test ./.claude/hooks/tests/`
- `akrogon run-check --name sb-hero-first-paint -- node .claude/skills/dev-build-astro/test/hero-first-paint/run.js`

## Acceptance Criteria

Per `brief.md` 1–7, as mapped in the Criteria Proof Map.

## Done Means

U1 and U2 complete, every proof command exits 0, `bun run hooks:typecheck` passes, and the red logs above reproduce as stated against the pre-product base.

## Risks And Open Questions

- R1: `checkSitemapFinalizer`'s `hasExactBuildDoneCall` requires exactly one finalizer call in the single default export; `decoy-exported-config`/`misplaced-call` must keep failing for that reason after the analyzer swap — the self-test table asserts it.
- R2: `mpa-navigation`'s red-build phase adds one fixture install + two builds to an already-long suite; accepted because criteria 1/3 need a real unset-SITE build, not the loader call.
- R3: `origin-migrated`'s regenerated `bun.lock` pins astro 7.3.3; a future `astro-baseline.mjs` bump requires re-pinning the fixture — maintenance note only.
- R4: cross-skill `createRequire` of `helper-loading-check.js` from `convert-fit.ts` follows the `deploy-core.ts` precedent; if the module path proves awkward the fallback is a local binding scan reading the same four-helper constant exported by the analyzer — a copied literal list is not acceptable.

## Grounding Anchors

- `dev-build-astro/kit/pattern-astro-config-template.mjs`, `kit/emdash/pattern-emdash-astro-config.mjs` — canonical forms.
- `dev-build-astro/scripts/lib/architecture/{site-url-check,sitemap-finalizer-check}.js` — binding judgment being replaced.
- `dev-build-astro/scripts/verify-astro-architecture.js` — self-test dispatch, `report*` shape, `module.exports:1051`.
- `dev-build-astro/scripts/migrate-to-baseline.js` — `classifySitemapShape:185`, `classifySiteShape:211`, `ensureImport:421`, step list ~1084.
- `dev-build-emdash/scripts/lib/convert-fit.ts` — `importedNames:714`, `surfaceItems`, `astroConfigFindings`, `readKitAstroSurface:694`.
- `dev-cf-workers-deploy/scripts/deploy-core.ts` — `assertSitemapFinalizerPair`, `require_is_not_defined` context, cross-skill `createRequire` precedent at :136.
- `dev-build-astro/test/{version-migration,mpa-navigation,helper-loading-fixtures,site-url-fixtures,sitemap-finalizer-fixtures}/` — test surface at `abf8fc15a`.
- `_shared/libraries/fixture-install/index.mjs` — `createFixtureRoot` used by red builds.
