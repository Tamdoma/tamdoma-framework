# Chart: workspace-state-parks

## Destination
Parking a workspace with nothing queued is representable, and writing the Workspace Resume State before compaction is cheap.

## Decisions So Far
- [gate home](decisions/gate-home.md): `pretool-skill.ts` gets the resume gate, owned here
- [empty park shape](decisions/empty-park-shape.md): `empty` role, conditional path/digest, skill self-validation, blanket fail-closed kept
- [retention shape](decisions/retention-shape.md): archive sidecar with digest pin, retire on supersession or closure
- [grouping and sequencing](decisions/grouping-and-sequencing.md): one issue, three leaves, blocked by remaining-module-tests

## Open Decisions
None.

## Not Yet Specified
- None beyond the open decisions.

## Out Of Scope
- Hand-repairing any existing session's park artifact (both reports exclude it).
- Deleting the Agent-lane call site: owned by skill-lane-rebuild agent-lane-removal.
- Restructuring `test-resume-state-contract.ts`: owned by hook-test-consolidation remaining-module-tests.

## Territory map
See slots/map-merged.md and slots/map-rebuttal-B.md.

Handed off 2026-09-12
