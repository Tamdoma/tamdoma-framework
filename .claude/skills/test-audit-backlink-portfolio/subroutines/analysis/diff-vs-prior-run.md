---
name: "analysis/diff-vs-prior-run"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "analysis"
description: |
  Invoke scripts/diff-vs-prior-run.ts to produce a structured RunDiff against
  the most recent prior canonical pack at
  .spec/shared/deliverables/seo/backlink-portfolio-audit/[site_slug]/.
  Emits a baseline sentinel on first run. State store is the deliverables
  tree only; workspace run folders are excluded from prior-state reads.
inputs:
  required:
    - key: "manifest_path"
      type: "path"
      description: "Run manifest carrying run_id and site_slug; both consumed verbatim."
outputs_written:
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/analysis/diff.json"
    type: "object"
outputs:
  - key: "run_diff"
    type: "object"
    description: "In-memory RunDiff value; same content as diff.json."
---

# Subroutine: analysis/diff-vs-prior-run

## Purpose

Produce a deterministic run-over-run diff for bucket distribution, cluster shape, surge clusters, brand share, toxic tail, and service-page coverage. When the prior pack reports `schema_version: 1`, `run_diff.brand_share` carries the `counting_changed` disclosure (see the RunDiff contract). The promoted deliverables tree is the only prior-state store; workspace run folders are excluded.

All comparison logic lives in `scripts/diff-vs-prior-run.ts`; this subroutine invokes the script and propagates its result. The agent performs no comparison of its own.

## RunDiff Contract

This subroutine returns `RunDiff` per `.claude/skills/test-audit-backlink-portfolio/libraries/run-diff-contract.md`. The schema is not duplicated here.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `manifest_path` | path | Run manifest carrying `run_id` and `site_slug`; both consumed verbatim. |

## Procedure

1. Validate `manifest_path`; otherwise HALT `MISSING_INPUT: manifest_path`.
2. Invoke `bun .claude/skills/test-audit-backlink-portfolio/scripts/diff-vs-prior-run.ts --manifest <manifest_path>`.
3. A non-zero exit propagates the script's refusal (`CODE: <detail>` on stderr) unchanged; hand-editing pulled run files or the prior pack stays forbidden.
4. The script writes `analysis/diff.json` under the run root and prints the same `RunDiff` on stdout; return that value as `run_diff`.

## Hard-fail Behavior

See `.claude/skills/test-audit-backlink-portfolio/libraries/run-diff-contract.md` for the canonical hard-fail conditions and exact message strings.

## Operational Note

Prior-pack resolution is documented in `.claude/skills/test-audit-backlink-portfolio/docs/diff-resolution.md`.
