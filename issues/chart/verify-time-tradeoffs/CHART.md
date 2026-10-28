# Chart: framework

## Destination

framework: after merge-verify-time lands, a change to one chain package state re-records only that state, a stale recording fails the leaf's own `framework:verify:cheap` with the re-record command before the merge lane, and the chain's lighthouse runs in the lockfile-pinned Chromium, which replay enforces. Merge verify times stay as merge-verify-time delivers them.

Route: lifecycle

## Forks taken

- [tradeoffs](forks/tradeoffs.md): operator "yes": per-state re-record, cheap-stage staleness check, pinned Chromium enforced; akrogon alarm filed separately.

## Open forks

none

## Fog

none

## Off route

- D3 slowdown alarm: akrogon's destination (it owns the verify-run record); filed through seed-issue as https://github.com/Tamdoma/akrogon/issues/123 (2026-10-28).

## Pending steps

none

## Mode record

Handed off 2026-10-28
