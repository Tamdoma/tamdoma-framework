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
  - path: "seo/<site-slug>/backlink-pulls/<run_id>/analysis/competitor-benchmark.json"
    description: "Structured competitor benchmark artifact."
outputs:
  - key: "competitor_benchmark"
    type: "CompetitorBenchmark"
    description: "Structured competitor benchmark result."
---

# Subroutine: analysis/competitor-benchmark

## Purpose

Compare the target `BacklinkPull` against competitor `BacklinkPull` values and persist structured observations for [10], [12], and [13]. This subroutine does not write final report prose.

## Comparative Inheritance Limitation

Competitor pulls inherit `service_tokens`, `location_tokens`, `body_scrape_sentinels`, and `cluster_taxonomy` from the audit target so the benchmark uses one comparison lens. When a discovered competitor operates in a meaningfully different vertical or geography, that inheritance can over-cluster service vocabulary or miscount location-related anchors. This is a known comparative-analysis limitation, not a [07] regression.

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
3. Reuse [06] `analysis/anchor-classification` and `analysis/anchor-cluster-keywords` contracts for target and competitor anchor rows. Do not introduce a parallel classifier.
4. Compute the target `BucketDistribution` from `target_clustered_anchors` and one per competitor from classified competitor anchor rows.
5. Merge cluster coverage into `cluster_shape`, with target counts and per-competitor counts keyed by cluster ID.
6. Emit this deterministic observation set:
   - `branded_share_vs_competitor_median` with `applicable_reports: ["team", "client"]`.
   - `naked_url_share_vs_competitor_median` with `applicable_reports: ["team", "client"]`.
   - `exact_match_share_vs_competitor_median` with `applicable_reports: ["team", "client"]`.
   - `zero_coverage_clusters` with `applicable_reports: ["team"]`.
   - `target_only_clusters` with `applicable_reports: ["team", "client"]`.
7. Persist `analysis/competitor-benchmark.json` via temp-file plus atomic rename.
8. Return the `CompetitorBenchmark` value.

## No-Competitor Branch

When `competitor_backlink_pulls` is empty, return target distribution, `competitors: {}`, `cluster_shape: {}`, `observations: []`, and `competitor_count: 0`. Persist the file anyway so downstream consumers can read a stable artifact path.

## Outputs

| Output | Location | Description |
|--------|----------|-------------|
| competitor_benchmark | return value | Structured benchmark result. |
| competitor-benchmark.json | `analysis/competitor-benchmark.json` | Persisted structured benchmark artifact. |

## Verification

After completion, verify:

- [ ] Target bucket distribution uses `target_clustered_anchors`; competitor bucket distributions use [06] classification contracts.
- [ ] `CompetitorBenchmark`, `BucketDistribution`, `ClusterCoverage`, and `BenchmarkObservation` shapes match this file.
- [ ] All five stable `observation_id` strings are emitted when applicable.
- [ ] No-competitor branch returns `competitor_count: 0`, empty competitors, empty cluster shape, and empty observations.
- [ ] Persistence uses temp-file plus atomic rename.
- [ ] Competitor-owned `brand_tokens` produce different bucket counts than audit-target brand tokens in the fixture.

## HALT Conditions

- `HALT: MISSING_INPUT: [target_backlink_pull, target_clustered_anchors]` - Required target input missing.
- `HALT: INVALID_BACKLINK_PULL: [slug]` - Target or competitor pull does not match the `BacklinkPull` contract.
- `HALT: WRITE_FAILED: [path]` - Benchmark artifact could not be written.
