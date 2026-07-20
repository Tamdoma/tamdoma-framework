# Discover Page Schema — Quickref

## Handoff inputs

```json
{
  "site_type": "partner_business",
  "sitemap_path": ".../03-ia/sitemap.json",
  "persona_path": ".../01-persona/persona.json",
  "geography": { "city": "...", "region": "...", "country": "..." },
  "seed": "...",
  "site_base_url": "https://example.test",
  "entity_intake": {
    "streetAddress": "123 Example Ave",
    "addressLocality": "Example City",
    "addressRegion": "VA",
    "addressCountry": "US",
    "postalCode": "22401",
    "telephone": "+1-540-555-0100",
    "geo": { "latitude": 38.3032, "longitude": -77.4605 },
    "openingHours": "Mo-Fr 08:00-17:00",
    "priceRange": "$$",
    "relationship_to_client": "authorized_partner",
    "authorization_note": "Operator-supplied partner NAP"
  }
}
```

`entity_intake` is **required** for `partner_business`. See `entity-intake.md`.

## Site types

- `partner_business` — related local business property; LocalBusiness top entity; operator NAP required
- `review_or_comparison` — directory/review property
- `info_or_blog` — resource/editorial property
- `local_qa` — local Q&A; needs `client`

## Rules

- `LocalBusiness` is top-level only for `partner_business`.
- Never invent street, phone, geo, hours, or price range.
- Read `entity-intake.md` for intake validation and identity binding hash.
- `_identity_binding_hash` is re-derived from operator intake, persona id, canonical geography, and seed.

## Downstream

`test-audit-satellite-network` consumes `schema.schema.json`, `mapping.json`, `slots.md`, and the rendered `02-schema/schema.json`. It rechecks JSON parse cleanliness, curated `@type` membership, same-page `@id` resolution, type-purity, slot membership, and `_identity_binding_hash` determinism from intake.
