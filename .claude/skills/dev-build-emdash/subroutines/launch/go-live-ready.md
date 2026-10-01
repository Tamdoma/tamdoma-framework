---
name: go-live-ready
parent_skill: dev-build-emdash
version: "1.0.0"
description: Confirm the domain callback before baseline go-live.
inputs:
  required:
    - key: project_path
      type: path
      description: EmDash project root to release.
    - key: workspace
      type: string
      description: Active workspace name for evidence paths.
    - key: project
      type: string
      description: Project identifier for evidence paths.
    - key: deploy_config_path
      type: path
      description: Deploy config with the workers.dev URL.
outputs:
  - key: launch_path
    type: path
---

# Go Live Ready

Resolve the evidence dir once:

```text
<repo_root>/.spec/workspaces/<workspace>/deliverables/development/emdash-launch/<project>/
```

`<repo_root>` is the repository root from `git rev-parse --show-toplevel` in the checkout holding `.spec`.

Read `launch.json` in the evidence dir written by `scripts/launch-core.ts` and confirm the operator added the domain callback to the per-site GitHub OAuth app. This checkpoint runs no verifier itself; the follow-on `go-live-checks` route runs `scripts/verify-go-live.ts` after the baseline go-live switches the site. Halt when the callback is unconfirmed. Never print env values, tokens, or header values; names only in errors.
