---
name: "phases/whole-skill-analysis"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Dispatch the backlink audit analysis leaves in canonical order after
  rebuilding normalized pull inputs from the run's raw CSVs and manifest.
inputs:
  required:
    - key: "manifest_path"
      type: "path"
      description: "Path to the per-run backlink audit manifest."
    - key: "site_slug"
      type: "string"
      description: "Bound site slug for the run; consumed verbatim."
    - key: "run_id"
      type: "string"
      description: "Bound run identifier for the run; consumed verbatim."
outputs_written:
  - path: "seo/[site_slug]/target-vocabulary.yaml"
    description: "competitor_brands entries appended by the extraction step."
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

Run the analysis phase in one canonical order so the reports, disavow artifacts, prior-pack diff, and promotion inputs all describe the same run. Pull inputs are rebuilt in memory from the run's raw CSVs and manifest; there is no persisted pull handoff object.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `manifest_path` | path | Path from `handoff.inputs.manifest_path`. |
| `site_slug` | string | Bound site slug for the run; consumed verbatim. |
| `run_id` | string | Bound run identifier for the run; consumed verbatim. |

## Dispatch Order

1. Take `site_slug` and `run_id` from the bound inputs; resolve `run_root` from `manifest_path`.
2. Extract competitor brand names before any rebuild. For each direct child folder of `[run_root]/raw/competitors/` in stable slug order:
   a. Resolve the competitor's apex host the way `scripts/lib/pull-rebuild.ts` `resolveCompetitorHost` does: `manifest.competitors[].host` for the folder's `competitor_slug`, else the folder's `manifest.json` `target_url` host.
   b. Read `seo/[site_slug]/target-vocabulary.yaml`. If `competitor_brands` already has an entry for the apex host, keep it verbatim — operator and previously recorded entries always win.
   c. Otherwise derive the competitor's real brand names from the resolved host and that competitor's `raw/competitors/[slug]/anchors.csv` anchor texts, and append `competitor_brands: { "<apex>": { brands: [...], source: "<short note naming the evidence>" } }` to the vocabulary. Write the file through a temp file plus atomic rename in the same directory.
   Then re-dispatch `prep/target-resolution` with `manifest_path` so the manifest picks up the imported `competitor_brands` map; propagate its HALTs (including `MISSING_COMPETITOR_BRANDS`) unchanged. On re-runs and replays the vocabulary is already populated, so the extraction pass writes nothing and this step only re-imports.
3. Invoke `bun .claude/skills/test-audit-backlink-portfolio/scripts/rebuild-analysis-inputs.ts --manifest <manifest_path>` (no `--record-pulled-at`) and read its stdout `RebuildResult`. Propagate a refusal (`CODE: <path>` on stderr, non-zero exit) unchanged.
4. Consume the rebuilt target and competitor pulls from the `RebuildResult`; classified and clustered anchor rows are already attached to every pull, so no separate `analysis/anchor-classification` or `analysis/anchor-cluster-keywords` dispatch is needed.
5. Execute `analysis/competitor-benchmark` with the target pull, target clustered anchors, competitor pulls, and manifest discovery state; legacy runs emit `CompetitorBenchmark`, segmented runs emit `SegmentedCompetitorBenchmark` plus `competitor-benchmark.csv`.
6. Execute `analysis/patent-surge-detection` for target and competitors; it writes the emitted findings verbatim to `analysis/surge-findings.json`.
7. Execute `analysis/patent-context-fingerprint` for target and competitors.
8. Execute `analysis/patent-source-topicality` for target and competitors; persist the target-scope findings verbatim to `analysis/source-topicality-findings.json`.
9. Execute `analysis/patent-branded-share` for target and competitors.
10. Execute `analysis/ahrefs-spam-signals` with target and competitor pulls; it writes `analysis/link-grades.json`.
11. Execute `analysis/service-page-coverage` with `manifest_path`, passing `shared_pack_root` = `manifest.technical_pack.root` (resolved against the workspace root that contains `run_root`) when the manifest records `technical_pack`, and omitting `shared_pack_root` when absent. Coverage is a two-pass procedure: run the coverage entry, inspect the emitted `service_page_urls`, `not_live_pages`, and `unresolved_pages`, write `analysis/coverage-unclear-marks.json` (a bare `[{page, cluster_id}]` array, `[]` when nothing is genuinely ambiguous) between runs, rerun the entry once, then consume the rerun `analysis/coverage-findings.json`.
12. Execute `validation/temporal-distribution-sanity` against `analysis/patent-surge-detection` output.
13. Execute `analysis/disavow-tail-build` on target-scope inputs only: per that subroutine, the agent may write `analysis/disavow-legit-marks.json` for qualifying hosts judged legitimate and resolves the fixed prior place `seo/[site_slug]/disavow/` via `scripts/resolve-prior-disavow.ts` before the builder invocation, then invokes `bun .claude/skills/test-audit-backlink-portfolio/scripts/build-disavow.ts --manifest <manifest_path>` (the single builder that produces `raw/toxic-links.csv`, `raw/toxic-links-summary.json`, the three disavow files and both manifest summaries). Propagate a non-zero exit unchanged, except a refusal caused by an artifact an earlier step of this route wrote (a malformed `analysis/disavow-legit-marks.json` written at step 13 or `analysis/coverage-unclear-marks.json` written at step 11): that step and this one rerun under the repair rule (`_shared/common-boilerplate.md#halt-protocol`) before the HALT propagates.
14. Invoke `bun .claude/skills/test-audit-backlink-portfolio/scripts/diff-vs-prior-run.ts --manifest <manifest_path>`. It writes `analysis/diff.json` under the run root and prints the RunDiff on stdout. A non-zero exit propagates the script's refusal (`CODE: <detail>` on stderr) unchanged, except a refusal caused by an artifact an earlier step of this route wrote: that step and this one rerun under the repair rule (`_shared/common-boilerplate.md#halt-protocol`) before the refusal propagates.
15. Execute `analysis/findings-consolidate`, which reads `run_diff` verbatim from `analysis/diff.json`, and write `[run_root]/findings.json` (the embedded `toxicity_summary` carries `flagged_hosts`).
16. Execute `report/render-team-report`.
17. Execute `report/render-client-report`.
18. Execute `validation/source-citation-check` against both reports; it writes `analysis/source-citation-team.json` and `analysis/source-citation-client.json` under the run root.
19. Execute `validation/anti-ai-smell` against both reports; it writes `analysis/validation-pass-1-team.json`, `analysis/validation-pass-1-client.json`, and the advisory `pass-2-note-team.md` / `pass-2-note-client.md`.
20. Invoke `bun .claude/skills/test-audit-backlink-portfolio/scripts/check-analysis-completion.ts --run-root <run_root>` as the analysis exit gate. A non-zero exit prints one `FAIL <kind>: <path>` line per failing artifact; propagate those lines and do not proceed to review.
21. Write the analysis log entry to `handoff.outputs.log_path`.

## Scope Rules

- `analysis/toxicity-tiering` is target-only and runs inside `analysis/disavow-tail-build`'s builder invocation; it must never dispatch on competitor pulls.
- `analysis/disavow-tail-build` is target-only. Competitor [15] findings never enter the candidate pool.
- `analysis/ahrefs-spam-signals` runs on target and competitors, but downstream disavow consumes only target-scope high and critical findings.
- Patent detectors and benchmark work may consume competitor pulls.
- The extraction step never invents brands: names come from the competitor's own anchor texts and resolved host, each recorded with a `source` note. When the evidence yields no name, leave the entry absent and let `prep/target-resolution` HALT `MISSING_COMPETITOR_BRANDS`.

## HALT Propagation

Propagate every leaf HALT unchanged. Propagate every rebuild refusal (`CODE: <path>` on stderr, non-zero exit) unchanged. One exception: a refusal caused by an artifact an earlier step of this route wrote reruns that producing step and the refusing step under the repair rule (`_shared/common-boilerplate.md#halt-protocol`) before the HALT propagates. If any validator HALTs, do not proceed to review or promotion.

## Verification

After completion, verify:

- [ ] The analysis order above is preserved.
- [ ] Extraction and the `prep/target-resolution` re-dispatch run before the first rebuild invocation; existing `competitor_brands` entries are never overwritten.
- [ ] `analysis/ahrefs-spam-signals` and `analysis/patent-source-topicality` run before `analysis/disavow-tail-build`, which invokes `scripts/build-disavow.ts`.
- [ ] `analysis/findings-consolidate` writes `findings.json` after the builder so the embedded `toxicity_summary` carries `flagged_hosts`, before report rendering.
- [ ] Segmented competitor benchmarks are passed unchanged to both report renderers; the diff script reads `competitor-benchmark.csv` from the run root.
- [ ] Both validators clear before the phase returns `analysis_summary`.
- [ ] `check-analysis-completion.ts` exits 0: both reports exist, all four `analysis/` result files record `status: "pass"` bound to the reports' sha256, and both pass-2 notes exist non-empty and sha256-bound.
- [ ] No competitor toxic-link CSV or competitor disavow file is produced.
