---
name: "phases/whole-skill-analysis"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Dispatch the backlink audit analysis leaves in canonical order after pull
  has produced a target BacklinkPull and optional competitor pulls.
inputs:
  required:
    - key: "manifest_path"
      type: "path"
      description: "Path to the per-run backlink audit manifest."
    - key: "backlink_pull_result"
      type: "object"
      description: "Canonical target plus optional competitor pulls from phases/whole-skill-pull."
    - key: "site_slug"
      type: "string"
      description: "Bound site slug for the run; consumed verbatim."
    - key: "run_id"
      type: "string"
      description: "Bound run identifier for the run; consumed verbatim."
outputs_written:
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/findings.json"
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/report-team.md"
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/report-client.md"
outputs:
  - key: "analysis_summary"
    type: "object"
    description: "Manifest path, report paths, validator status, and promotion readiness."
---

# Subroutine: phases/whole-skill-analysis

## Purpose

Run the analysis phase in one canonical order so the reports, disavow artifacts, prior-pack diff, and promotion inputs all describe the same run.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `manifest_path` | path | Path from `handoff.inputs.manifest_path`. |
| `backlink_pull_result` | `BacklinkPullResult` | Target and competitor pulls returned by `phases/whole-skill-pull`. |
| `site_slug` | string | Bound site slug for the run; consumed verbatim. |
| `run_id` | string | Bound run identifier for the run; consumed verbatim. |

## Dispatch Order

1. Take `site_slug` and `run_id` from the bound inputs; resolve `run_root` from `manifest_path`.
2. Extract the target `BacklinkPull` and competitor pulls from `backlink_pull_result`.
3. Consume target-side classified and clustered anchor rows from the pull handoff when present. Execute `analysis/anchor-classification` and `analysis/anchor-cluster-keywords` for competitor pulls.
4. When the pull handoff is CSV-mode and has no cached target-side classified or clustered anchor rows, execute `analysis/anchor-classification` and `analysis/anchor-cluster-keywords` once for the target pull before competitor analysis.
5. Execute `analysis/toxicity-tiering` on the target pull only.
6. Execute `analysis/competitor-benchmark` with the target pull, target clustered anchors, competitor pulls, and manifest discovery state; legacy runs emit `CompetitorBenchmark`, segmented runs emit `SegmentedCompetitorBenchmark` plus `competitor-benchmark.csv`.
7. Execute `analysis/patent-surge-detection` for target and competitors.
8. Execute `analysis/patent-context-fingerprint` for target and competitors.
9. Execute `analysis/patent-source-topicality` for target and competitors.
10. Execute `analysis/patent-branded-share` for target and competitors.
11. Execute `analysis/ahrefs-spam-signals` with target and competitor pulls.
12. Execute `analysis/service-page-coverage` for the target pull.
13. Execute `validation/temporal-distribution-sanity` against `analysis/patent-surge-detection` output.
14. Execute `analysis/diff-vs-prior-run` with current run artifacts and `site_slug`.
15. Execute `analysis/findings-consolidate` and write `[run_root]/findings.json`.
16. Execute `analysis/disavow-tail-build` on target-scope inputs only.
17. Execute `report/render-team-report`.
18. Execute `report/render-client-report`.
19. Execute `validation/source-citation-check` against both reports.
20. Execute `validation/anti-ai-smell` against both reports.
21. Write the analysis log entry to `handoff.outputs.log_path`.

## Scope Rules

- `analysis/toxicity-tiering` is target-only. It must never dispatch on competitor pulls.
- `analysis/disavow-tail-build` is target-only. Competitor [15] findings never enter the candidate pool.
- `analysis/ahrefs-spam-signals` runs on target and competitors, but downstream disavow consumes only target-scope high and critical findings.
- Patent detectors and benchmark work may consume competitor pulls.

## HALT Propagation

Propagate every leaf HALT unchanged. If any validator HALTs, do not proceed to review or promotion.

## Verification

After completion, verify:

- [ ] The analysis order above is preserved.
- [ ] `analysis/toxicity-tiering` runs before `analysis/disavow-tail-build`.
- [ ] `analysis/ahrefs-spam-signals` runs before `analysis/disavow-tail-build`.
- [ ] `analysis/findings-consolidate` writes `findings.json` before report rendering.
- [ ] Segmented competitor benchmarks are passed unchanged to both report renderers and `analysis/diff-vs-prior-run`.
- [ ] Both validators clear before the phase returns `analysis_summary`.
- [ ] No competitor toxic-link CSV or competitor disavow file is produced.
