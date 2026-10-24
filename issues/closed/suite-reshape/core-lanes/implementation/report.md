# Report: core-lanes

Base `23fc28a6a` (origin/main, includes capture-share). Head `98c545d54`. Serial-solo run: one unit (package.json), implemented by A, no workers.

## Changed files

- `package.json` (commit `98c545d54`): `framework:verify:core` gains `framework:verify:rest-c` and `test:meta-content-coverage` (meta appended last, rest-c beside rest-b); `framework:verify:rest-b` replaced by its new 20-member list; `framework:verify:rest-c` added with 24 members. No other script touched.
- `.claude/hooks/tests/verify-aliases.test.ts` and `.claude/hooks/tests/playback-lane.test.ts` (commit `7dc26f5b0`, tests before product code, `Test-Change:` trailers): the three planned criterion tests and the core-derived playback lane list.

## Lane split — times used (criterion 2)

Source: capture-share merge verify at sha `23fc28a` on this host, log `issues/open/suite-reshape/capture-share/implementation/check-verify-1792424129133-741086.log` (`verify-stage framework:verify:core wall_time=417.8s`). Method: LPT over per-member `Done in` times with `test:emdash-kit`+`test:e2e:emdash-kit` fused (83.45s); within-lane order preserved from base rest-b. Remnant total 257.9s.

- `framework:verify:rest-b` ≈116.0s predicted: sb-offer-privacy .01, sb-mpa-meta 13.9, action-check 1.1, e2e:hero-small-h1 1.9, e2e:action-activation 2.8, version-migration 22.6, variant-parity 49.6, cf-domain-purchase .05, migrate-deploy-workers:typecheck 1.0, sb-cf-domain-meta .02, sb-lens-meta .49, backlink-coverage .52, backlink-validation-fixtures .04, backlink-promotion-map .03, backlink-pull-rebuild .25, backlink-pack-selection .18, offer-import-gate .05, offer-tracking 39.5, verify-spec-contracts .01, technical-page-inventory 1.2
- `framework:verify:rest-c` ≈129.0s predicted: sb-offer-reservation .02, sb-offer-scoping .03, sb-pattern-page-url .01, sb-pitch-selftests .06, sb-bootstrap-image-slots .85, emdash-kit 10.8, e2e:emdash-kit 72.7, hero-check .03, mpa-navigation 14.6, lead-trigger 6.5, remote-image 2.2, cf-pages-deploy 12.9, cf-workers-setup .09, sb-offer-reporting .11, backlink-single-cohort-benchmark .02, backlink-analysis-completion .11, ecommerce-coverage .01, stem-sampling .01, data-led-pr-campaign .88, journey-diffusion .01, backlink-kit-smoke .02, proper-noun-consistency .01, cast-draft-changelog .58, invariant-adherence .01

Deviation from plan D5 during implementation: `test:cf-pages-deploy` was initially written into both lanes (caught by the union/dedup test check before commit, removed from rest-b). Exact predicted lane sums from the base log: rest-b 135.3s, rest-c 122.6s — well balanced and far under rest-a (205.9s); no rebalance needed. (An earlier draft of this line read ≈116s/≈129s; corrected in check.fix, see N1 in review-B.)

## Proof results

| Criterion | Command | Commit | Result | Log |
|---|---|---|---|---|
| C1–C3 (membership, split, closure, fast-before-core, script-name delta) | `akrogon run-check --name verify-aliases -- bun test ./.claude/hooks/tests/verify-aliases.test.ts` | `98c545d54` | 20 pass 0 fail | `check-verify-aliases-1792424558132-1914253.log` |
| C3 (playback guard covers rest-c) | `akrogon run-check --name playback-lane -- bun test ./.claude/hooks/tests/playback-lane.test.ts` | `98c545d54` | 3 pass 0 fail | `check-playback-lane-1792424557988-1914255.log` |
| C2 (rest-b keeps backlink-promotion-map) | `akrogon run-check --name promotion-map -- bun test ./.claude/skills/test-audit-backlink-portfolio/test/promotion-map.test.ts` | `98c545d54` | 4 pass 0 fail | `check-promotion-map-1792424558131-1914383.log` |
| C3 (reachability) | `akrogon run-check --name merge-wiring -- bun test ./.claude/skills/test-audit-backlink-portfolio/scripts/test/merge-wiring.test.ts` | `98c545d54` | 1 pass 0 fail | `check-merge-wiring-1792424562659-1914780.log` |
| C3 (parallel-runner guard) | `akrogon run-check --name root-state-guard -- bun test ./.claude/hooks/tests/run-with-root-state-guard.test.ts` | `98c545d54` | 35 pass 0 fail | `check-root-state-guard-1792424564777-1914853.log` |
| C4 (core wall, after) | `akrogon run-check --name verify-after -- bun run framework:verify` | `98c545d54` | exit 0; `verify-stage framework:verify:core wall_time=222.3s` | `check-verify-after-1792424873222-1915485.log` (~310s wall) |
| checks.cheap receipt | `akrogon verify` | `98c545d54` | `verify cheap: 0`, `verify leaf 98c545d54…: green` | `check-cheap-1792424914873-2542650.log` |

## check.fix — F1 repair (head `7aeed8d54`)

F1: two new tests read `AKROGON_BASE`/`HEAD` as the remnant baseline, red once the split is in the base (B's repro: `check review-B-head-baseline: 1`, `check-review-B-head-baseline-1792425012692-2923630.log`, 2 fail). Repair `7aeed8d54` replaced them with structural assertions (rest-b/rest-c sequential core members, disjoint members, promotion-map in rest-b; pinned `framework:verify` namespace). Union completeness stays covered by the existing closure-preservation test. Deliberate-break proof of the corrected tests: `check aliases-broken-lane: 1` — `check-aliases-broken-lane-1792425172592-3247281.log` (rest-d + duplicate member → 3 fail including both corrected tests).

Rerun proofs on `7aeed8d54`:

| Proof | Command | Result | Log |
|---|---|---|---|
| C1–C3, leaf-base baseline | `akrogon run-check --name aliases -- bun test ./.claude/hooks/tests/verify-aliases.test.ts` | 20 pass 0 fail | `check-aliases-1792425176113-3257058.log` |
| C1–C3, HEAD baseline (AKROGON_BASE absent) | `akrogon run-check --name aliases-head-baseline -- env -u AKROGON_BASE bun test ./.claude/hooks/tests/verify-aliases.test.ts` | 20 pass 0 fail | `check-aliases-head-baseline-1792425162787-3204450.log` |
| checks.cheap receipt | `akrogon verify` | `verify cheap: 0`, `verify leaf 7aeed8d54…: green` | `check-cheap-1792425232182-3300036.log` |

Red-first evidence for the planned tests is in plan.md (verify-aliases-criteria red on base; playback-lane deliberate-break red).

## C4 comparison (per-member, both runs this host)

Base `23fc28a` (capture-share merge log): core wall **417.8s** — rest-a 205.9s, rest-b 417.8s (incl. meta 159.9s), cf-workers-deploy 108.4s, playback-probe 106.6s.
After `98c545d54` (`verify-after` log): core wall **222.3s** — rest-a 222.3s (new slowest), meta 214.8s, rest-b 165.0s, rest-c 159.6s, rest-a unchanged in membership.

Core wall dropped 417.8s → 222.3s (−47%). Meta and rest-a members ran slower under the wider parallelism (meta 160→215s, rest-a 206→222s) — parallel-load contention, not a verdict change; no member failed only under the new layout.

## Limitations / notes

- No failures required the isolation move-back rule.
- `scratch-root-inventory.test.ts` does not expand `--parallel` members; rest lanes were outside its coverage before and remain so (design-recorded blind spot).
- No docs affected (plan.md "Docs affected: none").
- No env, grants, or operator blockers; `akrogon status` shows no `Missing:` lines.

## Doc updates

None needed — no doc names lane membership.
