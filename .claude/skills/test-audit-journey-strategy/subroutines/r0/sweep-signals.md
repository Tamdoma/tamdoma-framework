---
name: "r0/sweep-signals"
parent_skill: test-audit-journey-strategy
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Sweep gathered sources for marketing-health and breaker-versus-doctrine signals.
inputs:
  required:
    - key: "client_slug"
      type: "string"
      description: "Client slug for the audit run."
    - key: "run_path"
      type: "path"
      description: "Journey Strategy audit run directory containing recon.md."
outputs_written:
  - path: ".spec/workspaces/strategy/deliverables/audit/journey-strategy/<client-slug>/sweep.md"
    description: "R0 marketing-health signal sweep for the client audit run."
outputs:
  - key: "sweep_path"
    type: "path"
    description: "Written R0 signal sweep."
---

# Subroutine: r0/sweep-signals

## Method Libraries

- `libraries/run-spine.md`
- `../_shared/libraries/r0-intel-method/intel-sources.md`

## Procedure

1. Validate `client_slug`, `run_path`, and upstream `recon.md`.
2. Read `libraries/run-spine.md` and `intel-sources.md`.
3. Sweep gathered evidence for marketing-health signals, breaker signals, and doctrine signals; label every estimate with its uncertainty stated (Hubbard, *How to Measure Anything*, 2007), and hold single-surface indirect reads as hypotheses until a second independent surface agrees (Denzin, *The Research Act*, 1978).
4. Write `sweep.md` under `run_path`.
5. Log signal classes and handoff readiness for `keywords`.

## Verification

- [ ] `sweep.md` exists under the client run path.
- [ ] Breaker and doctrine signals are separated.
- [ ] The output does not fabricate a scope-dedicated sweep method library.
