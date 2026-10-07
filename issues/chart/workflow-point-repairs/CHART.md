# Chart: workflow-point-repairs

## Destination
Seven workflow bugs are fixed at their root: state field clears keep the next line, leading-slash outputs match, indented manifest units sync, content-batch writes have lanes, new workers get declared reads, non-offer builds pass extraction prep, and a one-file composition prop edit needs only its own inputs.

## Handoff tree

Destination repo: framework. Leaves are written prerequisites first, state.yaml last.

- Issue `workflow-point-repairs` (sources #134, #135, #143, #144, #156, #173):
  - `point-fixes`, blocked-by none
  - `extract-worker-reads`, blocked-by none
  - `offer-prep-route`, blocked-by none
  - `apply-change-routes`, blocked-by none

## Forks taken
- [Offer reservation on non-offer builds](forks/offer-route.md): own offer-data-extraction-prep route (2a).
- [Compositions targeted route inputs](forks/targeted-route.md): explicit apply-change routes, mixed targeted bundles retire (3a).

## Open forks
None.

## Fog
None.

## Off route
None.
Handed off 2026-10-07
