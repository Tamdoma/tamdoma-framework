# Implementation report: test-cleanup-site-build

Base: `23fe386316be7f45e4d79e3eb171c936653a109c` · Head: `7044eeaf6` · 44 files, +1128/−649 across 10 commits.

## Verdicts and mapping table

Full per-row verdict tables with evidence: `implementation/verdicts-u1.md`, `verdicts-u2.md`, `verdicts-u3.md`. Outcome-level judgment remains incomplete under F4. Restored primitives/scaffold/schema-and-data checks and the CF smoke test are `open` and run unchanged; `informational` rows are non-test production code.

### Old → new proof mapping (removed/replaced rows)

| old check | replacement proof | seeded break | catching command | fails-seeded | passes-clean |
|---|---|---|---|---|---|
| `design-bootstrap-image-slots/test/helpers/manifest-validator.mjs` + 2 tests | `manifest-validator.test.js` (Ajv vs `image-manifest.schema.json`) | `drop_path` removed from golden manifest | `bun test ./.claude/skills/design-bootstrap-image-slots/test/manifest-validator.test.js` | yes (re-verified on head: 1 fail) | yes |
| `dev-cf-workers-deploy/test/fixtures/unchanged-output/run-fixtures.ts` | `deploy-core.test.ts` gate-wiring loop over same 31 cases | flipped `01-clean-added-offer/expect.json` | `bun test ./…/deploy-core.test.ts -t 'gate wiring: 01-clean-added-offer'` | yes (re-verified on head: 1 fail) | yes |

## Changed files and reasons (by commit)

- `6df2c0ee6` `dev-cf-pages-deploy/scripts/libraries/halt-codes.ts` — `halt` declared as function (not const arrow): tsc only narrows through `never` on function declarations; this reds `test:migrate-deploy-workers:typecheck` at base (3 strict-null errors in `shutdown-core.ts`, all caused by lost narrowing). Root-cause fix, zero changes needed in shutdown-core.
- `458e5eeef` (U1) — 21 `dev-build-astro/scripts/verify-*` self-test runners converted fail-fast → aggregate-all-failures; `*_FIXTURE_ROOT` env overrides for corrupted-copy runs; `*_SEED_BREAK` seams for inline-case runners (page-map, motion-mount); new `test/runner-reporting/runner-reporting.test.js` (meta-tests: two corrupted cases → both named, exit≠0).
- `abd3a9f5e` (U2) — `test/mpa-navigation/run.js` scopes `BROWSER_CORE_RUNTIME_DIR` to per-run `/tmp/mpa-br-*` and pkills its Chrome (fixes env-dependent script-execution failure from a shared browser-core lock); `run-meta.test.mjs` meta-test.
- `afcbebc1e` (U3) — bsis fixtures updated to schema 1.1.0 + `--canonical-path` contract; manifest-validator replaced with Ajv-vs-schema; `schema-and-data.test.js` deleted; workers-setup fixture creates `project_root` (ENOENT→128 distinction); `unchanged-output/run-fixtures.ts` deleted (redundant with gate-wiring loop); `verify-pitch-motion-mount.js` gained `--self-test` + fixtures.
- `c4f446ab3` (U4) — package.json: 25 new `test:sb-*`/`test:cf-*` registrations; `A && B` chains (`test:motion-coverage`, `test:sitemap-finalizer`, `test:redirect-continuity`) restructured to `bun run --sequential --no-exit-on-error` over named leg entries; all kept owned scripts added to `framework:verify:core`; env seams on `prune-sitemap-noindex.js` and `verify-pitch-motion-coverage.js` (+ aggregation); chain meta-tests added to runner-reporting.

## Commands run and results

| Command | Result | Wall time |
|---|---|---|
| `bun run hooks:parity` (AKROGON_BASE set) | 17 pass, 0 fail | ~2s |
| `bun run contracts:verify` | ok (pre-existing warnings in test-audit-backlink-portfolio only) | ~2s |
| `bun run hooks:selftest` | 2059 pass, 0 fail | 138s |
| 63 owned `bun run <script>` (criterion 1) | all exit 0 | log `implementation/check-repair-B-evidence/summary.txt`; heavy: cf-workers-deploy 237s, e2e 54s, variant-parity 52s, mpa-navigation 23s, version-migration 22s, runner-reporting 20s, cf-pages-deploy 13s |
| Seeded: flip `01-clean-added-offer/expect.json` | `gate wiring` test fails 1; restored → pass | ~6s each |
| Seeded: strip `drop_path` from golden manifest | manifest-validator test fails 1; restored → pass | <1s |
| `bun test ./test/runner-reporting/` (criterion 3) | 29 pass incl. sequential-chain suite and pitch reporting regression | 20s |
| `node test/mpa-navigation/run-meta.test.mjs` (criterion 3) | pass, both gate names in output | 7s |

Baseline log (pre-change, at base SHA): `/tmp/akrogon-1000/test-cleanup-site-bu-a1485cbf784c/baseline/summary.txt`.

## Base-red findings

- `test:emdash-kit` FAIL at base: `site/node_modules` absent in fresh worktree → miniflare can't resolve `workerd`. Repaired by `bun install` inside `test/emdash-kit/site/` (fixture install, existing mechanism in `worker-response.test.ts`); now passes.
- `test:migrate-deploy-workers:typecheck` FAIL at base: strict-null errors from `halt` being a const arrow (never-narrowing lost). Fixed in `halt-codes.ts` at root cause.
- `test:mpa-navigation` env failure in wave-1 worker: shared browser-core profile lock. Fixed by per-run runtime dir (commit `abd3a9f5e`).

## Doc surface

Bootstrap SKILL.md Step 6 follows `kit/quickref.md`; that quick reference now runs `test:sb-bootstrap-image-slots`, covering all nine current test files. No agent definitions affected. `issues/config.yaml` untouched; `framework:verify:fast` not created (verify-aliases owns it).

## Known limitations

- `test:image-prop-wiring` remains inside `hooks:verify:core` (plan note; moving it is verify-aliases scope).
- `test:e2e:emdash-kit` (~54s), `test:mpa-navigation` (~23s), `test:cf-workers-deploy` (~237s) now block in `verify:core` — accepted under design 2c's retained-suite rule; total owned additions ≈6min to merge gate.
- `run-meta.test.mjs` and `run.js` spawn real Chrome; meta-test relies on `pkill -f` on the unique profile path (Linux-only, framework is Linux-only).
- Meta-test leg-prefix assertion tolerates bun's padded `<name> |` column width.
- `test:emdash-kit`/`test:sb-mpa-meta` each run `bun install` on demand; parallel execution of the two once raced — both deterministic green solo.
- CF smoke test remains `open` (self-skips without `CF_SMOKE_TEST=1`); no credential requested.

## Unverified criteria

The four omitted offer-runner aggregation units and outcome-level judgments in F4 remain with A. The unsupported primitives/scaffold/schema-and-data deletions were restored under the missing-evidence rule and are open, unchanged. Criterion 2 now applies to the two remaining replacement batches listed above, both re-proven seeded-red / clean-green during check.repair. Pitch motion-mount reporting is fixed and has a fail-before/pass-after regression test.

## check.repair evidence

Current proof at `7044eeaf6`: all 63 owned scripts and all five configured checks pass. Logs and per-command exit results are in `implementation/check-repair-B-evidence/`. Both retained replacement batches have fresh seeded-red / restored-green logs. Pitch reporting regression was committed failing (`a2407a4bd`) before its fix (`62437a135`). F1 quickref repair is `a1618b8cd`; F3 unresolved-check restoration is `7044eeaf6`. The remaining F2 omitted offer-runner units and F4 outcome audit are handed to A in `review-B.md`.
