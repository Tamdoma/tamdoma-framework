---
name: dry-run
parent_skill: cast-draft-changelog
inputs:
  required:
  - key: workspace_root
    type: path
    description: Workspace root containing the change evidence.
  optional: []
  variants: []
---

# Dry Run

Run the complete changelog pipeline without writing.

1. Preflight the handoff.
2. Gather proof.
3. Render the changelog and typed claim map.
4. Run post-render validation.
5. Return rendered markdown.

Script owner: `scripts/run-dry-run.ts`.
