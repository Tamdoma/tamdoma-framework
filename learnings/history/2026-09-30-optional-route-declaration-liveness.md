# 2026-09-30: optional route declarations and liveness disagree

## Case

`offer-join-deploy` repair review B at `3700a59e1016b0faa93a512349859ec0ff372b1c`. Fixing an undeclared privacy page added `/<slug>/privacy` to every offer reservation, whether assembly would emit that page or share the hub's `/privacy`.

## Evidence

- The real reservation now returns `/offer-b/privacy` in `routes` unconditionally.
- Page assembly legitimately omits that page when vendors and their purposes match shared privacy.
- Both join bring-up and go-live use reservation routes as a required HTTP 200 inventory.
- Calling the real join phases with real REST clients over external response stubs, with all required routes at 200 and the absent optional page at 404, halted both phases with `CUSTOM_DOMAIN_HTTP_FAILED` for `/offer-b/privacy`.
- The full reported suite passed. The successful live rerun used an older registry without the newly unconditional route, so it did not exercise the changed writer output.

## Learning

An allowlist states what may be added. A liveness inventory states what must exist. If one artifact serves both purposes, conditional output must be represented consistently for every consumer. Test shared and split privacy from reservation through the actual gate and join route checks. Replaying an older registry cannot verify a changed reservation writer.

## Repair round 2 evidence

At `6908d25f4297adcaeb0f5884e5cf6a6297fb0689`, reservation puts privacy into `optional_routes`, and both join readers tolerate 404 for every such route. This fixes shared privacy but accepts a missing deployed page even when the candidate emits its own privacy page.

Real reservation plus capture/comparison passed a candidate containing `/offer-b/privacy/index.html`. Real bring-up and go-live, using real REST clients over external response stubs, then accepted 404 on that emitted route. Go-live advanced `completed_at`. The shared/split success tests pass because they exercise only absent-at-404 and present-at-200, not emitted-but-dead.

Track the candidate's emitted route inventory separately from route permissions. An emitted privacy page must return 200. Only a privacy page legitimately omitted for sharing may be absent.

## Repair round 3 evidence

At `1fb1934dcaf66965ebd19604f860b5851fa20bd9`, new prep evidence records emitted optional routes, and both phase readers require 200 for routes in that list. However, missing emission metadata becomes `[]`, and standalone go-live with no prep file also uses `[]`.

The real emission helper identified `/offer-b/privacy` from an actual candidate capture. Using valid older prep evidence without the new field, real bring-up and go-live with external HTTP stubs accepted 404 for that emitted page and advanced completion. Go-live with the entire prep file removed did the same.

Unknown emission state cannot become an empty successful inventory. Require or reconstruct the evidence needed to classify an optional route before tolerating its absence. Backward-compatible parsing must retain the liveness requirement, rather than treating missing proof as proof of omission.

Applied 2026-12-01 by .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:2241-2264 and :1872: both join readers halt on a missing or invalid emission record and require 200 for emitted optional routes
