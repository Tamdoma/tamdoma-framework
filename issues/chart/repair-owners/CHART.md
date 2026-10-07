# Chart: repair-owners

## Destination
A failed foundation check routes each finding to a worker that can legally fix that artifact, with repair evidence bound to its gate run.

## Handoff tree

Destination repo: framework. Leaves are written prerequisites first, state.yaml last.

- Issue `repair-owners` (sources #164):
  - `gate-run-receipts`, blocked-by none
  - `foundation-check-split`, blocked-by `gate-run-receipts`

## Forks taken
- [Repair routing](forks/repair-routing.md): split data and component checks, focused component repair, per-run receipts (1a).

## Open forks
None.

## Fog
None.

## Off route
None.
Handed off 2026-10-07
