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
    - key: "report_path"
      type: "path"
      source: "deliverable"
      description: "Report path declared by the report-build handoff."
outputs_written:
  - path: ".spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/"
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

1. Validate `client_slug`, `run_path`, `approval_path`, and `report_path`.
2. Confirm `run_path` resolves to `.spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/`.
3. Confirm `report_path` resolves to the report path declared by the report-build handoff and that the file exists.
4. Confirm `approval_path` records operator approval for the report-review gate.
5. Return a promotion declaration with `ownership: shared`, the approved `run_path`, `client_slug`, and deliverable name `audit/journey-strategy`.
6. Write the execution log to `handoff.outputs.log_path`.

The promoted tamdoma reference run's existing `report/report.md` layout is the sole promote-side grandfathered exception; dispatch-time output parity is not weakened for new handoffs.

## Verification

- [ ] The approved report exists at the handoff-declared `report_path` before promotion is declared.
- [ ] The declared path stays under `.spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/`.
- [ ] `outputs_written[].ownership` is `shared`.
- [ ] No bespoke copier, staging directory, or transactional promotion pipeline is introduced.

## HALT Conditions

- `HALT: MISSING_INPUT: [client_slug, run_path, approval_path, report_path]`
- `HALT: APPROVAL_MISSING: [approval_path]`
- `HALT: REPORT_MISSING: [report_path]`
- `HALT: OUTPUT_PATH_INVALID: [run_path]`
