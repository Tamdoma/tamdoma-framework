# Chart: legacy satellite route retired

## Destination
No satellite network is rebuilt on the legacy Astro plus anonymizer route. Old networks stay frozen as deployed and can still be shut down, and the legacy tools and v1 blueprint are gone.

## Forks taken
- [Legacy route](forks/legacy-route.md): stop legacy rebuilds after in-flight builds, move old networks to v2 once live-replay passes, retire the tools. The move part is superseded by retirement-steps QA-A1.
- [Retirement steps](forks/retirement-steps.md): old networks frozen as deployed (QA-A1), none in flight (QB-B1), legacy route deleted with no mention left (Q1), shutdown kept for frozen networks (QC-C1), shutdown stage 1 repaired before the deletion (QD-O1).

## Open forks
None.

## Fog
None.

## Off route
- Repairing #69 and #85 items 1, 3-5 on legacy. Foreclosed by legacy-route 1a.
- #85 effort items: delivered by effort-evidence-lag through #86.
- #85 logs/dev: the rule is correct, and the operator fixes the consumer handoff.
- v2 defects found in these reports: #70's 404 residue and #73's v2 prompt residue go to renderer-nav-chrome.
- Drain maps for all six charts of 2026-09-28 live in slots/drain-map-*.md.

Handed off 2026-09-28
