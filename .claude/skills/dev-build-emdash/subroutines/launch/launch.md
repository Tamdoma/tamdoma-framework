---
name: launch
parent_skill: dev-build-emdash
version: "1.0.0"
description: Open the gate, deploy, claim setup, import once, and close the gate.
inputs:
  required:
    - key: project_path
      type: path
      description: Converted EmDash project root to launch.
    - key: workspace
      type: string
      description: Active workspace name for evidence paths.
    - key: project
      type: string
      description: Project identifier for evidence paths.
    - key: deploy_config_path
      type: path
      description: Deploy config with account_label for registry lookup.
    - key: registry_path
      type: path
      description: Deploy accounts registry with the emdash block.
    - key: conversion_receipt_path
      type: path
      description: Conversion receipt with written paths for the gated push.
outputs:
  - key: launch_path
    type: path
---

# Launch

Resolve the evidence dir once:

```text
<repo_root>/.spec/workspaces/<workspace>/deliverables/development/emdash-launch/<project>/
```

`<repo_root>` is the repository root from `git rev-parse --show-toplevel` in the checkout holding `.spec`.

Run the gated launch from `scripts/launch-core.ts`:

```bash
bun .claude/skills/dev-build-emdash/scripts/launch-core.ts --launch --project <project_path> --registry <registry_path> --deploy-config <deploy_config_path> --evidence-dir <evidence_dir> --conversion-receipt <conversion_receipt_path> --handoffs <handoffs_dir>
```

Halt on non-zero with its code and detail. The run writes `launch.json` in the evidence dir before each next step. Never print env values, tokens, or header values; names only in errors.
