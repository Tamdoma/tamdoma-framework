---
name: client-acceptance
parent_skill: dev-build-emdash
version: "1.0.0"
description: Send the client invite and verify its acceptance.
inputs:
  required:
    - key: site_url
      type: string
      description: Production domain site URL for the invite.
    - key: workspace
      type: string
      description: Active workspace name for evidence paths.
    - key: project
      type: string
      description: Project identifier for evidence paths.
    - key: client_email
      type: string
      description: Client email receiving the Editor invite.
outputs:
  - key: client_acceptance_path
    type: path
---

# Client Acceptance

Resolve the evidence dir once:

```text
<repo_root>/.spec/workspaces/<workspace>/deliverables/development/emdash-launch/<project>/
```

`<repo_root>` is the repository root from `git rev-parse --show-toplevel` in the checkout holding `.spec`.

Run:

```bash
bun .claude/skills/dev-build-emdash/scripts/verify-client-acceptance.ts --site-url <site_url> --email <client_email> --evidence-dir <evidence_dir> --client-env <path>
```

Halt on non-zero with its code and detail. The run writes `client-acceptance.json` in the evidence dir. Never print env values, tokens, or header values; names only in errors.
