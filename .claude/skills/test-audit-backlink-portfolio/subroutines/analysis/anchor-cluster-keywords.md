---
name: "analysis/anchor-cluster-keywords"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "analysis"
description: |
  Assign service-intent cluster IDs to exact-match classified anchors using manifest-first taxonomy precedence.
inputs:
  required:
    - key: "classified_anchors"
      type: "array"
      description: "ClassifiedAnchorSummaryRow values from analysis/anchor-classification."
    - key: "backlink_pull"
      type: "object"
      description: "Canonical in-memory BacklinkPull value used to read manifest target_site_tokens.cluster_taxonomy."
outputs_written: []
outputs:
  - key: "clustered_anchors"
    type: "array"
    description: "ClassifiedAnchorSummaryRow values with cluster_id populated for exact-match rows when cluster vocabulary resolves."
---

# Subroutine: analysis/anchor-cluster-keywords

## Purpose

Assign `cluster_id` to `bucket === "exact-match"` rows by matching anchor residual text against the target site's service cluster taxonomy. Non-exact-match rows pass through unchanged.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `classified_anchors` | array | `ClassifiedAnchorSummaryRow[]` from `analysis/anchor-classification`. |
| `backlink_pull` | object | Canonical `BacklinkPull` containing manifest taxonomy context. |

## Cluster Taxonomy Precedence

Resolve cluster vocabulary in this order:

1. `backlink_pull.manifest.target_site_tokens.cluster_taxonomy` present and non-empty: use it as authoritative and pass through cluster ID casing exactly as declared.
2. `cluster_taxonomy` omitted entirely: use the documented default fallback taxonomy.
3. `cluster_taxonomy: {}` present: no clusters are declared for this run; return every row with `cluster_id` absent.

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

Rows outside `exact-match` pass through without `cluster_id`.

## Procedure

1. Validate `classified_anchors`; otherwise HALT `MISSING_INPUT: classified_anchors`.
2. Validate `backlink_pull`; otherwise HALT `MISSING_INPUT: backlink_pull`.
3. Resolve cluster vocabulary using the three-state precedence above.
4. For each exact-match row, evaluate cluster keywords with the overlap rule.
5. Return `clustered_anchors` to the caller.

## Outputs

Returns `clustered_anchors` to the caller. Does not write the value to disk.

## Verification

After completion, verify:

- [ ] Manifest `cluster_taxonomy` with Title Case keys passes through declared casing.
- [ ] Omitted `cluster_taxonomy` triggers the default Title Case fallback taxonomy.
- [ ] Non-object collection `cluster_taxonomy` values, including `[]`, normalize to omission and trigger the default Title Case fallback taxonomy.
- [ ] Present empty `cluster_taxonomy: {}` produces no `cluster_id` assignments.
- [ ] `cluster_id` is populated only on `bucket === "exact-match"` rows.
- [ ] Non-exact-match rows pass through unchanged.
- [ ] No disk artifact is written.

## HALT Conditions

- `HALT: MISSING_INPUT: classified_anchors` - Required input missing.
- `HALT: MISSING_INPUT: backlink_pull` - Required input missing.
