# RunDiff Contract

## Purpose

Define the shared `RunDiff` shape produced by `analysis/diff-vs-prior-run` and consumed by the report renderers. This file is the single schema source for [10] and [12].

## Shape

```typescript
interface RunDiff {
  baseline: boolean;
  prior_run_id: string | null;
  current_run_id: string;
  migration_baseline?: {
    reason: string;
  };
  bucket_distribution: {
    target: { current: BucketDistribution; prior: BucketDistribution; delta: BucketDelta };
  };
  cluster_shape: {
    added_clusters: string[];
    removed_clusters: string[];
    per_cluster: {
      [cluster_signature: string]: {
        current_count: number;
        prior_count: number;
        delta: number;
      };
    };
  };
  surge_clusters: {
    new_surges: SurgeFinding[];
    resolved_surges: SurgeFinding[];
    persisting_surges: SurgeFinding[];
  };
  brand_share: {
    current: number;
    prior: number;
    delta: number;
  };
  toxic_tail: {
    new_flagged_domains: string[];
    no_longer_flagged: string[];
    persistent: string[];
  };
  service_page_coverage: {
    [cluster_signature: string]: {
      current_state: "zero" | "one" | "covered" | "unavailable";
      prior_state: "zero" | "one" | "covered" | "unavailable";
      changed: boolean;
    };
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

interface BucketDelta {
  branded: number;
  naked_url: number;
  exact_match: number;
  generic: number;
  other_spam: number;
}
```

`SurgeFinding` is the existing `PatentFinding` emitted by `analysis/patent-surge-detection`, filtered to `detector_id === "patent-surge-detection"`.

`service_page_coverage` rows report each side's `coverage_status` verbatim, keyed on the union of cluster signatures present in either side's `coverage_findings`. A side is `"unavailable"` whenever the cluster's coverage entry is unavailable or missing on that side; a missing entry never defaults to `"zero"`. `changed` is `false` whenever either side is `"unavailable"`.

## Cluster Identity

Cluster identity is the deterministic `cluster_signature` column in `cluster.csv`.

```text
cluster_signature = sha1(normalized_label + "|" + sorted_member_anchor_set.join(","))
```

Normalization rules:

- Lowercase the label.
- Collapse repeated whitespace to one space.
- Strip punctuation.
- Sort member anchors lexicographically before joining.

## Surge Identity

Use upstream `surge_id` directly when present. Otherwise derive:

```text
surge_signature = (week_bucket, anchor_count_tier)
week_bucket = ISO week of window_start
anchor_count_tier = floor(log2(anchor_count))
```

Field mapping: `anchor_count := window_link_count` from existing surge findings. `window_link_count` is the count of links inside the surge window, maps directly to surge size, and is already emitted by `analysis/patent-surge-detection`.

## Baseline Sentinel

On first run, return a `RunDiff` with:

- `baseline: true`
- `prior_run_id: null`
- `current_run_id` from current `findings.json.run_id`
- Empty added, removed, new, resolved, persistent, and service-coverage sets
- Current bucket and brand-share values where available, with prior values set to zero

Renderers check `baseline` before rendering per-dimension detail.

## Segmented Competitor Benchmark Migration

When the current run carries segmented `competitor-benchmark.csv` rows (leading `cluster_id`) and the prior pack carries the old blended CSV shape, return a baseline sentinel with `migration_baseline.reason = "prior competitor-benchmark.csv is blended and current run is segmented"`. This check runs after prior-pack presence is known and before schema-version hard-fails, so the first segmented run against an old blended pack does not half-parse incompatible benchmark rows.

Segmented-to-segmented competitor benchmark comparisons key rows on the composite `(cluster_id, existing row key)`. Legacy-to-legacy comparisons keep the existing row key.

## Hard-fail Conditions

1. Prior pack directory exists but a required artifact is missing: `prior pack incomplete; missing <artifact_name>`.
2. A prior artifact's `schema_version` is incompatible with the current diff reader: `prior <artifact_name> schema_version=<v>, expected <expected_v>`.
3. Current run's `findings.json` lacks `run_id`: `current findings.json missing run_id`.

## Schema Version Semantics

Prior artifacts without `schema_version` are treated as `schema_version=0`. The current diff reader expects `schema_version=1`. The first second-run after introducing this field deliberately surfaces mismatches instead of smoothing them.
