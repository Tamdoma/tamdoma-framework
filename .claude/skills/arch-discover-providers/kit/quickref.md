---
version: "0.1.0"
skill: arch-discover-providers
---

# Discover Providers Quick Reference

## Invocation

One handoff JSON path as `$ARGUMENTS`. Required inputs: `network_config_path` (the satellite-network config) and `output_path` (the `00-network` directory). Optional: `min_providers` (integer, optional with no default; per city, counting the client; the build halts below it only when provided) and `operator_ranking` (`{criterion, label, direction, evidence}`, one evidence entry per provider in every geography). Pools and citations take no extra inputs.

## Flow

For a requested recorded-network citation refresh, the pools preflight exit 0 or 4 continues without requiring EMPTY: `discovery/search-pools-citations` (citations only), `finalize/build-pools-file` (append), `finalize/dilutor-fit`, `finalize/topic-facts`, then rerun the named swap or rebalance remedy. Exit 1 halts verbatim. Run no provider steps and no provider check. The exit-0 completion and exit-4 evidence-only resume below apply when no citation refresh was requested.

Run the provider preflight before provider search. Use `bun .claude/skills/arch-discover-providers/scripts/build-providers.ts --check --network-config <network_config_path> --output-dir <output_path>` (plus `--min-providers`/`--operator-ranking` from the handoff): exit 1 is a verbatim halt; exit 3 (`MISSING provider-observations.json` or `MISSING maps_read <n>`) runs `discovery/search-providers` then `finalize/build-providers-file`. On `MISSING providers <city>`, [top up only that city](../subroutines/discovery/search-providers.md#top-up) and rerun the provider check before building. The top-up procedure explains how to resume if the ranking override needs more evidence. Follow the new verdict, including a top-up for a different city if named. If the same city is still short, run the provider build to surface the shortfall and stop. Exit 4 (`MISSING`/`STALE providers.json`) runs `finalize/build-providers-file`; exit 0 goes straight on. Then `bun .claude/skills/arch-discover-providers/scripts/build-pools.ts --check --pages plan` (plan research binds the pages network-plan emits; the refresh path drops the flag): exit 0 means frozen pools pass, complete with no session and no write; exit 1 is a verbatim halt; exit 3 (`EMPTY`) runs the one WebSearch session at `discovery/search-pools-citations` only — provider observations are already current; exit 4 means the pools pass but an evidence artifact verdict printed — a title verdict (`MISSING about-titles.json <site>`, `INVALID about-titles.json <detail>`) reports first and resumes at `discovery/about-titles`, after which the pools preflight reruns and is obeyed; an ownership verdict resumes at `discovery/topic-ownership`; an eligibility verdict resumes at `finalize/dilutor-fit`, a facts verdict (`MISSING topic-facts.json`, `STALE <config|pages|citations|captures>`, `INVALID <detail>`) resumes at `finalize/topic-facts`. In the session `discovery/search-providers` writes `<output_path>/provider-observations.json` and `discovery/search-pools-citations` writes `<output_path>/pool-observations.json`. When routed to the provider build, `finalize/build-providers-file` runs `bun .claude/skills/arch-discover-providers/scripts/build-providers.ts --network-config <network_config_path> --observations <output_path>/provider-observations.json --output-dir <output_path>` writing `<output_path>/providers.json`. `finalize/build-pools-file` runs `bun .claude/skills/arch-discover-providers/scripts/build-pools.ts --network-config <network_config_path> --observations <output_path>/pool-observations.json --output-dir <output_path>` writing `<output_path>/pools/` plus `<output_path>/citations.json`, `finalize/dilutor-fit` freezes `dilutor-eligibility.json`, and `finalize/topic-facts` captures sources and freezes `topic-facts.json`. On a recorded network the preflight validates `citations.json` only and the build appends new citations instead of building pools. The skill does no ranking math or pool counting; the scripts own ordering, checks, and every halt.

## Topic ownership

- Route: `discovery/about-titles` runs immediately before `discovery/topic-ownership`, which runs immediately before `finalize/build-pools-file`, on both routes.
- Stock freeze: the plain `build-pools.ts` build (no `--ownership`) writes pools, skips the draw gate and prints `ownership binding: <JSON>`; the judgments carry exactly that binding.
- About titles: after the stock freeze, `discovery/about-titles` runs to completion. It writes one title per fresh-drawing site to `<output_path>/about-titles-research.json` (an existing file is a resume), freezes it with `build-pools.ts --about-titles` into `pools/about-titles.json`, and reruns the check until no title verdict remains. Frozen titles carry over byte-identical. Halts: `ABOUT_TITLES_INVALID` (names site and holder), `ABOUT_TITLES_SCOPE_UNCERTIFIED`.
- Judgment: one network-wide pass over every site's `persona_angle` plus `target_keywords` (theme read broadly, `working_title` and domain context only) against `pools/page-records.json`, `pools/qa-topics.json`, `pools/qa-questions.json`; written to `<output_path>/topic-ownership-judgments.json` (schema `topic-ownership.schema.json`).
- Assignment: a record outside a site's broad area never goes to it, an overlap record goes to exactly one site, groups break ties, unfit records stay unowned, nothing is assigned to fill a count.
- Owned build: on a not-live network before the plan is recorded the build passes `--ownership <output_path>/topic-ownership-judgments.json`; its draw gate needs the frozen `pools/about-titles.json`; exit 0 writes `pools/topic-ownership.json`.
- Plan gate: a not-live `network-plan` refuses without the frozen `pools/topic-ownership.json`.
- Top-up: a `POOL_DRAWS_FAILED` site shortfall in a pair gets one themed top-up per (site, pair), appended to `pool-observations.json`, then stock freeze, re-judge, owned build; a repeat shortfall halts verbatim.
- Preflight: pools check exit 4 with `MISSING topic-ownership.json`, `STALE topic-ownership.json <axis>` or `INVALID topic-ownership.json <detail>` resumes at `discovery/topic-ownership`. A title verdict reports before it and resumes at `discovery/about-titles`.
- Script checks are function only (site ids, one row per site, ids exist, no id or QA topic slug owned twice, binding, draw fill); no script checks meaning.

## Search

One Maps question per distinct `review_or_comparison` `target_city`, run through `bun .claude/skills/arch-discover-providers/scripts/maps-search.ts --network-config <network_config_path> --output-dir <output_path>` before any WebSearch:

```text
<client.industry> in <target_city>, <region>
```

Choose the providers from its printed results; a business the city answer does not hold (the client first of all) gets one by-name question, `bun .claude/skills/arch-discover-providers/scripts/maps-search.ts --network-config <network_config_path> --output-dir <output_path> --city <target_city> --name <business>`. WebSearch finds facts only, plus a website a printed result lacks — never a rating, review count or profile link. Gather at least `min_providers` providers per city including exactly one client record named `client.name`. Every field is `{value, source_url, observed_at}`; unsourced facts are dropped; unavailable rating or review count is `null`, never invented.

Pools and citations templates, one pass per kind in the same session:

| pool | query template |
|---|---|
| `name_topics` | `<industry> business name topics` |
| `slug_pools` | `<industry> <page_kind> topics` per needed page kind |
| `qa_questions` | `<industry> homeowner questions` |
| `qa_topics` | `<industry> guide topics` |
| `neighborhoods` | `neighborhoods in <city>, <region>` per distinct site geography |
| `qa_geo_scopes` | `<city> metro areas` per distinct site geography |
| `citations` | `authoritative <industry> sources` plus `<industry> local guide <city>` |

Every entry carries an https `source_url` plus `observed_at` (`YYYY-MM-DD`); unsourced entries are dropped and nothing is invented. Each citation candidate is probed through Bash with `bun .claude/skills/arch-discover-providers/scripts/probe-source.ts --url <url>` and the printed `{http_status, final_url, fetched_title, probed_at}` is recorded as its `probe`. The three Google fields come only from `maps-search.ts`: `maps_read` records `{url, observed_at, outcome}` — `profile` binds `google_business_profile` to the printed profile link (non-null count, rating null only at count 0), `no_listing` (the by-name question ran and matched no result) leaves all three null — and a missing key, an integration or answer failure, or an ambiguous identity halts `PROVIDER_MAPS_READ_FAILED`. `slug_pools` `page_kind`/`route_key` pairs come from build script error output, never from running plan code.

## Inactive path

No `review_or_comparison` site means no WebSearch: write `observations: []` and the script emits `providers.json` with `active: false` and `geographies: []`.

## Halts

All build halts print `HALT: <CODE>: <detail>` on stderr from the script; the Maps read's own halt uses the same format. Surface them verbatim.

| Code | Cause |
|---|---|
| `PROVIDER_MAPS_READ_FAILED` | The Maps read could not complete — missing `DATAFORSEO_LOGIN`/`DATAFORSEO_PASSWORD` (named by var), integration or answer failure, ambiguous identity; detail names what failed |
| `CLIENT_NOT_RANKABLE` | Client missing or has no value under the ranking criterion (or missing from override evidence); a comparison table prints on stdout |
| `PROVIDER_SEARCH_INSUFFICIENT` | A review city has fewer than `min_providers` observations; only fires when `--min-providers` was passed |
| `EXCLUDED_PROVIDER_IS_CLIENT` | An `excluded-providers.json` entry matches the network's own client; detail names the entry |
| `PROVIDERS_SCHEMA_INVALID` | Observations, config, or output fails schema or invariant validation |
| `PROVIDER_MAPS_READ_MISSING` | A review-city observation carries no `maps_read` record; detail names city and provider |
| `PROVIDER_MAPS_READ_INVALID` | The record exists but its fields contradict the outcome — off-form `profile` url, `source_url` off the read url, null under `profile`, non-null under `no_listing` |
| `POOLS_SCHEMA_INVALID` | Pool observations, config, or a built pool file fails schema, vocabulary, uniqueness, empty, or source validation |
| `POOL_COUNT_INSUFFICIENT` | A built pool is below its needed size; detail is `<label>: have <n> need <m>` naming the `page_kind`/`route_key`; remedy is more sourced observations, not hand edits |
| `TOPIC_OWNERSHIP_MISSING` / `TOPIC_OWNERSHIP_UNREADABLE` | The `--ownership` file is absent or not JSON; nothing is written |
| `TOPIC_OWNERSHIP_STALE` | The ownership binding names another config or other stock files; the field names the axis; nothing is written |
| `TOPIC_OWNERSHIP_INVALID` | The ownership fails its schema or a function check (site ids, one row per config site, ids in the stock, no id or QA topic slug owned twice), or is supplied on a recorded network; detail names site and id |
| `FROZEN_POOLS_INVALID` | Preflight found a frozen file missing, unparseable, or failing a rule; detail names file plus rule; halt with no write |
| `TOPIC_FACTS_INVALID` | A judgment names a page that is not a drawn topic page, or a fact's capture is missing or unusable, or the frozen file fails its schema; detail names the page, fact or field |
| `TOPIC_FACTS_UNCOVERED` | A drawn topic page has no judgment after capture and targeted search; one message names every uncovered site, slug and title |
| `TOPIC_FACTS_EXCERPT_ABSENT` | A judged excerpt does not occur verbatim in its capture's normalized text; detail names the fact id and source URL |

## Quick checks

| Check | Pass condition |
|---|---|
| Cities | one geography per distinct review-site `target_city` |
| Client | `order` is the evidence sort; the client needs exactly one provider record per city |
| Sourcing | every ranked or printed field carries `source_url` + `observed_at` |
| Inactive | no review sites produces `active: false`, `geographies: []` |
| Preflight | Follow the provider check routes above, including the recheck after a named-city top-up. The pools check then exits 0 to complete, 3 to run the pools session, or 4 to resume at the verdict's evidence step. For a requested recorded citation refresh, only the pools preflight runs and exit 0 or 4 continues to citation collection. |
| Pool sourcing | every observations entry carries https `source_url` + `observed_at`; values unique case-insensitively |
| Frozen pools | `pools/` files plus `citations.json` exist, each with non-empty `sources` |
