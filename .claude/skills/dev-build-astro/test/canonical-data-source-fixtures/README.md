# Canonical Data Source Fixtures

These fixtures cover the `dataSource` contract introduced for canonical navigation-resident inventories.

The executable verifier lane is owned by `scripts/verify-canonical-data-source-fixtures.js` and exercises the canonical fixtures:

- `pass-county-grouped`
- `variant-default-positive`
- `variant-service-slug-positive`
- `variant-unknown-negative`
- `fail-missing-dataset`
- `fail-orphan-dataset`
- `pass-flat-link-list`
- `fail-empty-source`
- `fail-props-mismatch`
- `fail-writer-enumeration`
