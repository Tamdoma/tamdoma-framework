---
name: "r0/record-intake"
parent_skill: test-audit-journey-strategy
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Normalize the client brief into the R0 intake record that seeds every later Journey Strategy audit phase.
inputs:
  required:
    - key: "client_slug"
      type: "string"
      description: "Client slug for the audit run."
    - key: "client_brief_path"
      type: "path"
      description: "Resolved source brief."
    - key: "run_path"
      type: "path"
      description: "Journey Strategy audit run directory."
outputs_written:
  - path: ".spec/workspaces/strategy/deliverables/audit/journey-strategy/<client-slug>/intake.md"
    description: "R0 intake record for the client audit run."
outputs:
  - key: "intake_path"
    type: "path"
    description: "Written R0 intake record."
---

# Subroutine: r0/record-intake

## Method Libraries

- `libraries/run-spine.md`
- `../_shared/libraries/r0-intel-method/brief-intake.md`

## Procedure

1. Validate `client_slug`, `client_brief_path`, and `run_path`; HALT `MISSING_INPUT` on any miss.
2. Resolve the brief source by precedence: a file `client_brief_path` is the standalone client brief; a directory `client_brief_path` (extension context, e.g. `.spec/shared/business/`) means the brief is derived from its populated business folders (business info, USP, competitors, goals, services), with any operator notes treated as additive on top — never as a replacement source.
3. Read the resolved brief source, `libraries/run-spine.md`, and the brief-intake method.
4. Normalize the brief into the seven R0 intake categories — verbatim evidence quotes over paraphrase (Fitzpatrick, *The Mom Test*, 2013), jobs-to-be-done as progress-in-circumstance statements, not demographic labels (Christensen et al., *HBR*, 2016) — and label genuine gaps `unknown - to gather in R0 intel`.
5. Write `intake.md` under `run_path`.
6. Log method sources, the resolved brief source, gap labels, and handoff readiness for `harvest`.

## Verification

- [ ] `intake.md` exists under the client run path.
- [ ] Every stated gap is explicitly labeled.
- [ ] No input is invented from absent brief content.
