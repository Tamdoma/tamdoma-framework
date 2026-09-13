# Chart: satellite-network-operations

## Destination
A satellite network that passes its audit reaches deploy and go-live through the blueprint: ledger paths and site states agree with disk, provenance is verified before rebuild, domains handed over by the operator are accepted, deploy liveness is judged correctly, live sites can be changed after go-live, config schema pivots are migrated or gated, and the status-report phase has its operator design system provisioned.

## Decisions So Far
All seven resolved 2026-09-13; see decisions/.

## Open Decisions
- decisions/republish-route.md
- decisions/provenance-gate.md
- decisions/liveness-required-flag.md
- decisions/config-migration.md
- decisions/contract-coverage.md
- decisions/agreed-mechanisms.md
- decisions/grouping.md

Maps: slots/map-A.md, slots/map-B.md, slots/map-merged.md, slots/map-rebuttal-B.md.

## Not Yet Specified
None. Leaf contracts written 2026-09-13.

## Out Of Scope
- ledger-deliverable-location: fixed by 65d43c03b (network-paths.ts single declaration); residual joins and doc lines ride in consumer-path-and-docs.
- operator-ds-bootstrap: fixed, `admin-bootstrap-operator-ds` is the owner; one doc line rides in consumer-path-and-docs.
- `audit-render-transport` sibling: no intake exists.

Handed off 2026-09-13
