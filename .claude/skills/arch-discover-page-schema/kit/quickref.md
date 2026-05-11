# Page Schema Discovery Quickref

## Per-Site Invocation

1. Pass one handoff JSON path as `$ARGUMENTS`.
2. Provide required inputs: `site_type`, `sitemap_path`, `persona_path`, `geography`, `seed`, and `site_base_url`.
3. Set the output `schema_path` to a path ending in `02-schema/schema.json`.
4. Run the whole-skill path. This skill has no subroutines.

Example input shape:

```json
{
  "$schema": "handoff-v1",
  "inputs": {
    "site_type": "fake_business",
    "sitemap_path": "seo/satellite-network/net-01/site-1/03-ia/sitemap.json",
    "persona_path": "seo/satellite-network/net-01/site-1/01-persona/persona.json",
    "geography": {
      "city": "Phoenix",
      "region": "AZ",
      "country": "US",
      "postal_code_pool": ["85001", "85004"],
      "npa_pool": ["602", "480"],
      "city_center": {"lat": 33.4484, "lng": -112.0740}
    },
    "seed": "0x0001",
    "site_base_url": "https://example.test"
  },
  "outputs": {
    "schema_path": "seo/satellite-network/net-01/site-1/02-schema/schema.json",
    "log_path": "seo/satellite-network/net-01/site-1/logs/schema-discovery.log"
  }
}
```

## Type-Purity Check

- Positive invariant: `payload[0].@type` equals `mapping.json.cells[site_type][page_kind].top_entity`.
- Negative invariant: forbidden types in `mapping.json.forbidden_entities_per_site_type` do not appear outside documented exceptions.
- `LocalBusiness` is top-level only for `fake_business`.
- `LocalBusiness` appears in `review_or_comparison` only as `Review.itemReviewed` on `provider_review`.
- `LocalBusiness` never appears in `info_or_blog`.

## Fabrication

Read `fabrication.md` for NAP generation, reviewer selection, pool rules, and residual collision risk. `_fabrication_seed` is re-derived from persona id, canonical geography, and seed.

## Slots

Read `slots.md` for the closed `content-weaver` vocabulary. The enum in `schema.schema.json` must match the markdown list character-for-character.

## Leaf-9 Audit Contract

`test-audit-pbn-network` consumes `schema.schema.json`, `mapping.json`, `slots.md`, and the rendered `02-schema/schema.json`. It rechecks JSON parse cleanliness, curated `@type` membership, same-page `@id` resolution, type-purity, slot membership, and `_fabrication_seed` determinism.
