---
name: "report/render-client-report"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "report"
description: |
  Render the client-facing markdown report with the canonical section sequence
  sequence, exactly five qualitative Findings slots, the Diff vs Prior Run
  section, and the conditional disavow-justification caveat banner. All
  inline citations resolve at render time through the six-kit
  citation-resolver contract.
inputs:
  required:
    - key: "manifest_path"
      type: "path"
      description: "Per-run manifest containing site_slug, disavow_summary, disavow_justification."
    - key: "run_artifacts"
      type: "object"
      description: "Current run's findings.json, classification.csv, cluster.csv, etc."
    - key: "run_diff"
      type: "object"
      description: "Diff value from analysis/diff-vs-prior-run."
    - key: "link_grade_summary"
      type: "object"
      description: "[15] vendor-signal grade summary."
    - key: "link_grade_findings"
      type: "array"
      description: "[15] normalized vendor-signal findings."
    - key: "toxic_links_csv"
      type: "path"
      description: "[16] raw/toxic-links.csv."
    - key: "toxic_links_summary"
      type: "object"
      description: "[16] tier summary."
    - key: "patent_findings"
      type: "array"
      description: "[08] patent-source-topicality findings."
    - key: "coverage_findings"
      type: "array"
      description: "[09] service-page-coverage findings."
    - key: "competitor_benchmark"
      type: "object"
      description: "[07] competitor benchmark."
    - key: "disavow_summary"
      type: "object"
      description: "[11] per-run disavow summary."
outputs_written:
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/report-client.md"
    type: "object"
outputs:
  - key: "report_client_path"
    type: "path"
    description: "Resolved path to the written client report."
---

# Subroutine: report/render-client-report

## Purpose

Render the client-facing markdown audit report. This subroutine composes already-produced analysis into a qualitative report with fixed section order, five finding slots, citation-bound evidence, and no unsupported prescription language.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `manifest_path` | path | Per-run manifest containing `site_slug`, `run_id`, `disavow_summary`, and `disavow_justification`. |
| `run_artifacts` | `RunArtifacts` | Current run artifacts including findings, classification, cluster, and benchmark data. |
| `run_diff` | `RunDiff` | Value produced by `analysis/diff-vs-prior-run`. |
| `link_grade_summary` | `LinkGradeSummary` | [15] grade distribution and totals. |
| `link_grade_findings` | `LinkGradeFinding[]` | [15] normalized vendor-signal findings. |
| `toxic_links_csv` | path | [16] `raw/toxic-links.csv`. |
| `toxic_links_summary` | `ToxicLinkSummary` | [16] tier summary. |
| `patent_findings` | `PatentFinding[]` | Patent-bound findings from [08]. |
| `coverage_findings` | `CoverageFinding[]` | Service-page coverage findings from [09]. |
| `competitor_benchmark` | `CompetitorBenchmark` | Competitor benchmark facts from [07]. |
| `disavow_summary` | `DisavowSummary` | Summary produced by [11]. |

## Procedure

1. Validate that all required inputs are present. If any input is missing, HALT with `MISSING_INPUT`.
2. Load `libraries/citation-resolver-contract.md`, `libraries/caveat-banner-contract.md`, and `libraries/run-diff-contract.md`.
3. Resolve every citation key referenced by report sections, findings, action text, and the caveat banner through the shared citation resolver.
4. Render exactly five `### Finding N` headings. If fewer than five substantive findings exist, render the fixed non-finding line under remaining slots: `No additional material finding identified for this slot.`
5. If `manifest.disavow_justification.status != "justified"`, render the caveat banner immediately above `## Recommended Actions`.
6. Render the Diff vs Prior Run section from `run_diff`. When `run_diff.baseline == true`, render the explicit baseline notice instead of per-dimension deltas. When `run_diff` carries the `coverage_baseline` field, render the baseline notice line instead of per-cluster service-page-coverage prior deltas. When `run_diff.brand_share.counting_changed` is present, render the counting-changed notice with both the current and prior brand-share numbers and never describe it as links gained or lost.
7. Render the 16 client sections in this exact order:
   1. Report Header
   2. Executive Summary
   3. What We Reviewed
   4. Diff vs Prior Run
   5. Portfolio Health Snapshot
   6. Finding 1
   7. Finding 2
   8. Finding 3
   9. Finding 4
   10. Finding 5
   11. Link Quality and Toxicity
   12. Pages Needing Support
   13. Disavow Review
   14. Recommended Actions
   15. Limitations
   16. Sources
8. Select findings from upstream `recommendation_seed`, coverage findings, disavow summary, citation-bound rule provenance, and competitor benchmark observations. For `SegmentedCompetitorBenchmark`, choose benchmark observations by cycling across targeted lines in ascending `cluster_id`, then the existing selection order within each line, until the five `### Finding N` slots are filled. Do not invent recommendations or paraphrase finding text beyond the client voice required for readability.
9. A `coverage_status: "unavailable"` coverage finding never occupies a `### Finding N` slot and never produces add-page or expand-page advice. Every unavailable cluster is still shown with its reason: the Limitations section renders one `unavailable` line per unavailable cluster naming `cluster_id` and `unavailable_reason` verbatim — pack-failure reasons and veto reasons (`unclear-mark:<page>`, `unresolved-candidate:<n> page(s) could move the count`, `cluster-not-in-taxonomy:<label>`) alike (a shared sentence may prefix them).
10. Block unsupported prescription language: `should be at`, `industry standard of`, `target range`, `recommended distribution`, `ideal mix`, and unsupported numeric thresholds.
11. In `Link Quality and Toxicity`, render a `Link quality reference frame` paragraph using counts only from `link_grade_summary`: total graded links, clean, low, medium, high, critical, and ungraded. Do not render percentages, Ahrefs spam-score wording, ideal ranges, or target ranges in this paragraph.
12. In section 12, coverage rows show `service_page_count` and `crawl_date` per cluster. A `zero` finding carrying an `add-service-page-*` seed uses the same dated-crawl wording as the team report: `no page found in the <crawl_date> crawl — add one or confirm the service is not offered`. Each `not_live_pages` entry renders a fix-this-page line naming the page. `covered` and `one` findings render counts, never `adequate`.
13. Keep [15] link-quality counts separate from [16] toxic-link 4-tier counts and from [11] disavow upload counts.
14. State upload advice verbatim as `Upload advice: <disavow_summary.upload_advice>` in Disavow Review (`recommended` or `optional`); nothing is ever uploaded automatically.
15. If `disavow_summary.per_domain_count == 0`, render `No disavow candidates identified this run.` in Disavow Review and Recommended Actions.
16. Write only `seo/[site_slug]/backlink-pulls/[run_id]/report-client.md` after all citation checks pass.

## Outputs

| Output | Location | Description |
|---|---|---|
| `report_client_path` | `seo/[site_slug]/backlink-pulls/[run_id]/report-client.md` | Client-facing markdown report. |

## Verification

- [ ] Fixture cases 01-03 render expected client markdown.
- [ ] Fixture cases 04-08 hard-fail before write with the structured `RenderError` shape.
- [ ] Exactly five `### Finding N` headings render in every successful report.
- [ ] `Link quality reference frame` uses counts only and keeps [15] grades separate from [16] tiers and [11] disavow output.
- [ ] Forbidden prescription language scan returns zero hits.
- [ ] Segmented benchmark findings interleave cyclically across ascending `cluster_id` values before falling back to the existing selection order within each line.
- [ ] Empty toxicity renders `No disavow candidates identified this run.`.
- [ ] Disavow Review states `Upload advice:` from `disavow_summary.upload_advice`.
- [ ] The client section sequence matches the canonical sequence in this subroutine.

## HALT Conditions

- `HALT: MISSING_INPUT: [input]`
- `HALT: MISSING_KEY`
- `HALT: DUPLICATE_KEY`
- `HALT: INDEX_ROW_MISSING_FILE`
- `HALT: CITATION_STRING_MISMATCH`
- `HALT: MISSING_CAVEAT_FIELD`
