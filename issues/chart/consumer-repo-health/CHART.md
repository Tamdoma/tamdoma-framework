# Chart: consumer-repo-health

## Destination
Consumer verification stops failing on old markerless relay files without deleting consumer-owned files. The slow hook test (#133) retires with bash-capabilities.

## Handoff tree

Destination repo: framework. Leaves are written prerequisites first, state.yaml last.

- Issue `consumer-repo-health` (sources #132):
  - `release-owned-scan`, blocked-by none

## Sources

- #132: this chart's leaf.
- #133: moved to [bash-capabilities](../bash-capabilities/CHART.md), whose leaf retires the test. Its report text stays in [INTAKE.md](INTAKE.md).

## Forks taken
- [Old relay files](forks/legacy-relay.md): blocking verdict on release-owned files only, leftovers become migration findings (1a).
- [Hook test budget](forks/hook-test-budget.md): closed as moot, retires with the bash-capabilities leaf.

## Open forks
None.

## Fog
None.

## Off route
- Automatic purge of markerless remnants (B X06).
Handed off 2026-10-07
