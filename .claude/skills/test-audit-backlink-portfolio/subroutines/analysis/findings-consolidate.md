---
name: "analysis/findings-consolidate"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "analysis"
description: |
  Consolidate already-produced detector, benchmark, diff, link-grade, and
  toxic-tier outputs into the run's structured findings.json artifact.
inputs:
  required:
    - key: "run_root"
      type: "path"
      description: "Path shaped as seo/[site_slug]/backlink-pulls/[run_id]/."
    - key: "manifest_path"
      type: "path"
      description: "Run manifest containing run_id and site_slug."
    - key: "surge_detection_findings"
      type: "PatentFinding[]"
      description: "Findings from analysis/patent-surge-detection."
    - key: "context_fingerprint_findings"
      type: "PatentFinding[]"
      description: "Findings from analysis/patent-context-fingerprint."
    - key: "source_topicality_findings"
      type: "PatentFinding[]"
      description: "Findings from analysis/patent-source-topicality."
    - key: "branded_share_findings"
      type: "PatentFinding[]"
      description: "Findings from analysis/patent-branded-share."
    - key: "classified_anchor_rows"
      type: "ClassifiedAnchorSummaryRow[]"
      description: "Target classified anchor rows from analysis/anchor-classification."
    - key: "clustered_anchor_rows"
      type: "ClusteredAnchorSummaryRow[]"
      description: "Target clustered anchor rows from analysis/anchor-cluster-keywords."
    - key: "run_diff"
      type: "RunDiff"
      description: "RunDiff value read verbatim from analysis/diff.json (written by scripts/diff-vs-prior-run.ts)."
  optional:
    - key: "coverage_findings"
      type: "CoverageFinding[]"
      description: "Service-page coverage observations."
    - key: "link_grade_findings"
      type: "LinkGradeFinding[]"
      description: "Ahrefs spam-signal findings from analysis/ahrefs-spam-signals."
    - key: "toxicity_summary"
      type: "ToxicLinkSummary"
      description: "Target-scope toxicity summary from analysis/toxicity-tiering."
    - key: "competitor_benchmark"
      type: "CompetitorBenchmark"
      description: "Competitor benchmark object."
outputs_written:
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/findings.json"
    type: "BacklinkAuditFindings"
outputs:
  - key: "findings"
    type: "BacklinkAuditFindings"
    description: "Same object written to findings.json."
---

# Subroutine: analysis/findings-consolidate

## Purpose

Write the single structured `findings.json` artifact that promotion and next-run diff consume. This subroutine does not reinterpret detector results. It packages already-produced values with `schema_version`, `run_id`, and `site_slug`.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `run_root` | path | Existing run folder shaped as `seo/[site_slug]/backlink-pulls/[run_id]/`. |
| `manifest_path` | path | Manifest containing `run_id` and `site_slug`. |
| `surge_detection_findings` | `PatentFinding[]` | Findings from `analysis/patent-surge-detection`. |
| `context_fingerprint_findings` | `PatentFinding[]` | Findings from `analysis/patent-context-fingerprint`. |
| `source_topicality_findings` | `PatentFinding[]` | Findings from `analysis/patent-source-topicality`. |
| `branded_share_findings` | `PatentFinding[]` | Findings from `analysis/patent-branded-share`. |
| `classified_anchor_rows` | `ClassifiedAnchorSummaryRow[]` | Target classified anchors. |
| `clustered_anchor_rows` | `ClusteredAnchorSummaryRow[]` | Target clustered anchors. |
| `run_diff` | `RunDiff` | RunDiff read verbatim from `analysis/diff.json`, written by the diff script. |

## Output Shape

```typescript
interface BacklinkAuditFindings {
  schema_version: 2;
  run_id: string;
  site_slug: string;
  anchor_classification: ClassifiedAnchorSummaryRow[];
  anchor_clusters: ClusteredAnchorSummaryRow[];
  patent_findings: PatentFinding[];
  coverage_findings: CoverageFinding[];
  link_grade_findings: LinkGradeFinding[];
  toxicity_summary: ToxicLinkSummary | null;  // includes flagged_hosts
  competitor_benchmark: CompetitorBenchmark | null;
  run_diff: RunDiff;
}
```

## Procedure

1. Validate `run_root`, `manifest_path`, all four `PatentFinding[]` inputs, `classified_anchor_rows`, `clustered_anchor_rows`, and `run_diff`; otherwise HALT `MISSING_INPUT`. Consolidation runs after the diff script: read `run_diff` verbatim from `[run_root]/analysis/diff.json`.
2. Read `manifest_path` and consume `run_id` and `site_slug` verbatim. Do not derive or normalize either value locally.
3. Build `BacklinkAuditFindings` with `schema_version: 2` and `patent_findings` formed by concatenating the four detector arrays in canonical detector order: surge detection, context fingerprint, source topicality, branded share.
4. Preserve each input collection's existing order. Do not sort, filter, dedupe, grade, or rewrite detector output.
5. Use empty arrays for omitted optional collection inputs and `null` for omitted optional object inputs.
6. Write `[run_root]/findings.json` from the same object returned as `findings`.

## HALT Conditions

- `HALT: MISSING_INPUT: [input]`
- `HALT: MANIFEST_MISSING_FIELD: [run_id|site_slug]`
- `HALT: FINDINGS_WRITE_FAILED: [path]`

## Verification

After completion, verify:

- [ ] `findings.json` exists at the run root.
- [ ] Top-level `schema_version: 2`, `run_id`, and `site_slug` are present.
- [ ] Anchor classification rows, anchor cluster rows, patent findings, coverage findings, link-grade findings, toxicity summary, competitor benchmark, and run diff are represented without transformation.
- [ ] `toxicity_summary.flagged_hosts` passes through to `findings.json` unchanged; the prior-pack diff reads it from there.
- [ ] `coverage_findings` pass through verbatim including `crawl_date`, `not_live_pages`, `unresolved_pages`, and `unclear_pages`.
- [ ] No report renderer writes `findings.json` as a side artifact.
