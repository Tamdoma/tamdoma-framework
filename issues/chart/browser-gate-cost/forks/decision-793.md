# Seed decision #793: Every repair round reruns first-paint, lighthouse-floor, text-contrast and site capture on all routes, so a one-page fix costs about 10 min of browser time and a full re-judgment

## Question

Tamdoma/tamdoma-framework#793, `## Operator decision (Ivan Juras, 2026-11-20)`

## Findings

Account check 2026-11-20T20:30Z, pull start 2026-11-20T18:17:13Z (recorded in issues/chart/verify-red-tests/CHART.md `## Autopilot`):
- author ivanjuras: `permission` admin; `lastEditedAt` null; `userContentEdits.totalCount` 0, so no body editor and no edit at or after the pull start.
- Commands: `gh api graphql -f query='query{repository(owner:"Tamdoma",name:"tamdoma-framework"){issue(number:793){author{login} lastEditedAt userContentEdits(first:50){totalCount nodes{editor{login} editedAt}}}}}'`, then `gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`. Mirror `issues/seeds/793-every-repair-round-reruns-first-paint.md` matches its INTAKE.md copy.

## Taken

## Operator decision (Ivan Juras, 2026-11-20)

The four browser checks verify only the pages a change touched. Every other page reuses its stored pass. This is the operator's signed solution, built with both consultants (AGY Neon and Claude Fable 5.2) and proven on Buffalo Exterminators (134 routes). Astro `experimental.incrementalBuild` is rejected: the full build takes 2.5 s, and it is not the cost.

### What ships

1. Shared helper `.claude/skills/_shared/libraries/route-verdicts/index.cjs` (with `index.d.cts` and `route-verdicts.test.ts`).
   - Store: `<project>/node_modules/.cache/route-verdicts/v<STORE_VERSION>/<checker>.json`. Gate input hashing skips `node_modules`, so writing the store voids no gate run. A format change bumps `STORE_VERSION`, which is part of the path.
   - Key per route: sha256 over the route's HTML bytes, a hash of every non-HTML dist file (minus `.build-origin.json`, which carries `built_at`), a hash of `dependsOn` files and directories (the checker's code, the helper itself and design inputs), and the checker's settings (viewports, tool versions, schemes, stub flag).
   - The key is read once before the route is measured, so a page rebuilt mid-run reruns next time.
   - Only passes are stored. `save()` keeps only routes reused or passed in this run. Failed, unmeasured and deleted routes leave the store.
   - No change detection, no `build-origin.cjs` change and no `--routes` flag. A route reruns when its bytes or anything it depends on change.
2. `dev-build-astro/scripts/verify-first-paint.js` and `verify-lighthouse-floor.js` measure only non-reused routes and print `ran <n>, reused <n>` in the ok line. Exit codes and finding lines are unchanged. The Playwright version is resolved inside the existing `FIRST_PAINT_PLAYWRIGHT_MISSING` guard.
3. `test-verify/scripts/measure-text-contrast.ts` stores each passing route's element count and non-failing findings and merges them back, so the report still covers every route. It adds `ran_routes` and `reused_routes`. Composition attribution is part of the key.
4. Site capture (`_shared/libraries/finished-site-review/site-capture.ts`, `test-verify/scripts/run-site-capture.ts`):
   - The manifest gains `capture_id`, a sha over `build_id` and every capture's PNG and JSON hash. Each route gets `reused` and, when reused, `prior_review`.
   - A route is reused only when all of these hold:
     - Its key matches. The key includes the handoff's design inputs and `finished-site-review.md` itself.
     - The `site-review.json` beside the capture dir carries one of the route's stored capture ids.
     - That review lists the route `pass` with no finding on it, operator findings included.
     - The stored PNG and JSON still match their hashes on disk.
   - A carried route keeps both the reviewed id and the new one, so a reviewer that dies mid-round loses no reuse.
5. `test-verify/subroutines/verify/finished-site-review.md`:
   - Judge only `reused: false` routes.
   - Copy each `prior_review` entry into `site-review.json` as it is.
   - Write `capture_id` into `site-review.json`.
   - `coverage_basis` stays `scope=census` and adds `reused=<n>`.
6. `verification-gates.json` first-paint and lighthouse-floor descriptions state the reuse rule.

Not in scope:
- The other 17 dev-build-astro gates, render coverage and image coverage. Together they take under 12 s and still run whole.
- `advance-phase.ts`, `run-verification-gates.ts`, gate receipts and close rules. None change.

Done when:
- A rebuild with no change runs 0 routes in all four checks.
- A one-page change runs only that page.
- A shared asset, checker code, settings, design input or checklist change runs every page.
- A route never keeps a pass it failed or that its review did not judge clean.

Verified here: `hooks:verify` 5503 pass, 0 fail. `test:meta-content-coverage` 74 pass. `test:lighthouse-floor` 10 pass. `test:sb-hero-first-paint` and the text-contrast `--self-test` pass. The helper has 9 tests. The capture reuse test covers these cases: a stale capture_id, a dead reviewer, a second review round, an operator finding, a design input change and a tampered PNG. Live, on a copy of the 134-route site with final code:

| case | first-paint | lighthouse | contrast | capture |
|---|---|---|---|---|
| cold | ran 134, 174 s | ran 5, 52 s | ran 134, 58 s | ran 134, 280 s |
| rebuild, no change | ran 0, 0 s | ran 0, 0 s | ran 0, 1 s | ran 0, 0 s |
| one page's data edited | ran 1, 2 s | ran 0 (page not sampled) | ran 1, 2 s | ran 1, 3 s (only that page judged) |
| shared CSS edited (pre-fix build of the same logic) | ran 134 | ran 5 | ran 134 | ran 134 |

seed decision from Tamdoma/tamdoma-framework#793, taken at import on 2026-11-20, not asked, decided by ivanjuras
