---
name: "analysis/patent-branded-share"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "analysis"
description: |
  Compute branded-share ratio and editorial-citation gap from classified anchors.
inputs:
  required:
    - key: "backlink_pull"
      type: "BacklinkPull"
      description: "Canonical in-memory BacklinkPull value with target_site_tokens for the pull being analyzed."
    - key: "classified_anchors"
      type: "ClassifiedAnchorSummaryRow[]"
      description: "Anchor rows classified by analysis/anchor-classification."
    - key: "run_root"
      type: "path"
      description: "Path shaped as seo/[site_slug]/backlink-pulls/[run_id]/; the target scope reads analysis/shares.json under it."
outputs_written: []
outputs:
  - key: "patent_findings"
    type: "PatentFinding[]"
    description: "In-memory patent-bound branded-share finding."
---

# Subroutine: analysis/patent-branded-share

## Purpose

Compute branded-share distribution metrics from classified anchors. This detector reports the metric as context and never treats a branded-share percentage as a target, prescription, or severity trigger.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `backlink_pull` | `BacklinkPull` | Canonical backlink pull containing the `manifest.target_site_tokens.brand_tokens` for this target or competitor. |
| `classified_anchors` | `ClassifiedAnchorSummaryRow[]` | Anchor rows classified into the public anchor buckets. |
| `run_root` | path | Run folder holding `analysis/shares.json`, read for the target scope's `branded_share`. |

## PatentFinding Contract

This subroutine emits `PatentFinding[]` per the contract defined in `.claude/skills/test-audit-backlink-portfolio/libraries/patent-finding-contract.md`. Detector-specific values listed below.

## Detector-Specific Values

| Field | Value |
|---|---|
| `detector_id` | `patent-branded-share` |
| `citation_keys` | `["us-6285999"]` |
| Hook source | `us-6285999-weighted-link-score-share`, `[interpretive]` |
| Caveat source | Read `us-6285999.md` `## Caveats` at emission time. |
| Primary evidence | `ClassifiedAnchorSummaryRow[]` counts by bucket. |
| Metrics | `branded_count`, `naked_url_count`, `exact_match_count`, `generic_count`, `spam_count`, `total_legitimate`, `branded_share`, `editorial_citation_gap` |

`branded_share` is branded referring domains over all referring domains: the target scope reads `analysis/shares.json` `brand_share`, competitor scopes compute branded-refdomain sum over all-refdomain sum from that pull's classified anchors. `total_legitimate` remains a reported metric but never feeds `branded_share`.

Severity is always `info`.

## Procedure

1. Validate `backlink_pull`; otherwise HALT `MISSING_INPUT: backlink_pull`.
2. Validate `classified_anchors`; otherwise HALT `MISSING_INPUT: classified_anchors`.
3. For the target scope, read `[run_root]/analysis/shares.json`; otherwise HALT `MISSING_INPUT: analysis/shares.json`.
4. Read `backlink_pull.manifest.target_site_tokens.brand_tokens` from the pull being analyzed.
5. Count rows where `bucket === "branded"`.
6. Count rows where `bucket === "naked-url"`.
7. Count rows where `bucket === "exact-match"`.
8. Count rows where `bucket === "generic"`.
9. Count rows where `bucket === "other-spam"`.
10. Compute `total_legitimate = branded_count + naked_url_count + exact_match_count + generic_count`.
11. Compute `branded_share`: for the target scope use `analysis/shares.json` `brand_share` verbatim; for competitor scopes compute branded-row `refdomains` sum over all-row `refdomains` sum from that pull's classified anchors, using `0.0` when the all-refdomain sum is `0`.
12. Compute `editorial_citation_gap = branded_count - (naked_url_count + exact_match_count)`.
13. Emit exactly one finding per scope with `severity: "info"`.
14. Do not scale severity by ratio and do not emit a percentage prescription.
15. Read caveat text from the bound kit entry's `## Caveats` section at emission time; do not hardcode caveat strings in this subroutine.
16. Sort findings by `(scope, competitor_slug || "", pattern_name, finding_id)` before returning.

## Threshold Derivation

This detector is not threshold-based. It emits one `info` finding whenever it receives classified anchors for a scope.

The canonical fixture reference is `source_cluster == "branded-baseline"` in `kit/fixtures/canonical-pull/raw/anchors.csv`. The `source_cluster` column is a fixture/test-oracle field only; runtime detectors must not read it.

Expected [13] assertion: the detector emits exactly one `info` finding per scope and does not scale severity by `branded_share`.

## Outputs

Returns `patent_findings` to the caller. Does not write the value to disk.

## Verification

After completion, verify:

- [ ] Citation key resolves in `kit/patent-reference/INDEX.md`.
- [ ] Caveats come from the bound kit entry's `## Caveats` section.
- [ ] `other-spam` rows are excluded from `total_legitimate`.
- [ ] Target-scope `branded_share` equals `analysis/shares.json` `brand_share`; competitor scopes use branded refdomains over all refdomains, and `total_legitimate` never feeds `branded_share`.
- [ ] Severity is always `info`.
- [ ] No percentage prescription appears in the procedure.
- [ ] `source_cluster` is mentioned only as fixture/test-oracle calibration evidence.
- [ ] No disk artifact is written.

## HALT Conditions

- `HALT: MISSING_INPUT: backlink_pull` - Required input missing.
- `HALT: MISSING_INPUT: classified_anchors` - Required input missing.
- `HALT: MISSING_INPUT: analysis/shares.json` - Target-scope shares artifact missing.
