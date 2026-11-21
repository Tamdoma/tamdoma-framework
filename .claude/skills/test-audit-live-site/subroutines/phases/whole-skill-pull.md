---
name: "phases/whole-skill-pull"
parent_skill: test-audit-live-site
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Run the approved serp and business-info commands on the run's task files
  with the per-command --max-cost read from plan.json; a resume reuses saved
  answers at $0.
inputs:
  required:
    - key: "run_dir"
      type: "path"
      description: "Run folder bound from the setup log's run folder: line."
outputs_written:
  - path: "[run_dir]/"
    description: "Audit run directory used as the handoff deliverable directory."
  - path: "[run_dir]/answers/"
    description: "Raw answers by fingerprint plus one manifest per invocation."
---

# Subroutine: phases/whole-skill-pull

## Purpose

Dispatch the only paid stage. Two commands, each capped by `plan.json`'s `commands.<name>.cap_usd` (the `data/settings.yaml` values the approval showed).

## Inputs

- `handoff.inputs.run_dir`
- `handoff.outputs.log_path`
- `handoff.outputs.deliverable_dir` (equals `run_dir`)

## Steps

1. Read `<run_dir>/plan.json`; extract `commands.serp.cap_usd` and `commands['business-info'].cap_usd` plus their `source` lines.
2. Before any rerun into a non-empty `answers/`, print the existing manifests' charges with the charges reader (`chargesRows` in `scripts/evidence/answers.ts`): per command spent, skipped tasks, unanswered attempts, cost_state.
3. Run `bun run integration dataforseo serp --input <run_dir>/tasks/serp.json --out <run_dir>/answers --max-cost <commands.serp.cap_usd>`.
4. Run `bun run integration dataforseo business-info --input <run_dir>/tasks/business-info.json --out <run_dir>/answers --max-cost <commands['business-info'].cap_usd>`.
5. A resume reruns the same commands into the same `answers/`; fingerprint reuse returns saved answers at $0. Missing, failed or unanswered manifest rows may need a new paid dispatch; the charges print names the gap first.
6. Write the manifest names and per-command spend lines into `handoff.outputs.log_path`.

## Outputs

- `<run_dir>/answers/<command>-<fingerprint>.json` raw answers
- `<run_dir>/answers/manifest-<stamp>-<nonce>.json` one per invocation
- `handoff.outputs.log_path`

## Halt Conditions

- `plan.json` absent or a command's `cap_usd` missing: halt `MISSING_PLAN` with the file path
- A command exits non-zero: halt with its stderr line
- A manifest row ends `failed` with a cap or credential error: halt naming the task fingerprint; missing or unanswered non-fatal rows are recorded and the pull continues
