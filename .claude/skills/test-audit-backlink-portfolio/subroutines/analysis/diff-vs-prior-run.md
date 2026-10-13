---
name: "analysis/diff-vs-prior-run"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "analysis"
description: |
  Produce a structured RunDiff against the most recent prior canonical pack
  at .spec/shared/deliverables/seo/backlink-portfolio-audit/[site_slug]/.
  Emits a baseline sentinel on first run. State store is the deliverables
  tree only; workspace run folders are excluded from prior-state reads.
inputs:
  required:
    - key: "current_run_artifacts"
      type: "RunArtifacts"
      description: |
        Current run's in-memory findings.json, classification.csv, cluster.csv,
        competitor-benchmark.csv, and the active toxic-tail source before
        promotion.
    - key: "site_slug"
      type: "string"
      description: |
        Normalized site slug consumed verbatim from current run state
        (prep/target-resolution's output). Never re-normalized locally.
outputs_written:
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/analysis/diff.json"
    type: "RunDiff"
outputs:
  - key: "run_diff"
    type: "RunDiff"
    description: "In-memory RunDiff value; same content as diff.json."
---

# Subroutine: analysis/diff-vs-prior-run

## Purpose

Produce a deterministic run-over-run diff for bucket distribution, cluster shape, surge clusters, brand share, toxic tail, and service-page coverage. The promoted deliverables tree is the only prior-state store; workspace run folders are excluded.

## RunDiff Contract

This subroutine returns `RunDiff` per `.claude/skills/test-audit-backlink-portfolio/libraries/run-diff-contract.md`. The schema is not duplicated here.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `current_run_artifacts` | `RunArtifacts` | Current run's in-memory findings.json, classification.csv, cluster.csv, competitor-benchmark.csv, and active toxic-tail source before promotion. |
| `site_slug` | string | Normalized site slug from `prep/target-resolution`; consumed verbatim and never re-normalized locally. |

## Procedure

1. Resolve `prior_pack_path := ".spec/shared/deliverables/seo/backlink-portfolio-audit/" + site_slug + "/"`.
2. Verify current `findings.json` carries `run_id`; HALT `current findings.json missing run_id` otherwise.
3. If `prior_pack_path` does not exist, return `BaselineSentinel(current_run_id)`. Stop.
4. Verify each required prior-pack artifact exists; for each missing artifact, HALT `prior pack incomplete; missing [artifact]`.
5. If the current run's `competitor-benchmark.csv` is segmented (leading `cluster_id`) and the prior pack's `competitor-benchmark.csv` is blended, return the segmented migration baseline sentinel from `.claude/skills/test-audit-backlink-portfolio/libraries/run-diff-contract.md`. Stop.
6. For each prior artifact carrying `schema_version`, HALT `prior [artifact] schema_version=[v], expected [expected_v]` on incompatibility.
7. Read toxic-tail evidence from `raw/toxic-links-summary.json`.
8. Compute each of the six dimensions per `.claude/skills/test-audit-backlink-portfolio/libraries/run-diff-contract.md`; segmented-to-segmented competitor-benchmark rows key on `(cluster_id, existing row key)`, and service-page coverage states include `unavailable` per that contract.
9. Return `RunDiff`. Caller writes `diff.json` to `seo/[site_slug]/backlink-pulls/[run_id]/analysis/diff.json`.

## Hard-fail Behavior

See `.claude/skills/test-audit-backlink-portfolio/libraries/run-diff-contract.md` for the canonical hard-fail conditions and exact message strings.

## Blockers for End-to-end Verification

- `cluster.csv` must carry `cluster_signature`. Owner: cluster artifact writer. If no writer exists today, file a sibling issue rather than patching a nearby subroutine.
- `findings.json` must carry top-level `run_id` and `schema_version`. Owner: `findings.json` writer, located during the owning implementation pass.
- `toxic-links-summary.json` and `link-grades.json` must be promoted by [14] once [15] lands.

## Temporary Implementation State

This contract pins toxic-tail evidence to `raw/toxic-links-summary.json`; the source is not selected by file existence at runtime.

## Operational Note

Prior-pack resolution is documented in `.claude/skills/test-audit-backlink-portfolio/docs/diff-resolution.md`.
