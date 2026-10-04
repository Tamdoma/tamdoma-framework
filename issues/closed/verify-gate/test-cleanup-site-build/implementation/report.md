# Implementation report: test-cleanup-site-build

Base: `23fe386316be7f45e4d79e3eb171c936653a109c` · Head: `37134335d` · 57 files, +1577/−727 across 15 commits.

## Verdicts and mapping table

Full per-row verdict tables with evidence: `implementation/verdicts-u1.md`, `verdicts-u2.md`, `verdicts-u3.md`. Current scenario judgments are in verdicts-u5/u6/u7. Test-local workflow models, doc-literal checks without agreement evidence, schema/version pins without complete replacement proof, axis vocabulary, scaffold prose and the CF smoke test are open and run unchanged. Real script boundaries remain kept. Passing local models does not verify agent adherence to page-assembly, forms-declaration, privacy or scoping procedures.

### Old → new proof mapping (removed/replaced rows)

| old check | replacement proof | seeded break | catching command | fails-seeded | passes-clean |
|---|---|---|---|---|---|
| `design-bootstrap-image-slots/test/helpers/manifest-validator.mjs` + 2 tests | `manifest-validator.test.js` (Ajv vs `image-manifest.schema.json`) | `drop_path` removed from golden manifest | `bun test ./.claude/skills/design-bootstrap-image-slots/test/manifest-validator.test.js` | yes (re-verified on head: 1 fail) | yes |
| `dev-cf-workers-deploy/test/fixtures/unchanged-output/run-fixtures.ts` | `deploy-core.test.ts` gate-wiring loop over same 31 cases | flipped `01-clean-added-offer/expect.json` | `bun test ./…/deploy-core.test.ts -t 'gate wiring: 01-clean-added-offer'` | yes (re-verified on head: 1 fail) | yes |
| `schema-and-data.test.js` exact weight pins | registry-key, positive-integer and minimum-weight assertions | rename a weight key to `not-a-pattern` | `bun test ./.claude/skills/design-bootstrap-image-slots/test/schema-and-data.test.js` | yes | yes |

## Changed files and reasons (by commit)

- `6df2c0ee6` `dev-cf-pages-deploy/scripts/libraries/halt-codes.ts` — `halt` declared as function (not const arrow): tsc only narrows through `never` on function declarations; this reds `test:migrate-deploy-workers:typecheck` at base (3 strict-null errors in `shutdown-core.ts`, all caused by lost narrowing). Root-cause fix, zero changes needed in shutdown-core.
- `458e5eeef` (U1) — 21 `dev-build-astro/scripts/verify-*` self-test runners converted fail-fast → aggregate-all-failures; `*_FIXTURE_ROOT` env overrides for corrupted-copy runs; `*_SEED_BREAK` seams for inline-case runners (page-map, motion-mount); new `test/runner-reporting/runner-reporting.test.js` (meta-tests: two corrupted cases → both named, exit≠0).
- `abd3a9f5e` (U2) — `test/mpa-navigation/run.js` scopes `BROWSER_CORE_RUNTIME_DIR` to per-run `/tmp/mpa-br-*` and pkills its Chrome (fixes env-dependent script-execution failure from a shared browser-core lock); `run-meta.test.mjs` meta-test.
- `afcbebc1e` (U3) — bsis fixtures updated to schema 1.1.0 + `--canonical-path` contract; manifest-validator replaced with Ajv-vs-schema; `schema-and-data.test.js` deleted; workers-setup fixture creates `project_root` (ENOENT→128 distinction); `unchanged-output/run-fixtures.ts` deleted (redundant with gate-wiring loop); `verify-pitch-motion-mount.js` gained `--self-test` + fixtures.
- `c4f446ab3` (U4) — package.json: 25 new `test:sb-*`/`test:cf-*` registrations; `A && B` chains (`test:motion-coverage`, `test:sitemap-finalizer`, `test:redirect-continuity`) restructured to `bun run --sequential --no-exit-on-error` over named leg entries; all kept owned scripts added to `framework:verify:core`; env seams on `prune-sitemap-noindex.js` and `verify-pitch-motion-coverage.js` (+ aggregation); chain meta-tests added to runner-reporting.

## Earlier repair commands and results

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

None. All four done-criteria are proven at the final source. Open local-copy checks establish no real-workflow or agreement proof and remain unchanged under D1. Unproven schema/version-pin replacements are restored.

## check.repair evidence

Current proof at `7044eeaf6`: all 63 owned scripts and all five configured checks pass. Logs and per-command exit results are in `implementation/check-repair-B-evidence/`. Both retained replacement batches have fresh seeded-red / restored-green logs. Pitch reporting regression was committed failing (`a2407a4bd`) before its fix (`62437a135`). F1 quickref repair is `a1618b8cd`; F3 unresolved-check restoration is `7044eeaf6`. The remaining F2 omitted offer-runner units and F4 outcome audit are handed to A in `review-B.md`.

## check.fix repairs (review-B round 1)

Reviewed head at repair start: `b107a56ad` (+B repairs through `7044eeaf6`). Head after A repairs: `4e18bedc5`.

- B repaired: F1 quickref → `bun run test:sb-bootstrap-image-slots` (`a1618b8cd`); F2 pitch-motion-mount fail-fast + meta-test (`a2407a4bd`,`62437a135`); F3 unsupported bootstrap deletions restored open (`7044eeaf6`).
- A repaired F2-remainder (`9f262106f`, U5): offer-{forms,privacy,reservation,scoping} `run-fixtures.ts` aggregate per-case failures via thrown `CaseFailure` + `OFFER_*_FIXTURE_ROOT` seams; four `reporting.test.ts` meta-tests prove two corrupted cases → both named, exit 1 (clean exit 0). wireOfferForms remains unchanged and open: naming `page-assembly.md` + `forms-declaration.md` and grepping literals does not provide agreement evidence.
- A repaired F4 (`800c9dd1f`, U7): `dev-cf-domain-purchase/test/run-fixtures.ts` and `dev-lens-connector/scripts/verify-connector-fixtures.ts` were still fail-fast → aggregated + `-meta.test.mjs` two-failure proofs; bootstrap audit settled per-scenario (manifest-validator extended for drop_path/stray_field, weights test rewritten to meaning; axis vocabulary + scaffold spec-prose + smoke = open). A's U6 audit (`5e8faf194`, artifact-only): canonical-data-source-fixtures split into scenario rows; test-local-copy cases are open because no agreement proof exists; four doc-only checkers recorded `open`.
- A wiring (`4e18bedc5`): `test:sb-offer-reporting`, `test:sb-cf-domain-meta`, `test:sb-lens-meta` registered + added to `verify:core`; `.mjs` meta-tests run under `bun` (spawn `process.execPath` children importing TS).
- offer-privacy `variantRedirect` echo is open and unchanged; no supported removal or replacement is claimed.
- U7-flagged for review: `canonical-data-sources.md` "Fixture Coverage Boundary" overclaims shared-helper coverage (doc outside owned paths); bsis axis vocabulary has no code consumer (open row, possible dead data — not repaired).

Post-repair verification: affected scripts all exit 0 (`final/fix-*.log`); `hooks:parity` 17/0; `contracts:verify` ok; `hooks:selftest` 2059/0 (132s); three new meta registrations pass.

## check.repair round 2

F4: U5/U6 local workflow copies and unsupported doc-literal proofs now have open verdicts and continue unchanged under D1. Earlier U1/U2 summaries and this report no longer claim those models prove real agent workflow outcomes. No runnable agent implementation, agreement proof or removal is invented.

F5: `967a10549` restores the original schema contract assertions in schema-and-data.test.js. Before repair, removing either tolerance const left all 35 bootstrap tests green. After repair, removing each const independently yields exit 1 at the restored assertion; restored schema yields exit 0. Logs are collected with the round-2 verification evidence.

F4 additional source repair: `37134335d` restores the original version-file pins. The runtime library-version drift case proves stale-manifest rejection, not test-red equivalence for those pins. U7 now records this unresolved merge as open and unchanged under D1.

## Final repair verification

At `37134335d`, all 66 owned commands and all five configured checks exit 0 (71 results). Evidence: `implementation/check-repair-B-round2-evidence/summary.txt` and adjacent terminal logs. Hooks selftest: 2059 pass / 0 fail. Bootstrap: 37 pass / 0 fail across nine files. Runner reporting: 29 pass / 0 fail. Offer reporting: 4 pass / 0 fail; domain and lens reporting meta-tests pass.

Criterion 1 passes for every owned command. Criterion 2 passes for all three remaining mapping rows: manifest drop_path deletion, Workers verdict flip and unknown background weight key each turn the actual catching test red and return green after restoration. Unsupported schema/version removals are restored and open, not claimed as replacements. Criterion 3 passes through the registered two-failure reporting tests, including MPA and chain reporting. Criterion 4 passes through configured parity/contracts checks. No merge_checks run. No Handed to A items or operator actions remain.

## check.fix repairs (merge-requested, post-rebase)

Merge finding (review-B, head `1c0f8720e`): `framework:verify` red at `hooks:verify-mojibake` — scanner walked `.claude/skills/**` `.md` files including `dev-build-astro/test/emdash-kit/site/node_modules/` (installed by the owned emdash-kit tests' on-demand `bun install`), flagging iconv-lite README's literal U+FFFD.

- Repair: `.claude/hooks/tests/scan-mojibake.ts` `walkMarkdownFiles` now skips `node_modules` dirs — installed dependency trees are not project content. Commits `df490ef04` (scan-mojibake) + `5d3f0b5f3` (scan-context-loading, same boundary: dependency SKILL.md files polluted the coverage table with get-tsconfig/playwright-* rows); both with Test-Change trailers.
- Probes: real mojibake under `.claude/skills/` still FAILs (probe file in `_probe-moj/`); file inside `site/node_modules/` correctly skipped.
- Full `bun run framework:verify` on repaired head: **exit 0**, 1148s, all steps Done, zero failures (log `/tmp/akrogon-1000/.../final/framework-verify-fix.log`). hooks:parity 17/0, contracts:verify ok.
