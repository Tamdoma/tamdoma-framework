# Implementation report: rest-lanes

Base `7f3874862` (AKROGON_BASE). Head `e35f61698` (after check.fix repair of review F1).

## check.fix entry — review F1

B's F1: criterion 1's local-optimum claim rested on a rounded per-member table; the precise base capture (`/tmp/rest-lanes-base-times.json`) was deleted and the report's 0.1 s-rounded table showed an improving single-item move (`test:analytics-apply-gate`, rest-d → rest-a).

Repair: the original capture was unrecoverable, so the base was re-measured fresh at millisecond precision (detached worktree at `7f3874862`, same host, loadavg 0.86/4.07/5.64, all 133 members green). The precise capture is retained at `implementation/base-member-times.json`. Re-checking the committed assignment under the fresh times showed it was no longer locally optimal (rest-d 125.06 s vs rest-a 123.77 s), so the assignment was re-derived: subset-sum partition of ex-rest-a members + `test:variant-parity` into two lanes tied at **124 411 ms / 124 411 ms**, and the remaining b/c-side members into rest-b **104 934 ms** / rest-c **104 931 ms**. Repair commit `e35f61698`. Affected proofs rerun on the repaired head (below); `index-urls` was unaffected (no input change since its green run).

## Changed files

- `package.json` (`f9fa5d4eb`, rebalanced `e35f61698`): `framework:verify:core` gains `framework:verify:rest-d` as 13th direct member; rest-a split across `rest-a` (46) / `rest-d` (35 incl. parity); `rest-b` (23) keeps `test:backlink-promotion-map` without parity; `rest-c` (20) keeps the emdash pair adjacent. Member order preserves each member's original within-lane order.
- `.claude/hooks/tests/verify-aliases.test.ts` (`ee9cdb9f0`): four-lane disjoint-members test; pinned namespace gains `framework:verify:rest-d`.
- `.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts` (`ee9cdb9f0`): five retry cases record `Bun.sleep` waits; all prior assertions kept.

## Criterion proofs

### 1 — four lanes, split, pins, local optimum

- `check lane-shape: 0` `implementation/check-lane-shape-1792480880441-3542400.log` on `e35f61698` — four rest lanes, sequential, disjoint, promo-map in rest-b, parity out of rest-b.
- Planned red: `check lane-shape: 1` `implementation/check-lane-shape-1792479803379-2886702.log` (3-lane base).
- Balance times: `implementation/base-member-times.json`, measured on `7f3874862`, this host (table below).
- Lane totals (exact ms): rest-a **124 411**, rest-b **104 934**, rest-c **104 931**, rest-d **124 411**.
- Local optimum: the two slowest lanes (rest-a, rest-d) tie at 124 411 ms, so removing any item or the 91 938 ms emdash pair from the slowest leaves the other tied lane at 124 411 ms — equal, never lower. Every enumerated single-item and pair move checked: zero improving moves. rest-a's members occupy exactly rest-a + rest-d; emdash pair adjacent in rest-c.

### 2 — same checks, once each, failure visibility

Same lane-shape run on `e35f61698` (23 tests green): closure preservation vs `AKROGON_BASE`, no-double-run, reached-exactly-once, red-lane fixtures, pinned namespace (rest-d the only new script). `playback-lane.test.ts` covers rest-d dynamically. Fast still precedes core (`verify-stage` order in the head run).

### 3 — retry waits gone

- `check index-urls: 0` `implementation/check-index-urls-1792479829476-3063019.log` — file wall **13 ms** on `ee9cdb9f0` (unchanged since).
- Base: file wall **13.02 s** on `7f3874862` before edits.
- Five cases assert recorded waits ([1000]/[1000,2000]); minute-reset kept [3000].

### 4 — head core wall lower than base

- Base (authoritative, fresh): member-replicating run on `7f3874862` — rest-a chain 198 488 ms set the wall; core wall 198.5 s. (Earlier lost-capture run: 224.2 s.)
- Head members: `check member-times-head: 0` `implementation/check-member-times-head-1792481036314-3542695.log` on `e35f61698` (load 1.49) — wall 152.3 s, all 133 exit 0.
- Head staged: `check verify: 0` `implementation/check-verify-1792481260096-3659493.log` — `verify-stage framework:verify:fast wall_time=73.5s`, `verify-stage framework:verify:core wall_time=146.9s exit_code=0`. ~5.6 min.
- 198.5 s → 146.9 s (−26%). Head rest-d (146.9 s wall) sits above its 124.4 s base sum — per-member head times ran slower under contention; no member failed only under the new layout.

## Per-member times (base lane / base ms / head lane / head ms)

| `hooks:verify-libraries` | framework:verify:rest-a | 279 | framework:verify:rest-a | 228 |
| `hooks:verify-mojibake` | framework:verify:rest-a | 111 | framework:verify:rest-a | 107 |
| `integrations:verify` | framework:verify:rest-a | 55 | framework:verify:rest-d | 118 |
| `test:action-check` | framework:verify:rest-b | 1434 | framework:verify:rest-c | 1598 |
| `test:ahrefs-client` | framework:verify:rest-a | 39 | framework:verify:rest-a | 28 |
| `test:ahrefs-env-runner` | framework:verify:rest-a | 4885 | framework:verify:rest-a | 5933 |
| `test:analytics-apply-gate` | framework:verify:rest-a | 58 | framework:verify:rest-a | 57 |
| `test:analytics-id-gate` | framework:verify:rest-a | 27 | framework:verify:rest-a | 34 |
| `test:approved-page-data` | framework:verify:rest-a | 28 | framework:verify:rest-d | 58 |
| `test:audit-design-impeccable` | framework:verify:rest-a | 33397 | framework:verify:rest-a | 35043 |
| `test:audit-satellite-network` | test:audit-satellite-network | 67788 | test:audit-satellite-network | 70619 |
| `test:backlink-analysis-completion` | framework:verify:rest-c | 112 | framework:verify:rest-c | 124 |
| `test:backlink-coverage` | framework:verify:rest-b | 627 | framework:verify:rest-c | 1409 |
| `test:backlink-kit-smoke` | framework:verify:rest-c | 26 | framework:verify:rest-c | 26 |
| `test:backlink-pack-selection` | framework:verify:rest-b | 211 | framework:verify:rest-c | 374 |
| `test:backlink-promotion-map` | framework:verify:rest-b | 42 | framework:verify:rest-b | 38 |
| `test:backlink-pull-rebuild` | framework:verify:rest-b | 289 | framework:verify:rest-c | 532 |
| `test:backlink-single-cohort-benchmark` | framework:verify:rest-c | 26 | framework:verify:rest-b | 27 |
| `test:backlink-validation-fixtures` | framework:verify:rest-b | 49 | framework:verify:rest-b | 46 |
| `test:canonical-data-sources` | framework:verify:rest-a | 765 | framework:verify:rest-a | 959 |
| `test:canonical-section-coherence` | framework:verify:rest-a | 131 | framework:verify:rest-a | 220 |
| `test:cast-draft-changelog` | framework:verify:rest-c | 577 | framework:verify:rest-c | 661 |
| `test:cast-satellite-status-report` | framework:verify:rest-a | 1381 | framework:verify:rest-d | 2906 |
| `test:cf-domain-purchase` | framework:verify:rest-b | 71 | framework:verify:rest-c | 76 |
| `test:cf-pages-deploy` | framework:verify:rest-c | 13022 | framework:verify:rest-b | 15312 |
| `test:cf-workers-deploy` | test:cf-workers-deploy | 103194 | test:cf-workers-deploy | 118721 |
| `test:cf-workers-setup` | framework:verify:rest-c | 90 | framework:verify:rest-b | 97 |
| `test:check-extracted-entries` | framework:verify:rest-a | 2439 | framework:verify:rest-a | 2438 |
| `test:composition-rules` | framework:verify:rest-a | 91 | framework:verify:rest-a | 119 |
| `test:consent-jurisdiction` | framework:verify:rest-a | 13 | framework:verify:rest-a | 10 |
| `test:data-led-pr-campaign` | framework:verify:rest-c | 862 | framework:verify:rest-b | 927 |
| `test:drip-cadence` | framework:verify:rest-a | 11526 | framework:verify:rest-d | 13734 |
| `test:e2e:action-activation` | framework:verify:rest-b | 2922 | framework:verify:rest-b | 2941 |
| `test:e2e:emdash-kit` | framework:verify:rest-c | 65293 | framework:verify:rest-c | 72929 |
| `test:e2e:hero-small-h1` | framework:verify:rest-b | 4459 | framework:verify:rest-c | 6059 |
| `test:ecommerce-coverage` | framework:verify:rest-c | 8 | framework:verify:rest-c | 9 |
| `test:emdash-kit` | framework:verify:rest-c | 18928 | framework:verify:rest-c | 13557 |
| `test:entity-identity` | framework:verify:rest-a | 1288 | framework:verify:rest-d | 1439 |
| `test:extract-template-family` | framework:verify:rest-a | 3398 | framework:verify:rest-a | 3817 |
| `test:factory-update` | framework:verify:rest-a | 26438 | framework:verify:rest-a | 27166 |
| `test:file-route` | framework:verify:rest-a | 12 | framework:verify:rest-a | 49 |
| `test:font-delivery` | framework:verify:rest-a | 71 | framework:verify:rest-d | 238 |
| `test:font-inputs` | framework:verify:rest-a | 9 | framework:verify:rest-d | 12 |
| `test:gtm-import-gate` | framework:verify:rest-a | 1110 | framework:verify:rest-a | 1179 |
| `test:hero-check` | framework:verify:rest-c | 30 | framework:verify:rest-b | 33 |
| `test:href-gate` | framework:verify:rest-a | 59 | framework:verify:rest-d | 97 |
| `test:image-prop-wiring` | framework:verify:rest-a | 2718 | framework:verify:rest-a | 2717 |
| `test:index-urls-runner` | framework:verify:rest-a | 13038 | framework:verify:rest-a | 23 |
| `test:integrations` | framework:verify:rest-a | 1062 | framework:verify:rest-a | 1337 |
| `test:invariant-adherence` | framework:verify:rest-c | 7 | framework:verify:rest-b | 9 |
| `test:journey-diffusion` | framework:verify:rest-c | 15 | framework:verify:rest-c | 18 |
| `test:landing-census` | framework:verify:rest-a | 17 | framework:verify:rest-a | 124 |
| `test:lead-trigger` | framework:verify:rest-c | 6841 | framework:verify:rest-b | 8854 |
| `test:lens-connector` | framework:verify:rest-a | 2015 | framework:verify:rest-a | 2437 |
| `test:local-business-coverage` | framework:verify:rest-a | 49 | framework:verify:rest-a | 80 |
| `test:markdown-field-coverage` | framework:verify:rest-a | 8 | framework:verify:rest-a | 10 |
| `test:meta-content-coverage` | test:meta-content-coverage | 93591 | test:meta-content-coverage | 101688 |
| `test:migrate-deploy-workers:typecheck` | framework:verify:rest-b | 1608 | framework:verify:rest-c | 2108 |
| `test:mockup-prefix` | framework:verify:rest-a | 176 | framework:verify:rest-a | 152 |
| `test:mockup-refine` | framework:verify:rest-a | 32 | framework:verify:rest-d | 45 |
| `test:motion-coverage` | framework:verify:rest-a | 4305 | framework:verify:rest-a | 4323 |
| `test:motion-probe` | test:motion-probe | 47689 | test:motion-probe | 51669 |
| `test:mpa-navigation` | framework:verify:rest-c | 11134 | framework:verify:rest-c | 16663 |
| `test:n1-content-source` | framework:verify:rest-a | 1321 | framework:verify:rest-a | 1487 |
| `test:nav-closure` | framework:verify:rest-a | 48 | framework:verify:rest-a | 49 |
| `test:network-link-plan` | framework:verify:rest-a | 41 | framework:verify:rest-d | 43 |
| `test:nonindexable-archetypes` | framework:verify:rest-a | 17 | framework:verify:rest-d | 27 |
| `test:offer-import-gate` | framework:verify:rest-b | 67 | framework:verify:rest-b | 68 |
| `test:offer-tracking` | framework:verify:rest-b | 37867 | framework:verify:rest-b | 38014 |
| `test:page-map` | framework:verify:rest-a | 19 | framework:verify:rest-d | 40 |
| `test:playback-probe` | test:playback-probe | 99440 | test:playback-probe | 99700 |
| `test:port-parallel` | test:port-parallel | 2001 | test:port-parallel | 4013 |
| `test:proper-noun-consistency` | framework:verify:rest-c | 11 | framework:verify:rest-b | 13 |
| `test:provider-discovery` | framework:verify:rest-a | 955 | framework:verify:rest-d | 1139 |
| `test:recording-replay` | test:recording-replay | 102 | test:recording-replay | 119 |
| `test:redirect-continuity` | framework:verify:rest-a | 1371 | framework:verify:rest-a | 2276 |
| `test:remote-image` | framework:verify:rest-c | 2287 | framework:verify:rest-b | 4471 |
| `test:render-satellite` | test:render-satellite | 34252 | test:render-satellite | 36690 |
| `test:renderer-colour` | framework:verify:rest-a | 191 | framework:verify:rest-d | 372 |
| `test:renderer-expectations` | framework:verify:rest-a | 10858 | framework:verify:rest-a | 12576 |
| `test:report-coverage` | framework:verify:rest-a | 9 | framework:verify:rest-d | 7 |
| `test:satellite-anatomy` | framework:verify:rest-a | 1046 | framework:verify:rest-d | 1172 |
| `test:satellite-content` | framework:verify:rest-a | 5284 | framework:verify:rest-d | 6084 |
| `test:satellite-fixture-network` | framework:verify:rest-a | 6329 | framework:verify:rest-a | 8525 |
| `test:satellite-network` | framework:verify:rest-a | 24795 | framework:verify:rest-d | 29516 |
| `test:satellite-network-blueprint` | framework:verify:rest-a | 422 | framework:verify:rest-a | 456 |
| `test:satellite-network-decommission` | framework:verify:rest-a | 1854 | framework:verify:rest-d | 3521 |
| `test:satellite-network-paths` | framework:verify:rest-a | 217 | framework:verify:rest-d | 458 |
| `test:satellite-network-plan` | framework:verify:rest-a | 18881 | framework:verify:rest-d | 22738 |
| `test:satellite-shutdown-proof` | framework:verify:rest-a | 1113 | framework:verify:rest-d | 2741 |
| `test:satellite-tokens` | framework:verify:rest-a | 948 | framework:verify:rest-d | 1477 |
| `test:satellite-update-discard` | framework:verify:rest-a | 3511 | framework:verify:rest-d | 9514 |
| `test:satellite-vocabulary-enums` | framework:verify:rest-a | 27 | framework:verify:rest-d | 54 |
| `test:sb-404-gate` | framework:verify:rest-a | 42 | framework:verify:rest-d | 43 |
| `test:sb-arch-selftests` | framework:verify:rest-a | 195 | framework:verify:rest-d | 222 |
| `test:sb-archetype-intent` | framework:verify:rest-a | 39 | framework:verify:rest-d | 45 |
| `test:sb-bootstrap-image-slots` | framework:verify:rest-c | 924 | framework:verify:rest-b | 421 |
| `test:sb-cf-domain-meta` | framework:verify:rest-b | 26 | framework:verify:rest-c | 57 |
| `test:sb-consent-lifecycle` | framework:verify:rest-a | 99 | framework:verify:rest-d | 125 |
| `test:sb-h1-meta` | framework:verify:rest-a | 39 | framework:verify:rest-d | 48 |
| `test:sb-lens-meta` | framework:verify:rest-b | 585 | framework:verify:rest-b | 624 |
| `test:sb-markdown-leak` | framework:verify:rest-a | 18 | framework:verify:rest-d | 24 |
| `test:sb-mpa-meta` | framework:verify:rest-b | 14620 | framework:verify:rest-b | 19452 |
| `test:sb-offer-privacy` | framework:verify:rest-b | 17 | framework:verify:rest-c | 21 |
| `test:sb-offer-reporting` | framework:verify:rest-c | 117 | framework:verify:rest-b | 122 |
| `test:sb-offer-reservation` | framework:verify:rest-c | 18 | framework:verify:rest-b | 14 |
| `test:sb-offer-scoping` | framework:verify:rest-c | 33 | framework:verify:rest-c | 57 |
| `test:sb-pattern-page-url` | framework:verify:rest-c | 17 | framework:verify:rest-b | 13 |
| `test:sb-pitch-selftests` | framework:verify:rest-c | 54 | framework:verify:rest-c | 62 |
| `test:sb-route-source` | framework:verify:rest-a | 66 | framework:verify:rest-d | 79 |
| `test:schema-conformance` | framework:verify:rest-a | 58 | framework:verify:rest-a | 49 |
| `test:script-execution-gate` | framework:verify:rest-a | 1326 | framework:verify:rest-a | 1239 |
| `test:section-content-purity` | framework:verify:rest-a | 1507 | framework:verify:rest-a | 1807 |
| `test:section-required-fields` | framework:verify:rest-a | 2407 | framework:verify:rest-a | 3064 |
| `test:section-traceability` | framework:verify:rest-a | 80 | framework:verify:rest-a | 86 |
| `test:site-url` | framework:verify:rest-a | 76 | framework:verify:rest-a | 194 |
| `test:sitemap-finalizer` | framework:verify:rest-a | 137 | framework:verify:rest-a | 122 |
| `test:sitemap-shape` | framework:verify:rest-a | 60 | framework:verify:rest-a | 53 |
| `test:stem-sampling` | framework:verify:rest-c | 9 | framework:verify:rest-c | 10 |
| `test:technical-page-inventory` | framework:verify:rest-b | 529 | framework:verify:rest-b | 662 |
| `test:token-contrast` | framework:verify:rest-a | 88 | framework:verify:rest-d | 168 |
| `test:variant-parity` | framework:verify:rest-b | 50334 | framework:verify:rest-d | 53724 |
| `test:variant-plan` | framework:verify:rest-a | 134 | framework:verify:rest-d | 240 |
| `test:variant-review` | test:variant-review | 25134 | test:variant-review | 25577 |
| `test:verify-spec-contracts` | framework:verify:rest-b | 8 | framework:verify:rest-b | 9 |
| `test:version-migration` | framework:verify:rest-b | 23993 | framework:verify:rest-b | 26640 |
| `validators:rule-consistency` | framework:verify:rest-a | 18 | framework:verify:rest-a | 20 |
| `validators:verify-fixtures` | framework:verify:rest-a | 65 | framework:verify:rest-a | 82 |
| `validators:verify-image-slot-coverage-fixtures` | framework:verify:rest-a | 491 | framework:verify:rest-a | 93 |
| `validators:verify-mockup-coverage-fixtures` | framework:verify:rest-a | 341 | framework:verify:rest-a | 125 |
| `validators:verify-motion-vocabulary-fixtures` | framework:verify:rest-a | 640 | framework:verify:rest-a | 724 |
| `validators:verify-render-coverage-fixtures` | framework:verify:rest-a | 258 | framework:verify:rest-a | 224 |
| `validators:verify-repo-paths-fixtures` | framework:verify:rest-a | 17 | framework:verify:rest-a | 15 |

## Other commands

- `akrogon verify`: `verify leaf e35f61698: green` (`implementation/check-cheap-1792481298066-3825489.log`).
- Measurement driver (temp script, uncommitted, report-only): replicates `bun run --parallel core` spawning `bun run` per member inside lane groups; ran on base (`base-member-times.json` retained) and head (`member-times-head` check).

## Known limitations

- Per-member times are single samples; criterion 1's balance and local optimum are computed on the retained base numbers only.
- The first base capture (224.2 s run) was lost and is superseded by the retained fresh measurement; base walls differ across the two runs (load 12.9 vs 0.9) — criterion 4 compares the fresh base to the head.

## Unverified criteria

None.
