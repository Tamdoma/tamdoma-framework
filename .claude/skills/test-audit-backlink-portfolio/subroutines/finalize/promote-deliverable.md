---
name: "finalize/promote-deliverable"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Promote the curated nine-artifact analytical pack from a per-run folder to
  the site-slug-keyed shared deliverables tree. The transaction either leaves
  all nine artifacts at the canonical target or restores the prior target state.
inputs:
  required:
    - key: "manifest_path"
      type: "path"
      description: "Per-run backlink audit manifest. Source of site_slug and run_id."
outputs_written:
  - path: ".spec/shared/deliverables/seo/backlink-portfolio-audit/[site_slug]/report-team.md"
  - path: ".spec/shared/deliverables/seo/backlink-portfolio-audit/[site_slug]/report-client.md"
  - path: ".spec/shared/deliverables/seo/backlink-portfolio-audit/[site_slug]/findings.json"
  - path: ".spec/shared/deliverables/seo/backlink-portfolio-audit/[site_slug]/classification.csv"
  - path: ".spec/shared/deliverables/seo/backlink-portfolio-audit/[site_slug]/cluster.csv"
  - path: ".spec/shared/deliverables/seo/backlink-portfolio-audit/[site_slug]/competitor-benchmark.csv"
  - path: ".spec/shared/deliverables/seo/backlink-portfolio-audit/[site_slug]/diff.json"
  - path: ".spec/shared/deliverables/seo/backlink-portfolio-audit/[site_slug]/link-grades.json"
  - path: ".spec/shared/deliverables/seo/backlink-portfolio-audit/[site_slug]/toxic-links-summary.json"
outputs:
  - key: "promotion_summary"
    type: "object"
    description: "Object recording site_slug, target_path, artifact_count=9, verified_at, and run_id."
---

# Subroutine: finalize/promote-deliverable

## Purpose

Promote exactly the curated analytical pack that later backlink audit runs use as prior state. Disavow files, raw evidence, pass-2 notes, and manifest metadata stay at the per-run path.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `manifest_path` | path | Manifest containing `site_slug` and `run_id`. |

## Procedure

1. Invoke the promotion script:

   ```bash
   bun .claude/skills/test-audit-backlink-portfolio/scripts/promote-deliverable.ts --manifest <manifest_path>
   ```

   The script resolves identity through `resolve-run-identity.ts --manifest`, derives the run folder as the manifest's parent and the workspace root from the manifest path, maps each artifact from its writer-declared path to the flat destination, and stages, snapshots and flips with rollback. No `run_root` key is read or written.

2. Propagate any `HALT:` line and non-zero exit unchanged.

3. On success, capture the script's stdout JSON as `promotion_summary` and return it to the caller.

## Source Map

The destination `.spec/shared/deliverables/seo/backlink-portfolio-audit/[site_slug]/` receives exactly these nine artifacts:

| destination | run-folder source |
|---|---|
| `report-team.md` | `report-team.md` |
| `report-client.md` | `report-client.md` |
| `findings.json` | `findings.json` |
| `classification.csv` | `classification.csv` |
| `cluster.csv` | `cluster.csv` |
| `competitor-benchmark.csv` | `competitor-benchmark.csv` |
| `diff.json` | `analysis/diff.json` |
| `link-grades.json` | `analysis/link-grades.json` |
| `toxic-links-summary.json` | `raw/toxic-links-summary.json` |

`scripts/verify-promotion-map.ts` holds the map and pairs every source with a writer `outputs_written` before merge; every declared run-folder output must be mapped or excluded.

## Explicit Exclusions

These artifacts are never promoted:

- `disavow.txt`
- `disavow-tld-aggressive.txt`
- `disavow-cumulative.txt`
- `raw/toxic-links.csv`
- `pass-2-note-team.md`
- `pass-2-note-client.md`
- `manifest.json`
- other `raw/**/*`
- other `analysis/**/*`

## HALT Conditions

The script emits `HALT: <code>: <detail>` on stderr and exits non-zero:

- `HALT: missing-source-artifact: [artifact...]`
- `HALT: target-locked: [path]`
- `HALT: staging-incomplete: [phase, artifact...]`
- `HALT: flip-failed: [artifact]`
- `HALT: excluded-artifact-leaked: [artifact...]`
- `HALT: unexpected-destination-artifact: [artifact...]` — the destination holds an entry outside the mapped nine; promotion rolls back before reporting success.
- `HALT: MANIFEST_IDENTITY_MISMATCH: ...` (from `resolve-run-identity.ts`)

## Verification

After completion, verify:

- [ ] `target_path` contains all nine mapped artifacts.
- [ ] `target_path` contains no disavow file, `raw/toxic-links.csv`, pass-2 note, `manifest.json`, `raw/` subtree, or `analysis/` subtree.
- [ ] A failure during staging, flip, post-flip verification, or exclusion verification restores the prior canonical target.
- [ ] The promotion summary records `site_slug`, `run_id`, `target_path`, promoted artifact count `9`, and verification timestamp.
