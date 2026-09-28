# Search Providers

## Purpose

Collect raw provider observations for every distinct `review_or_comparison` target city in the network config and write `provider-observations.json`. This subroutine gathers evidence only; it does no ranking math.

## Procedure

1. Read the network config at `network_config_path`. Resolve `network_id`, `client.name`, `client.primary_site`, and `client.industry`.
2. Collect the distinct `target_city` values of sites whose `site_type` is `review_or_comparison`.
3. When the set is empty, skip all WebSearch work and write the observations file with `observations: []`. The build step then emits the inactive providers file.
4. Otherwise, for each city run WebSearch with the query template `<client.industry> in <target_city>`. Issue follow-up queries until the city has at least `min_providers` distinct providers or the reachable pool is exhausted.
5. Every city set must include exactly one observation for the client, named exactly `client.name` with website `client.primary_site`.
6. Record each provider as one observation: `target_city`, `name`, `website`, `city`, `google_rating`, `google_review_count`, `google_business_profile`, and `facts`. Every value carries `source_url` and `observed_at` (`YYYY-MM-DD`); a fact without a source is dropped. Use `null` for a rating, review count, or profile that is genuinely unavailable; never invent a value.

For `google_business_profile`, capture the provider's Google Maps profile as `{value, source_url, observed_at}`: resolve share links such as `maps.app.goo.gl` to the full URL, which must be either `https://www.google.com/maps/place/...` or `https://www.google.com/maps/search/?api=1&query=...&query_place_id=...` with nonempty `query` and `query_place_id`. Confirm the profile belongs to this provider and city — a wrong listing is worse than none. A generic search URL, a non-Maps URL, or an unconfirmed match becomes `null`; the build halts `PROVIDERS_GBP_INVALID` on any other form.
7. Keep provider names unique case-insensitively within a city; merge duplicates into one observation.
8. Write `{ "network_id": <network_id>, "observations": [...] }` to `<output_path>/provider-observations.json`, matching `schemas/provider-observations.schema.json`.

## Output

Return the observations file path, the per-city provider counts, and the list of cities searched. The build step owns all halts, including `PROVIDER_SEARCH_INSUFFICIENT` when a city lands below `min_providers`.
