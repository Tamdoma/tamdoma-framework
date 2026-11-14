# Search Pools and Citations

## Purpose

Collect sourced pool and citation observations for the network and write `pool-observations.json`. This subroutine gathers evidence only; the build step owns every check and halt code. It runs inside the same WebSearch session as the provider search, once per network, and involves no Anthropic SDK or API adapter.

## Recorded network

A network is recorded once its ledger carries a completed `network-plan` entry. A requested citation refresh runs after preflight exit 0 or 4 without requiring EMPTY. On this path, collect only the `citations` array using its query templates below; write every other array empty in `pool-observations.json`, and apply the same probe rule to each candidate. Then run `finalize/build-pools-file` to append accepted new citations to `citations.json`, `finalize/dilutor-fit`, `finalize/topic-facts`, and rerun the named swap or rebalance remedy. Run no provider search or provider build.

A planned network (recorded, not live: no deployed site and no `<site>/09-deploy/deploy_pending.json`) gathering themed topic stock is the exception. Collect `page_records`, `qa_topics` and `qa_questions` entries that fit the config sites' `persona_angle` and `target_keywords`, plus citations, with the query templates below. Keep the existing entries of `pool-observations.json` unchanged, append the new entries at the end of each array, and leave the other pool arrays as they are. Then run `discovery/topic-ownership` with `--pages plan` on both builds, `finalize/dilutor-fit` and `finalize/topic-facts` with `--pages plan`, and the replan route in the satellite-network runbook's `## Rework` section. A live network keeps the citations-only path above.

## Procedure

1. Read the network config at `network_config_path`. Resolve `network_id`, `client.industry`, and the distinct site geographies: one per distinct `target_city` plus resolved region across all sites, where a site's region is `site.region` when set else `geography.region`. The `geo_key` for each geography is the city slugified then hyphen plus lowercase region (for example `tucson-az`).
2. Run WebSearch with the fixed query templates, one pass per pool kind:

| pool | query template |
|---|---|
| `name_topics` | `<industry> business name topics` |
| `slug_pools` | `<industry> <page_kind> topics` per needed page kind |
| `page_records` | `<industry> <page_kind> subjects` per needed record page kind |
| `qa_questions` | `<industry> homeowner questions` |
| `qa_topics` | `<industry> guide topics` |
| `neighborhoods` | `neighborhoods in <city>, <region>` per distinct site geography |
| `qa_geo_scopes` | `<city> metro areas` per distinct site geography |
| `citations` | `authoritative <industry> sources` plus `<industry> local guide <city>` |

3. Record entries matching `schemas/pool-observations.schema.json`:
   - `name_topics`, `qa_topics`: `{value, source_url, observed_at}`
   - `slug_pools`: `{value, page_kind, route_key, source_url, observed_at}` with `value` matching `^[a-z0-9]+(-[a-z0-9]+)*$` and `page_kind` inside `PAGE_KINDS`; `slug_pools` does not carry `contact` or the record kinds `article`, `topic_hub`, `topn_list`, or `comparison`, which land in `page_records` instead
   - `page_records`: `{subject, title, slug, group, page_kind, route_key, source_url, observed_at}` with `page_kind` one of `article`, `topic_hub`, `topn_list`, or `comparison`, `slug` in the same slug form, and `route_key` either `default` or a `BRAND_ARCHETYPES` entry. A `topic_hub` or `topn_list` record declares its own `group`; an `article` record names the `group` of a sourced `topic_hub` record it belongs under; a `comparison` record names the `group` of a sourced `topn_list` record; group matching is exact string equality. Collect at least 3 `article` records per `topic_hub` group and at least 2 `comparison` records per `topn_list` group. `title` and `slug` are wording derived from the sourced `subject`, not quotes; `route_key` stays internal and never appears in a `slug`.
   - `qa_questions`: `{question, slug, group, source_url, observed_at}` with `slug` in the same slug form
   - `neighborhoods`, `qa_geo_scopes`: `{value, geo_key, source_url, observed_at}`
   - `local_qa` sites draw from shared pools, so `qa_questions`, `qa_topics` and `qa_geo_scopes` are sized to the summed network need: sum the per-site need over every `local_qa` site, never just the largest site, and for `qa_geo_scopes` sum within each `geo_key` file across the sites sharing that geo key. `qa_topics` must additionally keep enough topic groups that each group's question count covers the largest site's question count. Preflight with `build-pools.ts --check`: a frozen pool below the summed need halts with `FROZEN_POOLS_INVALID` naming the pool, size and need, while a draw shortfall halts with `POOL_DRAWS_FAILED` naming the site and its need/have. The observations build reports an undersized pool as `POOL_COUNT_INSUFFICIENT` with have and need. Answer the printed shortfall with more sourced entries here, never per-site pools.
   - `citations`: `{url, title, source_url, observed_at, probe}` plus optional `publisher`; `url` is an https URL and equals `source_url`; `probe` is `{http_status, final_url, fetched_title, probed_at}` copied verbatim from the probe output below
4. The `page_kind`/`route_key` pairs to cover come from the build script error output when a slug pool is missing or short: `POOL_COUNT_INSUFFICIENT` details name `slug pool <page_kind>/<route_key>` or `page-records.json: have <n> need <sum>`. Never derive them by running plan code and never invent them. A `route_key` is `default` or a `BRAND_ARCHETYPES` entry.
5. Drop unsourced values: every entry carries an https `source_url` plus `observed_at` (`YYYY-MM-DD`); an entry without a source is dropped. Never invent a value, subject, slug, title, question, neighborhood, or URL.
6. Keep values unique case-insensitively within each pool array and citations unique by URL; `page_records` keeps `slug` and `title` unique case-insensitively across all records.
7. Probe every citation candidate through Bash before recording it — from the skill directory run `bun scripts/probe-source.ts --url <https-url>` once per candidate and paste the printed JSON's `http_status`, `final_url`, `fetched_title`, `probed_at` into the entry's `probe` field. A citation without probe output fails the build schema; a transport failure (`PROBE_TRANSPORT_FAILED`, no HTTP response) drops the candidate and records nothing. The build owns every other rejection: once `pool-observations.json` is written, run `bun scripts/build-pools.ts --network-config <network_config_path> --observations <output_path>/pool-observations.json --output-dir <output_path>` from the skill directory. `POOLS_SOURCE_REJECTED` halts the build naming each rejected citation as `url -> reason`; drop or replace every named candidate in `pool-observations.json`, never edit `citations.json`, then rerun the build.
8. Self-check against the pool-smell gate: re-read every recorded value against the rules in `.claude/skills/_shared/scripts/pool-smell.ts` (see Ban obedience below). Drop a violating value, or replace it with another sourced value that passes; a violation that survives this check halts the build with `POOL_SMELL_FAILED`, except `page_records` value failures (empty, shape, reserved, or ban), which halt `POOLS_SCHEMA_INVALID` naming the record and rule.
9. Write `{ "network_id": <network_id>, "name_topics": [...], "slug_pools": [...], "page_records": [...], "qa_questions": [...], "qa_topics": [...], "neighborhoods": [...], "qa_geo_scopes": [...], "citations": [...] }` to `<output_path>/pool-observations.json`. Every key is required; use an empty array for a pool with no sourced entries.

## Ban obedience

Pool copy rules live in the pool-smell gate, `.claude/skills/_shared/scripts/pool-smell.ts` (`loadPoolSmellBans`), and are read live from there, never copied into this subroutine. Three rule kinds apply: duplicate values, phrase patterns (the `phrase_patterns` key), and a phrase-repetition threshold (the `phrase_repetition_threshold` key). The build step runs the same gate, so values that pass here also pass at freeze.

## Output

Return the observations file path plus the per-pool entry counts. The build step owns all halts, including `POOL_COUNT_INSUFFICIENT` when a pool lands below its needed size and `POOL_SMELL_FAILED` when built pool copy violates a ban-file rule; the remedy for either is more or cleaner sourced entries in this file, never a hand-edited pool.
