---
name: launch-preflight
parent_skill: dev-build-emdash
version: "1.0.0"
description: Check registry keys, brand files, and the import guard before conversion.
inputs:
  required:
    - key: project_path
      type: path
      description: Verified static Astro project root to convert.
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
outputs:
  - key: preflight_path
    type: path
---

# Launch Preflight

Resolve the evidence dir once:

```text
<repo_root>/.spec/workspaces/<workspace>/deliverables/development/emdash-launch/<project>/
```

`<repo_root>` is the repository root from `git rev-parse --show-toplevel` in the checkout holding `.spec`.

Run the preflight from `scripts/launch-core.ts`:

```bash
bun .claude/skills/dev-build-emdash/scripts/launch-core.ts --preflight --project <project_path> --registry <registry_path> --deploy-config <deploy_config_path> --evidence-dir <evidence_dir>
```

Halt on non-zero with its code and detail. The run writes `preflight.json` in the evidence dir and writes `worker.runtime: emdash` into the deploy config. Never print env values, tokens, or header values; names only in errors.
