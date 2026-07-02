---
name: "finalize/promote-deliverable"
parent_skill: test-audit-journey-strategy
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Assert the approved Journey Strategy audit run directory and declare shared ownership so the existing shared-promotion infrastructure promotes audit/journey-strategy.
inputs:
  required:
    - key: "client_slug"
      type: "string"
      description: "Client slug for the approved audit run."
    - key: "run_path"
      type: "path"
      description: "Approved Journey Strategy audit run directory."
    - key: "approval_path"
      type: "path"
      description: "Operator approval evidence from report-review."
outputs_written:
  - path: ".spec/workspaces/strategy/deliverables/audit/journey-strategy/<client-slug>/"
    ownership: shared
    description: "Approved Journey Strategy audit deliverable root promoted by shared-promotion infrastructure."
outputs:
  - key: "promotion_declaration"
    type: "object"
    description: "Path assertion and ownership declaration for infrastructure promotion."
---

# Subroutine: finalize/promote-deliverable

## Purpose

Declare the approved `audit/journey-strategy` deliverable root as shared-owned. This leaf does not copy files; `shared-promotion.ts` performs the infrastructure promotion from the handoff output ownership.

## Procedure

1. Validate `client_slug`, `run_path`, and `approval_path`.
2. Confirm `run_path` resolves to `.spec/workspaces/strategy/deliverables/audit/journey-strategy/<client-slug>/`.
3. Confirm `report.md` exists under `run_path`.
4. Confirm `approval_path` records operator approval for the report-review gate.
5. Return a promotion declaration with `ownership: shared`, the approved `run_path`, `client_slug`, and deliverable name `audit/journey-strategy`.
6. Write the execution log to `handoff.outputs.log_path`.

## Verification

- [ ] The approved report exists before promotion is declared.
- [ ] The declared path stays under `.spec/workspaces/strategy/deliverables/audit/journey-strategy/<client-slug>/`.
- [ ] `outputs_written[].ownership` is `shared`.
- [ ] No bespoke copier, staging directory, or transactional promotion pipeline is introduced.

## HALT Conditions

- `HALT: MISSING_INPUT: [client_slug, run_path, approval_path]`
- `HALT: APPROVAL_MISSING: [approval_path]`
- `HALT: REPORT_MISSING: [run_path]/report.md`
- `HALT: OUTPUT_PATH_INVALID: [run_path]`
