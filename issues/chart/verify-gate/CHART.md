# Chart: verify-gate

## Destination
A fast blocking gate protects named outcomes, area suites run when their area changes, every run reports all failures, and main gets full coverage after merge. The satellite size-cap defect is fixed in its own leaf.

## Forks taken
- [outcome inventory](forks/outcome-inventory.md): judge each check by the guarantee it catches (1a), exact output blocks only for a named contract or consumer (2a), migrate by outcome group with replacement first (3a)
- [gate composition](forks/gate-composition.md): fast baseline every pass (1a), full verify at every merge (2c), two package aliases fast and full (3b)

## Open forks
- [area selection](forks/area-selection.md): what `test_changed` runs in-leaf (merge always runs the full set, gate-composition 2c)
- [reporting and main runs](forks/reporting-main-run.md): all-failures report and post-merge main run
- [leaf criteria](forks/leaf-criteria.md): stop naming framework:verify
- [satellite size](forks/satellite-size.md): shrink sizes or grow allocation

## Fog
None.

## Off route
- Fixing the 9 red steps (already fixed on main).
- Editing issues/config.yaml in a leaf (operator step on main).

## Territory map
See browser-core-path/slots/map-merged.md and map-rebuttal-B.md.
