# Implementation report: lighthouse-reuse

Serial-solo (one unit per plan waves); A implemented directly, no workers.

## Changes

- `4ee9e02787` (plan phase) — `test/lighthouse-floor.test.ts`: six `reuse:` cases + typed `runSampledPages` + ok-line `ran/reused` assertion, committed red before product code.
- `342b6b383` — `scripts/verify-lighthouse-floor.js`: moved the sampled-page loop out of `main()` into exported `runSampledPages({projectPath, distRoot, selected, runPage, lighthouseVersion, chromeVersion})` returning `{code, ran, reused}`; injected `runPage({url})` returns the parsed LHR (`report === undefined` maps to `LIGHTHOUSE_REPORT_MISSING`); real runner is `measurePage` wrapping `runLighthouse` + report read; `openRouteVerdicts` reuse block ported from Buffalo `f772a0b07` with `dependsOn` = checker, `dist-dir.js`, `static-http.mjs`, `integrations/lens/mockup-types.ts` (C4) and Buffalo's settings list; early `toRun.length===0` exit still `save()`s; `pass()` only on decidePageRun `pass`; early-return failures never save; ok line is `ok (N pages; ran R, reused U)`. `verification-gates.json`: Buffalo reuse sentence appended to the lighthouse-floor description verbatim (D5).
- `76c2cb3f8` — test correction (one wrong expectation under the implement exception): deleting `epsilon` promotes unsampled `gamma` into the five-page sample, so the early-exit run is `ran 1` measuring `/gamma/`, not `ran 0`; cited real `selectPages` output.
- `83f19f762` — B's check.repair F3: post-build-gate wording accepts measured or reused passes.
- `25db22555` — check.fix F1/F2 test cases: deletion with no unsampled replacement (proves the all-reused `save()`), independent `lighthouseVersion`/`chromeVersion` invalidation (proves the runtime-version settings), tightened the mirror case to assert the actual call list. Each new case shown red on a deliberate product break (`check fix-f1-red`, `check fix-f2-red`), green after restore (`check fix-cases-green`).

## Commands run

- `check lighthouse-reuse-green: 1` — 5/6 reuse tests; deleted-page case red on the planned expectation (log `implementation/check-lighthouse-reuse-green-1795225858845-3478475.log`).
- `check lighthouse-reuse-green2: 1` — same case red: promoted page is `/gamma/`, not `/zeta/` (log `implementation/check-lighthouse-reuse-green2-1795225867940-3481606.log`).
- `check lighthouse-reuse-green3: 0` — all six reuse tests pass in 0.13 s (log `implementation/check-lighthouse-reuse-green3-1795225872587-3482822.log`).
- `check lighthouse-floor-full: 0` — `bun run test:lighthouse-floor`, 16 pass / 0 fail, 41.94 s, `realLaunches === 2` held (log `implementation/check-lighthouse-floor-full-1795225921731-3485306.log`). Run on head `76c2cb3f8`.
- `check fix-f1-red: 1` / `check fix-f2-red: 1` — deliberate product breaks (early-exit save removed; version fields dropped) each fail exactly their new case (logs `implementation/check-fix-f1-red-1795226284364-3609727.log`, `implementation/check-fix-f2-red-1795226287447-3614231.log`).
- `check fix-cases-green: 0` — all eight reuse cases pass after restoring the gate (log `implementation/check-fix-cases-green-1795226290398-3616397.log`).
- `check lighthouse-floor-full-fix: 0` — `bun run test:lighthouse-floor`, 18 pass / 0 fail, 42.85 s, `realLaunches === 2` held (log `implementation/check-lighthouse-floor-full-fix-1795226340722-3625741.log`). Run on head `25db22555`.
- `akrogon verify` — `verify leaf 25db22555f6e8b12a462d5b6074ccb740a5cf44f: green`.
- `check route-verdicts-suite: 0` — `bun run test:route-verdicts`, 12 pass / 0 fail (settings-change clause of criterion 3, per brief note D) (log `implementation/check-route-verdicts-suite-1795225923822-3502124.log`).
- `akrogon verify` — `verify leaf 76c2cb3f89a25efd6cd35f1e6546570ed22e192c: green` (cheap command chain incl. `framework:verify:cheap`).

## Criterion proofs

1. Rebuild no change → `ran 0, reused 5`, `calls === []` (`reuse: an unchanged rebuild…`). Green on `76c2cb3f8`.
2. Sampled `/beta/` HTML edit → `ran 1` calls `['/beta/']`; unsampled `/gamma/` edit → `ran 0` (`reuse: an HTML-only change…`). Green.
3. `shared.css` append → `ran 5`; mirrored checker/dist-dir/helper/static-http/mockup-types edits each → `ran 5`; settings clause via helper suite (12 pass). Green.
4. Below-floor `/beta/` → `code 1`, absent from saved `routes`, `LIGHTHOUSE_FLOOR:/beta/:score=56:lcp_ms=…` + `LIGHTHOUSE_FLOOR_BLOCKING` verbatim; unchanged bytes remeasured (3 calls); repaired → `ran 1, reused 4`; existing suite intact (`test:lighthouse-floor` whole). Green.
5. Deleted sampled page drops from store on the all-reused save and the promoted page is measured; return of the page remeasures it (`reuse: a deleted sampled page…`); deletion with no unsampled replacement takes the all-reused early exit, whose save still drops the page and whose restore is measured (`reuse: a deleted sampled page with no unsampled replacement…`, added at check.fix F1, shown red by removing the early-exit save). Green.
6. Ok line: real passing run asserts `lighthouse-floor: ok (1 pages; ran 1, reused 0)`. Green inside full suite.
7. Runtime settings (F2's surface of criterion 3): `lighthouseVersion` bump then `chromeVersion` bump each `ran 5` with 5 calls; unchanged versions `ran 0` (`reuse: a resolved Lighthouse or Chrome version change…`). Green.

## Base and head

Base `93b2970cbb` (`AKROGON_BASE`, `origin/main` at refresh — branch was already up to date; no rebase moves). Head `25db22555` (reviewed head `76c2cb3f8` plus B's F3 doc commit `83f19f762` and the F1/F2 test commit `25db22555`).

## Known limitations

- None. No env values needed; `grants: []`; no paid or live operations. Buffalo repo used read-only.
- `post-build-gate.md` left unchanged per first-paint-reuse's reading (run-policy semantics unchanged; reuse rule ships in `verification-gates.json`, lock item 6) — noted in plan.md for review.
