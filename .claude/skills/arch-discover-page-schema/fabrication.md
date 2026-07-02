# Deterministic Fabrication

## Address

1. Compute `_fabrication_seed = sha256(persona.id || "|" || geography_canonical_string || "|" || seed_hex)`.
2. Build `geography_canonical_string = city + "|" + region + "|" + country`, with each component lowercased and trimmed before joining.
3. Draw the street number from `[100, 9999]`.
4. Reject round numbers `100`, `1000`, `5000`, identical-digit repeats such as `1111` and `2222`, and obvious sequences.
5. Draw the street name from `name-pools/streets/default.json`.
6. Reject street names containing `Main`, `Oak`, `Elm`, `Maple`, `1st`, `2nd`, or fewer than four characters.
7. Set `addressLocality = geography.city`.
8. Set `addressRegion = geography.region`.
9. Set `addressCountry = geography.country`.
10. Set `postalCode = geography.postal_code_pool[seed_int % geography.postal_code_pool.length]`.

## Geo

1. Set `latitude = geography.city_center.lat + jitter(seed, -0.05, 0.05)`.
2. Set `longitude = geography.city_center.lng + jitter(seed, -0.05, 0.05)`.
3. If `geography.locality_bounds` is present, reduce jitter until the point is inside the bounds.
4. For small-city geographies, use `[-0.025, 0.025]` instead of `[-0.05, 0.05]`.
5. Emit coordinates with six decimal places.
6. The Phoenix reference fixture uses `city_center = {lat: 33.4484, lng: -112.0740}` and the standard jitter envelope. Valid latitude range is `[33.3984, 33.4984]`; valid longitude range is `[-112.1240, -112.0240]`.
7. The same-seed fixture point `33.451120, -112.071330` and the different-seed fixture point `33.438920, -112.092110` are inside that envelope.

## Phone

1. Set `area_code = geography.npa_pool[seed_int % geography.npa_pool.length]`.
2. Set `exchange_pool = [231, 246, 257, 268, 319, 342, 376, 418, 429, 463, 527, 584, 619, 642, 673, 718, 736, 759, 824, 837, 862, 914, 926, 947]`.
3. Set `exchange = exchange_pool[sha256(area_code || "|" || seed_hex || "|exchange") % exchange_pool.length]`.
4. Draw `line` from `[1000, 9999]`.
5. Reject `1234`, `5555`, identical-digit repeats, and ascending or descending obvious sequences.
6. Redraw `line` by advancing the seed counter until the line passes the rejection rule.
7. Emit the phone number as `+1-area_code-exchange-line`.

## Opening Hours

1. Select one opening-hours template from the persona archetype group by seed.
2. For `budget`, use one of:
   - `Mo-Fr 09:00-17:00`
   - `Mo-Fr 08:30-17:00`
   - `Mo-Fr 09:00-18:00`
   - `Mo-Fr 08:00-16:30`
   - `Mo-Fr 09:00-17:00 Sa 09:00-13:00`
   - `Mo-Th 09:00-17:00 Fr 09:00-15:00`
3. For `family_owned`, use one of:
   - `Mo-Fr 08:00-17:00 Sa 09:00-13:00`
   - `Mo-Fr 08:00-18:00 Sa 09:00-12:00`
   - `Mo-Th 08:00-17:00 Fr 08:00-16:00 Sa 10:00-13:00`
   - `Mo-Fr 07:30-17:00`
   - `Mo-Fr 08:30-17:30 Sa 09:00-14:00`
   - `Mo-Sa 08:00-14:00`
4. For `high_tech`, use one of:
   - `Mo-Fr 07:00-18:00`
   - `Mo-Fr 07:30-18:30`
   - `Mo-Th 07:00-18:00 Fr 07:00-16:00`
   - `Mo-Fr 06:30-17:30`
   - `Mo-Fr 07:00-19:00 Sa 09:00-12:00`
   - `Mo-Fr 08:00-18:00`
5. For `premium`, use one of:
   - `Mo-Fr 08:00-19:00 Sa 10:00-14:00`
   - `Mo-Fr 07:30-18:30 Sa 09:00-13:00`
   - `Mo-Th 08:00-19:00 Fr 08:00-17:00`
   - `Mo-Fr 08:00-18:00 Sa 09:00-15:00`
   - `Mo-Fr 07:00-19:00`
   - `Mo-Sa 09:00-16:00`
6. For any unrecognized archetype, use the `family_owned` group.
7. Select `openingHours = archetype_group[sha256(persona.brand_archetype || "|" || seed_hex || "|hours") % archetype_group.length]`.

## Price Range

1. `budget` maps to `$`.
2. `family_owned` maps to `$$`.
3. `high_tech` maps to `$$$`.
4. `premium` maps to `$$$$`.
5. Any other archetype uses `$$`.

## Reviewer-Pool Deterministic Draw

1. For each `provider_review` page, read `provider_name` from the sitemap page record.
2. Compute `index = sha256(site_id || "|" || provider_name || "|" || seed) % pool_len`.
3. If the selected reviewer has already been used for this site, advance `index = (index + 1) % pool_len`.
4. Repeat until the reviewer is unique within the site.
5. Halt with `REVIEWER_POOL_EXHAUSTED` when the pool cannot provide one unique reviewer per provider.
6. Require `name-pools/reviewers/default.json` to contain at least `max(provider_count_per_site)` plus margin.

## Pool Extension

1. This skill ships only `name-pools/streets/default.json` and `name-pools/reviewers/default.json`.
2. Future per-region pools use `name-pools/streets/<geo>.json` and `name-pools/reviewers/<geo>.json`.
3. A per-region pool must satisfy the same denylist, size, and reviewer-format rules before it replaces the default pool.

## Known Residual Risks

Pool-based fabrication cannot guarantee non-collision against real-world business records because this skill does not query external business databases. `cf-domain-purchaser` is the final collision gate. The deployer's pre-purchase reality check remains the load-bearing real-world step.
