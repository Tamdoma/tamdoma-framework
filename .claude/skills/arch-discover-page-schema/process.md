# Process

1. Read the handoff JSON from `$ARGUMENTS`.
2. Validate `$schema == "handoff-v1"`.
3. Resolve `site_type`, `sitemap_path`, `persona_path`, `geography`, `seed`, `site_base_url`, optional `entity_intake`, optional `client`, optional `providers_path`, and output `schema_path`.
4. Refuse with `MISSING_INPUT` when any required input is absent.
5. Parse `sitemap_path`.
6. Parse `persona_path`.
7. Compute `geography_canonical_string = lower(trim(city)) + "|" + lower(trim(region)) + "|" + lower(trim(country))`.
8. Load `mapping.json`.
9. Load `schema.schema.json`.
10. Load the closed slot vocabulary from `slots.md`.
11. For a `partner_business` site, resolve one NAP value set only from `entity_intake` per `entity-intake.md`. Refuse with `MISSING_ENTITY_INTAKE` when intake is absent or incomplete. Never invent NAP.
12. Compute `_identity_binding_hash` per `entity-intake.md` (audit binding of operator fields + seed; not identity generation).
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
23. Render the template by flat token substitution against resolved values.
24. Preserve every `{"$ref": "content-weaver:<slot>"}` marker verbatim.
25. Refuse with `MISSING_TOKEN` when a producer-bound token cannot be resolved.
26. Assert `payload[0].@type == mapping.json.cells[site_type][page_kind].top_entity`.
27. Refuse with `TYPE_PURITY_POSITIVE` when the top entity assertion fails.
28. Assert no `@type` in the payload matches `mapping.json.forbidden_entities_per_site_type[site_type]` outside its documented exception.
29. Refuse with `TYPE_PURITY_NEGATIVE` when a forbidden type appears.
30. Validate every page entry against `schema.schema.json`.
31. Refuse with `SCHEMA_INVALID` when schema validation fails.
32. Assemble `02-schema/schema.json` with `_schema_version`, `_identity_binding_hash`, `site_id`, `site_type`, and `pages`.
33. Write the schema artifact to `schema_path`.
34. Write the execution log requested by the handoff.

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

Error codes are `MAPPING_MISS`, `MISSING_TOKEN`, `MISSING_ENTITY_INTAKE`, `INVALID_ENTITY_INTAKE`, `SITEMAP_MISSING_PROVIDER_NAME`, `TYPE_PURITY_POSITIVE`, `TYPE_PURITY_NEGATIVE`, and `SCHEMA_INVALID`.

## Downstream Contracts

1. `dev-render-satellite` resolves every `content-weaver:<slot>` `$ref` marker listed in `slots.md` at page-input assembly: fill from page data, remove the carrying node, or halt `SCHEMA_SLOT_UNRESOLVED`.
2. `test-audit-satellite-network` validates JSON parse cleanliness, curated `@type` membership, same-page `@id` resolution, positive top-entity match, negative forbidden-entity invariants, and slot membership; on package sites it refuses a built page still carrying `content-weaver:`, naming the repin. `_identity_binding_hash` re-derivation applies only to renderer-contract networks (ledger `_schema_version` `0.4.0`), where the audit imports `identityBindingHash` from `arch-plan-satellite-network/scripts/schema-mapper.ts` and recomputes it from operator intake, persona id, canonical geography, and seed.
3. `arch-define-entity` inherits the same digest convention for non-identity variance seeds.
4. Orchestrator registration happens in the orchestrator leaf, not in this skill.

## Producer-Bound Token Sources

1. `persona.business_name` resolves from `persona_path` and must match operator entity display name when intake supplies one.
2. `geography.city`, `geography.region`, and `geography.country` resolve from handoff input `geography`.
3. `nap.streetAddress`, `nap.postalCode`, `nap.telephone`, `nap.geo.latitude`, `nap.geo.longitude`, `nap.openingHours`, and `nap.priceRange` resolve from `entity_intake` only for `partner_business`.
4. `provider.name` resolves from sitemap page `provider_name`; `provider.website` resolves from the dossier geography record with that name (geography selected by the site's `target_city`).
5. `site.base_url` resolves from handoff input `site_base_url`.
6. `page.path`, `page.display_title`, and `page.locality` resolve from sitemap page fields and parent-chain path assembly.

## Fixture Role Rule

Every file under `fixtures/` is static documentation or downstream-skill input data. This skill never runs fixtures, never asserts fixtures, never declares `Bash`, and never introduces a test harness.
