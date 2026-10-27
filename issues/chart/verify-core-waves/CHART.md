# Chart: verify-core-waves

## Destination

framework: `bun run framework:verify:core` reports every member with the same failures and finishes in at most 80% of its before time on the same host, conditional on the measurement in [candidate-pick](forks/candidate-pick.md).

## Forks taken

- [candidate-pick](forks/candidate-pick.md): 1a measure I2 first, chart only at ≤80%; 2a skip I1
- [overlap-limit](forks/overlap-limit.md): 1a log analysis run; below the bar

## Open forks

## Fog

## Off route

- CPU priority for merge checks: measured 2026-10-26, core 8% faster, still 41-55% above quiet time ([overlap-limit](forks/overlap-limit.md)).
- Host overlap limit: about 25% of merge verify time lost to overlap before the 2026-10-24 fix, but about 400 min of waiting would cancel it, post-fix gain 9%, and it re-adds the admission limit removed 2026-10-14 ([overlap-limit](forks/overlap-limit.md)).
- I2 core waves: measured 2026-10-26, `rest-d` alone is 73% of core, so no wave layout reaches ≤80% ([candidate-pick](forks/candidate-pick.md) Findings).
- I1 hook-test copy filter: ~3 s per selftest run, below the 20% bar (operator 2a).
- I3 deploy-core split: large diff, shared browser per file may cancel the gain.
- I4 flake cluster: post-fix data too small (2 of 15 red).
- I5, I6 registry and hook-import trims: under 1% of a leaf.

## Pending steps

none

Closed 2026-10-26
