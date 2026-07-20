# Randomize satellite network Anatomy Process

## Runtime Sequence

1. Validate handoff inputs.
2. Read persona_path.
3. Select page counts from data/page-mix-tables.json.
4. Repair the per-site page floor with filler_kind.
5. Resolve slug-pool routes.
6. Draw slugs with the seeded PRNG.
7. Wire parent-child relationships.
8. Compute url_path.
9. Validate schema shape.
10. Run script-only invariants.
11. Write outputs.sitemap_path.

## Canonical PRNG Seed

sha256(persona.id + "|" + niche + "|" + geography.city + "|" + geography.region + "|" + seed)

The digest is lowercase hex. Leaves 2 and 3 copy this template verbatim in their own process docs.

## Schema Boundary

JSON Schema owns field shape, site_type, page_kind enums, depth maximum, url_path patterns, and conditional fields for provider_name and city. The generator owns cross-row invariants: unique url_path values, parent_url_path resolution, depth consistency, draw-without-replacement, pool count floors, and reserved-slug exclusion.

## Failure Modes

| Code | Meaning |
|---|---|
| SLUG_POOL_MISSING | The route-required pool file does not exist. |
| SLUG_POOL_TOO_SMALL | A slug pool cannot satisfy the requested draw count. |
| NEIGHBORHOOD_POOL_TOO_SMALL | The geography neighborhood pool is too small. |
| PROVIDER_POOL_TOO_SMALL | The provider-name pool is too small. |
| SCHEMA_VALIDATION_FAILED | The generated sitemap violates the schema contract. |
| JACCARD_THRESHOLD_UNAVAILABLE | Leaf 9 production threshold contract is unavailable. |
