# Chart: client-review-integrations

## Destination
Lens review closure requires verified change evidence, and framework projects have a two-way bridge to the client portal.

## Decisions So Far
- [lens disposition](decisions/lens-disposition.md): dropped, delivered by live code
- [credential model](decisions/credential-model.md): client key for pushes and vault, partner key for info requests and catalog, per-command key kind
- [resource kinds](decisions/resource-kinds.md): link only
- [activation](decisions/activation.md): planned at land, activation leaf flips active after live doctor; keys in .env are the operator prerequisite
- [grouping](decisions/grouping.md): one issue, four leaves

## Open Decisions
None.

## Not Yet Specified
None beyond the open decisions.

## Out Of Scope
- `issues/open/lens-closure-verification.md`: delivered by live code, dropped (decisions/lens-disposition.md).
- File-kind portal resources: no portal endpoint exists.
- Portal-side changes of any kind.
- `integrations/docs/app-api-contract.md` `/agent` example wording.
- `lens-closure-proof.test.ts:857` fixture drift: owned by skill-lane-rebuild blueprint-phase-split.

## Territory map
See slots/map-merged.md and slots/map-rebuttal-B.md.

Handed off 2026-09-12
