---
name: gate-close-recovery
parent_skill: dev-build-emdash
version: "1.0.0"
description: Close a gate left open by a crashed launch.
inputs:
  required:
    - key: workspace
      type: string
      description: Active workspace name for evidence paths.
    - key: project
      type: string
      description: Project identifier for evidence paths.
    - key: deploy_config_path
      type: path
      description: Deploy config locating the gate record.
outputs:
  - key: launch_path
    type: path
---

# Gate Close Recovery

Resolve the evidence dir once:

```text
<repo_root>/.spec/workspaces/<workspace>/deliverables/development/emdash-launch/<project>/
```

`<repo_root>` is the repository root from `git rev-parse --show-toplevel` in the checkout holding `.spec`. The gate record lives beside the deploy config.

Run the recovery from `scripts/launch-core.ts`:

```bash
bun .claude/skills/dev-build-emdash/scripts/launch-core.ts --recover-gate-close --deploy-config <deploy_config_path> --evidence-dir <evidence_dir>
```

Halt on non-zero with its code and detail. The run reads and updates `launch.json` in the evidence dir. Never print env values, tokens, or header values; names only in errors.
