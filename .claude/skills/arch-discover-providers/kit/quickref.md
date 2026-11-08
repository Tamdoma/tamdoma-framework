---
version: "0.1.0"
skill: arch-discover-providers
---

# Discover Providers Quick Reference

## Invocation

One handoff JSON path as `$ARGUMENTS`. Required inputs: `network_config_path` (the satellite-network config) and `output_path` (the `00-network` directory). Optional: `min_providers` (integer, default 12, per city, counting the client) and `operator_ranking` (`{criterion, label, direction, evidence}`, one evidence entry per provider in every geography). Pools and citations take no extra inputs.

## Flow

For a requested recorded-network citation refresh, preflight exit 0 or 4 continues without requiring EMPTY: `discovery/search-pools-citations` (citations only), `finalize/build-pools-file` (append), `finalize/dilutor-fit`, `finalize/topic-facts`, then rerun the named swap or rebalance remedy. Exit 1 halts verbatim. Run no provider steps. The exit-0 completion and exit-4 evidence-only resume below apply when no citation refresh was requested.

`build-pools.ts --check --pages plan` preflights first (plan research binds the pages network-plan emits; the refresh path drops the flag): exit 0 means frozen pools pass, complete with no session and no write; exit 1 is a verbatim halt; exit 3 (`EMPTY`) runs the one WebSearch session; exit 4 means the pools pass but an evidence artifact verdict printed — an eligibility verdict resumes at `finalize/dilutor-fit`, a facts verdict (`MISSING topic-facts.json`, `STALE <config|pages|citations|captures>`, `INVALID <detail>`) resumes at `finalize/topic-facts`. In the session `discovery/search-providers` writes `<output_path>/provider-observations.json` and `discovery/search-pools-citations` writes `<output_path>/pool-observations.json`. Then `finalize/build-providers-file` runs `bun scripts/build-providers.ts` writing `<output_path>/providers.json`, `finalize/build-pools-file` runs `bun scripts/build-pools.ts` writing `<output_path>/pools/` plus `<output_path>/citations.json`, `finalize/dilutor-fit` freezes `dilutor-eligibility.json`, and `finalize/topic-facts` captures sources and freezes `topic-facts.json`. On a recorded network the preflight validates `citations.json` only and the build appends new citations instead of building pools. The skill does no ranking math or pool counting; the scripts own ordering, checks, and every halt.

## Search

Query template per distinct `review_or_comparison` `target_city`:

```text
<client.industry> in <target_city>
```

Gather at least `min_providers` providers per city including exactly one client record named `client.name`. Every field is `{value, source_url, observed_at}`; unsourced facts are dropped; unavailable rating or review count is `null`, never invented.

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

Every entry carries an https `source_url` plus `observed_at` (`YYYY-MM-DD`); unsourced entries are dropped and nothing is invented. Each citation candidate is probed through Bash with `bun scripts/probe-source.ts --url <url>` and the printed `{http_status, final_url, fetched_title, probed_at}` is recorded as its `probe`; each provider carries `google_business_profile` — a resolved `/maps/place/` or `/maps/search/?api=1&query=...&query_place_id=...` URL confirmed for that provider and city, else `null`. `slug_pools` `page_kind`/`route_key` pairs come from build script error output, never from running plan code.

## Inactive path

No `review_or_comparison` site means no WebSearch: write `observations: []` and the script emits `providers.json` with `active: false` and `geographies: []`.

## Halts

All halts print `HALT: <CODE>: <detail>` on stderr from the script; surface them verbatim.

| Code | Cause |
|---|---|
| `CLIENT_NOT_RANKABLE` | Client missing or has no value under the ranking criterion (or missing from override evidence); a comparison table prints on stdout |
| `PROVIDER_SEARCH_INSUFFICIENT` | A review city has fewer than `min_providers` observations |
| `PROVIDERS_SCHEMA_INVALID` | Observations, config, or output fails schema or invariant validation |
| `POOLS_SCHEMA_INVALID` | Pool observations, config, or a built pool file fails schema, vocabulary, uniqueness, empty, or source validation |
| `POOL_COUNT_INSUFFICIENT` | A built pool is below its needed size; detail is `<label>: have <n> need <m>` naming the `page_kind`/`route_key`; remedy is more sourced observations, not hand edits |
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
| Preflight | For a requested recorded citation refresh, exit 0 or 4 continues to citation collection; otherwise exit 0 skips the session, exit 3 runs the session, and exit 4 resumes at the verdict's evidence step. Exit 1 halts verbatim. |
| Pool sourcing | every observations entry carries https `source_url` + `observed_at`; values unique case-insensitively |
| Frozen pools | `pools/` files plus `citations.json` exist, each with non-empty `sources` |
