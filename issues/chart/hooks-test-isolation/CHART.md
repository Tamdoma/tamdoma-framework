# Chart: hooks-test-isolation

## Destination
Hook self-tests never write or delete outside a test-owned root.

## Forks taken
- [residual-reproducer](forks/residual-reproducer.md)

## Fog
None.

## Off route
- Rewriting every suite that calls `repoRoot()` (16 files): read-only calls are not the class.

## Territory map
Pass-2 maps: slots/map-B.md (B, #16-#21), ../docs-grounding/slots/map-A-item6.md and map-B-item6.md (item 6).

Closed at intake 2026-09-18: no leaf; the fix lives in the reporter re-vendoring the hooks bundle (residual-reproducer 1a).
