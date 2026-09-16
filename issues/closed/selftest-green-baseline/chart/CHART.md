# Chart: selftest-green-baseline

## Destination
The six reported failing cases have current-HEAD verdicts (product defect, stale fixture or assertion, or runtime cost) and `hooks:selftest` passes without weakening intended behavior.

## Forks taken
- [diagnosis-first](forks/diagnosis-first.md): diagnose on a clean HEAD checkout before assigning any fix; three parallel diagnostic leaves (shell runtime, batch validity, Skill-return lifecycle).

## Forks open
None.

## Fog
None.

## Off route
- Greening by loosening assertions or raising timeouts without a verdict: foreclosed.
- Running the suite in this live repo before ../selftest-spec-safety lands: its cleanup deletes live spec. That chart is the only actual dependency.

## Territory map
See INTAKE.md agent findings and /tmp/915ee1dd-chart/map-merged.md (Chart 7).

Handed off 2026-09-16
