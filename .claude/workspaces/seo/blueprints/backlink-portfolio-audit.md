---
name: backlink-portfolio-audit
version: "1.0.0"
type: blueprint
workspace_package: seo
workspace_scope: named
artifact_root: seo/
planning_root: .spec/workspaces/seo/
phases:
  - name: backlink-preflight
    skill: test-audit-backlink-portfolio
    checkpoint: true
    scope: setup
    route: setup
  - name: backlink-pull
    skill: test-audit-backlink-portfolio
    checkpoint: false
    scope: pull
    route: pull
  - name: backlink-analysis
    skill: test-audit-backlink-portfolio
    checkpoint: false
    scope: analysis
    route: analysis
  - name: backlink-review
    skill: manual
    checkpoint: true
    approval_required: true
    actor: user
    scope: review
  - name: backlink-promote
    skill: test-audit-backlink-portfolio
    checkpoint: false
    scope: review
    route: review
---

# Backlink Portfolio Audit

Four audit phases plus a post-approval promotion dispatch for auditing a site's backlink portfolio, producing reviewer-facing disavow artifacts at the raw run path, and promoting only the curated analytical pack that future runs use as prior state.

## Workflow

```text
USER TARGET
  |
  v
PREFLIGHT checkpoint
  |
  v
PULL target + competitors
  |
  v
ANALYSIS reports + validators
  |
  v
REVIEW checkpoint
  |
  v
PROMOTION dispatch
  |
  v
PROMOTE nine analytical artifacts
```

## Phase Intent

### backlink-preflight
- Runs `test-audit-backlink-portfolio` with `scope: setup`.
- Dispatches `phases/whole-skill-setup`.
- Creates the run workspace and manifest.
- Records input source, canonical target identity, source doctor status, target vocabulary, toxicity window, and disavow justification.
- Stops at the preflight checkpoint for user approval.

Canonical preflight order:

1. `prep/input-source-select`
2. `prep/target-resolution`
3. Source doctor:
   - API mode: `prep/ahrefs-credentials-doctor`
   - CSV mode: `prep/csv-ingest-doctor`
4. `prep/justification-gate`

### backlink-pull
- Runs `test-audit-backlink-portfolio` with `scope: pull`.
- Dispatches `phases/whole-skill-pull`.
- Returns the normalized rebuild result for target and optional competitors; no persisted pull handoff object is produced.
- When optional discovery segmentation inputs are present, preserves the flat competitor pull list while carrying `manifest.discovery.cohorts` as the benchmark authority.

API-mode pull order:

1. `data/ahrefs-anchors-pull`
2. `data/ahrefs-referring-domains-pull`
3. `data/ahrefs-backlinks-pull`
4. `data/csv-normalise` (rebuilds, writes target artifacts)
5. `analysis/anchor-classification`
6. `analysis/anchor-cluster-keywords`
7. `analysis/competitor-discovery` (reads `analysis/clustered-anchors.json`)
8. `data/ahrefs-competitor-pull`
9. `data/csv-normalise` with `--record-pulled-at` (returns target + competitors, stamps `manifest.pulled_at`)

CSV-mode pull order:

1. `data/csv-normalise` with `--record-pulled-at`

### backlink-analysis
- Runs `test-audit-backlink-portfolio` with `scope: analysis`.
- Dispatches `phases/whole-skill-analysis`.
- Produces detector outputs, disavow files at the raw run path, `findings.json`, two reports, and validator-cleared promotion readiness.
- Segmented competitive runs produce per-`cluster_id` competitor benchmarks while preserving the blended benchmark shape for runs without segmentation inputs.

Canonical analysis order:

1. `analysis/anchor-classification` for target and competitors
2. `analysis/anchor-cluster-keywords` for target and competitors
3. `analysis/toxicity-tiering` for target only
4. `analysis/competitor-benchmark`
5. `analysis/patent-surge-detection` for target and competitors
6. `analysis/patent-context-fingerprint` for target and competitors
7. `analysis/patent-source-topicality` for target and competitors
8. `analysis/patent-branded-share` for target and competitors
9. `analysis/ahrefs-spam-signals` for target and competitors
10. `analysis/service-page-coverage`
11. `validation/temporal-distribution-sanity`
12. `analysis/diff-vs-prior-run`
13. `analysis/findings-consolidate`
14. `analysis/disavow-tail-build` for target only
15. `report/render-team-report`
16. `report/render-client-report`
17. `validation/source-citation-check`
18. `validation/anti-ai-smell`

### backlink-review
- Keeps the user checkpoint as the approval boundary.

### backlink-promote
- Runs `test-audit-backlink-portfolio` with `scope: review` only after `backlink-review` approval.
- Dispatches `phases/whole-skill-review`.
- On operator-confirmed upload, the run's cumulative disavow list is recorded at the fixed place `seo/<site_slug>/disavow/` via `record-prior-upload.ts`.
- Promotes exactly the curated nine-artifact analytical pack to `.spec/shared/deliverables/seo/backlink-portfolio-audit/[site_slug]/`.

## Promotion Contract

The promoted pack contains exactly:

1. `report-team.md`
2. `report-client.md`
3. `findings.json`
4. `classification.csv`
5. `cluster.csv`
6. `competitor-benchmark.csv`
7. `diff.json`
8. `link-grades.json`
9. `toxic-links-summary.json`

The promoted pack never contains:

- `disavow.txt`
- `disavow-tld-aggressive.txt`
- `disavow-cumulative.txt`
- `raw/toxic-links.csv`
- `pass-2-note-team.md`
- `pass-2-note-client.md`
- `manifest.json`
- `raw/**/*`
- `analysis/**/*`

`finalize/promote-deliverable` owns staging, snapshot, flip, exclusion verification, unknown top-level artifact detection, and rollback.

## Handoffs

The orchestrator binds run identity before every dispatch through `bun .claude/skills/test-audit-backlink-portfolio/scripts/resolve-run-identity.ts`. Before a new setup dispatch it runs `--root <workspace root> --target-url <url>` and writes the returned `site_slug` and `run_id` into `handoff.inputs`. For an explicit setup resume it instead runs `--manifest <manifest_path>` against the existing run manifest, writes the returned identity into `handoff.inputs`, keeps setup's required `target_url`, and sets `resume: true`. Before the pull, analysis, and review dispatches it runs `--manifest <manifest_path>` so each handoff carries the manifest-recorded `site_slug` and `run_id` plus `manifest_path`.

### Preflight -> Pull
- `resolve-run-identity.ts --manifest <manifest_path>` binds `site_slug`, `run_id`, and `manifest_path` into the pull dispatch handoff.
- `manifest.json` exists.
- `input_source` is `ahrefs-api` or `user-csv`.
- `site_slug`, `target_url`, `target_site_tokens`, `toxicity_window_days`, and `disavow_justification` are recorded.
- Source doctor status is recorded for the selected input mode.

### Pull -> Analysis
- `resolve-run-identity.ts --manifest <manifest_path>` binds `site_slug`, `run_id`, and `manifest_path` into the analysis dispatch handoff.
- `manifest_path` is passed explicitly.
- Analysis rebuilds pull inputs in memory by invoking `bun .claude/skills/test-audit-backlink-portfolio/scripts/rebuild-analysis-inputs.ts --manifest <manifest_path>` (no flag) on the run's raw CSVs plus manifest; classified and clustered anchor rows come back attached to each pull, so no pull result object crosses the handoff.
- The manifest records `pulled_at` (pull-completion time stamped by the pull phase's `--record-pulled-at` invocation) and each competitor's discovery `host`.
- API mode has written target raw CSVs and competitor raw CSVs under the run root.
- CSV mode has normalized the analyst-supplied CSV bundle.

### Analysis -> Review
- `resolve-run-identity.ts --manifest <manifest_path>` binds `site_slug`, `run_id`, and `manifest_path` for the review-scope dispatch that follows approval.
- The nine promotion sources exist: `report-team.md`, `report-client.md`, `findings.json`, `classification.csv`, `cluster.csv`, and `competitor-benchmark.csv` at the run path; `analysis/diff.json`, `analysis/link-grades.json`, and `raw/toxic-links-summary.json` at their writer-declared paths.
- `disavow.txt`, `disavow-tld-aggressive.txt`, and `disavow-cumulative.txt` exist at the raw run path when disavow candidates exist.
- `validation/source-citation-check` and `validation/anti-ai-smell` have cleared, and `check-analysis-completion.ts` exits 0 for the run root.
- `pass-2-note-team.md` and `pass-2-note-client.md` exist at the run path, sha256-bound to their reports; the operator reads both notes with the reports before approving.
- Promotion has not run before user approval.

### Review -> Promotion
- User approval is recorded.
- `resolve-run-identity.ts --manifest <manifest_path>` binds `site_slug`, `run_id`, and `manifest_path` into the promote dispatch handoff.
- `manifest_path` is passed explicitly.
- `finalize/promote-deliverable` promotes the curated pack transactionally through `scripts/promote-deliverable.ts --manifest <manifest_path>`.

## Constraints

1. No phase declares a flat YAML `subroutines:` list for backlink analysis order. Enforced by this blueprint frontmatter plus `SKILL.md` dispatch.
2. Setup dispatch order is `prep/input-source-select`, `prep/target-resolution`, source doctor, `prep/justification-gate`. Enforced by `phases/whole-skill-setup`.
3. `target_site_tokens.brand_tokens`, `service_tokens`, and `body_scrape_sentinels` are mandatory. Enforced by `prep/target-resolution`.
4. `toxicity_window_days` defaults to `90` and may be overridden only through manifest-owned setup state. Enforced by `prep/target-resolution`.
5. `analysis/toxicity-tiering` runs target-only. Enforced by `analysis/toxicity-tiering` plus `phases/whole-skill-analysis`.
6. `analysis/ahrefs-spam-signals` may run on competitors, but disavow consumes only target-scope high and critical findings. Enforced by `analysis/disavow-tail-build`.
7. `analysis/disavow-tail-build` writes all three disavow files at the raw run path and never promotes them. Enforced by `analysis/disavow-tail-build` plus `finalize/promote-deliverable`.
8. Disavow lines require corroboration from at least two detector families. Enforced by `analysis/disavow-tail-build`.
9. When `disavow_justification.status != "justified"`, all three disavow files and both reports carry the caveat banner. Enforced by `analysis/disavow-tail-build`, `report/render-team-report`, and `report/render-client-report`.
10. `disavow-cumulative.txt` reads prior entries only from the fixed per-site place `seo/[site_slug]/disavow/`, carrying the recorded `uploaded` or `draft-not-submitted` status; recorded `none` gives an explicit baseline. Enforced by `analysis/disavow-tail-build`.
11. Reports keep [15] grade vocabulary separate from [16] tier vocabulary. Enforced by `report/render-team-report` and `report/render-client-report`.
12. `validation/source-citation-check` blocks folklore percentage ranges, unsupported claims, citation placeholder leakage, invented vendor-signal values, and missing caveat fields. Enforced by `validation/source-citation-check`.
13. `finalize/promote-deliverable` promotes all nine mapped artifacts or restores the prior canonical target. Enforced by `finalize/promote-deliverable`, `scripts/promote-deliverable.ts`, and `scripts/verify-promotion-map.ts`.

## Phase Contracts

### Blocking

| id | produced_by | consumed_by | source_artifact | consumer_artifact | enforced_by | blocks_at_kind | blocks_at_target | failure_code | evidence |
|---|---|---|---|---|---|---|---|---|---|
| `backlink-audit-preflight-pull-handoff` | backlink-preflight | backlink-pull | - | - | handoff-schema | hook | validate-handoff-schema | PCC-BPA-001 | .claude/hooks/validation/validate-handoff-schema.ts |
| `backlink-audit-pull-analysis-handoff` | backlink-pull | backlink-analysis | - | - | handoff-schema | hook | validate-handoff-schema | PCC-BPA-002 | .claude/hooks/validation/validate-handoff-schema.ts |
| `backlink-audit-analysis-review-handoff` | backlink-analysis | backlink-review | - | - | handoff-schema | hook | validate-handoff-schema | PCC-BPA-003 | .claude/hooks/validation/validate-handoff-schema.ts |
| `backlink-audit-review-promote-handoff` | backlink-review | backlink-promote | - | - | handoff-schema | hook | validate-handoff-schema | PCC-BPA-004 | .claude/hooks/validation/validate-handoff-schema.ts |

### Advisory

| id | produced_by | consumed_by | reason_blocking_not_owned |
|---|---|---|---|

### No Blocking Cross-Phase Contract

| phase | reason_no_blocking_contract |
|---|---|

## User Checkpoints

1. After `backlink-preflight`: user approves proceeding from validated source, target, and justification state.
2. After `backlink-review`: user approves the rendered reports and raw disavow artifacts before curated promotion.

## Skill Gap Analysis

### Sufficiency Assessment Table

| Phase | Referenced Skill | Status | Confidence | Required Inputs | Gap Type |
|---|---|---|---|---|---|
| backlink-preflight | test-audit-backlink-portfolio | Exists | High | scope, target_url | None |
| backlink-pull | test-audit-backlink-portfolio | Exists | High | scope, manifest_path | None |
| backlink-analysis | test-audit-backlink-portfolio | Exists | High | scope, manifest_path | None |
| backlink-review | manual | Exists | High | review approval | None |
| backlink-promote | test-audit-backlink-portfolio | Exists | High | scope, manifest_path | None |

### Registered Leaves Required

Every named subroutine in the phase order resolves through `.claude/skills/test-audit-backlink-portfolio/SKILL.md`, including the late integration leaves:

- `analysis/ahrefs-spam-signals`
- `analysis/toxicity-tiering`
- `analysis/findings-consolidate`
- `finalize/promote-deliverable`
- `phases/whole-skill-analysis`
- `phases/whole-skill-review`

### Gap Analysis Details

The blueprint is procedure-complete for backlink audit integration and now explicitly carries the segmented competitor-benchmark contract: optional discovery segmentation inputs flow through pull as `manifest.discovery.cohorts`, analysis emits either `CompetitorBenchmark` or `SegmentedCompetitorBenchmark`, reports render per-line competitive evidence, and promotion still carries exactly the same nine artifact names. Remaining verification is execution-time: run the promotion smoke harness, verify every registered subroutine id resolves, and complete the smoke passes before moving implementation to review.
