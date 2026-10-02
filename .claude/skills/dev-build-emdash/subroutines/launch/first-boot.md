---
name: first-boot
parent_skill: dev-build-emdash
version: "1.0.0"
description: Verify the deployed EmDash site with the first-boot checks.
inputs:
  required:
    - key: site_url
      type: string
      description: Deployed workers.dev site URL to verify.
    - key: project_path
      type: path
      description: EmDash project root with entry IDs.
    - key: workspace
      type: string
      description: Active workspace name for evidence paths.
    - key: project
      type: string
      description: Project identifier for evidence paths.
outputs:
  - key: first_boot_path
    type: path
---

# First Boot

Resolve the evidence dir once:

```text
<repo_root>/.spec/workspaces/<workspace>/deliverables/development/emdash-launch/<project>/
```

`<repo_root>` is the repository root from `git rev-parse --show-toplevel` in the checkout holding `.spec`.

Run:

```bash
bun .claude/skills/dev-build-emdash/scripts/verify-first-boot.ts --site-url <site_url> --project <project_path> --evidence-dir <evidence_dir> --client-env <path>
```

Halt on non-zero with its code and detail. The run writes `first-boot.json` in the evidence dir. Never print env values, tokens, or header values; names only in errors.
