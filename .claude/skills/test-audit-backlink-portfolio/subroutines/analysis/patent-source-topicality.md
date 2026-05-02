---
name: "analysis/patent-source-topicality"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "analysis"
description: |
  Flag anchor-vs-source topic mismatches per US 7,603,345 and US 10,235,423.
inputs:
  required:
    - key: "backlink_pull"
      type: "BacklinkPull"
      description: "Canonical in-memory BacklinkPull value with link and referring-domain source text when available."
    - key: "clustered_anchors"
      type: "ClusteredAnchorSummaryRow[]"
      description: "Classified anchors with service-intent cluster IDs from analysis/anchor-cluster-keywords."
outputs_written: []
outputs:
  - key: "patent_findings"
    type: "PatentFinding[]"
    description: "In-memory patent-bound source-topicality findings."
---

# Subroutine: analysis/patent-source-topicality

## Purpose

Flag backlink evidence where anchor topic and source topic do not fit. This detector reports patent-grounded topical mismatch and leaves vendor-quality corroboration to later subroutines.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `backlink_pull` | `BacklinkPull` | Canonical backlink pull containing referring-domain and link rows. |
| `clustered_anchors` | `ClusteredAnchorSummaryRow[]` | Classified anchor rows with `bucket === "exact-match"` and `cluster_id` when resolved. |

## PatentFinding Contract

This subroutine emits `PatentFinding[]` per the contract defined in `.claude/skills/test-audit-backlink-portfolio/libraries/patent-finding-contract.md`. Detector-specific values listed below.

## Detector-Specific Values

| Field | Value |
|---|---|
| `detector_id` | `patent-source-topicality` |
| `citation_keys` | `["us-7603345", "us-10235423"]` |
| Hook source | `us-7603345-related-phrase-topicality` and `us-10235423-entity-weighted-source-fit`, both `[interpretive]` |
| Caveat source | Read bound kit entries' `## Caveats` sections at emission time. |
| Primary evidence | `ClusteredAnchorSummaryRow[]` with `bucket === "exact-match"` and populated `cluster_id`, joined with source-text fields from referring-domain or backlink rows. |
| Metrics | `flagged_count`, `match_score`, `cosine_threshold` |

Severity is based on `flagged_count`:

| Condition | Severity |
|---|---|
| `flagged_count >= 1 && flagged_count < 5` | `low` |
| `flagged_count >= 5 && flagged_count < 20` | `medium` |
| `flagged_count >= 20` | `high` |

## Procedure

1. Validate `backlink_pull`; otherwise HALT `MISSING_INPUT: backlink_pull`.
2. Validate `clustered_anchors`; otherwise HALT `MISSING_INPUT: clustered_anchors`.
3. Select anchor rows where `bucket === "exact-match"` and `cluster_id` is populated.
4. Build anchor topic tokens from `cluster_id` plus `backlink_pull.manifest.target_site_tokens.service_tokens`.
5. Build source topic tokens from `ReferringDomainRow.extra` source-text fields when populated.
6. Use `BacklinkRow` source-side text fields when referring-domain source text is absent and backlink source-side text is populated.
7. Rows missing both source-text sources contribute no flag; do not synthesize source topic from domain-name tokens.
8. Compute cosine similarity over token sets.
9. Flag rows where `match_score < 0.2`.
10. Do not apply DR, source traffic, spam score, link type, or any other vendor-quality gate.
11. Read caveat text from the bound kit entries' `## Caveats` sections at emission time; do not hardcode caveat strings in this subroutine.
12. Sort findings by `(scope, competitor_slug || "", pattern_name, finding_id)` before returning.

## Threshold Derivation

The canonical fixture calibration target is `source_cluster == "off-topic"` in `kit/fixtures/canonical-pull/raw/backlinks.csv`. The `source_cluster` column is a fixture/test-oracle field only; runtime detectors must not read it.

Locked threshold:

- `match_score = cosine similarity over token sets`
- `flag_threshold = 0.2`

Expected [13] assertion: the detector fires on the seeded `off-topic` cluster with expected severity `medium` and does not fire on the clean editorial baseline when source-text fields are available.

## Outputs

Returns `patent_findings` to the caller. Does not write the value to disk.

## Verification

After completion, verify:

- [ ] Citation keys resolve in `kit/patent-reference/INDEX.md`.
- [ ] Caveats come from the bound kit entries' `## Caveats` sections.
- [ ] No DR gate or other vendor-quality threshold appears in the procedure.
- [ ] No domain-name token fallback appears as a procedural source-topic step.
- [ ] `source_cluster` is mentioned only as fixture/test-oracle calibration evidence.
- [ ] No disk artifact is written.

## HALT Conditions

- `HALT: MISSING_INPUT: backlink_pull` - Required input missing.
- `HALT: MISSING_INPUT: clustered_anchors` - Required input missing.
