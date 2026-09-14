---
name: draft-changelog
parent_skill: cast-draft-changelog
inputs:
  required:
  - key: workspace_root
    type: path
    description: Workspace root containing the change evidence.
  optional: []
  variants: []
---

# Draft Changelog

Run the complete changelog pipeline and write the verified artifact.

1. Execute the dry-run path.
2. Assemble frontmatter and metadata.
3. Atomically write the markdown deliverable.
4. Return the write result and log path.

Script owner: `scripts/atomic-write.ts`.
