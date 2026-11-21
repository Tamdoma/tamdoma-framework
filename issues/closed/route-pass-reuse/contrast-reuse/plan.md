# Plan: contrast-reuse

Serial-solo run: one cohesive change — the reuse hunk in one script plus
its one test file — so every wave holds one unit and A implements it
directly, no workers.

## Read-first paths

- `.claude/skills/test-verify/scripts/measure-text-contrast.ts` (the script; byte-identical to Buffalo `f772a0b07^` — verified with `diff`, so the hunk ports verbatim except C3/C4)
- Buffalo Exterminators `f772a0b07`, `git show f772a0b07 -- .claude/skills/test-verify/scripts/measure-text-contrast.ts` (source hunk, read-only)
- `.claude/skills/_shared/libraries/route-verdicts/index.cjs` + `index.d.cts` (consumed helper from `first-paint-reuse`, on main; `openRouteVerdicts`, `reused`, `pass`, `save`)
- `.claude/skills/_shared/libraries/static-http.mjs` (`resolveStaticFile`, the C3 served-file resolver; imports `integrations/lens/mockup-types.ts` line 21, the C4 dependsOn member)
- `.claude/skills/dev-build-astro/scripts/verify-first-paint.js` lines 337–360, 505–512 (sibling port on main; dependsOn/settings shape to mirror)
- `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` (`parseDistRoot`, `assertDistRoot`; dependsOn member)
- `.claude/skills/dev-build-astro/test/hero-first-paint/run.js` lines 351–376 (mirror-of-checker pattern for editing dependsOn members off-checkout)
- `.claude/skills/test-verify/test/site-capture.test.ts` (bun:test + spawnSync('bun', script) convention; `/404.html` route fixtures)
- `.claude/skills/dev-build-astro/test/declared-surfaces/e2e.spec.ts` (census read: `report.routes` equality; criterion 5 proof)
- `.claude/skills/test-verify/subroutines/verify/text-contrast-measurement.md` (report consumer; NOT edited — design exclusion B/D)
- `package.json` (`test:meta-content-coverage` line 40 already runs `bun test --isolate ./.claude/skills/test-verify/test/`; `test:route-verdicts` line 28)

## Decisions

- **D1** Port the Buffalo reuse hunk verbatim into `measure-text-contrast.ts`: `openRouteVerdicts` require after `createRequire`; `RoutePass` interface (`measured_elements`, non-failing `findings`); `Report.report` gains `ran_routes`, `reused_routes`; the `verdicts` call, `reusedPasses`/`toRun`/`ranElements` maps after `compositionRecords`; loop iterates `toRun`; post-measurement `verdicts.pass` per non-failing `toRun` route, `save()`, merge-back of stored counts and findings; ok line gains `; ran <n>, reused <n>`.
- **D2** Route keying per C3: replace Buffalo's `htmlRelFor` with the served file — `resolveStaticFile(distRoot, route)` (already imported from `static-http.mjs`) gives the file the server returns, so `/404.html` and `/404` both resolve to `404.html`; the store key is the path relative to `distRoot`. `null` means the route is never reused and always measured. The verbatim `for route of routes { verdicts.reused(rel) }` loop memoizes every route's key before measurement, so `pass()` later stores the pre-measurement bytes.
- **D3** `dependsOn`: `[import.meta.path, require.resolve('../../test-audit-satellite-network/scripts/contrast-core'), require.resolve('../../_shared/libraries/static-http.mjs'), require.resolve('../../_shared/libraries/browser-owner/index.mjs'), require.resolve('../../_shared/libraries/browser-owner/reaper.mjs'), require.resolve('../../_shared/libraries/repo-paths'), require.resolve('../../dev-build-astro/scripts/lib/dist-dir.js'), <repo>/integrations/lens/mockup-types.ts]` — Buffalo's list plus `reaper.mjs` (first-paint's `launchTestBrowser` executable, first-paint-reuse precedent), `repo-paths/index.ts` (imported; its output feeds `compositionDirs`) and `mockup-types.ts` (C4: `static-http.mjs` imports it). `require.resolve` resolves `.ts` under Bun — verified.
- **D4** `settings`: verbatim Buffalo `{ viewports: VIEWPORTS, schemes, playwright: require('@playwright/test/package.json').version, compositions: compositionRecords.map(r => [r.route, [...r.components]]) }` — `schemes` (emitted color schemes, brief note B) and composition attribution (lock item 3) are computed per run and land in the key.
- **D5** Test file `.claude/skills/test-verify/test/text-contrast-reuse.test.ts`: real runs at the script boundary — `spawnSync('bun', [SCRIPT, project, '--dist-root', dist, '--composition-maps-path', maps])` on synthetic temp dists carrying `.build-origin.json` `routes: ['/', '/about', '/404', '/404.html']`; projects carry `.build-published.json` (matching `build_id`) so the store lands under `<project>/node_modules/.cache`. `--composition-maps-path` always passed so `.spec/workspaces` discovery can never run. Mirror block copies the script plus every dependsOn member to a tmp tree at repo-relative paths with a symlinked `node_modules` (hero-first-paint run.js pattern).
- **D6** Report consumers on main (the design's `Open for the plan:`): `text-contrast-measurement.md` reads `findings`/`coverage_basis` (unchanged fields; the doc is excluded by design anyway); `test/declared-surfaces/e2e.spec.ts` reads `report.routes`, `measured_elements`, `findings` (unchanged); finished-site-review recordings are read-only evidence. `ran_routes`/`reused_routes` are additive — no consumer edits.

## Interfaces

- `openRouteVerdicts<RoutePass>({ checker: 'text-contrast', projectPath, distRoot, dependsOn, settings })` — consumed from `first-paint-reuse`; store at `<project>/node_modules/.cache/route-verdicts/v1/text-contrast.json`, shape `{ version, checker, routes: { <served-file rel>: { key, data: RoutePass } } }`.
- `resolveStaticFile(root, pathname) => absolute path | null` — already imported; reused for route→served-file mapping.
- Report: additive `report.ran_routes`, `report.reused_routes`; `routes`, `measured_elements`, `findings`, `coverage_basis` unchanged for measured routes (criterion 5).

## Checklist (waves)

### Wave 1 — test commit (before product code)

- `.claude/skills/test-verify/test/text-contrast-reuse.test.ts` — four reuse cases + static dependsOn assertion, driven by real script runs on temp dists plus a checker mirror (D5). Red until the script gains reuse.

### Wave 2 — product code

- `.claude/skills/test-verify/scripts/measure-text-contrast.ts` — reuse hunk (D1–D4). `text-contrast-measurement.md` not touched (design exclusion).

## Criterion proofs

1. **Rebuild with no change → `ran_routes` 0, report holds every route with stored counts and findings** — test `reuse: an unchanged rebuild runs 0 routes and still reports every route`: cold run on the 4-route dist exits 0 with `ran_routes 4, reused_routes 0`; `.build-origin.json` `built_at` rewritten (a non-HTML file the shared hash skips); warm run exits 0 with `ran_routes 0, reused_routes 4`, `report.routes` still `[/, /404, /404.html, /about]`, `measured_elements` equal to the cold run, and the stored `unresolved` finding (an `aria-hidden` span on `/`) present. Command: `bun test --isolate ./.claude/skills/test-verify/test/text-contrast-reuse.test.ts`. Size: minutes (2 browser runs). Rerun trigger: script or test change.
2. **HTML-only change to one page → only that page measured, `/404.html` resolvable** — test `reuse: an HTML-only change runs only that page`: cold run; edit `about/index.html` bytes → `ran_routes 1, reused_routes 3`; then edit `404.html` → `ran_routes 2` because `/404` and `/404.html` key to the same served file (C3). Command: same.
3. **Non-HTML dist / checker / helper / `mockup-types.ts` / settings / attribution change → every route** — test `reuse: shared dist, attribution or dependsOn changes run every route`: append to `assets/site.css` → `ran_routes 4`; change the composition-map `component` id → `ran_routes 4` (attribution in key, lock item 3). Mirror: cold `ran 4`, warm `ran 0`, then edits to mirrored `route-verdicts/index.cjs`, mirrored `measure-text-contrast.ts` and mirrored `mockup-types.ts` each → `ran_routes 4`. Static case: script source's `openRouteVerdicts` call names every dependsOn member. Constant settings (viewports, Playwright version) proven by helper tests per brief note (D): `bun run test:route-verdicts`. Commands: `bun test --isolate ./.claude/skills/test-verify/test/text-contrast-reuse.test.ts` + `bun run test:route-verdicts`.
4. **Failing route not stored, measured next run** — test `reuse: a route with a failing finding is not stored and is measured next run`: dist adds `bad.html` (a low-contrast element) → exit 1, `ran_routes 5`, saved store `routes` lacks `bad.html`; unchanged rerun → exit 1, `ran_routes 1, reused_routes 4`; repaired bytes → exit 0, `ran_routes 1, reused_routes 4`. Command: same as criterion 1.
5. **Measurement and verdicts unchanged for measured routes** — `bun .claude/skills/test-verify/scripts/measure-text-contrast.ts --self-test` (readiness proof O6: exit 0 on main) plus the census read in `bun run test:e2e:declared-surfaces` (`report.routes` equality, per-route findings at both viewports). Self-test: seconds; e2e: minutes (real astro build). Rerun trigger: collector/evaluator code changes.

## Condition checks (decisions vs done-criteria)

- **D1 `verdicts.pass` gated on no `fail` finding** — condition: a route that failed is never stored. Criterion-4 case proves store absence and re-measurement; the guard is `!routeFindings.some(f => f.state === 'fail')` in one expression, and `unresolved` findings do pass (criteria 1/4 cover both states: the aria-hidden route is stored, the failing route is not).
- **D1 merge-back ordering** — condition: reused routes still appear in `routes`, `measured_elements` and `findings`. Criterion-1 assertions (routes list, element sum equality, stored unresolved finding) fail if the merge-back is dropped — shown red as part of the missing-feature run.
- **D2 key read before measurement** — condition (lock): `pass()` must bind the bytes that were measured. The upfront `reused()` loop memoizes every key before the browser runs; verbatim port. A mid-run rebuild is stored under pre-measurement bytes and reruns next time — traced through `keyFor`'s `keys` map; no test (requires a build racing measurement).
- **D2 `null` resolution never reuses** — condition: a route with no served file is measured every run. Traced: `rel === null` skips `reused()` and `pass()` by the same guard; no stored entry can exist for a key that is never computed.
- **D3 dependsOn completeness** — condition: checker/helper/MIME-map changes rerun everything. Mirror edits prove three members end-to-end; the static case asserts the full list in the source; remaining members share the identical `dependsOnHash` mechanism (helper-proven).
- **D4 attribution/schemes in settings** — condition: a composition or emitted-scheme change reruns every route. Composition case proven directly; `schemes` sits in the same `JSON.stringify(settings)` hash (traced; an emitted-scheme flip rides a non-HTML CSS change, which criterion 3's `site.css` case already forces to `ran 4`).
- **D5 mirror fidelity** — condition: mirrored runs exercise the real key path. Mirror keeps repo-relative layout plus `node_modules` symlink, so `require`/`import` chains land on the mirrored files; the warm `ran 0` proves the mirror reads the same store.
- **`verdicts.save()` always runs** — condition: only routes reused or passed this run stay stored (helper contract). Every test asserts counts from a saved store; a missing `save()` leaves the store stale and fails criterion 2/4 assertions — covered by the missing-feature red run.

## Red-at-planning evidence

- `check contrast-reuse-red: 1` — `bun test --isolate ./.claude/skills/test-verify/test/text-contrast-reuse.test.ts` on unmodified main code: all 5 tests fail for the intended reason — each run-case's first `counts` assertion sees `ran_routes`/`reused_routes` `undefined` (the fields do not exist), and the static case finds no `openRouteVerdicts` in the script source. The runs themselves exit 0/1 correctly and write reports, so the red is the missing feature, not harness failure (log `implementation/check-contrast-reuse-red-1795227368896-4185098.log`).
- Condition-check red runs: no temporary edits needed — every condition case fails on the missing feature itself (no `pass`/`save`/`reused` calls, no fields), so the single clean-red run above covers them.

## Open questions

`Open for the plan:` answered at D6 — report consumers need no edits. Brief/design conflict: none found; `text-contrast-measurement.md` stays untouched per design (Buffalo's one-line doc change dropped per brief B/D).

## Affected docs

No agent or human doc is affected. `text-contrast-measurement.md` describes report fields that are unchanged; `verification-gates.json` carries no text-contrast entry (the check runs under the test-verify subroutine, not the gate registry — the lock's description update covered first-paint and lighthouse-floor only).

## Grants / blockers

No paid or live operations. `grants: []`, `env_names: []`, no `Missing:` lines in `akrogon status`. Buffalo repo is read-only evidence (signpost 6a). `bun install --frozen-lockfile --backend=copyfile` was run in this worktree during the pass (deps were absent).

## Implementation notes

- Report `findings` order changes on warm runs (measured first, stored appended); no consumer reads order — `verdict` and every criterion read state membership only.
- `pass()` calls `verdicts.pass(rel, data)` only when `rel !== null`, so `bad.html`-style routes and unresolvable routes never touch the store.
- 2026-11-21 · check.fix B F2 (proof gap): criterion 3 cases extended — mirrored `contrast-core.ts` edit and an HTML-only dark media-rule add (emittedSchemes scans HTML) both expect `ran_routes` = every route; static assertion scoped to the `dependsOn:`/`settings:` blocks so a bare import cannot satisfy it.
- 2026-11-21 · check.repair B F1 (fixed by B, `7976b027d3`): the store entry under each served file now keeps per-requested-URL passes (`FilePasses`), so `/404` and `/404.html` sharing `404.html` no longer leak a pass between aliases.

- 2026-11-21: Keep each requested URL's pass under its served-file key so aliases retain their own findings and a passing alias cannot cover a failed URL (brief done-criteria 1 and 4, design lock item 3 and correction C3).
