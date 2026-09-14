---
name: regenerate-layout-only
parent_skill: design-pick-from-pool
description: Rebuilds only layout-plan.json from existing chosen-ds.json when site anatomy changed but the selected design system remains valid.
version: "1.0.0"
_schema_version: "3.0.1"
model: claude-opus-4-8
effort: low
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: seo
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
inputs:
  required:
  - key: output_path
    type: path
    path_class: workspace-artifact-root
    description: Per-site 05-design-system output directory.
  - key: industry
    type: string
    description: Industry slug under .claude/shared/design-systems/.
  - key: persona
    type: object
    description: Persona object with stable id.
  - key: anatomy
    type: object
    description: Leaf 4 anatomy object with site_id and pages[].
  - key: ledger
    type: object
    description: Satellite-network ledger, read-only.
  - key: network_config
    type: object
    description: Network config with picker fields normalized at boundary.
  - key: picked_at
    type: string
    description: Deterministic timestamp for chosen-ds.json.
---

# Regenerate Layout Only

Read the existing `05-design-system/chosen-ds.json`, validate it against the chosen-DS contract, verify the selected DS snapshot has not drifted, then run `scripts/generate-layout-plan.mjs` with the supplied anatomy, ledger, and network config. Halt if `chosen-ds.json` is absent, corrupt, or drifted. Do not change `chosen-ds.json`.

