---
name: "analysis/competitor-benchmark"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "analysis"
description: |
  Compare target and competitor backlink pulls into deterministic benchmark observations.
inputs:
  required:
    - key: "target_backlink_pull"
      type: "BacklinkPull"
      description: "Normalised target backlink pull."
    - key: "target_clustered_anchors"
      type: "ClusteredAnchorSummaryRow[]"
      description: "Target classified anchors with exact-match cluster IDs from analysis/anchor-cluster-keywords."
    - key: "competitor_backlink_pulls"
      type: "Record<string, BacklinkPull>"
      description: "Normalised competitor backlink pulls keyed by competitor slug."
outputs_written:
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/analysis/competitor-benchmark.json"
    description: "Structured competitor benchmark artifact."
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/competitor-benchmark.csv"
    description: "Promotable competitor benchmark CSV."
outputs:
  - key: "competitor_benchmark"
    type: "CompetitorBenchmark | SegmentedCompetitorBenchmark"
    description: "Structured competitor benchmark result."
---

# Subroutine: analysis/competitor-benchmark

## Purpose

Compare the target `BacklinkPull` against competitor `BacklinkPull` values and persist structured observations for [10], [12], and [13]. This subroutine writes the structured benchmark and the promotable `competitor-benchmark.csv`; it does not write final report prose.

## Comparative Inheritance Limitation

Legacy runs keep the existing comparison lens: competitor pulls inherit `service_tokens`, `location_tokens`, `body_scrape_sentinels`, and `cluster_taxonomy` from the audit target. When a discovered competitor operates in a meaningfully different vertical or geography, that inheritance can over-cluster service vocabulary or miscount location-related anchors.

Segmented runs scope `service_tokens` and the `cluster_taxonomy` slice to each cohort's `cluster_id` before computing that cohort's benchmark. `location_tokens` and `body_scrape_sentinels` remain target-global. This is the honest residual for segmented comparison, not a [07] regression.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `target_backlink_pull` | `BacklinkPull` | Normalised target backlink pull. |
| `target_clustered_anchors` | `ClusteredAnchorSummaryRow[]` | Target classified anchors with exact-match cluster IDs from [06]. |
| `competitor_backlink_pulls` | `Record<string, BacklinkPull>` | Competitor pulls keyed by slug; may be empty. |

## Locked Types

```typescript
interface CompetitorBenchmark {
  target_slug: string;
  target: BucketDistribution;
  competitors: Record<string, BucketDistribution>;
  cluster_shape: Record<string, ClusterCoverage>;
  observations: BenchmarkObservation[];
  competitor_count: number;
}

interface SegmentedCompetitorBenchmark {
  schema_version: 2;
  target_slug: string;
  cohorts: Record<string, CompetitorBenchmarkCohort>;
}

interface CompetitorBenchmarkCohort {
  cluster_id: string;
  cohort_source: "serp" | "operator";
  target: BucketDistribution;
  competitors: Record<string, BucketDistribution>;
  cluster_shape: Record<string, ClusterCoverage>;
  observations: BenchmarkObservation[];
  competitor_count: number;
  lens: {
    service_tokens: string[];
    cluster_taxonomy: Record<string, string[]>;
    location_tokens: string[];
    body_scrape_sentinels: string[];
  };
}

interface BucketDistribution {
  branded: number;
  naked_url: number;
  exact_match: number;
  generic: number;
  other_spam: number;
  total: number;
}

interface ClusterCoverage {
  target_count: number;
  competitor_counts: Record<string, number>;
}

interface BenchmarkObservation {
  observation_id: string;
  facts: Record<string, number | string>;
  applicable_reports: ("team" | "client")[];
}
```

## Procedure

1. Validate `target_backlink_pull` and `target_clustered_anchors`; otherwise HALT `MISSING_INPUT`.
2. Default missing `competitor_backlink_pulls` to `{}` only when the caller explicitly passes no competitors in a target-only run.
3. Select output shape from setup state. If `manifest.discovery.competitive_lines` or `manifest.discovery.declared_competitors` is present, emit `SegmentedCompetitorBenchmark`; otherwise emit the legacy `CompetitorBenchmark` with the six fields above and no discriminator.
4. Reuse [06] `analysis/anchor-classification` and `analysis/anchor-cluster-keywords` contracts for target and competitor anchor rows. Do not introduce a parallel classifier.
5. Legacy path: Compute the target `BucketDistribution` from `target_clustered_anchors` and one per competitor from classified competitor anchor rows.
6. Segmented path: read `manifest.discovery.cohorts` as the benchmark authority; iterate cohorts in ascending `cluster_id`; filter competitor pulls to `cohort.members`; compute each cohort under its narrowed lens; a cohort with no pulled members uses the no-competitor branch for that cohort only and never borrows another line's competitors.
7. Merge cluster coverage into `cluster_shape`, with target counts and per-competitor counts keyed by cluster ID.
8. Emit this deterministic observation set; on segmented runs append `@line:[cluster_id]` to each `observation_id`:
   - `branded_share_vs_competitor_median` with `applicable_reports: ["team", "client"]`. Its target side reads `analysis/shares.json` `brand_share` verbatim, the same branded-refdomains-over-all-refdomains value the branded-share finding reports; the competitor side uses each pull's classified-anchor refdomain sums.
   - `naked_url_share_vs_competitor_median` with `applicable_reports: ["team", "client"]`.
   - `exact_match_share_vs_competitor_median` with `applicable_reports: ["team", "client"]`.
   - `zero_coverage_clusters` with `applicable_reports: ["team"]`.
   - `target_only_clusters` with `applicable_reports: ["team", "client"]`.
9. Persist `analysis/competitor-benchmark.json` via temp-file plus atomic rename.
10. Persist `competitor-benchmark.csv` from the same benchmark authority via temp-file plus atomic rename. Legacy CSV keeps the existing column set (`metric,target,competitor_median`). Segmented CSV prepends `cluster_id` and orders rows by ascending `cluster_id`, then the legacy row key.
11. Return the benchmark value.

## No-Competitor Branch

When `competitor_backlink_pulls` is empty, return target distribution, `competitors: {}`, `cluster_shape: {}`, `observations: []`, and `competitor_count: 0`. Persist the file anyway so downstream consumers can read a stable artifact path.

On segmented runs, apply the same branch per cohort. Empty cohorts persist with `competitor_count: 0`, empty `competitors`, empty `cluster_shape`, and empty `observations`.

## Outputs

| Output | Location | Description |
|--------|----------|-------------|
| competitor_benchmark | return value | Structured benchmark result. |
| competitor-benchmark.json | `analysis/competitor-benchmark.json` | Persisted structured benchmark artifact. |
| competitor-benchmark.csv | `competitor-benchmark.csv` | Promotable benchmark CSV. |

## Verification

After completion, verify:

- [ ] Target bucket distribution uses `target_clustered_anchors`; competitor bucket distributions use [06] classification contracts.
- [ ] `CompetitorBenchmark`, `BucketDistribution`, `ClusterCoverage`, and `BenchmarkObservation` shapes match this file.
- [ ] `SegmentedCompetitorBenchmark` and `CompetitorBenchmarkCohort` shapes match this file when segmentation inputs are present.
- [ ] All five stable `observation_id` strings are emitted when applicable.
- [ ] Segmented observation IDs are namespaced as `[observation_id]@line:[cluster_id]`.
- [ ] No-competitor branch returns `competitor_count: 0`, empty competitors, empty cluster shape, and empty observations.
- [ ] JSON and CSV persistence use temp-file plus atomic rename.
- [ ] Legacy `competitor-benchmark.csv` keeps the pinned byte shape; segmented CSV starts with `cluster_id`.
- [ ] Competitor-owned `brand_tokens` produce different bucket counts than audit-target brand tokens in the fixture.

## HALT Conditions

- `HALT: MISSING_INPUT: [target_backlink_pull, target_clustered_anchors]` - Required target input missing.
- `HALT: INVALID_BACKLINK_PULL: [slug]` - Target or competitor pull does not match the `BacklinkPull` contract.
- `HALT: WRITE_FAILED: [path]` - Benchmark artifact could not be written.
