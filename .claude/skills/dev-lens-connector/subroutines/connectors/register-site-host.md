---
name: connectors/register-site-host
parent_skill: dev-lens-connector
version: "1.0.0"
description: Register an exact built-site staging host for Lens review.
inputs:
  required:
    - key: site_host
      type: string
      description: "Exact workers.dev hostname to register."
outputs:
  - key: domain_artifact
    type: path
    description: "Integration-owned ensure-site-domain artifact."
---

# Subroutine: connectors/register-site-host

## Purpose

Register the already-deployed built-site host as an allowed Lens origin without changing the partner mockup-host lifecycle.

## Process

Dispatch exactly:

```bash
bun run integration lens ensure-site-domain --host "<site_host>" --agent-acknowledged-write true --connector-handoff "<handoff_json_path>"
```

The command uses exact mode and treats only typed `DOMAIN_EXISTS` as idempotent success. Propagate all other runner failures as `LENS_RUNNER_COMMAND_FAILED` with their typed context. Do not run `ensure-domain`; that command intentionally sources the partner mockup host.

## Return

```text
DONE
Log: [handoff.outputs.log_path]
```
