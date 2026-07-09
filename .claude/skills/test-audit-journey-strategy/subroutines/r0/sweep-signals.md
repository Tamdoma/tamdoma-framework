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
  - path: ".spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/sweep.md"
    description: "R0 marketing-health signal sweep for the client audit run."
outputs:
  - key: "sweep_path"
    type: "path"
    description: "Written R0 signal sweep."
---

# Subroutine: r0/sweep-signals

## Method Libraries

- `libraries/run-spine.md`
- `../_shared/libraries/persuasion-doctrine/resonance-model.md`
- `../_shared/libraries/r0-intel-method/intel-sources.md`

## Procedure

1. Validate `client_slug`, `run_path`, and upstream `recon.md`.
2. Read `libraries/run-spine.md`, `resonance-model.md`, and `intel-sources.md`.
3. Read `<run_path>/source-choice.json`; HALT `SOURCE_CHOICE_MISSING` when it is absent — never guess a source.
4. In Ahrefs mode (`selected_source: ahrefs`): run `bun scripts/run-ahrefs-pull.ts authority-snapshot --run-path <run_path> --target <target-url>` (the `r0/pull-ahrefs-data` leaf) before sweep analysis and consume `<run_path>/ahrefs/authority-snapshot.json` as direct authority signal. In web-search mode: follow the intel-sources labelled-estimate doctrine; do not run the pull leaf.
5. Sweep gathered evidence for marketing-health signals, breaker signals, doctrine signals, and WHO-shaped `social brain / Personal Trust / WHO` trust signals; label every estimate with its uncertainty stated (Hubbard, *How to Measure Anything*, 2007), and hold single-surface indirect reads as hypotheses until a second independent surface agrees (Denzin, *The Research Act*, 1978).
6. Write `sweep.md` under `run_path`, opening with the `## Capabilities` line from `capabilities_line` and stamping every indicator row with `kind`, `source`, and `date`.
7. Log signal classes and handoff readiness for `keywords`.

## Verification

- [ ] `sweep.md` exists under the client run path.
- [ ] `source-choice.json` was read and the recorded source governed the sweep mode.
- [ ] The `## Capabilities` line is present and every indicator row carries `kind`, `source`, and `date`.
- [ ] Breaker and doctrine signals are separated.
- [ ] WHO-shaped person/accountability/reputation signals are named for downstream substrate synthesis when present.
- [ ] The output does not fabricate a scope-dedicated sweep method library.
