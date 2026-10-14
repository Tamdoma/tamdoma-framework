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
      description: "Per-run backlink audit manifest. Source of site_slug and run_root."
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
| `manifest_path` | path | Manifest containing `site_slug`, `run_root`, and `run_id`. |

## Allowlist

The canonical target contains exactly these nine top-level artifacts:

1. `report-team.md`
2. `report-client.md`
3. `findings.json`
4. `classification.csv`
5. `cluster.csv`
6. `competitor-benchmark.csv`
7. `diff.json`
8. `link-grades.json`
9. `toxic-links-summary.json`

## Explicit Exclusions

These artifacts are never promoted:

- `disavow.txt`
- `disavow-tld-aggressive.txt`
- `disavow-cumulative.txt`
- `raw/toxic-links.csv`
- `pass-2-note-team.md`
- `pass-2-note-client.md`
- `manifest.json`
- `raw/**/*`
- `analysis/**/*`

## Procedure

1. Read `site_slug`, `run_root`, and `run_id` from `manifest_path`. Derive `target_path := .spec/shared/deliverables/seo/backlink-portfolio-audit/[site_slug]/`. HALT `site-slug-mismatch` if the manifest slug and derived target disagree.
2. Confirm all nine allowlisted artifacts exist at `run_root`. HALT `missing-source-artifact` with the missing artifact names on any miss.
3. Create `target_path` when absent. Create a fresh `target_path/.staging/`. HALT `target-locked` if the staging directory already exists or cannot be created.
4. Copy the nine allowlisted artifacts into `.staging/`. Verify every staged artifact exists. On any miss, remove `.staging/` and HALT `staging-incomplete`.
5. Snapshot the prior canonical pack from `target_path` into `target_path/.staging-prior/`, excluding `.staging/` and `.staging-prior/`.
6. Flip the staged artifacts into `target_path`. Recommended Windows-safe mechanic: same-volume per-artifact rename from `.staging/[artifact]` to `[artifact]`. Any equivalent implementation is acceptable only if it preserves the outcome contract: prior target restored on failure, no mixed final state.
7. Verify `target_path` contains all nine allowlisted artifacts.
8. Verify none of the explicit exclusions landed at `target_path`.
9. Enumerate top-level files at `run_root`. Subtract the nine allowlisted artifacts and the explicit top-level exclusions. Ignore `raw/` and `analysis/` as excluded subtrees. HALT `unknown-top-level-artifact` if any remaining top-level analytical file exists.
10. On success, remove `.staging/` and `.staging-prior/`, write `promotion_summary` with `site_slug`, `target_path`, `artifact_count: 9`, `verified_at`, and `run_id`, then return it to the caller.

## Rollback Contract

If steps 6 through 9 fail after any target artifact changes, restore the pre-promotion canonical pack from `.staging-prior/` before halting. Do not leave partial promoted state behind.

## HALT Conditions

- `HALT: missing-source-artifact: [artifact...]`
- `HALT: target-locked: [path]`
- `HALT: staging-incomplete: [phase, artifact...]`
- `HALT: flip-failed: [artifact]`
- `HALT: excluded-artifact-leaked: [artifact...]`
- `HALT: unknown-top-level-artifact: [artifact...]`
- `HALT: site-slug-mismatch`

## Verification

After completion, verify:

- [ ] `target_path` contains all nine allowlisted artifacts.
- [ ] `target_path` contains no disavow file, `raw/toxic-links.csv`, pass-2 note, `manifest.json`, `raw/` subtree, or `analysis/` subtree.
- [ ] A failure during staging, flip, post-flip verification, exclusion verification, or unknown-file verification restores the prior canonical target.
- [ ] The promotion summary records `site_slug`, `run_id`, `target_path`, promoted artifact count `9`, and verification timestamp.
