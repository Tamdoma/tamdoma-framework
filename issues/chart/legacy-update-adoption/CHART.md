# Chart: legacy-update-adoption

## Destination
The framework defects behind Stopsol's failed transition are fixed, so the documented "run your previous updater one last time" route lands any legacy consumer on the snapshot updater without manual steps. No consumer on this PC is migrated by this chart.

## Forks taken
- [split](forks/split.md): three charts; this one owns #107
- [first adoption](forks/first-adoption.md): no new trusted history; the 614 refusals were a symptom of the crashed legacy route
- [shim arguments](forks/shim-arguments.md): not fixed; transition-only, all legacy consumers are the operator's
- [next step notice](forks/next-step-notice.md): not fixed; same reason

## Open forks
None.

## Fog
None. Walk cost measured and Stopsol's 614 explained (slots/first-adoption-merged.md M3, M4).

## Off route
- Reopening lockfile regeneration, reconciliation logs or parked-state schemas from framework-update-recovery.
- Turning --overwrite into an ownership bypass or fabricating a marker.
- Migrating individual consumers, including the G0 consumers whose own old skill merges without `-X theirs` (operator 2026-10-01).

## Territory map
See slots/map-merged.md and slots/map-rebuttal-B.md.
Closed 2026-10-01
