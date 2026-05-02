---
name: "analysis/patent-surge-detection"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "analysis"
description: |
  Detect inbound link surge clusters per US 8,407,231 and US 8,577,893.
inputs:
  required:
    - key: "backlink_pull"
      type: "BacklinkPull"
      description: "Canonical in-memory BacklinkPull value from data/csv-normalise."
    - key: "clustered_anchors"
      type: "ClusteredAnchorSummaryRow[]"
      description: "Classified anchors with service-intent cluster IDs from analysis/anchor-cluster-keywords."
outputs_written: []
outputs:
  - key: "patent_findings"
    type: "PatentFinding[]"
    description: "In-memory patent-bound surge findings."
---

# Subroutine: analysis/patent-surge-detection

## Purpose

Detect sudden inbound-link acquisition clusters using link-history evidence. This detector reports patent-grounded temporal-surge findings; it does not decide whether a surge is toxic or prescribe remediation.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `backlink_pull` | `BacklinkPull` | Canonical backlink pull containing per-link and referring-domain first-seen dates. |
| `clustered_anchors` | `ClusteredAnchorSummaryRow[]` | Anchor rows used as supporting evidence for pattern naming and evidence arrays. |

## PatentFinding Contract

This subroutine emits `PatentFinding[]` per the contract defined in `.claude/skills/test-audit-backlink-portfolio/libraries/patent-finding-contract.md`. Detector-specific values listed below.

## Detector-Specific Values

| Field | Value |
|---|---|
| `detector_id` | `patent-surge-detection` |
| `citation_keys` | `["us-8407231", "us-8577893"]` |
| Hook source | `us-8407231-link-appearance-rate-shift` and `us-8577893-context-count-distribution-shift`, both `[grounded]` |
| Caveat source | Read bound kit entries' `## Caveats` sections at emission time when material. |
| Primary evidence | `BacklinkPull.links[*].first_seen_link` when links are present; `BacklinkPull.referring_domains[*].first_seen` only when links are empty. |
| Metrics | `window_days`, `median_lookback_days`, `surge_ratio`, `window_link_count`, `lookback_median_daily_count` |

Severity is based on `surge_ratio`:

| Condition | Severity |
|---|---|
| `surge_ratio < 3.0` | `low` |
| `surge_ratio >= 3.0 && surge_ratio < 5.0` | `medium` |
| `surge_ratio >= 5.0 && surge_ratio < 10.0` | `high` |
| `surge_ratio >= 10.0` | `critical` |

## Procedure

1. Validate `backlink_pull`; otherwise HALT `MISSING_INPUT: backlink_pull`.
2. Validate `clustered_anchors`; otherwise HALT `MISSING_INPUT: clustered_anchors`.
3. Build the primary time series from `BacklinkRow.first_seen_link` when `backlink_pull.links` is non-empty.
4. Use `ReferringDomainRow.first_seen` only when `backlink_pull.links` is empty.
5. Count links in a 14-day window and compare against the median daily count over the prior 90 days.
6. Emit a finding when `surge_ratio >= 2.0` and the surge window has at least 10 links.
7. Populate `evidence.backlink_rows` when link-level evidence is used; populate `evidence.referring_domain_rows` only for the declared domain-level input case.
8. Populate `evidence.anchor_rows` with the clustered anchor rows that describe the surge pattern.
9. Read caveat text from the bound kit entries' `## Caveats` sections at emission time; do not hardcode caveat strings in this subroutine.
10. Sort findings by `(scope, competitor_slug || "", pattern_name, finding_id)` before returning.

## Threshold Derivation

The canonical fixture calibration target is `source_cluster == "surge"` in `kit/fixtures/canonical-pull/raw/backlinks.csv`. The `source_cluster` column is a fixture/test-oracle field only; runtime detectors must not read it.

Locked thresholds:

- `window_days = 14`
- `median_lookback_days = 90`
- `surge_ratio_threshold = 2.0`
- `min_links_for_finding = 10`

Expected [13] assertion: the detector fires on the seeded `surge` cluster with expected severity `critical` and does not fire on the clean editorial baseline.

## Outputs

Returns `patent_findings` to the caller. Does not write the value to disk.

## Verification

After completion, verify:

- [ ] Citation keys resolve in `kit/patent-reference/INDEX.md`.
- [ ] Link-level `first_seen_link` is primary when links are present.
- [ ] Referring-domain `first_seen` is used only when links are empty.
- [ ] No vendor-quality or DR threshold is applied.
- [ ] `source_cluster` is mentioned only as fixture/test-oracle calibration evidence.
- [ ] No disk artifact is written.

## HALT Conditions

- `HALT: MISSING_INPUT: backlink_pull` - Required input missing.
- `HALT: MISSING_INPUT: clustered_anchors` - Required input missing.
