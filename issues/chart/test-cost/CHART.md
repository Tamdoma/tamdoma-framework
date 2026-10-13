# Chart: framework

## Destination
A framework leaf's changed-tests check takes minutes, not 12-14, without hiding a test that its change can break.

Route: lifecycle (debate no)

## Forks taken
- [Browser cost](forks/browser-cost.md): own port per check, one browser per lane, no desktop extensions, recording only when asserted, browser pool per lane, killed run leaves no browser (operator 2026-10-13)
- [Always floor](forks/always-floor.md): keep the breadth lock; fix the resolver crash, path-own bounded lanes, rework cf-workers-deploy, resolve reads of slow lanes, parallel pool last (operator 2026-10-13)
- [Leaf gate](forks/leaf-gate.md): leaf keeps honest changed-tests, merge keeps full verify (folded, answered by always-floor)
- [Test selection](forks/test-selection.md): framework selection command with resolver and reference check (folded, answered by always-floor)

## Open forks
(none)

## Fog

## Off route
- Subset speed (forks/subset-speed.md): parked by operator 2026-10-13 until the browser and always-floor leaves land.
- Always-floor step (4), the parallel pool: waits on subset speed.
- [Release gate](forks/release-gate.md): folded from akrogon framework-test-scope; later, only if the full suite leaves merge.
- The run permit and seat limits: akrogon chart /home/ivan/Work/infra/akrogon/issues/chart/permit-bypass.

Shared territory map: /home/ivan/Work/infra/akrogon/issues/chart/permit-bypass/slots/system-merged.md
Handed off 2026-10-13
