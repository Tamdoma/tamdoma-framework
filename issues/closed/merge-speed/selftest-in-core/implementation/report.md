# Implementation report: selftest-in-core

Base `e35f61698` (AKROGON_BASE, rest-lanes head). Head `ef84ee1f2`.

## Changed files

- `package.json` (`3c06fe37f`): `framework:verify` stage 1 now `framework:verify:cheap`; `framework:verify:fast` deleted; `hooks:selftest` is `framework:verify:core`'s first direct member.
- `.claude/hooks/tests/verify-aliases.test.ts`, `run-with-root-state-guard.test.ts`, `playback-lane.test.ts` (`e08797f32`): stage-shape pins retargeted to cheap/core; selftest direct-core-membership + once-in-closure test added; fixture stages renamed fast to cheap.
- Repairs for head-only reds (fail-first repros committed first):
  - `verify-script-execution.js` (`c1db7b3c9`): `--self-test` copies the fixture tree to `mkdtemp` and sets `SCRIPT_EXECUTION_GATE_FIXTURE_ROOT`; previously wrote `.script-execution-report.json` into committed fixture dirs.
  - `cache-response.test.ts`, `worker-response.test.ts` (`c1db7b3c9`): `afterAll` fixture disposes declare `60_000` hook timeouts.
  - `mockup-paragraph-coverage/scripts/verify-fixtures.test.ts`, `render-paragraph-coverage/scripts/verify-fixtures.ts` (`ef84ee1f2`): each fixture runs on an `mkdtemp` copy; `.tmp` and report files no longer appear inside committed fixture trees.
  - `satellite-live-replay-cases.test.ts` (`ef84ee1f2`): `print-plan` replay timeout 60_000 to 300_000 (git-archive + bun install under parallel-core load).
  - `scratch-root-inventory.test.ts` (`010807f07`, `8b1249b15`): runtime cases — gate self-test leaves no report files; concurrent tree-copy of `_shared/libraries` during both fixture drivers stays error-free.
  - `teardown-timeout.test.ts` (`010807f07`): new file pinning explicit `afterAll` timeouts on emdash-kit fixture disposers.

## Head-only reds observed, diagnosed and fixed at cause (criterion 4)

- **verify-head-1** (`check-verify-head-1-*.log`, head `3c06fe37f`): selftest red — 3 tests asserting empty `git status` output saw `.script-execution-report.json` files that `test:script-execution-gate` (rest-a, parallel) writes into committed fixture dirs; checkout-guard also reported them. Cause: `verify-script-execution.js --self-test` ran fixtures in-place. Repro `check repro-gate: 1` (`check-repro-gate-1792484492423-1036926.log`), fix in `c1db7b3c9`, `check repro-gate: 0` after.
- **verify-head-3** (`check-verify-head-3-*.log`, `3c06fe37f`): `test:emdash-kit` unnamed hook timeout — bun's default ~5 s per-hook timeout (reproduced locally: an `afterAll` sleeping 5.2 s fails `(unnamed)`) fired on `cache-response.test.ts`'s `createFixtureRoot` dispose of a copyfile-installed fixture under parallel load (dispose alone ~0.45 s idle). Fix: explicit `60_000` afterAll timeouts in both emdash-kit fixture-disposing files; repro `check repro-teardown: 1` to 0.
- **verify-head-4** (`check-verify-head-4-*.log`, `c1db7b3c9`): two reds. (a) `a failing second prepareRun...` saw `?? render-paragraph-coverage/kit/fixtures/fail-typed-drop/.tmp/` — render-paragraph-coverage writes `.tmp` inside committed fixtures. (b) `print-plan...` timed out at 60 s doing git-archive + bun install under parallel load. Fixes in `ef84ee1f2`.
- **verify-head-6** (`check-verify-head-6-*.log`, `c1db7b3c9`): selftest `1 error` — `client-voice-spine`'s landing-chain `cpSync` of `.claude/skills` hit `ENOENT .../mockup-paragraph-coverage/kit/fixtures/defects/pages-filter/.tmp` deleted mid-copy by `validators:verify-mockup-coverage-fixtures` (rest-a). Same cause family as head-4a; fix in `ef84ee1f2`. Repro `check repro-fixtures: 1` (concurrent copier hits ENOENT) then `check repro-fixtures: 0`.
- **Diagnostic red**: member-replica runs showed `hooks:selftest` exit 1 twice — the driver's own uncommitted `verify-replica*.ts` file in the worktree made `print-plan`'s dirty-worktree guard refuse. Moved the driver to `$TMPDIR`; final replica all-green (`head-member-times.json`). Not a product red.
- **verify-head-2, 5, 7, 8, 9**: green (head-7/8/9 are the final-head measurements).

## Criterion proofs

### 1 — selftest once, direct core member; cheap alone before core; red cheap stops core

- `check stage-shape: 0` `check-stage-shape-1792484548007-1041533.log` on `ef84ee1f2` — 58 tests green: selftest is a direct `framework:verify:core` member reached exactly once; `framework:verify` stages are cheap then core with no `fast`; red-cheap to `core not_run` fixtures; guard wrapper unchanged.
- Planned red: `check stage-shape: 1` `check-stage-shape-1792482002712-4035470.log` (54 pass / 4 fail on pre-edit package.json).

### 2 — same checks, same count; red selftest still fails verify; guards unchanged

- Same `stage-shape` run: closure preservation vs `AKROGON_BASE` (orphan/missing-name checks), `no test file sits under two core scripts`, reached-exactly-once per lane root, `--no-exit-on-error` fixtures proving every lane runs after a red with failures named, and all 31 unchanged root-state-guard/checkout-guard tests. `hooks:selftest` script body untouched (pinned by `parallel-selftest-exit.test.ts` + `run-with-checkout-guard.test.ts`). Head-1's selftest red correctly failed `framework:verify` with all core output shown.
- `check emdash-kit: 0`, `check mockup-cov: 0`, `check render-cov: 0`, `check repro-gate: 0`, `check repro-fixtures: 0`, `check repro-teardown: 0` — repaired members green standalone.

### 3 — 3 base + 3 head full verify runs, recorded, head median faster

Full `bun run framework:verify` under `run-with-checkout-guard` + stage runner, on this host:

| run | ref | pre-core stage wall | core wall | total | exit | load at start |
|---|---|---|---|---|---|---|
| base-1 | e35f61698 | fast 75.6 s | 150.2 s | 225.8 | 0 | 1.46 |
| base-2 | e35f61698 | fast 73.3 s | 146.1 s | 219.4 | 0 | 6.81 |
| base-3 | e35f61698 | fast 74.8 s | 147.6 s | 222.4 | 0 | 6.23 |
| head-7 | ef84ee1f2 | cheap 26.5 s | 180.6 s | 207.1 | 0 | 0.97 |
| head-8 | ef84ee1f2 | cheap 26.4 s | 173.7 s | 200.1 | 0 | 14.15 |
| head-9 | ef84ee1f2 | cheap 26.5 s | 178.3 s | 204.8 | 0 | 9.82 |

Base stage-before-core + core: 225.8 / 219.4 / 222.4, median **222.4 s**.
Head stage-before-core + core: 207.1 / 200.1 / 204.8, median **204.8 s**.
Head median < base median (-7.9%). All three head runs green (B). Log paths: `check-verify-base-1/2/3-*`, `check-verify-head-7/8/9-*.log` in this folder. Diagnostic reds (head-1/3/4/6, replica reds) recorded above.

Per-member times (member-replica driver, report-only; replica core total is inflated vs parallel verify because the driver serializes differently): base `base-member-times.json` (load 7.9 to 1.0, all 154 exit 0), head `head-member-times.json` (load 1.0 to 2.1, all 155 exit 0). Base `hooks:selftest` 53.5 s solo (timed separately — base replica lacks it; it ran inside the fast stage, not a `bun run` member).

### 4 — head-only reds fixed at cause

Section "Head-only reds" above: each got a fail-first reproduction in the owning code's tests, a fix in the member's own code (never the guard, never a retry, never narrowing), and measurements retaken on the final repaired head `ef84ee1f2`.

## Commands run

- `akrogon run-check --name stage-shape -- bun test verify-aliases.test.ts run-with-root-state-guard.test.ts playback-lane.test.ts` — 1 (planned red) to 0 on final head.
- `akrogon run-check --name repro-gate|repro-teardown|repro-fixtures|emdash-kit|mockup-cov|render-cov|selftest-solo` — repair proof set; logs in this folder.
- `akrogon run-check --name verify-base-1..3 -- bun run framework:verify` (base worktree, `--holder`) and `--name verify-head-1..9 -- bun run framework:verify` — criterion-3 evidence, ~3.5 min each.
- `akrogon run-check --name member-times-base|member-times-head -- bun verify-replica.ts` — member tables.
- `akrogon verify` — `verify leaf ef84ee1f2: green` (`check-cheap-1792489954860-3017929.log`).

## Known limitations

- Per-member times are single samples under uncontrolled load; the criterion's comparison is the median stage walls, which are the stable signal.
- The member replica does not wrap members in the checkout guard or root-state guard; it measures member duration only.
- The head reds (1/3/4/6) were load-timed: all causes were deterministic writes/bounds, but the fixed paths can still be slow under extreme load; the leaf's proof is three green full runs, not a flake-rate bound.
- Post-landing watch (design): the door reads the next three framework merge verify logs on main — outside this leaf's reach.

## Unverified criteria

None.

## Per-member times (base lane / base ms / head lane / head ms)

| member | base lane | base ms | head lane | head ms |
|---|---|---|---|---|
| `bun:verify-pin` | framework:verify:cheap | 7 | framework:verify:cheap | 8 |
| `contracts:verify` | framework:verify:cheap | 374 | framework:verify:cheap | 379 |
| `fingerprint:typecheck` | framework:verify:cheap | 510 | framework:verify:cheap | 505 |
| `hooks:selftest` | fast stage (solo 53.5 s) | 53500 | hooks:selftest | 47538 |
| `hooks:typecheck` | framework:verify:cheap | 2644 | framework:verify:cheap | 2674 |
| `hooks:typecheck:state-fixtures` | framework:verify:cheap | 535 | framework:verify:cheap | 525 |
| `hooks:verify-libraries` | framework:verify:rest-a | 136 | framework:verify:rest-a | 137 |
| `hooks:verify-mojibake` | framework:verify:rest-a | 60 | framework:verify:rest-a | 61 |
| `integrations:verify` | framework:verify:rest-d | 54 | framework:verify:rest-d | 52 |
| `lint` | framework:verify:cheap | 1086 | framework:verify:cheap | 1096 |
| `sections:scan` | framework:verify:cheap | 13 | framework:verify:cheap | 12 |
| `skills:scan` | framework:verify:cheap | 99 | framework:verify:cheap | 100 |
| `skills:typecheck` | framework:verify:cheap | 2644 | framework:verify:cheap | 2639 |
| `test:action-check` | framework:verify:rest-c | 868 | framework:verify:rest-c | 869 |
| `test:ahrefs-client` | framework:verify:rest-a | 15 | framework:verify:rest-a | 15 |
| `test:ahrefs-env-runner` | framework:verify:rest-a | 4481 | framework:verify:rest-a | 4487 |
| `test:analytics-apply-gate` | framework:verify:rest-a | 48 | framework:verify:rest-a | 46 |
| `test:analytics-id-gate` | framework:verify:rest-a | 25 | framework:verify:rest-a | 24 |
| `test:approved-page-data` | framework:verify:rest-d | 25 | framework:verify:rest-d | 24 |
| `test:audit-design-impeccable` | framework:verify:rest-a | 33118 | framework:verify:rest-a | 33113 |
| `test:audit-satellite-network` | test:audit-satellite-network | 58801 | test:audit-satellite-network | 58822 |
| `test:backlink-analysis-completion` | framework:verify:rest-c | 115 | framework:verify:rest-c | 111 |
| `test:backlink-audit-spine` | framework:verify:cheap | 3254 | framework:verify:cheap | 3258 |
| `test:backlink-canonical-pull-fixture` | framework:verify:cheap | 53 | framework:verify:cheap | 51 |
| `test:backlink-coverage` | framework:verify:rest-c | 505 | framework:verify:rest-c | 504 |
| `test:backlink-disavow-build` | framework:verify:cheap | 367 | framework:verify:cheap | 368 |
| `test:backlink-disavow-tail-build` | framework:verify:cheap | 352 | framework:verify:cheap | 351 |
| `test:backlink-kit-smoke` | framework:verify:rest-c | 23 | framework:verify:rest-c | 24 |
| `test:backlink-pack-selection` | framework:verify:rest-c | 186 | framework:verify:rest-c | 184 |
| `test:backlink-promotion-map` | framework:verify:rest-b | 31 | framework:verify:cheap | 32 |
| `test:backlink-promotion-map` | framework:verify:rest-b | 31 | framework:verify:rest-b | 32 |
| `test:backlink-pull-rebuild` | framework:verify:rest-c | 249 | framework:verify:rest-c | 247 |
| `test:backlink-single-cohort-benchmark` | framework:verify:rest-b | 27 | framework:verify:rest-b | 25 |
| `test:backlink-toxicity-spam-kits` | framework:verify:cheap | 60 | framework:verify:cheap | 64 |
| `test:backlink-validation-fixtures` | framework:verify:rest-b | 45 | framework:verify:rest-b | 42 |
| `test:browser-owner` | framework:verify:cheap | 13579 | framework:verify:cheap | 13596 |
| `test:canonical-data-sources` | framework:verify:rest-a | 700 | framework:verify:rest-a | 695 |
| `test:canonical-section-coherence` | framework:verify:rest-a | 115 | framework:verify:rest-a | 116 |
| `test:cast-draft-changelog` | framework:verify:rest-c | 521 | framework:verify:rest-c | 525 |
| `test:cast-satellite-status-report` | framework:verify:rest-d | 1374 | framework:verify:rest-d | 1372 |
| `test:cf-domain-purchase` | framework:verify:rest-c | 54 | framework:verify:rest-c | 57 |
| `test:cf-pages-deploy` | framework:verify:rest-b | 12168 | framework:verify:rest-b | 11994 |
| `test:cf-workers-deploy` | test:cf-workers-deploy | 94886 | test:cf-workers-deploy | 93928 |
| `test:cf-workers-setup` | framework:verify:rest-b | 83 | framework:verify:rest-b | 87 |
| `test:check-extracted-entries` | framework:verify:rest-a | 2094 | framework:verify:rest-a | 2058 |
| `test:composition-rules` | framework:verify:rest-a | 72 | framework:verify:rest-a | 75 |
| `test:consent-jurisdiction` | framework:verify:rest-a | 10 | framework:verify:rest-a | 10 |
| `test:data-led-pr-campaign` | framework:verify:rest-b | 815 | framework:verify:rest-b | 813 |
| `test:drip-cadence` | framework:verify:rest-d | 11207 | framework:verify:rest-d | 11444 |
| `test:e2e:action-activation` | framework:verify:rest-b | 2044 | framework:verify:rest-b | 2064 |
| `test:e2e:emdash-kit` | framework:verify:rest-c | 55909 | framework:verify:rest-c | 56672 |
| `test:e2e:hero-small-h1` | framework:verify:rest-c | 1502 | framework:verify:rest-c | 1497 |
| `test:ecommerce-coverage` | framework:verify:rest-c | 8 | framework:verify:rest-c | 6 |
| `test:emdash-kit` | framework:verify:rest-c | 6165 | framework:verify:rest-c | 6360 |
| `test:entity-identity` | framework:verify:rest-d | 1252 | framework:verify:rest-d | 1242 |
| `test:extract-template-family` | framework:verify:rest-a | 2919 | framework:verify:rest-a | 2945 |
| `test:factory-update` | framework:verify:rest-a | 21652 | framework:verify:rest-a | 20971 |
| `test:file-route` | framework:verify:rest-a | 10 | framework:verify:rest-a | 11 |
| `test:font-delivery` | framework:verify:rest-d | 69 | framework:verify:rest-d | 70 |
| `test:font-inputs` | framework:verify:rest-d | 8 | framework:verify:rest-d | 9 |
| `test:gtm-import-gate` | framework:verify:rest-a | 920 | framework:verify:rest-a | 926 |
| `test:hero-check` | framework:verify:rest-b | 25 | framework:verify:rest-b | 30 |
| `test:href-gate` | framework:verify:rest-d | 57 | framework:verify:rest-d | 54 |
| `test:image-prop-wiring` | framework:verify:rest-a | 1638 | framework:verify:rest-a | 1634 |
| `test:index-urls-runner` | framework:verify:rest-a | 13 | framework:verify:rest-a | 12 |
| `test:integrations` | framework:verify:rest-a | 956 | framework:verify:rest-a | 947 |
| `test:invariant-adherence` | framework:verify:rest-b | 7 | framework:verify:rest-b | 7 |
| `test:journey-diffusion` | framework:verify:rest-c | 14 | framework:verify:rest-c | 13 |
| `test:landing-census` | framework:verify:rest-a | 13 | framework:verify:rest-a | 11 |
| `test:lead-trigger` | framework:verify:rest-b | 5765 | framework:verify:rest-b | 5888 |
| `test:lens-connector` | framework:verify:rest-a | 2019 | framework:verify:rest-a | 1976 |
| `test:local-business-coverage` | framework:verify:rest-a | 36 | framework:verify:rest-a | 38 |
| `test:markdown-field-coverage` | framework:verify:rest-a | 6 | framework:verify:rest-a | 6 |
| `test:meta-content-coverage` | test:meta-content-coverage | 73882 | test:meta-content-coverage | 72291 |
| `test:migrate-deploy-workers:typecheck` | framework:verify:rest-c | 1366 | framework:verify:rest-c | 1337 |
| `test:mockup-prefix` | framework:verify:rest-a | 105 | framework:verify:rest-a | 108 |
| `test:mockup-refine` | framework:verify:rest-d | 27 | framework:verify:rest-d | 25 |
| `test:motion-coverage` | framework:verify:rest-a | 1434 | framework:verify:rest-a | 1406 |
| `test:motion-probe` | test:motion-probe | 41743 | test:motion-probe | 41791 |
| `test:mpa-navigation` | framework:verify:rest-c | 11239 | framework:verify:rest-c | 10257 |
| `test:n1-content-source` | framework:verify:rest-a | 1143 | framework:verify:rest-a | 1140 |
| `test:nav-closure` | framework:verify:rest-a | 39 | framework:verify:rest-a | 39 |
| `test:network-link-plan` | framework:verify:rest-d | 39 | framework:verify:rest-d | 40 |
| `test:nonindexable-archetypes` | framework:verify:rest-d | 15 | framework:verify:rest-d | 16 |
| `test:offer-import-gate` | framework:verify:rest-b | 57 | framework:verify:rest-b | 58 |
| `test:offer-tracking` | framework:verify:rest-b | 37574 | framework:verify:rest-b | 37671 |
| `test:page-map` | framework:verify:rest-d | 20 | framework:verify:rest-d | 19 |
| `test:playback-probe` | test:playback-probe | 99080 | test:playback-probe | 98355 |
| `test:port-parallel` | test:port-parallel | 1181 | test:port-parallel | 1213 |
| `test:proper-noun-consistency` | framework:verify:rest-b | 11 | framework:verify:rest-b | 10 |
| `test:provider-discovery` | framework:verify:rest-d | 971 | framework:verify:rest-d | 941 |
| `test:recording-replay` | test:recording-replay | 65 | test:recording-replay | 66 |
| `test:redirect-continuity` | framework:verify:rest-a | 1046 | framework:verify:rest-a | 1030 |
| `test:remote-image` | framework:verify:rest-b | 2009 | framework:verify:rest-b | 2171 |
| `test:render-satellite` | test:render-satellite | 23558 | test:render-satellite | 24361 |
| `test:renderer-colour` | framework:verify:rest-d | 178 | framework:verify:rest-d | 176 |
| `test:renderer-expectations` | framework:verify:rest-a | 10757 | framework:verify:rest-a | 10526 |
| `test:report-coverage` | framework:verify:rest-d | 6 | framework:verify:rest-d | 6 |
| `test:satellite-anatomy` | framework:verify:rest-d | 1006 | framework:verify:rest-d | 1006 |
| `test:satellite-content` | framework:verify:rest-d | 5168 | framework:verify:rest-d | 5350 |
| `test:satellite-fixture-network` | framework:verify:rest-a | 5595 | framework:verify:rest-a | 5431 |
| `test:satellite-network` | framework:verify:rest-d | 24861 | framework:verify:rest-d | 24650 |
| `test:satellite-network-blueprint` | framework:verify:rest-a | 398 | framework:verify:rest-a | 369 |
| `test:satellite-network-decommission` | framework:verify:rest-d | 1831 | framework:verify:rest-d | 1877 |
| `test:satellite-network-paths` | framework:verify:rest-d | 186 | framework:verify:rest-d | 201 |
| `test:satellite-network-plan` | framework:verify:rest-d | 18793 | framework:verify:rest-d | 19527 |
| `test:satellite-shutdown-proof` | framework:verify:rest-d | 1094 | framework:verify:rest-d | 1107 |
| `test:satellite-tokens` | framework:verify:rest-d | 909 | framework:verify:rest-d | 871 |
| `test:satellite-update-discard` | framework:verify:rest-d | 3431 | framework:verify:rest-d | 3462 |
| `test:satellite-vocabulary-enums` | framework:verify:rest-d | 24 | framework:verify:rest-d | 24 |
| `test:sb-404-gate` | framework:verify:rest-d | 40 | framework:verify:rest-d | 41 |
| `test:sb-arch-selftests` | framework:verify:rest-d | 197 | framework:verify:rest-d | 199 |
| `test:sb-archetype-intent` | framework:verify:rest-d | 39 | framework:verify:rest-d | 40 |
| `test:sb-bootstrap-image-slots` | framework:verify:rest-b | 333 | framework:verify:rest-b | 349 |
| `test:sb-cf-domain-meta` | framework:verify:rest-c | 23 | framework:verify:rest-c | 22 |
| `test:sb-consent-lifecycle` | framework:verify:rest-d | 95 | framework:verify:rest-d | 101 |
| `test:sb-forms-declaration` | framework:verify:cheap | 13 | framework:verify:cheap | 14 |
| `test:sb-h1-meta` | framework:verify:rest-d | 35 | framework:verify:rest-d | 40 |
| `test:sb-lens-meta` | framework:verify:rest-b | 493 | framework:verify:rest-b | 482 |
| `test:sb-markdown-leak` | framework:verify:rest-d | 19 | framework:verify:rest-d | 18 |
| `test:sb-mpa-meta` | framework:verify:rest-b | 11012 | framework:verify:rest-b | 8289 |
| `test:sb-offer-forms` | framework:verify:cheap | 17 | framework:verify:cheap | 16 |
| `test:sb-offer-privacy` | framework:verify:rest-c | 13 | framework:verify:rest-c | 12 |
| `test:sb-offer-reporting` | framework:verify:rest-b | 107 | framework:verify:rest-b | 109 |
| `test:sb-offer-reservation` | framework:verify:rest-b | 11 | framework:verify:rest-b | 12 |
| `test:sb-offer-scoping` | framework:verify:rest-c | 19 | framework:verify:rest-c | 19 |
| `test:sb-pattern-page-url` | framework:verify:rest-b | 9 | framework:verify:rest-b | 10 |
| `test:sb-pitch-selftests` | framework:verify:rest-c | 31 | framework:verify:rest-c | 31 |
| `test:sb-route-source` | framework:verify:rest-d | 69 | framework:verify:rest-d | 67 |
| `test:schema-conformance` | framework:verify:rest-a | 42 | framework:verify:rest-a | 46 |
| `test:schema-version-bumps` | framework:verify:cheap | 24 | framework:verify:cheap | 25 |
| `test:script-execution-gate` | framework:verify:rest-a | 839 | framework:verify:rest-a | 840 |
| `test:section-content-purity` | framework:verify:rest-a | 1267 | framework:verify:rest-a | 1268 |
| `test:section-required-fields` | framework:verify:rest-a | 1958 | framework:verify:rest-a | 1958 |
| `test:section-traceability` | framework:verify:rest-a | 74 | framework:verify:rest-a | 73 |
| `test:site-url` | framework:verify:rest-a | 61 | framework:verify:rest-a | 61 |
| `test:sitemap-finalizer` | framework:verify:rest-a | 102 | framework:verify:rest-a | 102 |
| `test:sitemap-shape` | framework:verify:rest-a | 50 | framework:verify:rest-a | 52 |
| `test:stem-sampling` | framework:verify:rest-c | 9 | framework:verify:rest-c | 9 |
| `test:technical-page-inventory` | framework:verify:rest-b | 509 | framework:verify:rest-b | 523 |
| `test:token-contrast` | framework:verify:rest-d | 89 | framework:verify:rest-d | 84 |
| `test:variant-parity` | framework:verify:rest-d | 48613 | framework:verify:rest-d | 48694 |
| `test:variant-plan` | framework:verify:rest-d | 127 | framework:verify:rest-d | 125 |
| `test:variant-review` | test:variant-review | 21468 | test:variant-review | 21598 |
| `test:verify-spec-contracts` | framework:verify:rest-b | 7 | framework:verify:rest-b | 7 |
| `test:version-migration` | framework:verify:rest-b | 22474 | framework:verify:rest-b | 21823 |
| `validators:rule-consistency` | framework:verify:rest-a | 12 | framework:verify:rest-a | 12 |
| `validators:verify-fixtures` | framework:verify:rest-a | 43 | framework:verify:rest-a | 43 |
| `validators:verify-image-slot-coverage-fixtures` | framework:verify:rest-a | 41 | framework:verify:rest-a | 39 |
| `validators:verify-mockup-coverage-fixtures` | framework:verify:rest-a | 67 | framework:verify:rest-a | 73 |
| `validators:verify-motion-vocabulary-fixtures` | framework:verify:rest-a | 380 | framework:verify:rest-a | 378 |
| `validators:verify-render-coverage-fixtures` | framework:verify:rest-a | 108 | framework:verify:rest-a | 115 |
| `validators:verify-repo-paths-fixtures` | framework:verify:rest-a | 9 | framework:verify:rest-a | 9 |
| `validators:verify-secret-env` | framework:verify:cheap | 7 | framework:verify:cheap | 6 |
| `validators:verify-secret-env-index` | framework:verify:cheap | 249 | framework:verify:cheap | 252 |

