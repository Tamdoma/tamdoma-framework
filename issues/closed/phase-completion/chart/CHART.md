# Chart: phase-completion

## Destination
A skill completion advances only the blueprint phase its dispatch belongs to, once, after that phase's declared units are all terminal. A stale or duplicate completion changes nothing. Concurrent forks never share a working scratch directory. Replay fixtures prove stale stop, partial output, repeated per-item dispatch and two concurrent sessions.

## Forks taken
- [completion-correlation](forks/completion-correlation.md): Q24 "24a"
- [private-scratch](forks/private-scratch.md): Q25 "25a"
- [session-scope](forks/session-scope.md): Q26 "26a"
- [leaf-shape](forks/leaf-shape.md): Q27-Q30 "All a" (Q28 amends 25a)

## Open forks
None.

## Fog
None.

## Off route
- Satellite-specific triggers: satellite-network-simplify runs network phases once and content through the parallel lane, so satellites depend on this chart only through the combined rollout acceptance.
- Batch lane helpers and repair authority: batch-and-bash-lane.

## Related charts
- satellite-network-simplify full-network rollout needs this chart's invariants in its combined same-HEAD acceptance (satellite-network-simplify/slots/lane-merged.md L3, B D3).

## Handoff choices
- Debate: no (operator 2026-09-26, tree approved with D1 "no").

Handed off 2026-09-26
