# Chart: emdash-prep-compare

## Destination
On an EmDash hub, join prep either compares the running offers' rendered output between the live commit and the candidate before the candidate reaches production, or it refuses with a named error. `unchanged-output.json` never says `pass: true` with `routesCompared: 0`.

## Forks taken
- [emdash compare runtime](forks/emdash-compare-runtime.md): refuse on EmDash with a named error, land after the emdash-offer-join rerun

## Open forks

## Fog
None.

## Off route
- Join bring-up on draft routes (#120, chart join-draft-routes).
- add-offer's live before/after compares (emdash-offer-join owns them).
- Static (non-EmDash) joins: their dist holds HTML and the gate already compares it.

## Territory map
See ../launch-removed-paths/slots/map-merged.md (F3).

Handed off 2026-10-02
