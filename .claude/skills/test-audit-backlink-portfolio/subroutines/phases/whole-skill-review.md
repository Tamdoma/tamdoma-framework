---
name: "phases/whole-skill-review"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Finalize a user-approved backlink audit review packet by promoting the
  curated nine-artifact pack to the shared deliverables tree.
inputs:
  required:
    - key: "manifest_path"
      type: "path"
      description: "Path to the per-run backlink audit manifest."
    - key: "site_slug"
      type: "string"
      description: "Bound site slug for the run; consumed verbatim."
outputs_written:
  - path: ".spec/shared/deliverables/seo/backlink-portfolio-audit/[site_slug]/"
# The conditional prior-list record at seo/[site_slug]/disavow/ is deliberately
# not declared here: it lives under a different root than the pack path, and
# output-parity requires one deliverable_dir to cover every declared output.
# The write happens only through scripts/record-prior-upload.ts (see Procedure).
outputs:
  - key: "promotion_summary"
    type: "object"
    description: "Summary returned from finalize/promote-deliverable."
---

# Subroutine: phases/whole-skill-review

## Purpose

Convert an approved review checkpoint into a curated shared deliverable pack. This phase does not analyze data or render reports. It only verifies approval state and dispatches promotion.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `manifest_path` | path | Path from `handoff.inputs.manifest_path`. |
| `site_slug` | string | Bound site slug for the run; consumed verbatim. |

## Procedure

1. Resolve `manifest_path` from the handoff. HALT `MISSING_INPUT: manifest_path` if absent.
2. Confirm the review checkpoint approval is recorded in the handoff or orchestrator checkpoint state. HALT `REVIEW_NOT_APPROVED` if approval is absent.
3. Ask the operator whether they uploaded this run's `disavow-cumulative.txt`. On confirmation run `bun .claude/skills/test-audit-backlink-portfolio/scripts/record-prior-upload.ts --manifest <manifest_path>`, which copies the cumulative list to the fixed place `seo/[site_slug]/disavow/` stamped `status: uploaded`; absent confirmation the place is untouched.
4. Read `subroutines/finalize/promote-deliverable.md` and execute it with `manifest_path`: invoke `bun .claude/skills/test-audit-backlink-portfolio/scripts/promote-deliverable.ts --manifest <manifest_path>`.
5. Propagate every promotion HALT unchanged.
6. Write a review log entry to `handoff.outputs.log_path` with `site_slug`, target path, promoted artifact count, and promotion timestamp.
7. Return the `promotion_summary`.

## HALT Conditions

- `HALT: MISSING_INPUT: manifest_path`
- `HALT: SCOPE_MISMATCH: expected scope=review`
- `HALT: REVIEW_NOT_APPROVED`
- `HALT: LEAF_HALT: [finalize/promote-deliverable, reason]`

## Verification

After completion, verify:

- [ ] Promotion runs only after review approval is recorded.
- [ ] `seo/[site_slug]/disavow/` holds `prior.txt` + `prior.yaml` stamped `status: uploaded` only when the operator confirmed the upload; otherwise the place is untouched.
- [ ] `finalize/promote-deliverable` is the only leaf dispatched by this phase.
- [ ] Promotion HALTs are propagated unchanged.
- [ ] The review log records the canonical promotion target and artifact count.
