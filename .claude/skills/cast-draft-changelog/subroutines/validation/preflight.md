---
name: preflight
parent_skill: cast-draft-changelog
inputs:
  required:
  - key: workspace_root
    type: path
    description: Workspace root containing the change evidence.
  optional: []
  variants: []
---

# Preflight

Validate the handoff before proof or rendering.

1. Read `$ARGUMENTS` and parse `$schema: "handoff-v1"`.
2. Confirm `workspace_root`, `proof_source`, and a narrative lane.
3. Halt on malformed input; do not invent missing narrative or proof.

Preflight performs no filesystem writes; `finalize/atomic-write` is the only deliverable-directory creator.

Script owner: `scripts/preflight.ts`.
