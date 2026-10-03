# Chart: join-draft-routes

## Destination
On an EmDash hub, join bring-up for an offer whose entry is still a draft passes when the candidate deployment is live, running offers and liveness routes answer 200, and the joining offer's routes answer in the declared draft state. Every existing caller keeps its published-route 200 checks. A broken deploy still fails bring-up with CUSTOM_DOMAIN_HTTP_FAILED or a named halt.

## Forks taken
- [draft readiness](forks/draft-readiness.md): declared `join_stage: "draft"`, joining routes exactly 404 anonymous, running routes 200, live probe pending

## Open forks

## Fog
None.

## Off route
- Join prep comparing nothing on EmDash (#121, chart emdash-prep-compare).
- Changing add-offer's own preview compare, publish or served checks (emdash-offer-join owns them, adapted at its check.fix).
- Marking the joining routes optional_routes (rejected by A and B: applyEmittedOptional promotes emitted optional routes back to required, deploy-core.ts:1462-1468, and it hides the check).

## Territory map
See ../launch-removed-paths/slots/map-merged.md (F2) and map-rebuttal-B.md (B4).

Held 2026-10-02: live probe deferred by the operator to the next emdash-offer-join run (forks/draft-readiness.md).

Handed off 2026-10-02
