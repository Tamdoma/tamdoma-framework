---
name: "analysis/patent-context-fingerprint"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "analysis"
description: |
  Cluster backlinks by repeated rare-token surrounding context per US 8,577,893.
inputs:
  required:
    - key: "backlink_pull"
      type: "BacklinkPull"
      description: "Canonical in-memory BacklinkPull value containing per-link snippet fields."
    - key: "clustered_anchors"
      type: "ClusteredAnchorSummaryRow[]"
      description: "Classified anchors with service-intent cluster IDs from analysis/anchor-cluster-keywords."
outputs_written: []
outputs:
  - key: "patent_findings"
    type: "PatentFinding[]"
    description: "In-memory patent-bound context-fingerprint findings."
---

# Subroutine: analysis/patent-context-fingerprint

## Purpose

Detect clusters of backlinks whose surrounding context repeats the same rare tokens. This detector stays bound to surrounding link context; it does not degrade into an anchor-only detector when snippets are missing.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `backlink_pull` | `BacklinkPull` | Canonical backlink pull containing `snippet_left`, `anchor`, and `snippet_right` on link rows. |
| `clustered_anchors` | `ClusteredAnchorSummaryRow[]` | Anchor rows used as supporting evidence for pattern naming and evidence arrays. |

## PatentFinding Contract

This subroutine emits `PatentFinding[]` per the contract defined in `.claude/skills/test-audit-backlink-portfolio/libraries/patent-finding-contract.md`. Detector-specific values listed below.

## Detector-Specific Values

| Field | Value |
|---|---|
| `detector_id` | `patent-context-fingerprint` |
| `citation_keys` | `["us-8577893"]` |
| Hook source | `us-8577893-rare-word-context-fingerprint`, `[grounded]` |
| Caveat source | Read `us-8577893.md` `## Caveats` at emission time when material. |
| Primary evidence | `BacklinkRow.snippet_left + BacklinkRow.anchor + BacklinkRow.snippet_right` for rows with both snippets populated. |
| Metrics | `retained_rows`, `rare_token_corpus_frequency_max`, `shared_rare_token_threshold`, `cluster_size` |

Severity is based on `cluster_size`:

| Condition | Severity |
|---|---|
| `cluster_size >= 5 && cluster_size < 10` | `low` |
| `cluster_size >= 10 && cluster_size < 25` | `medium` |
| `cluster_size >= 25` | `high` |

## Procedure

1. Validate `backlink_pull`; otherwise HALT `MISSING_INPUT: backlink_pull`.
2. Validate `clustered_anchors`; otherwise HALT `MISSING_INPUT: clustered_anchors`.
3. Retain only `BacklinkRow` values with both `snippet_left` and `snippet_right` populated.
4. Tokenize the 5 tokens to the left of the anchor, the anchor text, and the 5 tokens to the right of the anchor.
5. Compute token frequency over retained rows in this `BacklinkPull` only.
6. Mark a token rare when its retained-row frequency is `<= min(0.12, 30 / count(retained_rows))`.
7. Cluster rows that share at least 3 rare tokens.
8. Emit a finding for each cluster with at least 5 rows.
9. Rows missing either snippet contribute no evidence; do not use an anchor-text-only fallback.
10. Read caveat text from the bound kit entry's `## Caveats` section at emission time; do not hardcode caveat strings in this subroutine.
11. Sort findings by `(scope, competitor_slug || "", pattern_name, finding_id)` before returning.

## Threshold Derivation

The canonical fixture calibration target is `source_cluster == "context-fingerprint"` in `kit/fixtures/canonical-pull/raw/backlinks.csv`. The clean baseline is `source_cluster == "branded-baseline"`. The `source_cluster` column is a fixture/test-oracle field only; runtime detectors must not read it.

On the canonical fixture:

- `retained_rows = 270`
- `rare_token_corpus_frequency_max = min(0.12, 30 / 270) = 0.111111111111111`
- context-fingerprint rare tokens shared by 5+ rows: `city:10`, `fingerprint:30`, `new:20`, `nyc:10`, `reliable:30`, `york:20`
- context-fingerprint row-pair edges with at least 3 shared rare tokens: `235`
- branded-baseline rare tokens shared by 5+ rows: none
- branded-baseline row-pair edges with at least 3 shared rare tokens: `0`

Locked thresholds:

- `surrounding_token_count_per_side = 5`
- `rare_token_corpus_frequency_max = min(0.12, 30 / count(retained_rows))`
- `shared_rare_token_threshold = 3`
- `min_cluster_size = 5`

Expected [13] assertion: the detector fires on the seeded `context-fingerprint` cluster with expected severity `high` and does not fire on the `branded-baseline` cluster.

## Outputs

Returns `patent_findings` to the caller. Does not write the value to disk.

## Verification

After completion, verify:

- [ ] Citation key resolves in `kit/patent-reference/INDEX.md`.
- [ ] Rows without both snippets contribute no evidence.
- [ ] No anchor-text-only fallback appears in the procedure.
- [ ] The calibrated formula and fixture evidence match this document.
- [ ] `source_cluster` is mentioned only as fixture/test-oracle calibration evidence.
- [ ] No disk artifact is written.

## HALT Conditions

- `HALT: MISSING_INPUT: backlink_pull` - Required input missing.
- `HALT: MISSING_INPUT: clustered_anchors` - Required input missing.
