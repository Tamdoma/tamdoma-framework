# Chart: business-write-grant

## Destination
Agents can write business data only during info-gathering, so client material moves into the structured business files without hand-editing the root sentinel. Every other phase denies.

## Forks taken
- [owners](forks/owners.md): generated artifacts move to workspace deliverables; setup may create missing blank templates only
- [grant](forks/grant.md): no grant; info-gathering allows writes, `from-client/` read-only, media by literal `cp`

## Open forks
None.

## Fog
None.

## Off route
- Park/restore of the root sentinel: changes the state every rule reads and needs restore on every exit (update-phase-gate admission round).
- Framework update admission (#106, closed).

## Territory map
See slots/map-merged.md.

Handed off 2026-10-01
