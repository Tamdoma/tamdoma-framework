# Process

1. Read the handoff JSON from `$ARGUMENTS`.
2. Validate `$schema == "handoff-v1"`.
3. Resolve `site_type`, `sitemap_path`, `persona_path`, `geography`, `seed`, `site_base_url`, optional `nap_override`, and output `schema_path`.
4. Refuse with `MISSING_INPUT` when any required input is absent.
5. Parse `sitemap_path`.
6. Parse `persona_path`.
7. Compute `geography_canonical_string = lower(trim(city)) + "|" + lower(trim(region)) + "|" + lower(trim(country))`.
8. Compute `_fabrication_seed = sha256(persona.id || "|" || geography_canonical_string || "|" || seed_hex)`.
9. Load `mapping.json`.
10. Load `schema.schema.json`.
11. Load the closed slot vocabulary from `slots.md`.
12. For a `fake_business` site, resolve one NAP value set from `nap_override` or from `fabrication.md`.
13. For each sitemap page, read `slug`, `page_kind`, `display_title`, `depth`, `parent_slug`, and `provider_name` when present.
14. Resolve `page.path` from the sitemap slug and parent chain.
15. Resolve `page.display_title` from the sitemap record.
16. Resolve `page.locality` from the service-city sitemap record when `page_kind == "service_city"`.
17. Look up `(site_type, page_kind)` in `mapping.json`.
18. Refuse with `MAPPING_MISS` when the cell does not exist.
19. Read `template_id` and `top_entity` from the mapping cell.
20. Load `templates/<template_id>.json`.
21. For `review_or_comparison.provider_review`, read `provider_name` from the sitemap page.
22. Refuse with `SITEMAP_MISSING_PROVIDER_NAME` when `provider_name` is absent on a `provider_review` page.
23. Draw one reviewer from `name-pools/reviewers/default.json` with the deterministic tie-break algorithm in `fabrication.md`.
24. Render the template by flat token substitution against resolved values.
25. Preserve every `{"$ref": "content-weaver:<slot>"}` marker verbatim.
26. Refuse with `MISSING_TOKEN` when a producer-bound token cannot be resolved.
27. Assert `payload[0].@type == mapping.json.cells[site_type][page_kind].top_entity`.
28. Refuse with `TYPE_PURITY_POSITIVE` when the top entity assertion fails.
29. Assert no `@type` in the payload matches `mapping.json.forbidden_entities_per_site_type[site_type]` outside its documented exception.
30. Refuse with `TYPE_PURITY_NEGATIVE` when a forbidden type appears.
31. Validate every page entry against `schema.schema.json`.
32. Refuse with `SCHEMA_INVALID` when schema validation fails.
33. Assemble `02-schema/schema.json` with `_schema_version`, `_fabrication_seed`, `site_id`, `site_type`, and `pages`.
34. Write the schema artifact to `schema_path`.
35. Write the execution log requested by the handoff.

## Structured Errors

Every refusal emits:

```json
{
  "error_code": "MAPPING_MISS",
  "page_kind": "provider_review",
  "site_type": "review_or_comparison",
  "message": "Mapping cell is missing for the provided site_type and page_kind."
}
```

Error codes are `MAPPING_MISS`, `MISSING_TOKEN`, `REVIEWER_POOL_EXHAUSTED`, `SITEMAP_MISSING_PROVIDER_NAME`, `TYPE_PURITY_POSITIVE`, `TYPE_PURITY_NEGATIVE`, and `SCHEMA_INVALID`.

## Downstream Contracts

1. `content-weaver` resolves every `$ref` marker listed in `slots.md`.
2. `dom-anonymizer` reads the same-page `@id` convention.
3. `test-audit-pbn-network` validates JSON parse cleanliness, curated `@type` membership, same-page `@id` resolution, positive top-entity match, negative forbidden-entity invariants, slot membership, and `_fabrication_seed` re-derivation.
4. Leaf 2 `arch-define-entity` inherits the same digest convention when it ships.
5. Orchestrator registration happens in the orchestrator leaf, not in this skill.

## Producer-Bound Token Sources

1. `persona.business_name` resolves from `persona_path`.
2. `geography.city`, `geography.region`, and `geography.country` resolve from handoff input `geography`.
3. `nap.streetAddress`, `nap.postalCode`, `nap.telephone`, `nap.geo.latitude`, `nap.geo.longitude`, `nap.openingHours`, and `nap.priceRange` resolve from `nap_override` or deterministic fabrication.
4. `seeded.review.author.name` resolves from the reviewer pool draw.
5. `provider.name` resolves from sitemap page `provider_name`.
6. `site.base_url` resolves from handoff input `site_base_url`.
7. `page.path`, `page.display_title`, and `page.locality` resolve from sitemap page fields and parent-chain path assembly.

## Fixture Role Rule

Every file under `fixtures/` is static documentation or downstream-skill input data. This skill never runs fixtures, never asserts fixtures, never declares `Bash`, and never introduces a test harness.
