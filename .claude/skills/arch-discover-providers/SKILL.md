---
name: arch-discover-providers
description: Builds the frozen provider dossier plus frozen pools and citations for a satellite network in one session. Providers gather local providers per review_or_comparison target city with Google rating, review count, website, and source-cited facts; pools and citations gather sourced name topics, slug pools, QA material, neighborhoods, geo scopes, and citations. build-providers.ts ranks each geography by evidence order, halting `CLIENT_NOT_RANKABLE` when the client has no value under the criterion; build-pools.ts checks and freezes validated pools plus citations or halts. Writes provider-observations.json, pool-observations.json, providers.json, pools/, citations.json, about-titles-research.json, pools/about-titles.json, topic-ownership-judgments.json, pools/topic-ownership.json, dilutor-eligibility.json, captures/, and topic-facts.json under 00-network.
version: "0.1.0"
_schema_version: "3.0.1"
model: claude-opus-5-5
effort: medium
tools: Read, Write, Bash, WebSearch
output-type: artifact
workspace: architecture
context: fork
allowed-tools: [Read, Write, Bash, WebSearch]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
worker_contract:
  commands:
    - bun .claude/skills/arch-discover-providers/scripts/build-pools.ts <args>
    - bun .claude/skills/arch-discover-providers/scripts/build-providers.ts <args>
    - bun .claude/skills/arch-discover-providers/scripts/dilutor-fit.ts <args>
    - bun .claude/skills/arch-discover-providers/scripts/topic-facts.ts <args>
    - bun .claude/skills/arch-discover-providers/scripts/probe-source.ts <args>
    - bun .claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts <args>
    - bun .claude/skills/arch-discover-providers/scripts/maps-search.ts <args>
  write_keys: [output_path]
inputs:
  required:
    - key: network_config_path
      type: path
      description: "Path to the satellite-network config JSON with network_id, client, and sites"
    - key: output_path
      type: path
      description: "Path to the network's 00-network directory; the artifacts are written here"
  optional:
    - key: min_providers
      type: integer
      description: "Minimum providers per review city, counting the client. Optional with no default; the build halts below it only when provided."
    - key: operator_ranking
      type: object
      description: "Operator-supplied ranking override: criterion, label, direction, and one evidence entry per provider in every geography"
produces:
  - key: providers_path
    output_path_pattern: "/seo/satellite-network/[network_id]/00-network/providers.json"
    format: json
    description: "Frozen provider dossier with per-city providers and ranking"
  - key: observations_path
    output_path_pattern: "/seo/satellite-network/[network_id]/00-network/provider-observations.json"
    format: json
    description: "Raw sourced provider observations written by the search step"
  - key: pool_observations_path
    output_path_pattern: "/seo/satellite-network/[network_id]/00-network/pool-observations.json"
    format: json
    description: "Raw sourced pool and citation observations written by the search step"
  - key: pools_dir
    output_path_pattern: "/seo/satellite-network/[network_id]/00-network/pools/"
    format: json
    description: "Frozen name topics, slug pools, QA pools, neighborhoods, and geo scopes"
  - key: citations_path
    output_path_pattern: "/seo/satellite-network/[network_id]/00-network/citations.json"
    format: json
    description: "Frozen citations with per-item sources"
  - key: topic_facts_path
    output_path_pattern: "/seo/satellite-network/[network_id]/00-network/topic-facts.json"
    format: json
    description: "Frozen per-topic-page source excerpts judged to answer each page title"
  - key: captures_dir
    output_path_pattern: "/seo/satellite-network/[network_id]/00-network/captures/"
    format: json
    description: "Normalized captured source texts, one sha256-keyed record per URL"
kit:
  quickref: kit/quickref.md
libraries:
  required: []
routes:
  default:
    - discovery/search-providers
    - discovery/search-pools-citations
    - finalize/build-providers-file
    - discovery/about-titles
    - discovery/topic-ownership
    - finalize/build-pools-file
    - finalize/dilutor-fit
    - finalize/topic-facts
  finalize:
    - finalize/build-providers-file
    - discovery/about-titles
    - discovery/topic-ownership
    - finalize/build-pools-file
    - finalize/dilutor-fit
    - finalize/topic-facts
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-discover-providers "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-discover-providers "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-discover-providers "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-discover-providers "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-discover-providers "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-discover-providers "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-discover-providers "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-discover-providers "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-discover-providers "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-discover-providers "$ARGUMENTS" --page 10`


# Discover Providers

## Purpose

Produce the network-level provider dossier plus the frozen pools and citations once per network in a single WebSearch session. The provider search gathers sourced provider observations for each distinct `review_or_comparison` target city; the pools search gathers sourced name topics, slug pools, page records, QA material, neighborhoods, geo scopes, and citations. The provider build freezes `providers.json` with a per-city ranking by evidence order, halting `CLIENT_NOT_RANKABLE` when the client has no value under the criterion; the pools build freezes `pools/` plus `citations.json` or halts. The skill does no ranking math and no pool counting itself.

## Subroutines

| id | purpose | use when | multi-fit |
|---|---|---|---|
| `discovery/search-providers` | Collect sourced provider observations per review city: one Maps search question per city through `scripts/maps-search.ts` (DataForSEO, no browser), a by-name question for a business the city answer does not hold, and WebSearch for facts; halting `PROVIDER_MAPS_READ_FAILED` when the Maps read fails; or emit empty observations when no review site exists. | Initial discovery and a provider-check `MISSING` verdict; runs first. | ordered-only |
| `finalize/build-providers-file` | Run build-providers.ts with the handoff inputs, surface halts verbatim, verify providers.json. | Initial discovery; runs after search. | ordered-only |
| `discovery/search-pools-citations` | Collect sourced pool and citation observations via WebSearch with fixed query templates. | Every invocation in which `build-pools.ts --check` reported EMPTY; shares the session with the provider search, or runs alone on the pools-only route. A recorded-network refresh collects `citations` entries only and needs no EMPTY. | ordered-only |
| `discovery/about-titles` | Write one About title per fresh-drawing site into `about-titles-research.json`, freeze it with `build-pools.ts --about-titles` into `pools/about-titles.json`, and confirm the pools check prints no title verdict. | From `discovery/topic-ownership` step 1 after the stock freeze on initial discovery; directly on an exit 4 title verdict from the pools preflight on a planned or live network. | ordered-only |
| `discovery/topic-ownership` | Stock-freeze the pools, judge once per network which frozen topic records fit each site's theme into `topic-ownership-judgments.json`, run the owned build with `--ownership`, and run one bounded themed top-up per (site, pair) on a draw shortfall. | Every not-live invocation that builds pools, before `finalize/build-pools-file`; and an exit 4 ownership verdict from the pools preflight. | ordered-only |
| `finalize/build-pools-file` | Run `build-pools.ts --check` before the session (`--pages plan` on plan research — it judges the evidence against the pages network-plan will emit — the default on refresh), then build-pools.ts over the observations — on a recorded network the build appends new citations to `citations.json` instead of building pools, except that a planned (recorded, never-deployed) network with `--pages plan` appends topical stock and freezes `pools/topic-ownership.json` with `--ownership`; surface halts verbatim, verify pools/ plus citations.json. | Every invocation; the preflight runs before any WebSearch, the build runs after it. | ordered-only |
| `finalize/dilutor-fit` | Preview the page draw, judge each citation against each page subject, freeze `dilutor-eligibility.json` bound to config, pages and citations, confirm `--check` prints `OK`. Research runs state the page source as `--pages plan` (the pages network-plan will emit); a recorded-network refresh keeps the default recorded pages. | Every invocation; runs after the pools build, or straight after an `OK` pool preflight that finds the artifact missing or stale. | ordered-only |
| `finalize/topic-facts` | Capture each cited source once, judge verbatim excerpts answering each drawn topic page's title, freeze `topic-facts.json` bound to config, pages, citations and captures, confirm `--check` prints `OK`. Same page-source rule as `finalize/dilutor-fit`: `--pages plan` on research, the default on refresh. | Every invocation; runs after `finalize/dilutor-fit`, or straight after an `OK` pool preflight that finds the artifact missing or stale. | ordered-only |

When the resolved route carries no entries, use `handoff.objective` plus resolved `handoff.inputs.*`: a requested recorded-network citation refresh follows the refresh path below; initial discovery runs `discovery/search-providers`, `discovery/search-pools-citations`, `finalize/build-providers-file`, `discovery/about-titles`, `discovery/topic-ownership`, `finalize/build-pools-file`, `finalize/dilutor-fit`, `finalize/topic-facts`. Halt with `NEEDS_CLARIFICATION` when the handoff does not identify the required inputs or output path.

## Dispatch

Read the handoff JSON from `$ARGUMENTS` before any other operation. Validate `$schema: handoff-v1`, resolve `handoff.inputs.network_config_path` and `handoff.inputs.output_path`, and record the chosen subroutine plan in the execution log. A resolved route with entries executes exactly in array order; a resolved route with no entries delegates to the whole-skill path above.

## Input Rules

Required inputs are `network_config_path` and `output_path`. Optional inputs are `min_providers` (no default; the per-city count halt applies only when provided) and `operator_ranking`. Do not search for missing inputs, invent provider records or pool values, or adjust ranking inputs; pass `min_providers` and `operator_ranking` through to the provider script unchanged. The provider build also reads `excluded-providers.json` beside the network folders (`<root>/excluded-providers.json` when the config is `<root>/<network_id>/satellite-network-config.json`); it is not a handoff input. A network with a review site needs `DATAFORSEO_LOGIN` and `DATAFORSEO_PASSWORD` in the project's environment file; the Maps questions run before any WebSearch, so a missing key halts `PROVIDER_MAPS_READ_FAILED` naming it first. The pools path takes no extra inputs and the research path plus scripts import no Anthropic SDK or API adapter.

## Process

For a requested citation refresh on a recorded network, run only the `build-pools.ts --check` preflight below — this path never runs the provider check — then `discovery/search-pools-citations` (citations only), `finalize/build-pools-file` (append), `finalize/dilutor-fit`, `finalize/topic-facts`, and rerun the named swap or rebalance remedy. Preflight exit 0 or 4 continues to the requested collection without an EMPTY requirement; exit 1 halts verbatim. This path runs no provider search or provider build. The provider steps and exit-0 completion below apply to initial discovery. A planned network (recorded, never deployed) gathering themed topic stock follows `discovery/search-pools-citations` `## Recorded network` instead: it collects themed topical entries plus citations, then runs `discovery/topic-ownership` with `--pages plan`.

1. Load and validate the handoff, then read the network config at `network_config_path`.
2. Run the provider preflight first: `bun .claude/skills/arch-discover-providers/scripts/build-providers.ts --check --network-config <network_config_path> --output-dir <output_path>` plus `--min-providers` and `--operator-ranking` from the handoff when present. Route on its exit: `1` surfaces `HALT: <CODE>: <detail>` plus any comparison table verbatim and halts. `3` (`MISSING provider-observations.json` or `MISSING maps_read <n>`) runs `discovery/search-providers` then `finalize/build-providers-file`; `3` with `MISSING providers <city>` runs only the named city's top-up in `discovery/search-providers`, then reruns the same provider preflight before building. Follow the new verdict, including a top-up for a different city if named. For missing ranking override evidence, follow the remedy in the subroutine's Top-up section. If the same city is still short after its top-up, run `finalize/build-providers-file` to surface the shortfall and stop. After a successful provider build, rerun the pools preflight and obey it. `4` (`MISSING providers.json` or `STALE providers.json`) runs `finalize/build-providers-file`. `0` (`OK providers.json`) runs the pools preflight. The pools preflight is `bun .claude/skills/arch-discover-providers/scripts/build-pools.ts --check --pages plan` (the refresh path runs it alone and drops `--pages plan`). Exit 0 means the frozen pools and citations are valid and the draw preview plus `dilutor-eligibility.json` gate passed: complete with no session and no write — after a provider-check `3` or `4` the new providers.json stands with the pools untouched. Exit 1 surfaces `HALT: <CODE>: <detail>` verbatim. Exit 3 (`EMPTY`) resumes at `discovery/search-pools-citations` only; provider observations are already current and no provider step reruns. Exit 4 means the pools are valid but the frozen evidence is not: a title verdict (`MISSING about-titles.json <site>`, `INVALID about-titles.json <detail>`) reports first and resumes at `discovery/about-titles`, after which the pools preflight reruns and is obeyed; an eligibility verdict (`MISSING dilutor-eligibility.json`, `STALE <config|citations|pages>`, `INVALID <detail>`) resumes at `finalize/dilutor-fit`; a facts verdict (`MISSING topic-facts.json`, `STALE <config|pages|citations|captures>`, `INVALID <detail>`) resumes at `finalize/topic-facts`; an ownership verdict (`MISSING topic-ownership.json`, `STALE topic-ownership.json <axis>`, `INVALID topic-ownership.json <detail>`) resumes at `discovery/topic-ownership`. Run the named step to completion. The same verdicts also report on recorded networks, so the resume route covers the post-append `STALE`.
3. Execute `discovery/search-providers` only when the provider preflight routed here (exit `3`); a pools `EMPTY` resumes at `discovery/search-pools-citations` because provider observations are already current, so the provider search may be skipped entirely on the pools-only route. For `MISSING providers <city>`, follow the subroutine's Top-up section. On a full search, collect the distinct `target_city` of `review_or_comparison` sites; with none, write empty observations and skip provider WebSearch and the Maps read; otherwise run `bun .claude/skills/arch-discover-providers/scripts/maps-search.ts --network-config <network_config_path> --output-dir <output_path>` before any WebSearch, choose the providers from its printed results, ask by name for a business the city answer does not hold (the client first of all), find facts by WebSearch, and write `provider-observations.json` to `output_path`.
4. Execute `discovery/search-pools-citations` on a pools `EMPTY`: run the fixed query templates per pool kind in the same session (the session covers pools only when the provider search was skipped) and write `pool-observations.json` to `output_path`. On a recorded network only `citations` entries are collected, except on a planned network gathering themed topic stock.
5. Execute `finalize/build-providers-file` when step 2 routes there. Run `bun .claude/skills/arch-discover-providers/scripts/build-providers.ts --network-config <network_config_path> --observations <output_path>/provider-observations.json --output-dir <output_path>` with the handoff inputs, surface any `HALT: <CODE>: <detail>` verbatim, and verify `providers.json` exists. A provider check `4` resumes here with observations already on disk.
6. Execute `finalize/build-pools-file`: run `bun .claude/skills/arch-discover-providers/scripts/build-pools.ts --network-config <network_config_path> --observations <output_path>/pool-observations.json --output-dir <output_path>` with the handoff inputs, surface any `HALT: <CODE>: <detail>` verbatim, and verify `pools/` plus `citations.json` exist.
7. Execute `finalize/dilutor-fit`: run `bun .claude/skills/arch-discover-providers/scripts/dilutor-fit.ts --preview --pages plan`, judge every page in `fit-input.json` into `fit-judgments.json`, run `--freeze --pages plan`, and confirm `--check --pages plan` prints `OK <n> pages`. A pool preflight that passed with the artifact missing or stale resumes here and writes nothing else.
8. Execute `finalize/topic-facts`: run `bun .claude/skills/arch-discover-providers/scripts/topic-facts.ts --preview --pages plan`, capture each source in `facts-input.json` through `--capture`, judge the verbatim excerpts that answer each drawn topic page's title into `topic-facts-judgments.json`, run `--freeze --pages plan`, and confirm `--check --pages plan` prints `OK <n> pages`. A pool preflight that passed with a facts verdict resumes here and writes nothing else.
9. Write the execution log requested by the handoff.

## Output

Write the artifacts under `output_path`:

- `provider-observations.json`: `network_id` plus one sourced observation per provider per review city.
- `providers.json`: `_schema_version`, `network_id`, `active`, `client`, and one geography per review city with providers and ranking; `active: false` with `geographies: []` when no review site exists.
- `pool-observations.json`: `network_id` plus sourced `name_topics`, `slug_pools`, `page_records`, `qa_questions`, `qa_topics`, `neighborhoods`, `qa_geo_scopes`, and `citations` arrays.
- `pools/`: frozen `name-topics.json`, `slug-pools/<page_kind>/<route_key>.json`, `page-records.json`, `qa-questions.json`, `qa-topics.json`, `neighborhoods/<geo_key>.json`, and `qa-geo-scopes/<geo_key>.json`, each with a non-empty `sources` array.
- `citations.json`: frozen citations with per-item sources.
- `about-titles-research.json` and `pools/about-titles.json`: one About title per fresh-drawing site written by `discovery/about-titles`, and the frozen titles, which carry over byte-identical.
- `topic-ownership-judgments.json` and `pools/topic-ownership.json`: the per-site topic ownership judged by `discovery/topic-ownership` and its normalized frozen copy, bound to the config and the three topic stock files.
- `dilutor-eligibility.json`: `schema_version` `1.0.0`, `network_id`, `generated_at`, `binding` (`config_sha256`, `pages_sha256`, `citations_sha256`), one `pages` entry per planned page with its judged `eligible` URLs, the optional `client_links` entries (`site_id`, `anchor_text`, `reason`) the fit step chose for every listed off-rank branded/partial_match site (plan source only; absent on a file frozen before the words existed), and the optional `recording` block.
- `captures/`: one `<sha256(url)>.json` record per fetched source, carrying the normalized text, its digest, status, chars and usable flag — usable means a 2xx status with non-empty text.
- `topic-facts.json`: `_schema_version` `1.0.0`, `network_id`, `generated_at`, `binding` (`config_sha256`, `pages_sha256`, `citations_sha256`, `captures_sha256`), one `pages` entry per drawn topic page with its judged `facts`, and the optional `recording` block.

On a preflight pass with `OK` from `dilutor-fit.ts --check` and `topic-facts.ts --check` nothing is written.

## Validation Checklist

Before completing, verify:

- Handoff was loaded before reading inputs or writing output.
- All required inputs were present and resolved from the handoff.
- The `maps-search.ts` city questions plus by-name lookups ran only when at least one `review_or_comparison` site exists, before provider WebSearch; pools WebSearch ran after an EMPTY preflight or for a requested recorded-network citation refresh, which gathers citations only and runs no provider steps.
- Every observation field and fact carries `source_url` and `observed_at`; no value was invented.
- When `min_providers` is provided, each review city has at least `min_providers` observations including exactly one client record.
- `min_providers` and `operator_ranking` reached the script unchanged.
- Any script halt was surfaced verbatim with its code, detail, and any comparison table.
- `provider-observations.json` and `providers.json` exist under `output_path`.
- `build-providers.ts --check` ran before `build-pools.ts --check` on every non-refresh invocation with the handoff's `--min-providers`/`--operator-ranking`, and followed step 2's routing, including a provider preflight after each `MISSING providers <city>` top-up.
- Every review-city observation carries `maps_read` `{url, observed_at, outcome}` — `profile` binds the three Google fields to the read URL, `no_listing` leaves all three null — and any failed read halted `PROVIDER_MAPS_READ_FAILED`.
- `build-pools.ts --check` ran before any WebSearch session with the caller's page source (`--pages plan` on research) and its exit code was obeyed: 0 completed with no session and no write, 1 halted verbatim, 3 resumed at `discovery/search-pools-citations` only, 4 resumed at `discovery/about-titles` (title verdict, then the preflight reran and was obeyed), `discovery/topic-ownership`, `finalize/dilutor-fit` or `finalize/topic-facts` by the artifact the verdict names.
- Every `pool-observations.json` entry carries an https `source_url` plus `observed_at`; unsourced values were dropped and no value, slug, question, neighborhood, or URL was invented.
- `slug_pools` entries carry `page_kind` plus `route_key` taken from build script error output, never from running plan code.
- One WebSearch session covered pools plus citations plus provider facts — pools and citations only on the pools-only route; no file, path, or script imported an Anthropic SDK or API adapter.
- After a build, `pools/` plus `citations.json` exist under `output_path`.
- `dilutor-fit.ts --check` printed `OK <n> pages` before completing; a `MISSING`, `STALE`, `MISSING_WORDS` or `INVALID` verdict, from `dilutor-fit.ts --check` or from the `build-pools.ts --check` exit 4 that carries the same verdicts, resumed at `finalize/dilutor-fit` and never passed as fitted.
- Every `dilutor-eligibility.json` page carries its judged eligible subset from `fit-input.json`; no judgment covered a page outside the preview or a URL outside `citations.json`.
- `topic-facts.ts --check` printed `OK <n> pages` before completing; a `MISSING`, `STALE` or `INVALID` facts verdict, from `topic-facts.ts --check` or from the `build-pools.ts --check` exit 4 that carries it, resumed at `finalize/topic-facts` and never passed as covered.
- Every `topic-facts.json` page is a drawn topic page carrying only verbatim excerpts from usable captures; no fact came from a source outside its capture record.
- The execution log exists on disk.
