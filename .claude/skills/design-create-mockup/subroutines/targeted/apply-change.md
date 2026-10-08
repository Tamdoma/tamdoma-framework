---
name: targeted/apply-change
parent_skill: design-create-mockup
version: "1.0.0"
description: |
  Focused modification to existing mockup artifacts without rerunning variant planning, page planning, or assembler phases.
inputs:
  required:
    - key: mockup_path
      type: path
      description: "Existing mockup HTML artifact to modify"
  optional:
    - key: reference_site_path
      type: path
      description: "Path to the built reference site (src/components plus dist or rendered output); never a static mockup when a built site exists"
    - key: reference_url
      type: string
      description: "Live URL of the reference site; alternative to reference_site_path"
  one_of:
    - mode: at_most_one
      keys: [reference_site_path, reference_url]
      description: "At most one reference source; a reference is required only when the change depends on it"
outputs:
  - key: affected_files
    type: array
    description: "Modified mockup artifact paths"
---

# Subroutine: targeted/apply-change

This is a thin wrapper over `/.claude/skills/_shared/subroutines/targeted/apply-change.md`.

## Domain Notes

- Load design DNA, motion patterns, GSAP patterns, and animation strategy libraries.
- Read `_principles/principles-design.md` before editing.
- Preserve approved aesthetic direction, source content completeness, and component-library authority in page mode.
- Verify any touched HTML still uses real project content and valid responsive structure.

## Post-Edit Obligations

After a successful edit the caller discharges these obligations before the change is accepted (the selection writer is fork-refused, so the orchestrator runs it):

- If the edited artifact is a recorded selection's artifact, refresh `selected_artifact_hash` by running `bun .claude/workflow/scripts/select-mockup.ts select <artifact-path> --words "<verbatim edit note>"`.
- Rerun `test-verify/verify/mockup-content-coverage` on touched artifacts.
- Rerun the rendered-variant review unless the refine-round exemption applies (`check-refine-freshness.ts` reports `review: 'none (refine round)'` for `final.html`).

