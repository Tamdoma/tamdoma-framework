---
name: import
parent_skill: dev-build-emdash
version: "1.0.0"
description: Load the site package into an empty target with principal mapping and halt on non-zero.
inputs:
  required:
    - key: project_path
      type: path
      description: Fixture project root holding the package and entry IDs.
    - key: workspace
      type: string
      description: Active workspace name for evidence paths.
    - key: project
      type: string
      description: Project identifier for evidence paths.
outputs:
  - key: import-receipt
    type: path
---

# Import

Resolve the evidence dir as `<repo_root>/.spec/workspaces/<workspace>/deliverables/development/emdash/<project>/`, where `<repo_root>` is the repository root from `git rev-parse --show-toplevel` run in the checkout holding `.spec`. Resolve the site URL and package path from the conversion evidence in that dir for the workspace and project.

Run:

```bash
bun .claude/skills/dev-build-emdash/scripts/import.ts \
  --project <project_path> \
  --url <site> \
  --package <package> \
  --evidence-dir <evidence_dir>
``` Halt on non-zero with its code and detail. Do not delete target redirects or alter the target before the guard; the guard fails first.
