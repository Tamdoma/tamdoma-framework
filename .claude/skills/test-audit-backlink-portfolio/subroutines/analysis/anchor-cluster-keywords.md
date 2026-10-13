---
name: "analysis/anchor-cluster-keywords"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "analysis"
description: |
  Invoke the rebuild entry to assign service-intent cluster IDs to exact-match classified anchors using manifest-first taxonomy precedence; clustering runs in scripts/lib/pull-rebuild.ts.
inputs:
  required:
    - key: "manifest_path"
      type: "path"
      description: "Path to the per-run backlink audit manifest."
outputs_written:
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/cluster.csv"
    description: "Target cluster rows (cluster_signature,normalized_label,member_anchor_set,link_count) written by the rebuild entry."
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/analysis/clustered-anchors.json"
    description: "Target clustered anchor rows feeding analysis/competitor-discovery."
outputs:
  - key: "clustered_anchors"
    type: "array"
    description: "ClusteredAnchorSummaryRow values carried on each pull inside the RebuildResult."
---

# Subroutine: analysis/anchor-cluster-keywords

## Purpose

Assign `cluster_id` to `bucket === "exact-match"` rows by matching anchor residual text against the target site's service cluster taxonomy. Non-exact-match rows pass through unchanged.

The agent does not cluster by hand. Clustering is code in `scripts/lib/pull-rebuild.ts`, invoked through the same rebuild entry as `data/csv-normalise` and `analysis/anchor-classification`:

```text
bun .claude/skills/test-audit-backlink-portfolio/scripts/rebuild-analysis-inputs.ts --manifest <manifest_path>
```

The subroutine consumes the entry's stdout `RebuildResult`; every pull carries its `clustered_anchors`. A refusal exits non-zero with `CODE: <path>` on stderr and is propagated.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `manifest_path` | path | Path to the per-run backlink audit manifest; cluster vocabulary resolves from each pull's `manifest.target_site_tokens.cluster_taxonomy`. |

## Cluster Taxonomy Precedence

Resolve cluster vocabulary in this order:

1. `manifest.target_site_tokens.cluster_taxonomy` present and non-empty: use it as authoritative and pass through cluster ID casing exactly as declared.
2. `cluster_taxonomy` omitted entirely: use the documented default fallback taxonomy.
3. `cluster_taxonomy: {}` present: no clusters are declared for this run; every row returns with `cluster_id` absent.

An empty object is not equivalent to omission. Defaults must not fire when the manifest explicitly declares no cluster vocabulary.
Before applying this order, normalize any non-object collection value for `cluster_taxonomy` (notably `[]`) to omitted, then use the documented default fallback taxonomy.

## Default Fallback Taxonomy

Default cluster IDs use Title Case to match the canonical fixture convention:

```yaml
Repair:
  - repair
Installation Service:
  - installation service
  - installation
  - install service
Inspection:
  - inspection service
  - inspection provider
  - inspections
  - inspection
Maintenance:
  - maintenance
  - maintenance service
  - recurring service
Support:
  - support
Consulting:
  - consulting
Assessment:
  - assessment
Scheduling:
  - scheduling
Planning:
  - planning
Follow-up:
  - follow-up
  - follow-up service
Urgent Service:
  - urgent service
  - urgent services
Service Provider (general):
  - service provider
  - service work
Core Service (general):
  - core service
```

## Overlap Resolution

Evaluate clusters in declared order. Within each cluster, evaluate keywords by descending token length, then declaration order. The first matching keyword wins.

## Output Shape

```typescript
interface ClusteredAnchorSummaryRow extends ClassifiedAnchorSummaryRow {
  cluster_id?: string;
}
```

Set `cluster_id` only when:

- `bucket === "exact-match"`
- cluster vocabulary resolves to one or more clusters
- a cluster keyword matches the row's `free_text_residual` or anchor text

Rows outside `exact-match` pass through without `cluster_id`. Exact-match rows without a resolved `cluster_id` stay in the clustered rows as evidence; `analysis/competitor-discovery` skips them for SERP queries.

## Procedure

1. Validate `manifest_path`; otherwise HALT `MISSING_INPUT: manifest_path`.
2. Invoke `bun .claude/skills/test-audit-backlink-portfolio/scripts/rebuild-analysis-inputs.ts --manifest <manifest_path>`.
3. The entry runs the clustering pass per the contract above: cluster vocabulary resolves with the three-state precedence and each exact-match row is evaluated with the overlap rule.
4. Consume the entry's stdout `RebuildResult`; `clustered_anchors` is attached to each pull.
5. Propagate any refusal (`CODE: <path>` on stderr, non-zero exit) unchanged.

## Outputs

Writes `seo/[site_slug]/backlink-pulls/[run_id]/cluster.csv` (`cluster_signature,normalized_label,member_anchor_set,link_count`; `link_count` = referring-domain count; `cluster_signature = sha1(normalized_label + "|" + sorted_member_anchor_set.join(","))` per `libraries/run-diff-contract.md`) and `seo/[site_slug]/backlink-pulls/[run_id]/analysis/clustered-anchors.json` (target clustered anchor rows consumed by `analysis/competitor-discovery`). Returns `clustered_anchors` inside the `RebuildResult`; no competitor files are written.

## Verification

After completion, verify:

- [ ] Manifest `cluster_taxonomy` with Title Case keys passes through declared casing.
- [ ] Omitted `cluster_taxonomy` triggers the default Title Case fallback taxonomy.
- [ ] Non-object collection `cluster_taxonomy` values, including `[]`, normalize to omission and trigger the default Title Case fallback taxonomy.
- [ ] Present empty `cluster_taxonomy: {}` produces no `cluster_id` assignments.
- [ ] `cluster_id` is populated only on `bucket === "exact-match"` rows.
- [ ] Non-exact-match rows pass through unchanged.
- [ ] Target `cluster.csv` and `analysis/clustered-anchors.json` are written at the run path; no competitor files are written.

## Refusal Conditions

The entry exits non-zero with `CODE: <path>` on stderr and writes no outputs. Codes:

- `MISSING_INPUT: manifest_path` - Required input missing.
- Every refusal documented in `data/csv-normalise` propagates unchanged from the same entry.
