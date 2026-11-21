# Review A: contrast-reuse

Base `a1021dd60b30`, reviewed head `3fddf6c08c` (commits `efb81613ba` tests + `3fddf6c08c` product).

## Verification evidence

- `akrogon verify` on `3fddf6c08c`: `verify leaf 3fddf6c08c...: green` (fresh checkout, `checks` cheap suite).
- `check contrast-reuse-tests: 0` — 5/5 pass (log `check-contrast-reuse-tests-1795227446004-72967.log`): warm `ran 0, reused 4` with report routes/findings/elements preserved; `about` edit `ran 1`, `404.html` edit `ran 2` (C3 both routes resolve); `site.css` and component-id change `ran 4`; mirrored helper/checker/mime edits `ran 4`; `bad.html` absent from saved store and remeasured.
- `check route-verdicts-helper: 0` — 12/12 (settings clause per brief note D).
- `check contrast-self-test: 0` — all self-test cases pass (measurement unchanged, criterion 5).
- `check e2e-declared-surfaces: 0` — 5/5 incl. census `report.routes` equality and per-route findings (criterion 5).
- Red evidence at planning: `check-contrast-reuse-red-1795227368896-4185098.log` (all 5 red on missing feature).

## Findings

None. The diff is the planned port: verbatim Buffalo hunk plus C3 served-file keying (`resolveStaticFile` mirrors `serveStatic` byte-for-byte) and C4 `mockup-types.ts`, plus the transitively imported `reaper.mjs`, `repo-paths`, `semantic-carrier-contract` in `dependsOn`. `verdicts.reused` memoizes keys before measurement; `pass()` is gated on `rel !== null` and no `fail` finding; `save()` runs before the report write. `ran_routes`/`reused_routes` are additive; no report consumer changed.

Nits held (none blocking):
- Warm-run `findings` order places stored findings after measured ones; no consumer reads order (verdict and criteria read state membership).
- `node-html-parser` version is not in `settings`, matching first-paint; the only user (`validateStaticSemanticCarrier`) is not on this script's measured path.
- `text-contrast-measurement.md` still says "measures every rendered text element"; left untouched per design exclusion B/D (recorded under Docs below, not a defect).

## Docs

Documented behavior changed: routes now reuse stored passes. The one doc page describing the check, `test-verify/subroutines/verify/text-contrast-measurement.md`, reads `findings`/`coverage_basis`/exit codes, all unchanged; its "measures every rendered text element" wording stays per the locked design exclusion. No `AREA.md` in the diff. No other doc claim about `ran_routes`/`reused_routes` exists on main.

## Lessons

None found; `LESSONS.md` untouched.

## Grants / counts

No grants, no paid or live launches; all runs local. Count matches the `check-*.log` files.

Verdict: ready.
