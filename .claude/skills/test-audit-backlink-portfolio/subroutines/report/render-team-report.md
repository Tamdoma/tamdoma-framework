---
name: "report/render-team-report"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "report"
description: |
  Render the team-facing markdown report with full tables, both [15] and
  [16] sections, the Diff vs Prior Run section, and the conditional
  disavow-justification caveat banner. All inline citations resolve at
  render time through the six-kit citation-resolver contract.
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
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/report-team.md"
    type: "object"
outputs:
  - key: "report_team_path"
    type: "path"
    description: "Resolved path to the written team report."
---

# Subroutine: report/render-team-report

## Purpose

Render the team-facing markdown audit report. This subroutine is a pure composition layer: it reads completed analysis values, resolves every citation at render time, and writes `report-team.md`. It does not classify, score, cluster, select disavow candidates, discover competitors, or invent recommendations.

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
3. Resolve every citation key referenced by report sections, table rows, findings, and the caveat banner through the shared citation resolver.
4. If `manifest.disavow_justification.status != "justified"`, render the caveat banner from `libraries/caveat-banner-contract.md`.
5. Render the Diff vs Prior Run section from `run_diff`. When `run_diff.baseline == true`, render the explicit baseline notice instead of per-dimension deltas. When `run_diff` carries the `coverage_baseline` field, render the baseline notice line instead of per-cluster service-page-coverage prior deltas. When `run_diff.brand_share.counting_changed` is present, render the counting-changed notice with both the current and prior brand-share numbers and never describe it as links gained or lost.
6. Render the 16 team sections in this exact order:
   1. Audit Header
   2. Executive Summary
   3. Scope and Inputs
   4. Diff vs Prior Run
   5. Anchor Bucket Distribution
   6. Exact-match Cluster Map
   7. Competitor Benchmark
   8. Patent-bound Signals
   9. Service-page Coverage
   10. Context Fingerprint Findings
   11. Link Surge Findings
   12. Link quality audit (Ahrefs vendor signals)
   13. Toxic-link audit (4-tier classification)
   14. Disavow Candidates
   15. Analyst Notes
   16. Sources
7. Render full tables for analyst review. Escape markdown table cells by replacing `|` with `\|`, converting embedded newlines to `<br>`, and wrapping embedded backticks in code-safe text before table insertion.
8. In section 7, legacy `CompetitorBenchmark` renders the existing blended benchmark table. `SegmentedCompetitorBenchmark` renders one cohort table per `cluster_id` in ascending order, including `cohort_source`, `competitor_count`, and the lens fields (`service_tokens`, `cluster_taxonomy`, `location_tokens`, `body_scrape_sentinels`) before the cohort observations.
9. In section 9, every coverage finding renders one row with `cluster_id`, `coverage_status`, `service_page_count`, and `crawl_date`. A `coverage_status: "unavailable"` finding keeps the verbatim reason row rule: the row shows `unavailable_reason` verbatim with no `service_page_urls`, no `recommendation_seed`, no `severity`, and no action or add-page wording beyond the row's own fields. Every unavailable cluster renders its own row even when every coverage finding is `unavailable`. A `zero` finding carrying an `add-service-page-*` seed renders the add-page line worded `no page found in the <crawl_date> crawl — add one or confirm the service is not offered`. Each `not_live_pages` entry renders a fix-this-page line naming the page. `covered` and `one` findings render counts, never `adequate`.
10. Keep [15] vocabulary separate from [16] vocabulary. [15] grades are `clean`, `low`, `medium`, `high`, `critical`, and `ungraded`; [16] tiers are `Tier 0`, `Tier 1`, `Tier 2`, and `Tier 3`.
11. In section 12, render the [15] link quality audit with:
   - one grade-summary table from `link_grade_summary` counts;
   - one per-link table preserving each finding's grade, source URL, target URL, detector ID, rule IDs, citation chain, and full `ahrefs_signals` snapshot;
   - one sponsored/UGC subset table for findings whose `link_summary.link_type` is `sponsored` or `ugc`;
   - one optional table labelled `User-supplied CSV enrichment (not Ahrefs API)` for sourced `spam_score_raw` values only;
   - no rendered Ahrefs spam-score claim outside that explicit CSV-enrichment label.
12. In section 14, render upload-line provenance from `disavow_summary.rendered_candidates`, including entry, detector IDs, rule IDs, source IDs, and each candidate's `reason_label`. Render a separate `Single-detector candidates` sub-table from `disavow_summary.single_detector_candidates`. For [15]-only rows, render the exact withheld note `No corroborating [16] or [08] signal - disavow withheld.`
13. State upload advice verbatim as `Upload advice: <disavow_summary.upload_advice>` in the Disavow Candidates section (`recommended` or `optional`); nothing is ever uploaded automatically.
14. If `disavow_summary.per_domain_count == 0`, render `No disavow candidates identified this run.` in the Disavow Candidates section.
14. Write only `seo/[site_slug]/backlink-pulls/[run_id]/report-team.md` after all citation checks pass.

## Outputs

| Output | Location | Description |
|---|---|---|
| `report_team_path` | `seo/[site_slug]/backlink-pulls/[run_id]/report-team.md` | Team-facing markdown report. |

## Verification

- [ ] Fixture cases 01-03 render expected team markdown.
- [ ] Fixture cases 04-08 hard-fail before write with the structured `RenderError` shape.
- [ ] The Sources section deduplicates citation keys and groups them by kit namespace.
- [ ] [15] grade vocabulary and [16] tier vocabulary both appear and are not merged.
- [ ] The [15] team section renders full `ahrefs_signals` snapshots and labelled CSV-enrichment values only when source-backed.
- [ ] Sponsored/UGC [15] findings render in their own review subset.
- [ ] Rendered disavow candidates use `disavow_summary.rendered_candidates` provenance, while single-detector candidates render with withheld rationale and do not appear as upload lines.
- [ ] Empty toxicity renders `No disavow candidates identified this run.`.
- [ ] Rendered candidates carry their `reason_label` and the section states `Upload advice:` from `disavow_summary.upload_advice`.
- [ ] Markdown table escaping covers pipes, backticks, and embedded newlines.
- [ ] Segmented competitor benchmarks render one table per `cluster_id` in ascending order with cohort source and lens fields.

## HALT Conditions

- `HALT: MISSING_INPUT: [input]`
- `HALT: MISSING_KEY`
- `HALT: DUPLICATE_KEY`
- `HALT: INDEX_ROW_MISSING_FILE`
- `HALT: CITATION_STRING_MISMATCH`
- `HALT: MISSING_CAVEAT_FIELD`
