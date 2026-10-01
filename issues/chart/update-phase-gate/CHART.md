# Chart: update-phase-gate

## Destination
A framework update runs while the active workspace waits at a user-actor phase, without the operator hand-editing the root sentinel.

## Forks taken
- [split](../legacy-update-adoption/forks/split.md): three charts; this one owns #106
- [admission](forks/admission.md): no change. Live probe showed typed `/admin-factory-update` already runs at a user-actor phase; #106 closed as delivered by snapshot-updater 205484726

## Open forks
None.

## Fog

## Off route
- Changing blueprint actor semantics or the gate for other skills.
- Reopening the snapshot runner's spec boundary.
- Operator-authorized business-data writes (#109): own chart, business-write-grant.

## Territory map
See ../legacy-update-adoption/slots/map-merged.md F1.

Closed 2026-10-01
