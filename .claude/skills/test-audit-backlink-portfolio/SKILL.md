---
name: test-audit-backlink-portfolio
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Dispatches backlink portfolio audit phases for the seo workspace. Setup validates input source, target resolution, source credentials, and justification; pull ingests target and competitor data; analysis runs detector, reporting, and validation lanes; review promotes approved curated outputs without changing the source-agnostic audit contract.
model: claude-opus-5-5
effort: medium
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: test
inputs:
  required:
    - key: scope
      type: enum
      values: [setup, pull, analysis, review]
      description: "Blueprint phase scope for this scaffold dispatch."
  optional:
    - key: target_url
      type: string
      description: "Website URL or domain for setup preflight."
    - key: min_quota_threshold
      type: number
      description: "API-mode quota threshold passed to prep/ahrefs-credentials-doctor when input_source is ahrefs-api; setup supplies manifest.projected_quota_cost from the project-cost runner operation. Not required for CSV mode."
    - key: manifest_path
      type: path
      description: "Per-run backlink audit manifest produced by setup; required when scope is pull, analysis, or review."
  variants:
    - when:
        scope: setup
      required:
        - key: target_url
          type: string
          description: "Website URL or domain for setup preflight."

# CC2.x Skill Tool Configuration
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff

kit:
  quickref: kit/quickref.md
libraries:
  required:
    - path: libraries/free-text-stripping.md
      purpose: Shared residual-text and strip-evidence rules for anchor classification consumers.
    - path: libraries/patent-finding-contract.md
      purpose: Shared PatentFinding contract for the four analysis/patent-* detectors.
    - path: libraries/run-diff-contract.md
      purpose: Shared RunDiff contract for the diff-vs-prior-run producer and report renderers.
    - path: libraries/url-normalisation.md
      purpose: Shared procedural rules for canonical target_url and site_slug derivation.
    - path: libraries/caveat-banner-contract.md
      purpose: Shared disavow caveat banner contract for report renderers and citation validation.
    - path: libraries/citation-resolver-contract.md
      purpose: Shared render-time citation resolver contract for report renderers and citation validation.
context_loading:
  mode: conditional
  always:
    libraries: []
  targets:
    full:
      libraries:
        - libraries/free-text-stripping.md
        - libraries/patent-finding-contract.md
        - libraries/run-diff-contract.md
        - libraries/url-normalisation.md
        - libraries/caveat-banner-contract.md
        - libraries/citation-resolver-contract.md
    subroutines:
      analysis/ahrefs-spam-signals:
        libraries: []
      analysis/anchor-classification:
        libraries:
          - libraries/free-text-stripping.md
      analysis/anchor-cluster-keywords:
        libraries:
          - libraries/free-text-stripping.md
      analysis/competitor-benchmark:
        libraries: []
      analysis/competitor-discovery:
        libraries:
          - libraries/url-normalisation.md
      analysis/diff-vs-prior-run:
        libraries:
          - libraries/run-diff-contract.md
      analysis/disavow-tail-build:
        libraries:
          - libraries/patent-finding-contract.md
          - libraries/caveat-banner-contract.md
      analysis/findings-consolidate:
        libraries:
          - libraries/patent-finding-contract.md
          - libraries/run-diff-contract.md
      analysis/patent-branded-share:
        libraries:
          - libraries/patent-finding-contract.md
      analysis/patent-context-fingerprint:
        libraries:
          - libraries/patent-finding-contract.md
      analysis/patent-source-topicality:
        libraries:
          - libraries/patent-finding-contract.md
      analysis/patent-surge-detection:
        libraries:
          - libraries/patent-finding-contract.md
      analysis/service-page-coverage:
        libraries: []
      analysis/toxicity-tiering:
        libraries:
          - libraries/free-text-stripping.md
      data/ahrefs-anchors-pull:
        libraries: []
      data/ahrefs-backlinks-pull:
        libraries: []
      data/ahrefs-competitor-pull:
        libraries: []
      data/ahrefs-referring-domains-pull:
        libraries: []
      data/csv-normalise:
        libraries:
          - libraries/url-normalisation.md
      finalize/promote-deliverable:
        libraries: []
      phases/whole-skill-analysis:
        libraries:
          - libraries/free-text-stripping.md
          - libraries/patent-finding-contract.md
          - libraries/run-diff-contract.md
          - libraries/url-normalisation.md
          - libraries/caveat-banner-contract.md
          - libraries/citation-resolver-contract.md
      phases/whole-skill-pull:
        libraries:
          - libraries/free-text-stripping.md
          - libraries/patent-finding-contract.md
          - libraries/run-diff-contract.md
          - libraries/url-normalisation.md
          - libraries/caveat-banner-contract.md
          - libraries/citation-resolver-contract.md
      phases/whole-skill-review:
        libraries:
          - libraries/free-text-stripping.md
          - libraries/patent-finding-contract.md
          - libraries/run-diff-contract.md
          - libraries/url-normalisation.md
          - libraries/caveat-banner-contract.md
          - libraries/citation-resolver-contract.md
      phases/whole-skill-setup:
        libraries:
          - libraries/free-text-stripping.md
          - libraries/patent-finding-contract.md
          - libraries/run-diff-contract.md
          - libraries/url-normalisation.md
          - libraries/caveat-banner-contract.md
          - libraries/citation-resolver-contract.md
      prep/ahrefs-credentials-doctor:
        libraries: []
      prep/csv-ingest-doctor:
        libraries: []
      prep/input-source-select:
        libraries: []
      prep/justification-gate:
        libraries: []
      prep/target-resolution:
        libraries:
          - libraries/url-normalisation.md
      report/render-client-report:
        libraries:
          - libraries/patent-finding-contract.md
          - libraries/run-diff-contract.md
          - libraries/caveat-banner-contract.md
          - libraries/citation-resolver-contract.md
      report/render-team-report:
        libraries:
          - libraries/patent-finding-contract.md
          - libraries/run-diff-contract.md
          - libraries/caveat-banner-contract.md
          - libraries/citation-resolver-contract.md
      validation/anti-ai-smell:
        libraries: []
      validation/source-citation-check:
        libraries:
          - libraries/caveat-banner-contract.md
          - libraries/citation-resolver-contract.md
      validation/temporal-distribution-sanity:
        libraries:
          - libraries/patent-finding-contract.md
routes:
  default:
    - phases/whole-skill-setup
    - phases/whole-skill-pull
    - phases/whole-skill-analysis
    - phases/whole-skill-review
  setup:
    - phases/whole-skill-setup
  pull:
    - phases/whole-skill-pull
  analysis:
    - phases/whole-skill-analysis
  csv-normalise:
    - data/csv-normalise
  anchor-classification:
    - analysis/anchor-classification
  anchor-cluster-keywords:
    - analysis/anchor-cluster-keywords
  competitor-discovery:
    - analysis/competitor-discovery
  diff-vs-prior-run:
    - analysis/diff-vs-prior-run
  render-client-report:
    - report/render-client-report
  render-team-report:
    - report/render-team-report
  service-page-coverage:
    - analysis/service-page-coverage
  target-resolution:
    - prep/target-resolution
  review:
    - phases/whole-skill-review
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-backlink-portfolio "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-backlink-portfolio "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-backlink-portfolio "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-backlink-portfolio "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-backlink-portfolio "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-backlink-portfolio "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-backlink-portfolio "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-backlink-portfolio "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-backlink-portfolio "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-backlink-portfolio "$ARGUMENTS" --page 10`


# Backlink Portfolio Audit

## Purpose
Provide the audit-skill destination for the `backlink-portfolio-audit` blueprint. Setup scope records source choice, canonical target identity, mode-specific doctor status, and disavow justification. Pull scope dispatches source-agnostic target and competitor ingest and returns the normalized rebuild result from the entry's stdout. Analysis scope dispatches canonical detector, diff, disavow, reporting, and validation leaves. Review scope promotes the approved nine-artifact analytical pack.

## When This Skill Is Used
Orchestrator spawns the testing agent with this skill when:
- The `backlink-portfolio-audit` blueprint enters setup, pull, analysis, or review scope.
- The pull phase needs target-only or competitor-aware backlink portfolio data for later analysis and reporting issues.
- Review approval should promote the curated canonical backlink audit pack.

## Dispatch
This skill dispatches setup, pull, analysis, and review through the subroutine table below. Before each dispatch the orchestrator binds `site_slug` and `run_id` into `handoff.inputs` through `scripts/resolve-run-identity.ts` (see the blueprint `## Handoffs` section), so dispatched phases consume them verbatim. A resolved route with entries still executes exactly as supplied. See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `analysis/ahrefs-spam-signals` | Grade target and competitor backlinks against documented Ahrefs link-quality signals. | Downstream reporting and disavow consensus need per-link vendor-signal findings from [15]. | ordered-only | BacklinkPull, Record<string, BacklinkPull> | LinkGradeFinding[], LinkGradeSummary[], analysis/link-grades.json |
| `analysis/anchor-classification` | Classify canonical anchor summaries into the five audit buckets via the rebuild entry. | Downstream analysis needs branded, naked-url, exact-match, generic, and typed other-spam anchor rows. | ordered-only | manifest_path | ClassifiedAnchorSummaryRow[] in RebuildResult, classification.csv, analysis/shares.json |
| `analysis/anchor-cluster-keywords` | Assign service-intent cluster IDs to exact-match anchors via the rebuild entry. | Classified anchors need manifest-first service cluster labels for downstream analysis and reporting. | ordered-only | manifest_path | ClusteredAnchorSummaryRow[] in RebuildResult, cluster.csv, analysis/clustered-anchors.json |
| `analysis/competitor-benchmark` | Compare target and competitor backlink pulls into deterministic benchmark observations. | Downstream analysis needs structured competitor benchmark facts for [10], [12], or [13]. | ordered-only | BacklinkPull, ClusteredAnchorSummaryRow[], Record<string, BacklinkPull> | CompetitorBenchmark \| SegmentedCompetitorBenchmark, analysis/competitor-benchmark.json, competitor-benchmark.csv |
| `analysis/competitor-discovery` | Discover API-mode SERP competitors for top exact-match clusters. | API-mode pull has a normalised target pull and clustered exact-match anchors. | ordered-only | manifest_path, ClusteredAnchorSummaryRow[], AHREFS_API_KEY | DiscoveryArtifact, manifest.competitors[] |
| `analysis/diff-vs-prior-run` | Produce a deterministic RunDiff against the prior canonical pack. | Downstream reports need baseline or run-over-run diff facts for [12]. | ordered-only | manifest_path | RunDiff, analysis/diff.json |
| `analysis/disavow-tail-build` | Invoke the deterministic disavow builder (tiering + disavow files) after optionally writing legit-content marks. | Analysis has [15] normalized link-grade findings, [08] source-topicality findings, and manifest justification/protected state. | ordered-only | run_root, manifest_path, LinkGradeFinding[], PatentFinding[] | analysis/source-topicality-findings.json, analysis/disavow-legit-marks.json?, disavow.txt, disavow-tld-aggressive.txt, disavow-cumulative.txt, toxicity_summary, disavow_summary |
| `analysis/findings-consolidate` | Package already-produced detector, benchmark, diff, anchor, link-grade, and toxic-tier outputs into findings.json. | Promotion and next-run diff need a single structured findings artifact with schema_version and run_id. | ordered-only | run_root, manifest_path, PatentFinding[] x4, ClassifiedAnchorSummaryRow[], ClusteredAnchorSummaryRow[], RunDiff | findings.json, BacklinkAuditFindings |
| `analysis/toxicity-tiering` | Produce deterministic Tier 0/1/2/3 toxic-link rows through the disavow builder (no agent tiering). | Downstream disavow and report stages need [16] toxic-tail rows and a manifest summary. | ordered-only | run_root, manifest_path, BacklinkPull | ToxicLinkRow[], ToxicLinkSummary, raw/toxic-links.csv, raw/toxic-links-summary.json |
| `analysis/patent-branded-share` | Compute branded-share ratio and editorial-citation gap from classified anchors. | Downstream report needs branded-vs-non-branded portfolio distribution metrics. | ordered-only | BacklinkPull, ClassifiedAnchorSummaryRow[] | PatentFinding[] |
| `analysis/patent-context-fingerprint` | Cluster backlinks by repeated rare-token surrounding context per US 8,577,893. | Downstream report needs context-fingerprint findings for [12] and [11]. | ordered-only | BacklinkPull, ClusteredAnchorSummaryRow[] | PatentFinding[] |
| `analysis/patent-source-topicality` | Flag anchor-vs-source topic mismatches per US 7,603,345 + US 10,235,423. | Downstream report needs source-topicality findings; [11] disavow tail consumes as augmenter. | ordered-only | BacklinkPull, ClusteredAnchorSummaryRow[] | PatentFinding[] |
| `analysis/patent-surge-detection` | Detect inbound link surge clusters per US 8,407,231 + US 8,577,893. | Downstream report needs temporal-surge findings for [12] and [10]. | ordered-only | BacklinkPull, ClusteredAnchorSummaryRow[] | PatentFinding[] |
| `analysis/service-page-coverage` | Invoke the coverage entry to emit one CoverageFinding per cluster.csv row, counting live indexable HTML pages whose URL path segments match the cluster taxonomy. | Downstream analysis needs structured coverage observations for [10] and [12]. | ordered-only | manifest_path, shared_pack_root? | CoverageFinding[], analysis/coverage-findings.json |
| `data/ahrefs-anchors-pull` | Pull Ahrefs v3 aggregate anchor rows and write `raw/anchors.csv`. | Pull scope runs in API mode. | ordered-only | manifest_path, AHREFS_API_KEY | raw/anchors.csv, quota metadata |
| `data/ahrefs-backlinks-pull` | Pull Ahrefs v3 per-link backlink rows and write `raw/backlinks.csv`. | Pull scope runs in API mode. | ordered-only | manifest_path, AHREFS_API_KEY | raw/backlinks.csv, quota metadata |
| `data/ahrefs-competitor-pull` | Pull Ahrefs raw CSVs for discovered competitors through the existing endpoint leaves. | API-mode discovery has populated `manifest.competitors[]`. | ordered-only | manifest_path, AHREFS_API_KEY | raw/competitors/<slug>/*.csv, quota metadata |
| `data/ahrefs-referring-domains-pull` | Pull Ahrefs v3 aggregate referring-domain rows and write `raw/referring-domains.csv`. | Pull scope runs in API mode. | ordered-only | manifest_path, AHREFS_API_KEY | raw/referring-domains.csv, quota metadata |
| `data/csv-normalise` | Invoke the rebuild entry to normalise raw Ahrefs CSVs and write the target analysis artifacts. | Pull scope runs in API mode after pulls, or in CSV mode directly with optional competitor folders. | ordered-only | manifest_path | RebuildResult (stdout), classification.csv, cluster.csv, analysis/shares.json, analysis/clustered-anchors.json |
| `finalize/promote-deliverable` | Promote exactly the curated nine-artifact analytical pack to the shared deliverables tree. | Review is approved and the run is ready to become the prior pack for future audits. | ordered-only | manifest_path | promotion_summary |
| `phases/whole-skill-analysis` | Dispatch backlink audit analysis leaves in canonical order. | The handoff requests `scope=analysis` for detector, reporting, validation, and promotion-readiness work. | ordered-only | handoff, manifest_path, site_slug, run_id | analysis_summary |
| `phases/whole-skill-pull` | Dispatch backlink audit pull leaves and return the normalized rebuild result. | The handoff requests `scope=pull` for backlink data ingest. | ordered-only | handoff, manifest_path, site_slug, run_id | rebuild_result |
| `phases/whole-skill-review` | Dispatch approved review promotion through finalize/promote-deliverable. | The handoff requests `scope=review` after user approval. | ordered-only | handoff, manifest_path, site_slug | promotion_summary |
| `phases/whole-skill-setup` | Initialize backlink audit setup state and dispatch the preflight leaves in order. | The handoff requests `scope=setup` for backlink audit preflight. | ordered-only | handoff, target_url, site_slug, run_id, resume (explicit resume), min_quota_threshold (API mode) | manifest.json, setup checkpoint |
| `prep/ahrefs-credentials-doctor` | Validate Ahrefs API credentials and competitor-aware quota readiness without running backlink data pulls. | The setup manifest selected `input_source=ahrefs-api`. | ordered-only | manifest_path, min_quota_threshold | preflight_doctor_status |
| `prep/csv-ingest-doctor` | Verify user-supplied Ahrefs CSV exports are present and have required headers. | The setup manifest selected `input_source=user-csv`. | ordered-only | manifest_path | preflight_doctor_status |
| `prep/input-source-select` | Select and record the backlink audit input source without inferring from filesystem state. | Setup preflight needs the analyst to choose API mode or CSV mode. | ordered-only | manifest_path | input_source |
| `prep/justification-gate` | Record whether disavow work is justified without blocking setup on an override. | Setup preflight needs the analyst's disavow justification status recorded. | ordered-only | manifest_path | disavow_justification |
| `prep/target-resolution` | Canonicalize the backlink audit target and load analyst-authored target vocabulary. | Setup preflight needs canonical target_url, site_slug, and target_site_tokens. | ordered-only | manifest_path | target_url, site_slug, target_site_tokens |
| `report/render-client-report` | Render the client-facing markdown report with qualitative findings, citation-bound sources, and the Diff vs Prior Run section. | Analysis has RunDiff, detector outputs, [15] link-grade outputs, [16] toxic-tier outputs, and a client report is requested. | ordered-only | manifest_path, RunArtifacts, RunDiff, LinkGradeSummary, ToxicLinkSummary | report-client.md |
| `report/render-team-report` | Render the team-facing markdown report with full tables, citation-bound sources, and the Diff vs Prior Run section. | Analysis has RunDiff, detector outputs, [15] link-grade outputs, [16] toxic-tier outputs, and a team report is requested. | ordered-only | manifest_path, RunArtifacts, RunDiff, LinkGradeSummary, ToxicLinkSummary | report-team.md |
| `validation/anti-ai-smell` | Block rendered reports with humanizer pass-1 hard fails and calibrated density violations; write advisory pass-2 review notes. | Analysis phase exit needs both rendered reports to clear the humanizer contract. | ordered-only | report_team_path, report_client_path, run_root | analysis/validation-pass-1-team.json, analysis/validation-pass-1-client.json, pass-2-note-team.md, pass-2-note-client.md |
| `validation/source-citation-check` | Block rendered reports with unsupported claims, folklore benchmark percentages, citation placeholder leakage, or invented vendor-signal values. | Analysis phase exit needs both `report-team.md` and `report-client.md` citation-bound before promotion. | ordered-only | report_team_path, report_client_path, run_root | analysis/source-citation-team.json, analysis/source-citation-client.json |
| `validation/temporal-distribution-sanity` | Prove `patent-surge-detection` ran with required temporal metrics on first_seen input. | Analysis phase exit needs a structural assertion that the surge detector was not skipped or miswired. | ordered-only | PatentFinding[] | none (postcondition; HALT on failure) |

## Input

### Handoff JSON (CC2.x Pattern)
This skill receives all inputs via a handoff JSON file passed as `$ARGUMENTS`.

**BLOCKING: Read Handoff First**
```
1. Read handoff JSON from path: $ARGUMENTS
2. Validate: schema must be "handoff-v1"
3. Extract inputs from handoff.inputs.*
4. Extract output paths from handoff.outputs.*
5. HALT if $ARGUMENTS is empty or handoff is invalid
```

### Required Inputs (from handoff)
- `scope` - one of `setup`, `pull`, `analysis`, or `review`
- `target_url` - required when `scope` is `setup`
- `site_slug` - required for every scope; bound by `scripts/resolve-run-identity.ts`
- `run_id` - required when `scope` is `setup`, `pull`, or `analysis`; bound by `scripts/resolve-run-identity.ts`
- `manifest_path` - per-run backlink audit manifest; required when `scope` is `pull`, `analysis`, or `review`

### Optional Inputs (from handoff)
- `resume` - explicit resume for `scope == setup`; keeps the manifest-recorded run identity
- `min_quota_threshold` - API-mode quota threshold passed only to `prep/ahrefs-credentials-doctor`. Setup supplies `manifest.projected_quota_cost` from the `project-cost` runner operation. CSV mode does not require or use this value.

**Note:** This skill receives resolved inputs. It does not search for missing inputs. If required inputs are missing, it must halt.

## Process

### Step 0: Load Handoff (BLOCKING)
This step runs before any other work.

1. Read handoff JSON from `$ARGUMENTS`
2. If `$ARGUMENTS` is empty: `HALT: MISSING_INPUT: handoff_path`
3. Validate `$schema` is `handoff-v1`
4. Extract `handoff.inputs.*` for all input paths
5. Extract output paths:
   - `handoff.outputs.log_path` (required)
   - `handoff.outputs.deliverable_path` (single-file output) OR
   - `handoff.outputs.deliverable_dir` (batch/multi-file output with `work.items`)
6. If handoff is invalid or missing required fields: `HALT: INVALID_HANDOFF`

### Input Validation (BLOCKING)
See: `/.claude/skills/_shared/common-boilerplate.md#input-validation`

Required inputs for this skill:
- `scope`: one of `setup`, `pull`, `analysis`, or `review`
- `target_url`: required when `scope == setup`
- `site_slug`: required for every scope
- `run_id`: required when `scope == setup`, `scope == pull`, or `scope == analysis`
- `manifest_path`: required when `scope == pull`, `scope == analysis`, or `scope == review`

If any required input is missing:
`HALT: MISSING_INPUT: scope`

### 1. Load Dispatch Context
Load the resolved handoff payload, record the requested scaffold scope, and check whether the resolved route carries entries.

### 2. Resolve Scope
Confirm the requested scope belongs to the parent blueprint's phase set.

### 3. Dispatch Setup, Pull, Analysis, Review, or Explicit Targets
If the resolved route carries entries, read each `subroutines/<partition>/<name>.md` target in the supplied order, execute only those targets inline, write the execution log for the explicit target set, and return `DONE`. Do not continue into the setup, pull, analysis, or review scope dispatch branches. Do not reorder, skip, replace, or infer sibling targets.

If `scope == setup`, read `subroutines/phases/whole-skill-setup.md` and execute it inline with the validated handoff, `target_url`, `site_slug`, `run_id`, optional `resume`, and optional `min_quota_threshold`.

If `scope == pull`, read `subroutines/phases/whole-skill-pull.md` and execute it inline with the validated handoff, `manifest_path`, `site_slug`, and `run_id`.

If `scope == analysis`, read `subroutines/phases/whole-skill-analysis.md` and execute it inline with the validated handoff, `manifest_path`, `site_slug`, and `run_id`.

If `scope == review`, read `subroutines/phases/whole-skill-review.md` and execute it inline with the validated handoff, `manifest_path`, and `site_slug`.

### 4. Write Log Entry
For setup, write the checkpoint generated by `phases/whole-skill-setup` to `handoff.outputs.log_path`.

For pull, write a checkpoint that records the manifest path, input source, raw CSV paths checked or written, and the returned rebuild result target and competitor row counts.

For analysis, write a checkpoint that records the manifest path, target and competitor analysis counts, report paths, validator status, and promotion readiness.

For review, write a checkpoint that records the manifest path, review approval source, promotion target, and promoted artifact count.

### 5. Return
Return `DONE` without inventing procedure outputs.

## Output

### Deliverable Location
Write only to paths provided by `handoff.outputs.log_path` or another explicit orchestrator output path.

### Return Format

```text
DONE
Log: resolved handoff output path
```

## Validation Checklist

Before completing, verify:

- [ ] Step 0 (Load Handoff) executed first
- [ ] Input Validation block verified
- [ ] No invented data used for missing inputs
- [ ] Skill folder layout matches the peer testing audit skill at the top level
- [ ] Parent blueprint references the four scaffold scopes
- [ ] Setup scope dispatches to `phases/whole-skill-setup`
- [ ] Pull scope dispatches to `phases/whole-skill-pull`
- [ ] Analysis scope dispatches to `phases/whole-skill-analysis`
- [ ] Review scope dispatches to `phases/whole-skill-review`
- [ ] `finalize/promote-deliverable` is registered
- [ ] `analysis/findings-consolidate` is registered
- [ ] Execution log path is recorded
- [ ] Handoff Notes section included when a log is written
- [ ] No placeholder text remains

## Quality Criteria

**Good outputs:**
- Scope is validated against the parent blueprint.
- Logs state that no audit data was generated by the scaffold.
- The skill stops cleanly when required handoff inputs are missing.

**Bad outputs:**
- Procedure content appears in the scaffold.
- Audit findings are fabricated from absent inputs.
- The skill searches for missing inputs instead of halting.

## Handoff Requirements

The receiving agent needs the requested blueprint phase scope, the log path, and any explicit blocker from missing handoff inputs.
