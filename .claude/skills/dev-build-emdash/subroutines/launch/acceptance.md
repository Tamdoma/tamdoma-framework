---
name: acceptance
parent_skill: dev-build-emdash
version: "1.0.0"
description: Prove admin edits with revert plus the label check.
inputs:
  required:
    - key: site_url
      type: string
      description: Deployed workers.dev site URL to accept.
    - key: workspace
      type: string
      description: Active workspace name for evidence paths.
    - key: project
      type: string
      description: Project identifier for evidence paths.
outputs:
  - key: acceptance_path
    type: path
---

# Acceptance

Resolve the evidence dir once:

```text
<repo_root>/.spec/workspaces/<workspace>/deliverables/development/emdash-launch/<project>/
```

`<repo_root>` is the repository root from `git rev-parse --show-toplevel` in the checkout holding `.spec`.

Run:

```bash
bun .claude/skills/dev-build-emdash/scripts/run-acceptance.ts --site-url <site_url> --evidence-dir <evidence_dir>
```

Then run the label check:

```bash
bun .claude/skills/dev-build-emdash/scripts/acceptance-labels.playwright.ts --site-url <site_url> --evidence-dir <evidence_dir> --client-env <path>
```

Halt on the first non-zero exit with its code and detail. The run writes `acceptance.json` in the evidence dir. Never print env values, tokens, or header values; names only in errors.
