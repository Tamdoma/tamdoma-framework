# Chart: update-phase-gate

## Destination
A framework update runs while the active workspace waits at a user-actor phase, without the operator hand-editing the root sentinel.

## Forks taken
- [split](../legacy-update-adoption/forks/split.md): three charts; this one owns #106

## Open forks
- [admission](forks/admission.md): park and restore the workspace selection, or exempt the update skill from user-phase-gate

## Fog
- Whether a typed `/admin-factory-update` reaches the gate at the current release (docs say no; unproven live).

## Off route
- Changing blueprint actor semantics or the gate for other skills.
- Reopening the snapshot runner's spec boundary.

## Territory map
See ../legacy-update-adoption/slots/map-merged.md F1.
