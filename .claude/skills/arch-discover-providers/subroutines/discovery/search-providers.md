# Search Providers

## Purpose

Collect raw provider observations for every distinct `review_or_comparison` target city in the network config and write `provider-observations.json`. This subroutine gathers evidence only; it does no ranking math.

## Procedure

1. Read the network config at `network_config_path`. Resolve `network_id`, `client.name`, `client.primary_site`, and `client.industry`.
2. Collect the distinct `target_city` values of sites whose `site_type` is `review_or_comparison`.
3. When the set is empty, skip all WebSearch work and write the observations file with `observations: []`. The build step then emits the inactive providers file.
4. Read the exclusion list at `<root>/excluded-providers.json`, where `network_config_path` is `<root>/<network_id>/satellite-network-config.json`. The list applies only when the config file is named `satellite-network-config.json` and its parent folder name equals `network_id`; otherwise, or when the file is absent, the list is empty. Never record a business that matches an entry. A `domain` entry matches the website host or any subdomain of it, with `www.` stripped, case-insensitive. A `name` entry matches the name exactly, case-insensitive, after trimming and collapsing whitespace. The build drops listed businesses anyway, so the script also enforces the list.
5. When the set is not empty, launch one browser for the whole batch through `connectors/browser-automation` with `blepsis launch --headed`. No blepsis command runs before this step, and it runs exactly once; its refusal is the status check for an occupied profile. On a `browser_already_running` error, halt `PROVIDER_MAPS_READ_FAILED` with its mode and occupied-profile repair and run no list, no Maps read and no quit: identify the step using the default profile and wait for it to finish, or have the operator close the idle browser before rerunning headed. Mode alone does not establish ownership, and this invocation never quits a browser it did not launch. Any other launch failure, including no graphical session, halts `PROVIDER_MAPS_READ_FAILED` naming the headed requirement.
6. For each city run WebSearch with the query template `<client.industry> in <target_city>`. Issue follow-up queries until the city has at least `min_providers` distinct providers or the reachable pool is exhausted.
7. Every city set must include exactly one observation for the client, named exactly `client.name` with website `client.primary_site`.
8. Record each provider as one observation: `target_city`, `name`, `website`, `city`, `google_rating`, `google_review_count`, `google_business_profile`, `maps_read`, and `facts`. Every sourced value and fact carries `source_url` and `observed_at` (`YYYY-MM-DD`); a fact without a source is dropped and no value is ever invented. `website`, `city`, and `facts` come from WebSearch; the three Google fields and `maps_read` come only from the Maps read below.

Read providers sequentially through the launched browser, client included, one Maps read per provider whose Google fields enter the dossier. Before the first read, run `blepsis list_tabs` and resolve the batch tab as the `about:blank` target the launch opened (the first when several show); every provider read runs `blepsis navigate <target> <url>` against this one tab and no `open_tab` runs. If `list_tabs` fails or shows no `about:blank` target, run `blepsis quit` for the browser this invocation launched, then halt `PROVIDER_MAPS_READ_FAILED` with the lookup as the failed operation, naming the page state or blepsis error.

Open the listing. When WebSearch surfaced a `https://www.google.com/maps/place/...` or `https://www.google.com/maps/search/?api=1&query=...&query_place_id=...` URL with nonempty `query` and `query_place_id`, or a `maps.app.goo.gl` share link that resolves to one, navigate the batch tab to it. Otherwise navigate the batch tab to `'https://www.google.com/maps/search/?api=1&query=<name, city>'` with the query `encodeURIComponent`-encoded and select the business so its profile panel shows. Read only the selected business's values and confirm the panel's name and city match the provider — a wrong listing is worse than none; ambiguous identity or several plausible listings halts. The recorded profile `url` must be one of the two accepted Maps forms above; the build reports any other form as an invalid read.

Record `maps_read` as `{url, observed_at, outcome}`:

- `profile`: `url` is the read profile URL, `google_business_profile` is `{value: url, source_url: url, observed_at}`, and `google_review_count` and `google_rating` are non-null with `source_url` set to `url`. `google_rating` is `null` only when Maps shows the business has no reviews (count `0`).
- `no_listing`: the scoped search completed and the provider has no listing — `url` is the scoped search URL and all three Google fields are `null`. This replaces the old unavailable-becomes-null shortcut: the read must have run.

Every other result halts `PROVIDER_MAPS_READ_FAILED` naming the provider, city, URL, the failed operation, and the page state or blepsis error, plus the repair: a consent page or a limited view hiding a required value needs the operator's cookie choice in blepsis's dedicated profile and the headed requirement restated; captcha or unusual-traffic, a timeout, an unrecognized layout, or a required value not visible all halt rather than guess. `blepsis stop <target>` runs once, after the last provider's read; after the last provider, or on a read failure, run `blepsis quit` only for the browser this invocation launched.
9. Keep provider names unique case-insensitively within a city; merge duplicates into one observation.
10. Write `{ "network_id": <network_id>, "observations": [...] }` to `<output_path>/provider-observations.json`, matching `schemas/provider-observations.schema.json`.

## Top-up

On a provider-check `MISSING providers <city>` verdict, keep every recorded observation in `provider-observations.json` and add providers for the named city only. Count only providers that pass the exclusion rule toward `min_providers`.

A ranking override needs an evidence row for each new provider. If the provider preflight halts `CLIENT_NOT_RANKABLE` for missing `operator_ranking` evidence, name the missing providers from the diagnostic and ask the operator to add their evidence to the effective override. Use the handoff's `operator_ranking` when supplied or `<output_path>/operator-ranking.json` when it is the default. Keep the saved observations and resume at the provider preflight once the operator supplies the updated override.

## Output

Return the observations file path, the per-city provider counts, and the list of cities searched. The read procedure halts `PROVIDER_MAPS_READ_FAILED` on any failed or unreadable listing; the build step owns the remaining halts — `PROVIDER_SEARCH_INSUFFICIENT` when a city lands below `min_providers`, `EXCLUDED_PROVIDER_IS_CLIENT` when an exclusion entry matches the client, and `PROVIDER_MAPS_READ_MISSING` or `PROVIDER_MAPS_READ_INVALID` on an absent or field-contradicting read record.
