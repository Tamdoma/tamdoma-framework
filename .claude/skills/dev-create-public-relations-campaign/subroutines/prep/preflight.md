---
name: prep/preflight
parent_skill: dev-create-public-relations-campaign
version: "1.0.0"
description: Establish the campaign runtime state under .spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/, confirm the operator-supplied source prompt reference and output roots, and checkpoint setup.
inputs:
  required:
    - key: source_prompt_path
      type: path
      description: "Operator-supplied source prompt file or directory referenced as source material, never embedded in the manifest."
outputs_written:
  - path: "/.spec/workspaces/[workspace]/data-led-pr-campaign/"
    description: "Campaign runtime pack directory holding source-prompt.md and business-context.md for this run."
outputs:
  - key: business_context_path
    type: path
    description: "Runtime business-context.md written from templates/runtime-pack/business-context.md."
---

# Preflight

## Purpose

Establish campaign runtime state for `pr-campaign-preflight`: runtime roots, client slug, run id, and confirmed input and output roots. This phase makes no browser submission and writes no copy.

## Procedure

1. Resolve the client slug and run id. The runtime root is `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`; hard deliverables go under `seo/deliverables/pr/`.
2. Reference the source prompt at `source_prompt_path` without copying its text into the manifest (blueprint Constraint 5). Copy the contract skeletons `source-prompt.md` and `business-context.md` from `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/` into the runtime root and fill their shared headers (`schemas/runtime-artifact-header.schema.json`): `client_slug`, `run_id`, `produced_by_phase: pr-campaign-preflight`, and `source_inputs` naming `source_prompt_path`.
3. Confirm `business_data_path` resolves and record the output roots in the runtime artifacts.
4. Stop at the phase checkpoint for user approval of setup. Do not start prompt intake on setup alone.

## Output

`source-prompt.md` and `business-context.md` in the runtime root, placeholder-free, ready for `pr-prompt-intake`.
