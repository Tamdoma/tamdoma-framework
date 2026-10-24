# Chart: merge-speed

## Destination

A framework merge takes less wall time on this host than the 280-347 s it takes today, while every merge proof still runs.

Route: lifecycle debate no (direct refused: two leaves in order).

## Forks taken

- [lanes](forks/lanes.md): O2, four hand-kept rest lists.
- [stages](forks/stages.md): O2, selftest inside core, its own leaf after lanes.
- [gate](forks/gate.md): O1, browser-owner stays in cheap.
- [waits](forks/waits.md): O1, mocked retry cases stop sleeping, inside the lanes leaf.
- [red-stop](forks/red-stop.md): O1, every failure shown.

## Open forks

none

## Fog

none

## Off route

- Batching leaves per verify: closed by akrogon chart merge-stacks (2026-10-19).
- Every rest item in core's unbounded `bun run --parallel`: bun 1.4.3 has no width flag, 124 processes at once.

- Next floor after lanes: cf-workers-deploy 111-115 s (539 tests, no --parallel), playback-probe 99 s, meta 77-98 s; a later chart once lanes and stages land.
- Red cost: 7 of 22 current-shape merge verifies red; site-client-target red then green on an identical tree; demonstrated causes are separate leaves.

## Pending steps

- After selftest-in-core merges: read the next three framework merge verify logs (`akrogon log`), and bring any selftest red or a verify longer than the leaf's base median to the operator for a keep-or-revert decision (forks/stages.md). Status: waiting on that merge.
Handed off 2026-10-20: framework issues/open/merge-speed (rest-lanes, selftest-in-core blocked by rest-lanes)
