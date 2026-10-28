# Randomize satellite network Anatomy Process

## Runtime Sequence

1. Validate handoff inputs.
2. Read persona_path.
3. Select page counts from data/page-mix-tables.json.
4. Repair the per-site page floor with filler_kind.
5. For review_or_comparison, load and validate the providers file at providers_path before any pool loads: schema shape per data/providers.schema.json, exact target_city match on geography.city, ranking.order as a duplicate-free permutation of provider names with client.name first, evidence consistency, then slice ranking.order to the provider_review count and check slug collisions.
6. Resolve pools: page records for the record kinds article, topic_hub, topn_list, and comparison via pool_paths.page_records_path, slug-pool routes for the other kinds.
7. Draw with the seeded PRNG: record sections plus their child pages are selected together in one combination search over exact group matches, legacy kinds draw slugs without replacement.
8. Wire parent-child relationships: record children under the section page of their group, question_detail under the topic_cluster matching its group, provider_review and service_city children round-robin over rule-named parents ordered by sha256(seed + slug) ascending, the rest by rule.
9. Compute url_path.
10. Validate schema shape.
11. Run script-only invariants.
12. Write outputs.sitemap_path.

## Canonical PRNG Seed

sha256(persona_id + "|" + niche + "|" + geography.city + "|" + geography.region + "|" + seed)

The digest is lowercase hex. Leaves 2 and 3 copy this template verbatim in their own process docs.

## Schema Boundary

JSON Schema owns field shape, site_type, page_kind enums, depth maximum, url_path patterns, and conditional fields for provider_name, providers, and city. The generator owns cross-row invariants: unique url_path values, parent_url_path resolution, depth consistency, draw-without-replacement, pool count floors, and reserved-slug exclusion.

## Failure Modes

| Code | Meaning |
|---|---|
| SLUG_POOL_MISSING | The route-required pool file does not exist. |
| SLUG_POOL_TOO_SMALL | A slug pool cannot satisfy the requested draw count. |
| NEIGHBORHOOD_POOL_TOO_SMALL | The geography neighborhood pool is too small. |
| PROVIDERS_SCHEMA_INVALID | The providers file fails schema or ranking-order consistency checks. |
| PROVIDER_GEOGRAPHY_MISSING | The providers file is inactive or has no geography matching geography.city. |
| PROVIDER_POOL_TOO_SMALL | The sliced ranking.order is shorter than the provider_review count. |
| PROVIDER_SLUG_COLLISION | Two sliced provider names slugify to the same slug. |
| PAGE_RECORD_POOL_TOO_SMALL | The record or QA pool is smaller than the drawn count; detail carries site_id, page_kind, pool_size, required. |
| PAGE_RECORD_GROUP_CAPACITY | No record selection satisfies the site page-kind count; detail carries site_id, page_kind, need, have. |
| QA_TOPIC_GROUP_CAPACITY | No topic combination in the remaining QA pool covers the question count; detail carries site_id, page_kind, need, have. |
| SCHEMA_VALIDATION_FAILED | The generated sitemap violates the schema contract. |
| JACCARD_THRESHOLD_UNAVAILABLE | Leaf 9 production threshold contract is unavailable. |
