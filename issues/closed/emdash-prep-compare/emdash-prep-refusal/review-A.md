# Review A: emdash-prep-refusal

Base `c0e313137ae24f0d2e9428a6b9c2f908719a4dc2`, reviewed head `977c5a856` (commits `395b2e797` tests-first, `977c5a856` implementation; worker originals `d045a716a`/`e8c107421`).

## Verification evidence

- Diff read in full: `unchanged-output.ts` (+`documentStatus`, +`GateResult.uncompared?`), `deploy-core.ts` (hoisted captures, protected-set computation, conditional `{...gate, pass:false, uncompared}` write, halt ordering artifact→FAILED→NOT_COMPARED), `halt-codes.ts`, `deploy-error.schema.json`, `quickref.md`, `deploy-core.test.ts` (helper options + 4 new tests, no existing test touched).
- Fail-first red recorded in report.md (prep resolved instead of halting, `toBeInstanceOf(DeployHalt)` received undefined).
- Lane reruns at head: full `deploy-core.test.ts` 264/0 incl. all four new tests, three C4 tests unedited, enum-agreement pass; dev-build-emdash consumers 113/0; `hooks:parity` 17/0, `contracts:verify` ok, `hooks:selftest` 2066/0, `test:migrate-deploy-workers:typecheck` exit 0.
- Spot checks: no literal `RouteCapture`/`GateResult` constructions outside the diff; `unchanged-output.json` has no external reader; `DeployHalt.context` scalars only — `uncompared_routes` join correct; `quickref.md` line 10 is static-scoped prose, so the emdash halt list is not falsified; commit trailers present.

## Checks against criteria

- C1/C2/C3/C5: four new tests assert halt code, per-route `uncompared` (sorted, comma-joined context + message), `pass: false` artifact, absent `workers-prep.json`/DONE, 404-via-dotted-segment status 404 capture.
- C4: static join tests pass unedited; refusal writes `uncompared` only on the emdash refusal path.
- C6: enum agreement test green; C1 validates the written error record against `deployErrorSchema`.
- C7: all `checks` commands green on lane.

## Findings

N1 (nit): `uncompared` computation calls `offer.routes.map(normalizeRoute)` inside the filter callback — O(n·m) on tiny sets; deferred because the sets are a handful of routes and the alternative adds a hoisted Set for no measurable gain. Promote only if route lists ever grow large enough to matter.

N2 (nit): `documentStatus` is taken only from the first-width navigation; a route navigating away before `goto` resolves records `null` and counts as uncompared. That is the conservative direction (absent success → refuse) matching the brief's "successful response on both sides", so no consequence today.

No wrong-behavior, contract or test defects found; every done-criterion has a catching test.

## Verdict

ready
