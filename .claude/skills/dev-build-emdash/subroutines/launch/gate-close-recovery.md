---
name: gate-close-recovery
parent_skill: dev-build-emdash
version: "1.0.0"
description: Close a gate left open by a crashed launch after proving the site inert.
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
    - key: registry_path
      type: path
      description: Deploy accounts registry locating the gate credentials and account.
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

Run the recovery from `scripts/launch-core.ts`, passing `--project` so it can deploy the inert placeholder worker:

```bash
bun .claude/skills/dev-build-emdash/scripts/launch-core.ts --recover-gate-close --project <project_root> --registry <registry_path> --deploy-config <deploy_config_path> --evidence-dir <evidence_dir>
```

What it does, in order, before it touches the gate:

1. Deploys the placeholder worker from `kit/placeholder-worker/` under the gated worker name.
2. Reads the worker's deployments: the placeholder version must be the newest and serving at 100%.
3. Probes the setup and admin routes through the open gate: each must answer 404 or the placeholder marker.
4. Lists build triggers, deletes every listed uuid plus the persisted `builds.production_trigger_uuid`, and re-reads until zero.
5. Polls builds until every row has a terminal outcome (15 s interval, 10 min budget).
6. Re-reads deployments: the same placeholder deployment must still serve at 100%.
7. Closes the gate, deletes `access-gate.credentials.json`, and removes `builds.production_trigger_uuid` from the deploy config.

Any unproven step throws `LAUNCH_RECOVERY_UNSAFE` and leaves the gate open; report the detail and investigate before re-running. The run reads and updates `launch.json` in the evidence dir, writing `gateClose` and `recovery`. Never print env values, tokens, or header values; names only in errors.

A re-run `--launch` after recovery reuses the recorded resource ids and recreates the production trigger inside bring-up.
