# Report: first-paint-reuse

Serial-solo implementation of the plan; no workers.

## Base and head

- Prior base (planning): `011c893c2459c60b58dc1ee35b58e57c9b608a53`
- Base after refresh: `ba779b22280a8f2ddee21e125ed0e0ebac45d049` (origin/main)
- Committed head: `c27dcd813a641b169c82d87e1c0de6a8059344c5`

Refreshes: fetch+rebase before implementing moved the branch onto
`ba779b2228` (test commit replayed, no conflicts); a second refresh after
the product commit moved nothing (already up to date).

## Changed files

- `.claude/skills/_shared/libraries/route-verdicts/index.cjs` — ported verbatim from Buffalo `f772a0b07`, plus `key(htmlRel)` returning the same memoized key `reused`/`pass` use (brief addition 1, C2).
- `.claude/skills/_shared/libraries/route-verdicts/index.d.cts` — ported; `key(htmlRel: string): string` added to `RouteVerdicts`.
- `.claude/skills/_shared/libraries/route-verdicts/route-verdicts.test.ts` — ported verbatim plus two added cases (test commit `260559868` rebased, originally `c504297f3`).
- `.claude/skills/dev-build-astro/scripts/verify-first-paint.js` — reuse hunk adapted to main's sequential loop: `openRouteVerdicts` import; `htmlFiles`/`relFor`; `playwrightVersion` inside the `FIRST_PAINT_PLAYWRIGHT_MISSING` guard; `dependsOn` lists the checker, `dist-dir.js`, browser-owner, static-http and `integrations/lens/mockup-types.ts` (C4); `toRun` filter; `ran <n>, reused <n>` summary; early save+ok when nothing to run; `failedRoutes` at both finding emitters; pass/save after the sentinel check before the findings return (D7). Buffalo's font-holding hunks left to `motion-arms-after-fonts` per the leaf split.
- `.claude/skills/dev-build-astro/verification-gates.json` — first-paint description gains the reuse-rule sentence only (lock item 6, D4).
- `package.json` — `test:route-verdicts` added to `framework:verify:cheap` (D5).
- `.claude/skills/dev-build-astro/test/hero-first-paint/run.js` — mirror pair line, optional `projectDir` on `runGate`, fresh store for the chromium-missing case, reuse block R1–R5, `dependsOn` static case (D3, D6).

## Criterion proofs

1. **Rebuild with no change runs 0** — `gate reuse unchanged rebuild runs 0 routes` [PASS]: `ran 0, reused 2` after a `.build-origin.json`-only (`built_at`) rewrite.
2. **One page's HTML runs only that page** — `gate reuse one-page change runs only that page` [PASS]: `ran 1, reused 1`.
3. **Non-HTML dist / checker / mockup-types / settings change runs all** — `gate reuse shared-asset change runs every route` [PASS] `ran 2, reused 0`; `gate reuse dependsOn names the checker and mockup-types` [PASS]; helper cases `a shared asset, checker file or setting change reruns every route` and `a file change inside a dependsOn directory … reruns every route` [PASS] (settings clause per brief note D).
4. **Failed/unmeasured/deleted routes leave the store and are measured** — `gate reuse failed route leaves the store`, `gate reuse returned failed route is measured`, `gate reuse deleted route leaves the store`, `gate reuse returned route is measured` [PASS]; helper `a completed save keeps only routes reused or passed in that run`, `a failing route is never stored …`, `a deleted route leaves the store` [PASS].
5. **`key()` returns the stored key** — helper `key() returns the key the store records for that route` [PASS].
6. **Exit codes, failure codes, finding lines unchanged** — all 23 pre-existing suite cases pass unchanged, including `playwright-missing`, `chromium-missing`, sentinels and both finding emitters.

## Commands run

- `check route-verdicts-red: 1` / `route-verdicts-red2: 0` / `route-verdicts: 0` — `bun run test:route-verdicts` (red pre-code, green `88ms`, 11 pass).
- `check hero-first-paint-red: 1` / `hero-first-paint-red2: 1` / `hero-first-paint: 0` — `bun run test:sb-hero-first-paint` on `c27dcd813`; 32/32 pass. Wall time ≈ 2.4 min (log `check-hero-first-paint-1795210806879-2178581.log`).
- `akrogon verify` on `c27dcd813` — **green** (cheap group incl. `test:route-verdicts`).

Logs kept under `implementation/` via `akrogon run-check`; suite also prints the trace dir per run.

## check.fix repairs (2026-11-20)

B's `Handed to A` items from review-B.md (slot B repaired A's F1 itself in `0c0c95de`/`eedeb889`, adding `reaper.mjs` to `dependsOn` plus the reaper reproduction case). Repair commit `ebe0781df` on top of `eedeb889`; head `ebe0781dfeed22b476d691bbb81db3c00351c30f`, base unchanged `ba779b2228`.

- **B F1 (criteria 1, 2 — prove browser visits):** warm and one-page reuse runs now assert `FIRST_PAINT_TRACE_DIR` output — zero trace files on the unchanged rebuild, exactly the four `pass-*.zip` traces on the one-page run. Red under `toRun = routes` break: warm run produced all 8 traces (`check fix-red-gate: 1`).
- **B F2 (criterion 3 — real checker inputs invalidate):** the mirror block now appends to the mirrored helper, mirrored `integrations/lens/mockup-types.ts` and the mirrored gate script on a warm store, each asserting `ran 2, reused 0`. Red under a `dependsOn` break dropping `mockup-types.ts` and the checker file: `mimeEdit`/`gateEdit` ran 0, reused 2 (`check fix-red-gate2: 1`).
- **B F3 (criterion 4 — retry the failed route):** `/hidden-reveal` stays in the dist; the retry run asserts `FIRST_PAINT_HIDDEN:/hidden-reveal:` on both viewports (exit 1 — measured again), then a byte-replaced copy passes `ran 1, reused 2`.
- **B F4 (criterion 5 — key() snapshot):** new case compares `key()` against the key an open store writes after the route's bytes change post-read. Red under `key = readKey` (`check fix-red: 1`).

Green proof on `ebe0781df`: `check route-verdicts-fix: 0` (12 pass), `check hero-first-paint-fix: 0` (34 pass, ~4.5 min), `akrogon verify` green.

## check.fix round 2 — red merge repair (2026-11-21)

Merge attempt `ec144642-1e06-4fdc-aea4-5159609e6ef0` rejected run `6bbf2cc7-7b48-49b5-a34d-a36fc02268d5`: `bun run framework:verify` exit 1 from `test:sb-hero-first-paint` on tested head `797dfb7304` over rebase target `0977bcd96b` (rejected base `ba779b2228`, rejected head `797dfb7304`). Reproducing command (narrowest failing): `bun run test:sb-hero-first-paint`.

**Merge F1** — the rebased branch picked up #776's `font-shift` case: three runs per observer copy must each be a measured cold run with a pass-A trace at the fold viewport (C1). Reuse saved kit run-1's pass, so runs 2–3 printed `ran 0, reused 1` and wrote no trace.

- Reproduced on the rejected head: `check merge-repro: 1` — `font-shift-kit` runs 2 and 3 FAIL `ran 0, reused 1` (`check-merge-repro-1795215901314-2085331.log`).
- Repair `28c95dc0bb`: `coldStore()` removes `siteDir/node_modules/.cache/route-verdicts` before each of the seven font-shift launches (a fresh project dir was tried first — it breaks the re-copy check which reads `src/scripts/` under `projectPath`; store deletion is C1's wording verbatim). No expectation changed.
- Green rerun on repaired head `28c95dc0bb7cfb744c07bf6d1314b77250220a5` (base `ba779b2228` unchanged): `check merge-rerun2: 0`, all 41 cases (`check-merge-rerun2-1795216314154-2395422.log`, ~6.5 min). `akrogon verify` green on `28c95dc0b`.

## Known limitations / notes

- Store format `v1`; a format change bumps `STORE_VERSION` in the path. Consumers (`lighthouse-reuse`, `contrast-reuse`, `capture-review-reuse`) reuse this helper unmodified.
- The settings clause proof rides on the helper's settings test (brief's per-checker scope note); the gate's `settings` object is `{ viewports, playwright }`.
- No doc changes needed beyond `verification-gates.json` (plan D6/`Affected docs`); `post-build-gate.md` describes unchanged check semantics.
- `motion-arms-after-fonts` and `first-paint-parallel-pairs` also touch `verify-first-paint.js`; whichever lands second rebases (design Dependencies note).
