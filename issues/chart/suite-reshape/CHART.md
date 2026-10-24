# Chart: suite-reshape

## Destination

`bun run framework:verify` runs every check it runs today with the same assertions and the same red/green verdicts, in less wall time on this host.

Route: lifecycle (debate no)

## Forks taken

- [capture-cost](forks/capture-cost.md): 1a share one default and one no-card capture; 2a keep both widths; 3b (fix the helper spawn here) superseded by lanes 3a.
- [lanes](forks/lanes.md): 1a meta in its own core member, rest-b remnant split into two duration-balanced lists; 2a separate leaves, sharing first, lanes last; 3a helper transport moved to chart [capture-session](../capture-session/CHART.md).

## Open forks

none

## Fog

none

## Off route

- Repeated setup in other test-verify files (spaced-checkout 30 s, storefront-capture-repairs 28 s): they run in meta's lane, which is not the slowest lane after lanes 1a, so cutting them does not shorten the wall.
- Parallel lanes slowing each other: not probed ahead; the lanes leaf's merge verify measures it and the keep rule in forks/lanes.md decides each move.
- The helper transport: moved to chart capture-session (lanes 3a).
- Dropping the second `test:backlink-promotion-map` run (cheap and rest-b, package.json:174,177): about 0.03 s, and removing a test invocation is outside the lock that every current check still runs (B,C rebuttals).

## Pending steps

none

Handed off 2026-10-19
