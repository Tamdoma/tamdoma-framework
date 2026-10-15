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
  coverage_baseline?: {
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
        current_count: number | null;
        prior_count: number | null;
        delta: number | null;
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
    counting_changed?: true;
    counting_note?: string;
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
  competitor_benchmark: {
    [row_key: string]: {
      target: { current: number | null; prior: number | null; delta: number | null };
      competitor_median: { current: number | null; prior: number | null; delta: number | null };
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

`SurgeFinding` is the existing `PatentFinding` emitted by `analysis/patent-surge-detection`, filtered to `detector_id === "patent-surge-detection"` and excluding `pattern_name === "no surge detected"` traces.

## Input Sources

Current run, from the manifest's run folder:

- `classification.csv` — `bucket,count` rows; bucket names are underscored.
- `cluster.csv` — `cluster_signature,link_count` rows.
- `competitor-benchmark.csv` — `metric,target,competitor_median` rows, or `cluster_id,metric,target,competitor_median` when segmented.
- `analysis/shares.json` — read for validation only; its `brand_share` must equal the share recomputed from `classification.csv`.
- `analysis/surge-findings.json` — bare `PatentFinding[]` array.
- `raw/toxic-links-summary.json` — `flagged_hosts` array.
- `analysis/coverage-findings.json` — bare `CoverageFinding[]` array.
- `manifest.json` — `run_id` and `site_slug`.

Prior pack, from `.spec/shared/deliverables/seo/backlink-portfolio-audit/[site_slug]/` under the workspace root:

- `findings.json` — `schema_version`, `run_id`, `patent_findings`, `coverage_findings`, `toxicity_summary.flagged_hosts`.
- `classification.csv`, `cluster.csv`, `competitor-benchmark.csv` — same column contracts as the current side.

## Dimension Semantics

- `bucket_distribution.target`: counts from each side's `classification.csv`; `delta` is per-bucket current minus prior.
- `cluster_shape.per_cluster[sig]`: counts from each side's `cluster.csv` `link_count`. A side absent for a signature reports `null`, never `0`, and `delta` is `null` whenever either side is absent. `added_clusters` and `removed_clusters` are sorted signature lists; `per_cluster` keys are sorted.
- `brand_share`: each side is `branded / total` from its own `classification.csv`. The prior pack has no `shares.json`; both sides compute identically from CSV. The current `analysis/shares.json` is read for validation, and a disagreement with the CSV-derived share refuses `INVALID_INPUT` naming `shares.json`. When the prior pack reports `schema_version: 1`, `brand_share` also carries `counting_changed: true` and `counting_note`, a short factual note that brand-share counting rules changed across that boundary; both fields are absent on version-2 priors and on every baseline or migration sentinel. The disclosure never describes the delta as links gained or lost.
- `toxic_tail`: current flagged hosts come from `raw/toxic-links-summary.json.flagged_hosts`; prior flagged hosts come from `findings.json.toxicity_summary.flagged_hosts`. An absent or non-array `flagged_hosts` on either side refuses naming file and field. `no_longer_flagged` means the host was not seen in this window; it is never evidence the host is clean. All three lists are sorted.
- `surge_clusters`: current surges come from `analysis/surge-findings.json`, prior surges from `findings.json.patent_findings`, both filtered to `detector_id === "patent-surge-detection"`. Clean traces with `pattern_name === "no surge detected"` are excluded on both sides before surge identity is computed. `new_surges` and `persisting_surges` hold current-side findings, `resolved_surges` holds prior-side findings, each sorted by surge signature.
- `service_page_coverage`: current states from `analysis/coverage-findings.json`, prior states from `findings.json.coverage_findings`, keyed on the union of cluster signatures on either side. Every `coverage_status` must be `zero`, `one`, `covered`, or `unavailable`; any other value refuses naming the file and cluster signature. A missing entry on a side reports `unavailable`, never a defaulted state; `changed` is `false` whenever either side is `unavailable`. When the run is a coverage baseline (see below), every row reports `prior_state: "unavailable"` and `changed` is never true.
- `competitor_benchmark`: row key is `metric`, or `cluster_id|metric` when the CSV leads with a `cluster_id` column. Each cell is `{current, prior, delta}` with `number | null` values; a side absent for a row key reports `null`, and `delta` is `null` whenever either side is absent. A non-numeric `target` or `competitor_median` cell refuses naming the file. The baseline sentinel leaves this dimension `{}`.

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

Use `evidence.metrics.surge_id` directly when present. Otherwise derive:

```text
surge_signature = ISOweek(window_start) + "|" + floor(log2(window_link_count))
```

`window_start` and `window_link_count` come from the finding's `evidence.metrics`. `window_link_count` is the count of links inside the surge window and is already emitted by `analysis/patent-surge-detection`. For surge findings, metrics that are missing, unparseable, or carry a non-positive `window_link_count` refuse naming the file and field. Clean traces, including valid zero-link windows, do not enter this identity calculation.

## Baseline Sentinel

On first run — no prior pack directory — return a `RunDiff` with:

- `baseline: true`
- `prior_run_id: null`
- `current_run_id` from current `manifest.json.run_id`
- Empty added, removed, per-cluster, new, resolved, persistent, service-coverage, and competitor-benchmark sets
- Current bucket and brand-share values where available, with prior values set to zero

Renderers check `baseline` before rendering per-dimension detail.

## Segmented Competitor Benchmark Migration

When the current run carries segmented `competitor-benchmark.csv` rows (leading `cluster_id`) and the prior pack carries the old blended CSV shape, return a baseline sentinel with `migration_baseline.reason = "prior competitor-benchmark.csv is blended and current run is segmented"`. This check runs after prior-pack presence is known and before schema-version hard-fails, so the first segmented run against an old blended pack does not half-parse incompatible benchmark rows.

Segmented-to-segmented competitor benchmark comparisons key rows on `cluster_id|metric`. Legacy-to-legacy comparisons keep `metric` as the row key.

## Coverage Baseline

When every prior `findings.json.coverage_findings` entry lacks a `crawl_date` string — pre-inventory evidence, and the empty array counts — the run is a coverage baseline: `coverage_baseline.reason` is set, every `service_page_coverage` row reports `prior_state: "unavailable"`, and `changed` is never true. Current states render verbatim. The check runs after prior schema-version validation, inside the ready arm, so schema mismatch and missing-artifact refusals still win. It never replaces `baseline` or `migration_baseline`, and other dimensions diff normally.

## Hard-fail Conditions

Every refusal exits 1 with `CODE: <detail>` on stderr.

1. `USAGE` — missing flag value, duplicate `--manifest`, unexpected argument, or missing required `--manifest`.
2. `MISSING_INPUT` — the manifest or a required current-run file does not exist; detail names the path.
3. `MISSING_RUN_ID` — `manifest.json` lacks a non-empty `run_id`.
4. `INVALID_INPUT` — a current-run file is unparseable, structurally wrong, or violates a column or value contract; detail names the file. Also used when `shares.json.brand_share` disagrees with the CSV-derived share.
5. `MISSING_PRIOR_ARTIFACT` — the prior pack directory exists but a required artifact is missing: `prior pack incomplete; missing <artifact_name>`.
6. `INVALID_PRIOR_ARTIFACT` — a prior pack artifact is unparseable, structurally wrong, or violates a column or value contract; detail names the file.
7. `MISSING_PRIOR_FLAGGED_HOSTS` — prior `findings.json.toxicity_summary.flagged_hosts` is absent or not a string array; detail names file and field.
8. `MISSING_CURRENT_FLAGGED_HOSTS` — current `raw/toxic-links-summary.json.flagged_hosts` is absent or not a string array; detail names file and field.
9. `PRIOR_SCHEMA_VERSION` — prior `findings.json schema_version=<v>, expected 1 or 2`.
10. `UNKNOWN_COVERAGE_STATE` — a `coverage_status` outside `zero|one|covered|unavailable` on either side; detail names the file and cluster signature.

## Schema Version Semantics

Prior `findings.json` without `schema_version` is treated as `schema_version=0`. The current diff reader accepts `schema_version` 1 or 2; any other value refuses `PRIOR_SCHEMA_VERSION`. A version-1 prior packs findings written before the brand-share counting rules changed, so the diff emits the `brand_share.counting_changed` disclosure rather than refusing; a version-2 prior counts identically to the current run and carries no disclosure.
