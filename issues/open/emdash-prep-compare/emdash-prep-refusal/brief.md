# Brief: emdash-prep-refusal

## What
Join prep (`runJoinPrep` in `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, about lines 1590-1655) refuses on a project whose config has `worker.runtime: emdash` when any protected route was not compared. Protected routes are the join set's required routes (`joinRoutesFor(...).required`) minus the joining offer's own declared routes. A protected route counts as compared only when both the live and the candidate capture hold it with a successful (2xx) document response. The capture records each route's document response status for this (A,B). The refusal halts with the new code `UNCHANGED_OUTPUT_NOT_COMPARED`, listing every uncompared route. `unchanged-output.json` is still written and records `pass: false`. No join prep evidence (`workers-prep.json`) and no done marker are written. Static joins are unchanged.

## Why
On an EmDash hub, pages render at request time, so the static dist has no HTML. The gate compared nothing and wrote `pass: true, routesCompared: 0` on both U7 join prep runs (#121, emdash-offer-join `implementation/report.md:158`). That is a false assurance that running offers are unchanged.

This leaf is blocked by `emdash-offer-join` (operator 2026-10-02, answer "1a", presented as "1a after offer-join"). The refusal stops every EmDash join at prep, so it must not land before emdash-offer-join's live rerun. It consumes emdash-offer-join's merged add-offer code: any test there that runs EmDash join prep expecting a pass is updated here to expect the refusal.

## Done-criteria
1. A test runs join prep on an EmDash-runtime fixture whose protected running routes are absent from both dist captures. Prep halts `UNCHANGED_OUTPUT_NOT_COMPARED` and the error lists each of those routes. The written `unchanged-output.json` has `pass: false`. No `workers-prep.json` and no done marker are written. The test fails on the current code (prep passes).
2. A test runs the same with one protected route present in both captures and another absent. Prep halts listing only the absent route.
3. A test runs join prep on an EmDash-runtime fixture where every protected route is compared and unchanged, and the joining offer's routes are absent. Prep passes.
4. The existing join prep tests in `test/deploy-core.test.ts` pass unchanged on static fixtures, including "join prep records an unbuilt liveness route as notBuilt" and "join prep still halts UNCHANGED_OUTPUT_FAILED when a live-built route is dropped".
5. A test runs join prep on an EmDash-runtime fixture whose protected route is a dist file the local server answers 404 on both sides (for example `dist/release/v1.0/index.html`, discovered as `/release/v1.0`). Prep halts listing that route. (A,B)
6. `UNCHANGED_OUTPUT_NOT_COMPARED` is in the `HaltCode` union (`scripts/libraries/halt-codes.ts`) and in `data/deploy-error.schema.json`, the existing enum-agreement test passes, and a test validates the halt's error record against the schema. (A,B)
7. Every command in `issues/config.yaml` `checks` passes.

Credentials: none. The tests run local builds. The leaf calls no outside service beyond join prep's existing GitHub head read, which the tests stand in for as today.
