# Search Providers

## Purpose

Collect raw provider observations for every distinct `review_or_comparison` target city in the network config and write `provider-observations.json`. This subroutine gathers evidence only; it does no ranking math.

## Procedure

1. Read the network config at `network_config_path`. Resolve `network_id`, `client.name`, `client.primary_site`, and `client.industry`.
2. Collect the distinct `target_city` values of sites whose `site_type` is `review_or_comparison`.
3. When the set is empty, skip all WebSearch work and write the observations file with `observations: []`. The build step then emits the inactive providers file.
4. Read the exclusion list at `<root>/excluded-providers.json`, where `network_config_path` is `<root>/<network_id>/satellite-network-config.json`. The list applies only when the config file is named `satellite-network-config.json` and its parent folder name equals `network_id`; otherwise, or when the file is absent, the list is empty. Never record a business that matches an entry. A `domain` entry matches the website host or any subdomain of it, with `www.` stripped, case-insensitive. A `name` entry matches the name exactly, case-insensitive, after trimming and collapsing whitespace. The build drops listed businesses anyway, so the script also enforces the list.
5. When the set is not empty, run the Maps questions before any WebSearch: `bun .claude/skills/arch-discover-providers/scripts/maps-search.ts --network-config <network_config_path> --output-dir <output_path>`. One question per distinct city, `<client.industry> in <target_city>, <region>`, asks DataForSEO's Maps search and prints each business with its website, city, rating, review count, profile link, address and the answer's date. A missing `DATAFORSEO_LOGIN` or `DATAFORSEO_PASSWORD` halts `PROVIDER_MAPS_READ_FAILED` naming the missing var, before any WebSearch runs. No browser is opened.
6. Choose the providers for each city from the printed results; judge which result is a provider by name, website and address. Issue follow-up WebSearch queries only for facts (and for a website a printed result lacks), until the city has at least `min_providers` distinct providers or the reachable pool is exhausted. Never take a rating, review count or profile link from WebSearch.
7. Every city set must include exactly one observation for the client, named exactly `client.name` with website `client.primary_site`. When no city result is the client, ask by name: `bun .claude/skills/arch-discover-providers/scripts/maps-search.ts --network-config <network_config_path> --output-dir <output_path> --city <target_city> --name <client.name>`. A business the city answer does not hold gets the same by-name question. A by-name result that could be two businesses halts `PROVIDER_MAPS_READ_FAILED`.
8. Record each provider as one observation: `target_city`, `name`, `website`, `city`, `google_rating`, `google_review_count`, `google_business_profile`, `maps_read`, and `facts`. Every sourced value and fact carries `source_url` and `observed_at` (`YYYY-MM-DD`); a fact without a source is dropped and no value is ever invented. `website`, `city` and the Google fields come from the printed Maps results (a printed `null` website is found by WebSearch or the business is left out); `facts` come from WebSearch.

Record `maps_read` as `{url, observed_at, outcome}` from the printed result that supplied the Google fields:

- `profile`: `url` is the printed profile link, `google_business_profile` is `{value: url, source_url: url, observed_at}`, and `google_review_count` and `google_rating` are non-null with `source_url` set to `url`. `google_rating` is `null` only when the answer shows the business has no reviews (count `0`, as printed). A result with no profile link cannot enter as `profile`.
- `no_listing`: the by-name question ran and no result is that business, judged by website or address as well as name — `url` is the printed search link, `observed_at` is the printed date, and all three Google fields are `null`. This replaces the old unavailable-becomes-null shortcut: the question must have run.

Every other failure halts `PROVIDER_MAPS_READ_FAILED` naming what failed: a missing key by its env var name, an integration or answer failure from the script, or an ambiguous identity the worker cannot settle by name, website or address.
9. Keep provider names unique case-insensitively within a city; merge duplicates into one observation.
10. Write `{ "network_id": <network_id>, "observations": [...] }` to `<output_path>/provider-observations.json`, matching `schemas/provider-observations.schema.json`.

## Top-up

On a provider-check `MISSING providers <city>` verdict, keep every recorded observation in `provider-observations.json` and add providers for the named city only. Rerun the named city's Maps question with more results first: `bun .claude/skills/arch-discover-providers/scripts/maps-search.ts --network-config <network_config_path> --output-dir <output_path> --city <city> --depth 100`. Count only providers that pass the exclusion rule toward `min_providers`.

A ranking override needs an evidence row for each new provider. If the provider preflight halts `CLIENT_NOT_RANKABLE` for missing `operator_ranking` evidence, name the missing providers from the diagnostic and ask the operator to add their evidence to the effective override. Use the handoff's `operator_ranking` when supplied or `<output_path>/operator-ranking.json` when it is the default. Keep the saved observations and resume at the provider preflight once the operator supplies the updated override.

## Output

Return the observations file path, the per-city provider counts, and the list of cities searched. The Maps read halts `PROVIDER_MAPS_READ_FAILED` on a missing key, an integration or answer failure, or an ambiguous identity; the build step owns the remaining halts — `PROVIDER_SEARCH_INSUFFICIENT` when a city lands below `min_providers`, `EXCLUDED_PROVIDER_IS_CLIENT` when an exclusion entry matches the client, and `PROVIDER_MAPS_READ_MISSING` or `PROVIDER_MAPS_READ_INVALID` on an absent or field-contradicting read record.
