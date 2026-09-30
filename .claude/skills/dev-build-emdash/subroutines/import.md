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

Run:

```bash
bun .claude/skills/dev-build-emdash/scripts/import.ts \
  --project <project_path> \
  --url <site> \
  --package <package>
```

Resolve the site URL and package path from the conversion evidence for the workspace and project. Halt on non-zero with its code and detail. Do not delete target redirects or alter the target before the guard; the guard fails first.
