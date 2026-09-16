# Chart: selftest-spec-safety

## Destination
Running `hooks:selftest` leaves pre-existing consumer handoffs and directories under `.spec/` and `website/` unchanged, including on a failing assertion.

## Forks taken
- [isolation](forks/isolation.md): move both destructive sites (`validate-handoff-schema.test.ts:3201-3206` and `:4994`) onto a test-owned temp root using the in-file FIXTURE_ROOT/ARTIFACT_ROOT pattern.

## Forks open
None.

## Fog
None.

## Off route
- Track-and-remove only test-created files: foreclosed, it still races a pre-existing handoff that shares a fixture name.
- Making the selftest green (#8): owned by ../selftest-green-baseline, which depends on this chart landing first.

## Territory map
See INTAKE.md agent findings and /tmp/915ee1dd-chart/map-merged.md (Chart 6).

Handed off 2026-09-16
