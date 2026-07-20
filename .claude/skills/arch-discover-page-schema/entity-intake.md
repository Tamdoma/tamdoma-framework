# Operator Entity Intake

Business identity for satellite network properties is **operator-supplied only**. This skill binds validated intake fields into JSON-LD. It never invents street addresses, phone numbers, coordinates, opening hours, or price ranges.

## Required for `partner_business`

When `site_type` is `partner_business`, the handoff must supply `entity_intake` with every field below. Missing or empty fields halt with `MISSING_ENTITY_INTAKE` listing every missing key.

| Field | Meaning |
|---|---|
| `streetAddress` | Public street address, or empty only when `address_mode` is `service_area_only` |
| `address_mode` | Optional. `street` (default) or `service_area_only` (no fabricated street) |
| `addressLocality` | City / locality (usually matches geography.city) |
| `addressRegion` | Region / state |
| `addressCountry` | Country code or name |
| `postalCode` | Postal code when applicable |
| `telephone` | Dialable phone in project emit form (e.g. `+1-NPA-NXX-XXXX`) |
| `geo.latitude` | Operator-supplied latitude (six decimal places preferred) |
| `geo.longitude` | Operator-supplied longitude (six decimal places preferred) |
| `openingHours` | Opening-hours string or list matching template consumers |
| `priceRange` | Schema.org-style price range when templates require it |
| `relationship_to_client` | One of `owned`, `authorized_partner`, `subsidiary`, `franchise`, `affiliate` |
| `authorization_note` | Short operator attestation of data source / authorization |

## Binding algorithm

1. Refuse when `site_type` is `partner_business` and `entity_intake` is absent.
2. For `partner_business`, validate every required field; refuse with `MISSING_ENTITY_INTAKE` or `INVALID_ENTITY_INTAKE` rather than inventing values.
3. Map intake fields to NAP tokens:
   - `nap.streetAddress` ← `entity_intake.streetAddress` (or omit when `address_mode` is `service_area_only`)
   - `nap.postalCode` ← `entity_intake.postalCode`
   - `nap.telephone` ← `entity_intake.telephone`
   - `nap.geo.latitude` ← `entity_intake.geo.latitude`
   - `nap.geo.longitude` ← `entity_intake.geo.longitude`
   - `nap.openingHours` ← `entity_intake.openingHours`
   - `nap.priceRange` ← `entity_intake.priceRange`
4. Set `addressLocality`, `addressRegion`, and `addressCountry` from intake (not from synthetic pools).
5. Compute `_identity_binding_hash = sha256(canonical_json(entity_intake) || "|" || persona.id || "|" || geography_canonical_string || "|" || seed_hex)` for idempotent audit binding only. This hash does **not** generate identity data.
6. Pass bound NAP values into templates by flat token substitution.

## Editorial reviewer draw (non-identity)

For `provider_review` pages that need a schema author display string and the operator did not supply a per-page reviewer name:

1. Read `provider_name` from the sitemap page record.
2. Compute `index = sha256(site_id || "|" || provider_name || "|" || seed) % pool_len`.
3. If the selected reviewer has already been used for this site, advance `index = (index + 1) % pool_len`.
4. Repeat until the reviewer is unique within the site.
5. Halt with `REVIEWER_POOL_EXHAUSTED` when the pool cannot provide one unique reviewer per provider.
6. Source pool: `name-pools/reviewers/default.json` (editorial fixture strings only; not business NAP).

Prefer operator-supplied reviewer names when present on the page or intake.

## Forbidden

- Drawing street names or numbers from pools
- Jittering city-center coordinates to invent a pin
- Synthesizing phone exchanges or line numbers
- Selecting opening hours or price range from archetype templates as a substitute for missing intake
- Silent defaults for any required identity field

## Errors

| Code | When |
|---|---|
| `MISSING_ENTITY_INTAKE` | `partner_business` without `entity_intake`, or required fields absent |
| `INVALID_ENTITY_INTAKE` | Malformed geo, phone, or enum values |
| `REVIEWER_POOL_EXHAUSTED` | Editorial reviewer pool cannot satisfy unique draw |
