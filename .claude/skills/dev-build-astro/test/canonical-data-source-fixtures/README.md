# Canonical Data Source Fixtures

These fixtures cover the `dataSource` contract introduced for canonical navigation-resident inventories.

The executable verifier lane is owned by `scripts/verify-canonical-data-source-fixtures.js` and exercises the canonical fixtures:

- `pass-county-grouped`
- `variant-default-positive`
- `variant-service-slug-positive`
- `variant-unknown-negative`
- `variant-mandatory-negative`
- `fail-missing-dataset`
- `fail-empty-dataset`
- `fail-orphan-dataset`
- `fail-props-owned-links`
- `pass-flat-link-list`
- `pass-related-page-routes`
- `fail-empty-source`
- `fail-props-mismatch`
- `fail-writer-enumeration`
- `fail-related-page-routes-family-of-one`
- `fail-related-page-routes-non-resident`
