# Implementation Report — config-helper-require

Base: aac40283dedd0dc1d965e7de6b30d4ea018ca723 (origin/main, unchanged)
Committed head: c9833dd4091907ea7822f48e76df7cf93b1bad0a (branch config-helper-require)
Refresh: fetch on origin; leaf already based on current main, no rebase needed.

## Commits on the leaf branch

- `4558fcf5` test(config-helper-require): createRequire helper bindings in fixtures plus red-first criterion tests — fixture flips and red-first runner edits from plan.synthesis (85 files, each with a `Test-Change:` trailer).
- `6012d614` feat(config-helper-require): strict createRequire helper loading via shared analyzer (check 28) — U1.
- `c9833dd4` feat(config-helper-require): migrator helperLoading step and convert-fit require bindings — U2.

## Changed files and reasons

### New

- `.claude/skills/dev-build-astro/scripts/lib/architecture/helper-loading-check.js` — shared `analyzeHelperLoading(config)` / `checkHelperLoading(projectPath)`; exports `HELPER_SPECS` (the four kit .cjs filenames). Babel `sourceType:'module'` analysis of createRequire import, `const require = createRequire(import.meta.url)` binding, per-helper `const <name> = require('./<helper>.cjs')` bindings, and stale findings for ESM helper import / bare `require()` / missing `node:module` import.

### Modified

- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` — Check 28 `HELPER_LOADING_STALE` report wired into `runArchitectureSelfTest` under `--self-test-helper-loading`; `esm-import` negative case added to both pair self-test tables; `checkHelperLoading` exported.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/site-url-check.js` — binding verdict sourced from `analyzeHelperLoading`; ESM import is the named stale finding; `SITE_URL_PAIR_STALE` preserved.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/sitemap-finalizer-check.js` — same binding-via-analyzer change; `hasExactImport` removed from `analyzeConfig`; `SITEMAP_FINALIZER_STALE` preserved.
- `.claude/skills/dev-build-astro/scripts/migrate-to-baseline.js` — `classifyHelperLoadingShape` (absent / esm / migrated / unrecognized; bindingCount > 1 or bare require = unrecognized) wired into `preflight` with `PREFLIGHT_UNRECOGNIZED_SHAPE`; `classifySitemapShape` accepts the `require('./sitemap-finalizer.cjs')` binding (note reworded "binding/call mismatch"); `stepHelperLoading` inserted between `stepSiteUrl` and `stepRouter`, rewriting ESM helper imports (including any earlier steps emitted) into one createRequire block.
- `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts` — `importedNames` gains `const <name> = require('./<helper>.cjs')` resolution driven by `HELPER_SPECS` loaded via `createRequire` from the shared analyzer; `import { createRequire } from "node:module"` added.
- `kit/pattern-astro-config-template.mjs`, `kit/emdash/pattern-emdash-astro-config.mjs`, `kit/README.md`, `subroutines/finalize/page-assembly-finalize.md`, `subroutines/phases/{environment-check,post-build-gate,version-migration}.md` — canonical createRequire form and gate wording.

### Test surfaces (commit 4558fcf5, all with `Test-Change:` trailers)

Fixture `astro.config.mjs` flips to the createRequire form across hooks, dev-build-astro, dev-build-emdash, dev-cf-workers-deploy, and satellite-network fixtures (same bindings, names, order per D7); new fixtures `helper-loading-fixtures/{current,emdash,esm-import,bare-require,no-create-require,missing-create-require-import,unused-helper}`, `site-url-fixtures/esm-import`, `sitemap-finalizer-fixtures/esm-import`, `version-migration/origin-{astro5-esm,migrated,bare-require}`; `version-migration/run.js` red-first additions (`helperLoadingApplied`, new origins, `checkNoop`, `runApply`, `runNoop`); `mpa-navigation/run.js` red-build phase (unset-SITE and sentinel); `emdash-build-site.test.ts` red build; `deploy-core.test.ts` embedded config string flipped.

## Proof results (all through `akrogon run-check`; logs under `implementation/`)

| Command | Commit | Result | Log |
|---|---|---|---|
| `verify-astro-architecture.js --self-test-helper-loading` | c9833dd4 | 0 (7/7 cases) | check-helper-loading-self-test-1793099412037-1867028.log |
| `verify-astro-architecture.js --self-test-site-url` | c9833dd4 | 0 | check-site-url-self-test-1793099412200-1867089.log |
| `verify-astro-architecture.js --self-test-sitemap-finalizer` | c9833dd4 | 0 | check-sitemap-finalizer-self-test-1793099412378-1867152.log |
| `version-migration/run.js` (~17 min) | c9833dd4 | 0 — 10/10 PASS incl. origin-astro5-esm, apply rounds, origin-migrated no-op, origin-bare-require refusal | check-version-migration-1793099630551-1875223.log |
| `mpa-navigation/run.js` (~8 min) | c9833dd4 | 0 — all gates pass; unset-SITE build carries `SITE_URL_MISSING` unmasked; sentinel throw surfaces | check-mpa-navigation-1793104327600-2242922.log |
| `test:cf-workers-deploy` (~98 s) | c9833dd4 | 0 — 567 pass incl. emdash-build-site red build (`require_is_not_defined` false) | check-cf-workers-deploy-1793104591671-2246532.log |
| `convert-fit.test.ts` | c9833dd4 | 0 — 6/6 | check-convert-fit-1793099503863-1870619.log |
| `write-profile.test.ts` (~64 s) | c9833dd4 | 0 — 47/47 | check-write-profile-1793099568008-1870966.log |
| `hooks:selftest` (~39 s) | c9833dd4 | 0 — 4573 pass | check-hooks-selftest-1793105040675-2280690.log |
| `hooks:typecheck` | c9833dd4 | 0 | check-hooks-typecheck-1793099667162-1883217.log |
| `test:emdash-kit` | c9833dd4 | 0 — 130/130 | check-emdash-kit-1793104609542-2253285.log |
| `test:e2e:emdash-kit` (~57 s) | c9833dd4 | 0 — 16/16 | check-emdash-kit-e2e-1793105100897-2323014.log |
| `test:csp-spine` | c9833dd4 | 0 — 20/20 | check-csp-spine-1793104612557-2253950.log |
| `test:sb-mpa-meta` | c9833dd4 | 0 | check-sb-mpa-meta-1793104621864-2254299.log |
| `test:sb-hero-first-paint` | c9833dd4 | 0 | check-hero-first-paint-1793104668516-2255467.log |
| `test:satellite-network` (~5 min) | c9833dd4 | 0 — 159/159 | check-satellite-network-1793104992716-2258900.log |
| `test:satellite-fixture-network` | c9833dd4 | 0 | check-satellite-fixture-network-1793105848250-2340592.log |
| `test:e2e:declared-surfaces` | c9833dd4 | 0 — 5/5 | check-declared-surfaces-e2e-1793105859628-2385882.log |
| `emdash-api.test.ts` | c9833dd4 | 0 — 13/13 standalone | check-emdash-api-unit-1793103601258-2197717.log |
| `akrogon verify` | c9833dd4 | green — receipt d7b164b3-6859-4ac7-b22a-165d61a09f20 | — |

## Inconsistent (retry notes)

- `test:emdash-conversion` full-directory runs (checks-emdash-conversion-*1984813 and *2110776): identical 38 fails, all `fetch failed`/`EMDASH_REQUEST_FAILED`, exit-0-vs-2 misattribution, and fixture `write-profile` USAGE failures — parallel resource contention, no cause in the leaf diff. The same 12-file subset rerun at base `aac40283d` (detached worktree `/tmp/basecheck`, fresh `bun install`) reproduces the identical 80 pass / 6 fail signature with the same failures, including `route-cli launch writes launch.json` and the `content-fixture` write-profile USAGE fails. The files this leaf touches (`convert-fit.test.ts`, `write-profile.test.ts`, `emdash-api.test.ts`) pass standalone at head. Known-red confirmed by base reproduction; the suite is not a configured `checks` command.

## Implementation note

One defect found and fixed during U1: Babel parses `import.meta.url` as `MemberExpression(MetaProperty(import, meta), url)`; `isCreateRequireCall` matches that shape (a bare `MetaProperty` check misses every real call).

## Deferred plan items

- D1: helper spec list lives only in `HELPER_SPECS` inside `helper-loading-check.js`; `convert-fit.ts` and checks consume it.
- D2: `checkNoop` / `runApply` / `runNoop` added to `version-migration/run.js`.

## Known limitations

- Recordings and transcripts quoting the old ESM import stay unchanged (production recordings document the old form).
- SITE resolution order, `.env*` handling, `pattern-gitignore` remain with the blocked `committed-production-site` leaf.

---

## check.fix repairs (2026-10-27)

Repair commits on top of the reviewed head:

- `f133e19d` test: reproduce formatted helper imports surviving migration (B's F1 reproduction)
- `9c46bbf5` fix: rewrite the helper imports recognized by preflight (B's F1 repair — reviewer-B repair commits, recorded in review-B.md)
- `d135e678a` test: build proofs materialize kit template helper loading (A's B-F2 repair)

### B-F2 repair — template-materialized build proofs

`mpa-navigation/run.js` red phase now materializes the real kit config: the fixture ships `kit-config.mjs`, a byte copy of `kit/pattern-astro-config-template.mjs` (drift-checked against the live template when resolvable), plus `page-map-writer.cjs` and `.page-bindings.json`, and the fixture `package.json`/`bun.lock` gained the template's deps (svelte, tailwind, sharp). The red phase runs the template config verbatim: green `astro build` (template builds the fixture), unset-SITE → `SITE_URL_MISSING` unmasked, sentinel → `SENTINEL_CONFIG_HELPER_THROW` unmasked, and the fail-before recording — the same template in the pre-fix ESM-import form fails masked (`require is not defined`, `SITE_URL_MISSING` swallowed). Log: `implementation/check-mpa-navigation-1793107202057-2452278.log` — all phases pass, all 13 gates pass.

`emdash-build-site.test.ts` now splices the `createRequire` helper-loading block extracted from `kit/emdash/pattern-emdash-astro-config.mjs` into both built fixture configs; a template regression to ESM breaks the test with a named error. Log: `implementation/check-cf-workers-deploy-fix-1793107184808-2451687.log` — green build, `SITE_URL_MISSING` unmasked, `require_is_not_defined` false, sentinel surfaces.

`test:sb-mpa-meta` rerun after the fixture change: `implementation/check-sb-mpa-meta-1793107224403-2454615.log` — PASS.

### B-F3 — proof-command correction (plan.synthesis proof-command rule)

- Old command: `bun test --timeout=120000 ./.claude/skills/dev-build-emdash/test/` (single shared process, 54 files).
- New command: the same 54 `*.test.ts` files (exact set `git ls-files`/`find` produces, verified equal to the file list bun ran in the original red log), each run in its own process via `bun test --timeout=120000 ./<file>`, driven by a shell loop printing `=== FILE` / `=== RESULT <file> exit=<n>` per file.
- Reason: shared-process cross-file pollution, not product behavior. `test/launch-sequence.test.ts:971` replaces `globalThis.fetch` (and `Bun.spawn`/`Bun.sleep` just above) and never restores it — every file scheduled after it inherits a fetch that throws `unexpected fetch`, which is why the full-directory run shows 38 fails across unrelated files while each file passes alone. Operator root-caused; the same leak order reproduces at base (`check-emdash-conversion-base-1793111348413-2558784.log`, partial — killed at 40 min).
- Deliberate-break evidence: the leak mechanism above, plus `spine.test.ts` red in the head per-file run and green on its own rerun (`check-spine-file-head-1793113167312-2799406.log`), and `emdash-api`/`route-cli`/`convert-fit` green standalone.
- Same-case equivalence: identical 54 files, same test cases, only process isolation differs.
- Head result: `check-emdash-conversion-perfile-head-1793112974750-2649804.log` — 47/54 files green; reds: build-seed, content-fix-flow, content-update-lock, content-update, import, route-cli (spine red in-run, green on rerun).
- Base result (aac40283d, operator-run, same runner): `check-emdash-conversion-perfile-base-1793112936575-2722545.log` — the identical 6 red files, 48 green. Head's reds are a subset of base's — no leaf-caused regression.
- The fetch leak itself is a pre-existing suite defect owned outside this leaf; recorded for a separate issue seed, not repaired here.

### Post-repair proof

`akrogon verify` on committed head `d135e678a`: green (fresh run, cheap exit 0). B's repaired head verify: receipt fded5ba3 on `9c46bbf5`. Prior green criterion proofs whose inputs are unchanged since their runs (version-migration, cf-workers-deploy full suite, self-tests, convert-fit, write-profile, hooks, satellite-network, emdash-kit, csp-spine, declared-surfaces, hero-first-paint) are retained per the rerun rule; `mpa-navigation` and `sb-mpa-meta` were rerun because this repair changed their inputs.

Committed head now: d135e678a9de15846b48057b4367a0eb4286a624. Base unchanged: aac40283d.
