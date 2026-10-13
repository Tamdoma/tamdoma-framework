---
name: "analysis/competitor-discovery"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "analysis"
description: |
  Discover API-mode SERP competitors for the top exact-match anchor clusters and persist discovery metadata.
inputs:
  required:
    - key: "manifest_path"
      type: "path"
      description: "Path to the per-run backlink audit manifest."
    - key: "clustered_anchors"
      type: "ClusteredAnchorSummaryRow[]"
      description: "Exact-match classified anchors read from analysis/clustered-anchors.json, produced by rebuild-analysis-inputs.ts. Rows without cluster_id stay in the evidence but are excluded from cluster selection and SERP queries."
outputs_written:
  - path: "[manifest_path]"
    description: "Manifest updated with competitors, discovery metadata, exclusions, and notes."
outputs:
  - key: "discovery_artifact"
    type: "DiscoveryArtifact"
    description: "Structured competitor discovery result."
---

# Subroutine: analysis/competitor-discovery

## Purpose

Discover the top SERP competitors for the audit target's highest-refdomain exact-match clusters. This subroutine is API-mode-only and writes deterministic discovery metadata for later competitor pulling.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `manifest_path` | path | Path to the per-run backlink audit manifest. |
| `clustered_anchors` | `ClusteredAnchorSummaryRow[]` | Exact-match classified anchors from `<run_root>/analysis/clustered-anchors.json` (produced by `rebuild-analysis-inputs.ts` under the run root); rows without `cluster_id` stay in the evidence but never form a cluster. |
| `AHREFS_API_KEY` | env | Ahrefs API key resolved by the bun runner from the project `.env` for the chosen SERP endpoint. |

## Locked Types

```typescript
interface DiscoveredCompetitor {
  competitor_slug: string;
  host: string;
  registrable_domain: string;
  discovery_rank: number;
  source_clusters: {
    cluster_id: string;
    queried_keyword: string;
    serp_rank_at_discovery: number;
  }[];
}

interface DiscoveryArtifact {
  competitors: DiscoveredCompetitor[];
  exclusions: SerpExclusionRecord[];
  realised_count: number;
  discovery_cap: number;
  competitor_pull_cap: number;
  cohorts?: Record<string, DiscoveryCohort>;
}

interface DiscoveryCohort {
  cluster_id: string;
  cohort_source: "serp" | "operator";
  members: string[];
  queried_keyword?: string;
}

interface SerpExclusionRecord {
  candidate_host: string;
  registrable_domain: string;
  source_cluster_id: string;
  serp_rank_at_discovery: number;
  matched_filter_rule: string;
  filter_source: "default" | "override";
}

interface FilterOverrideRecord {
  filter_id: string;
  action: "disable" | "extend" | "remove_entry";
  reason: string;
  affected_patterns: string[];
  override_source: "manifest";
}
```

## Default Filters

```yaml
filter_self_and_subdomains: true
filter_domains:
  - wikipedia.org
  - en.wikipedia.org
  - "*.gov"
  - "*.edu"
filter_aggregators:
  - yelp.com
  - bbb.org
  - yellowpages.com
  - manta.com
  - thumbtack.com
filter_national_brands:
  - amazon.com
  - homedepot.com
  - lowes.com
  - walmart.com
```

`manifest.filter_overrides[]` carries analyst-authored `FilterOverrideRecord` entries and is read once at run start. `DiscoveryArtifact.exclusions[]` carries `SerpExclusionRecord` entries for candidates dropped during discovery. Keep these records separate: overrides explain analyst configuration; exclusions explain actual SERP filtering.

## Registrable Domain Heuristic

Read `libraries/url-normalisation.md#competitor-slug-derivation` before discovery. Use the two-segment registrable-domain heuristic for both slug derivation and candidate dedupe. Equal slugs collapse into one `DiscoveredCompetitor` with merged `source_clusters[]`.

*This is a PSL-free approximation. It treats the last two dot-segments as the registrable domain, which is correct for single-segment TLDs (`acme.com`, `acme.io`) but incorrect for multi-segment public suffixes (`acme.co.uk` collapses to `co.uk` under this heuristic). Use the per-competitor `registrable_domain` override input for multi-segment-TLD competitors.*

When a multi-segment-TLD competitor is discovered without an override, append a manifest note and continue.

## SERP Endpoint Contract

Use the Ahrefs v3 SERP Overview endpoint:

```text
GET https://api.ahrefs.com/v3/serp-overview/serp-overview
```

Required request fields:

- `keyword=<queried_keyword>`
- `country=<manifest.discovery.country || "us">`
- `select=position,url,type`
- `top_positions=3`
- `Accept: application/json`

Read the response from top-level `positions[]`. Validate every row's `type` as `string[]` before filtering, keep rows whose `type` includes `organic`, then validate the surviving rows have numeric `position` and parseable `url`. Map `position` to `serp_rank_at_discovery`.

Per-call quota cost is `per_endpoint_cost` from the API response header `x-api-units-cost-total-actual`; preflight uses the conservative planning value supplied by setup. Discovery makes at most five calls, one for each selected exact-match cluster.

## Procedure

1. Validate `manifest_path` and `clustered_anchors`; otherwise HALT `MISSING_INPUT: <key>`.
2. Read the manifest and HALT `INPUT_SOURCE_MISMATCH: expected ahrefs-api` unless `manifest.input_source == "ahrefs-api"`.
3. Read `manifest.filter_overrides[]`; default to `[]` when absent.
4. Filter `clustered_anchors` to exact-match rows that carry a non-empty `cluster_id`; rows without one are skipped for cluster selection and SERP queries but remain in the classified input evidence. Group the surviving rows by `cluster_id`, sum `refdomains`, sort descending, tie-break by `cluster_id` ascending, and take the top five clusters.
5. For each selected cluster, choose the anchor with the highest `links_to_target` as the service phrase; tie-break lexicographically by anchor. Resolve the location qualifier from `manifest.discovery.query_location || manifest.target_site_tokens.location_tokens[0]`, then persist `queried_keyword` as `<service phrase> <location qualifier>`.
6. Invoke `bun .claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts competitor-discovery --manifest <manifest_path> --clustered-anchors-json <run_root>/analysis/clustered-anchors.json` from the project root, where `<run_root>/analysis/clustered-anchors.json` is the clustered-anchors file produced by `rebuild-analysis-inputs.ts` under the run root. The runner resolves `AHREFS_API_KEY` from `.env` via bun/`process.env`, queries `GET https://api.ahrefs.com/v3/serp-overview/serp-overview` for each keyword with `select=position,url,type` and `top_positions=3`, reads `positions[]`, and takes the organic candidates whose `type` includes `organic`. Pre-dedupe discovery cap is fixed at `5 * 3 = 15`.
7. If `manifest.discovery.declared_competitors[cluster_id]` exists for a selected cluster, skip SERP for that cluster and normalize the declared hosts through the same slug derivation rule; use `registrable_domain` override when supplied for multi-segment-TLD cases.
8. Normalise each candidate host through the slug derivation rule, then apply self/subdomain, domain, aggregator, national-brand, and override filters. Record every dropped candidate in `exclusions[]`.
9. Dedupe remaining candidates by `competitor_slug`; merge all SERP `source_clusters[]` entries into the surviving competitor record in cluster order. Operator-declared competitors may have empty `source_clusters[]`; their membership authority is `manifest.discovery.cohorts`.
10. Assign deterministic `discovery_rank` after dedupe by selected-cluster order, then `serp_rank_at_discovery`, then `competitor_slug`; operator-declared competitors sort after SERP competitors by declared `cluster_id`, then declaration order.
11. When `manifest.discovery.competitive_lines` or `manifest.discovery.declared_competitors` is present, persist `manifest.discovery.cohorts` as an ascending `cluster_id` map built only from `competitive_lines` plus `declared_competitors` keys. Untargeted selected-cluster SERP hits keep `source_clusters[]` provenance only and do not create cohort records. Each cohort record carries `cluster_id`, `cohort_source`, and `members[]`; SERP records also carry `queried_keyword` when the targeted line was among the selected clusters, while a targeted line absent from selected clusters persists an empty SERP cohort. After this write, `cohorts` is the benchmark authority and `source_clusters[]` is provenance only.
12. Persist `manifest.competitors[]`, `manifest.discovery.realised_count: 0`, `manifest.discovery.discovery_cap: 15`, `manifest.discovery.competitor_pull_cap` (default 3), `manifest.discovery.exclusions[]`, optional `manifest.discovery.cohorts`, and any multi-segment-TLD notes through temp-file plus atomic rename.
13. Return `DiscoveryArtifact` with `competitors`, `exclusions`, `realised_count: 0`, `discovery_cap: 15`, `competitor_pull_cap`, and optional `cohorts`.

## Outputs

| Output | Location | Description |
|--------|----------|-------------|
| discovery_artifact | return value | Structured discovery result. |
| manifest.competitors[] | `[manifest_path]` | Discovered competitor list. |
| manifest.discovery | `[manifest_path]` | Discovery cap, realised count, exclusions, and notes. |

## Verification

After completion, verify:

- [ ] API mode only; CSV mode HALTs with `INPUT_SOURCE_MISMATCH`.
- [ ] Refdomain ranking selects the expected top-five clusters in the fixture.
- [ ] Rows without `cluster_id` reach no SERP query and remain in the classified input evidence.
- [ ] Self-filter drops the audit target every run.
- [ ] Filter exclusions include `matched_filter_rule` and `filter_source`.
- [ ] National-brand drops record `matched_filter_rule: filter_national_brands` and `filter_source: default` unless overridden.
- [ ] Dedupe collapses `news.acme.com` and `www.acme.com` into `acme-com` with merged `source_clusters[]`.
- [ ] Dedupe happens before pull selection; each surviving competitor has a stable `discovery_rank`.
- [ ] `manifest.discovery.competitor_pull_cap` defaults to 3 and is distinct from `discovery_cap`.
- [ ] Declared competitors skip SERP for their cluster and persist operator-sourced cohort members.
- [ ] Segmented runs write `manifest.discovery.cohorts` keyed by ascending `cluster_id`; legacy runs omit it.
- [ ] `manifest.filter_overrides[]` and `DiscoveryArtifact.exclusions[]` remain distinct audit record types.
- [ ] SERP requests use `/serp-overview/serp-overview`, `select=position,url,type`, `top_positions=3`, and `country=<manifest.discovery.country || "us">`.
- [ ] SERP responses are parsed from `positions[]`; non-organic `type` rows are excluded, and surviving rows require numeric `position` plus parseable `url`.
- [ ] No live Ahrefs calls are made by tests or examples.

## HALT Conditions

- `HALT: MISSING_INPUT: [manifest_path, clustered_anchors]` - Required input missing.
- `HALT: INPUT_SOURCE_MISMATCH: expected ahrefs-api` - Manifest input source is not API mode.
- `HALT: MISSING_ENV: AHREFS_API_KEY must be present in .env` - SERP endpoint requires Ahrefs credentials and the key is missing from the bun-loaded project `.env`.
- `HALT: SERP_API_ERROR: [status, response_body]` - SERP endpoint request failed.
- `HALT: API_ERROR: [status, response_body]` - Ahrefs response is malformed or not parseable.
