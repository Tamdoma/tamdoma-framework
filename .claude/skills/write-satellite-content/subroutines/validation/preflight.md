# Preflight Validation

## Purpose

Validate all inputs before prose generation or dry-run reporting.

## Procedure

1. List every missing required input and halt once with `MISSING_INPUT: <list>`.
2. Parse persona, sitemap, link-plan, dilutors, config, layout, and ledger snapshot.
3. Validate page kinds against the live canonical enum.
4. Halt aliases with `PAGE_KIND_ALIAS_REJECTED`.
5. Halt non-empty `cross_links[]` with `CROSS_LINKS_NOT_SUPPORTED_V1`.
6. Compute input hashes.
7. Compare resume hashes per axis and require structured `drift_acceptances` for accepted changes.

## Output

Return parsed artifacts, canonical page order, input hashes, ledger snapshot, and drift acceptance records.
