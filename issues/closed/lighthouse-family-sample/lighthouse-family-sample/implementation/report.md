# Implementation report: lighthouse-family-sample

Base: `ba779b22280a8f2ddee21e125ed0e0ebac45d049` (AKROGON_BASE after refresh). Committed head: `dbebaed11c`.

Refresh history: initial refresh no-op at `011c893c`; post-wave refresh rebased `011c893c→ba779b2228`, head `abc6720132→dbebaed11c` (3 commits replayed cleanly).

## Wave 1 (delegated, subagents config)

- **U1** (worker sa-1, worktree `lighthouse-family-sample-u1`, cherry-picked `30ce20200e`→`c065ecf80a`): `selectPages(projectPath, distRoot)` in `verify-lighthouse-floor.js` reads `.page-map.json`, resolves each candidate route via `entryForRoute`/`routeFileFor`, samples home + first route of each ≥2-route page file + single pool capped at 5; `{error}` `PAGE_MAP_MISSING`/`PAGE_MAP_SHAPE_MISMATCH` fails in `main` before any Lighthouse work; `validateEntries` moved into `composition-page-map-resolver.js`, `verify-page-map.js` requires it; ok line prints `(<n> pages, <m> routes, <k> page files)`.
- **U2** (worker sa-2, worktree `lighthouse-family-sample-u2`, cherry-picked `917371bb88`→`dbebaed11c`): registry entry `artifacts: ["${project_path}/.page-map.json"]`, `timeout_ms: 600000` with Bash 10-minute maximum named; `post-build-gate.md` bullet and checklist line state the rule.

Notable worker pick: `selectPages` orders candidates single-pool-first then family blocks in map order; the planned tests assert exact candidate/page arrays and pass. 404 exclusion is by resolved route suffix `/404` (covers nested `404.html`).

## Commands and results

- `akrogon run-check --name lighthouse-floor-plan-red -- bun run test:lighthouse-floor` → exit 1 (planned red, 6 fail/6 pass) — check-lighthouse-floor-plan-red-1795210261204-2057105.log
- `akrogon run-check --name lighthouse-floor-plan-red2` (map-failure tests) → exit 1 — check-lighthouse-floor-plan-red2-1795210296648-2075743.log
- `akrogon run-check --name lighthouse-floor-u1` (post-U1 pick) → exit 1, only U2-owned registry test red — check-lighthouse-floor-u1-1795210743804-2181139.log
- `akrogon run-check --name lighthouse-floor-u2` (post-U2 pick) → exit 0, 13/13 — check-lighthouse-floor-u2-1795210788143-2194266.log (~42 s wall)
- `akrogon run-check --name lighthouse-floor-final` (rebased head `dbebaed11c`) → exit 0, 13/13 — check-lighthouse-floor-final-1795210853989-2261218.log (~43 s wall, includes the two real Lighthouse launches ~10 s + ~33 s)
- `akrogon verify` on `dbebaed11c` → `verify leaf dbebaed11c…: green` (covers `checks.cheap`: install + guard own-modules + `framework:verify:cheap`, which includes `test:page-map` self-test of the moved `validateEntries`)
- Workers: `node verify-page-map.js --self-test` PASS (U1); JSON parse + `-t registry` 1/1 pass (U2).

## Criterion → proof

| Criterion | Proof | Result |
|---|---|---|
| 1 | 'selection: home first…' + 'floor verdict…' tests in lighthouse-floor.test.ts | green (final run) |
| 2 | 'selection: ambiguous sources…' (empty/layout-only/two-page rows pooled; `candidates` = full non-404 set incl. no-entry route) | green |
| 3 | 'map failure' unit + spawn tests (one stderr line, no Lighthouse run) | green |
| 4 | 'registry … binds the page map' (artifacts/timeout_ms/Bash-max) | green; runner rule `gate-input-scope` c2 untouched |
| 5 | 'real run' + 'real runner failure' + 'launches exactly two' on map-carrying fixtures | green |

## Files changed

- `scripts/verify-lighthouse-floor.js`, `scripts/verify-page-map.js`, `scripts/lib/architecture/composition-page-map-resolver.js` (U1)
- `verification-gates.json`, `subroutines/phases/post-build-gate.md` (U2)
- `test/lighthouse-floor.test.ts` (committed at plan pass, `62603e30`/`d5ab8e9de3` after rebase, Test-Change trailer)

## Grant count lines

No grants, no paid operations; `.env` untouched; `akrogon status` showed no `Missing:` lines.

## Known limitations / unverified criteria

- Held design limit stands: a heavy single-route page can miss the sample on a site with ≥5 multi-route page files.
- Nested directory `404/` routes (e.g. `/x/404/`) are excluded alongside `404.html` files — consistent with the 404-exclusion intent.
- No unverified criteria; merge_checks deferred to merge (`akrogon verify --attempt <id>`).

## check.fix 2026-11-20

Input: review-B `Handed to A` F1–F5 (B's repairs landed through `329151ed6d`; reviewed head `dbebaed11c`, repair head this commit `87cfde9a4e`).

Repairs (test file only, commit `87cfde9a4e`, Test-Change trailer):
- F1/F4: 'families' selection fixture now asserts path-ordered candidates and all five family representatives past five (`['/', '/blog/one/', '/brands/a/', '/categories/a/', '/products/a/']`), replacing the five-page-cap + map-order expectation.
- F2: `/404` and `/deep/404` directory-route fixture entries replaced by real `404.html` and `x/404.html` file writes in both affected sub-cases.
- F3: spawn test gains the wrong-shape row case asserting exit 1, exactly one `PAGE_MAP_SHAPE_MISMATCH` line, no Lighthouse output. Red evidence: check-lighthouse-fix-f3-red-1795211649542-2888307.log (break: newline-joined findings + unsanitized detail; Node multiline case red too).
- F5: floor-verdict test asserts `evaluatePage('/products/a/', below-floor LHR)` names the route, score, LCP and blocking URLs. Red evidence: check-lighthouse-fix-f5-red-1795211652885-2889159.log (break: floor line dropped the route).

Proof after repair on `87cfde9a4e`: `akrogon run-check --name lighthouse-floor-fix` → 17/17 pass (check-lighthouse-floor-fix-1795211700859-2891005.log, ~42 s); `akrogon verify` → green on `87cfde9a4e`. Base `ba779b2228` unchanged (no branch movement this pass).
