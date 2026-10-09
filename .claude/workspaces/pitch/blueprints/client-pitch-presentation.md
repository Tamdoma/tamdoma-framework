---
name: client-pitch-presentation
version: "1.0.0"
type: blueprint
workspace_package: pitch
workspace_scope: named
artifact_root: pitch/
planning_root: .spec/workspaces/pitch/
phases:
  - name: setup
    skill: dev-create-pitch
    checkpoint: false
    route: setup
  - name: outline
    skill: dev-create-pitch
    checkpoint: true
    route: outline
  - name: pitch-copy
    skill: write-draft-pitch-copy
    checkpoint: false
  - name: pitch-copy-review
    skill: write-review-copy
    checkpoint: false
    inputs:
      writer_brief_path: /.claude/skills/write-draft-pitch-copy/SKILL.md
      writer_brief_section: Process
      business_data_path: /.spec/shared/business/
    route: pitch
  - name: narration-synthesis
    skill: dev-create-pitch
    checkpoint: false
    route: narration-synthesis
  - name: composition
    skill: dev-create-pitch
    checkpoint: true
    route: composition
  - name: render
    skill: dev-create-pitch
    checkpoint: true
    route: render
  - name: assemble
    skill: dev-create-pitch
    checkpoint: true
    route: assemble
  - name: publish
    skill: dev-create-pitch
    checkpoint: false
    route: publish
  - name: deploy
    skill: dev-cf-pages-deploy
    checkpoint: false
    inputs:
      deploy_mode: pitch
    route: per-pitch
---

# Client Pitch Presentation

Build and deploy a client-facing pitch page with approved outline, dedicated pitch copy, narrated Hyperframes clips, staged assembly, and Cloudflare Pages deployment.

`write-draft-pitch-copy` and `dev-cf-pages-deploy` run as their own blueprint phases. `dev-create-pitch` subroutines must not spawn sibling skills.

`pitch-copy-review` runs `write-review-copy` (route `pitch`) between `pitch-copy` and `narration-synthesis`. It gets the `pitch-copy` handoff as `previous_phase_handoff_path`, reviews the copy against the `## Process` section of write-draft-pitch-copy and fixes concrete defects in place.

In a pitch consumer `.spec/shared/business/` is the pitching agency's folder and supplies the pitch's voice; the prospect's material arrives through the source manifest.

## Phase Contracts

### Blocking

| id | produced_by | consumed_by | source_artifact | consumer_artifact | enforced_by | blocks_at_kind | blocks_at_target | failure_code | evidence |
|---|---|---|---|---|---|---|---|---|---|
| `pitch-setup-outline-config` | setup | outline | .claude/workspaces/pitch/blueprints/client-pitch-presentation-config.json | .claude/workspaces/pitch/schemas/pitch-outline.schema.json | handoff-schema | hook | validate-handoff-schema | PCC-PITCH-001 | .claude/hooks/validation/validate-handoff-schema.ts |
| `pitch-outline-copy-handoff` | outline | pitch-copy | .claude/workspaces/pitch/schemas/pitch-outline.schema.json | .claude/workspaces/pitch/blueprints/client-pitch-presentation-config.json | handoff-schema | hook | validate-handoff-schema | PCC-PITCH-002 | .claude/hooks/validation/validate-handoff-schema.ts |
| `pitch-copy-review-handoff` | pitch-copy | pitch-copy-review | - | - | handoff-schema | hook | validate-handoff-schema | PCC-PITCH-003 | .claude/hooks/validation/validate-handoff-schema.ts |
| `pitch-copy-review-narration-handoff` | pitch-copy-review | narration-synthesis | - | - | handoff-schema | hook | validate-handoff-schema | PCC-PITCH-009 | .claude/hooks/validation/validate-handoff-schema.ts |
| `pitch-narration-composition-schema` | narration-synthesis | composition | .claude/workspaces/pitch/schemas/voice-config.schema.yaml | .claude/workspaces/pitch/schemas/clip-composition.schema.json | handoff-schema | hook | validate-handoff-schema | PCC-PITCH-004 | .claude/hooks/validation/validate-handoff-schema.ts |
| `pitch-composition-render-schema` | composition | render | .claude/workspaces/pitch/schemas/clip-composition.schema.json | .claude/workspaces/pitch/blueprints/client-pitch-presentation-config.json | handoff-schema | hook | validate-handoff-schema | PCC-PITCH-005 | .claude/hooks/validation/validate-handoff-schema.ts |
| `pitch-render-assemble-handoff` | render | assemble | - | - | handoff-schema | hook | validate-handoff-schema | PCC-PITCH-006 | .claude/hooks/validation/validate-handoff-schema.ts |
| `pitch-assemble-publish-handoff` | assemble | publish | - | - | handoff-schema | hook | validate-handoff-schema | PCC-PITCH-007 | .claude/hooks/validation/validate-handoff-schema.ts |
| `pitch-publish-deploy-handoff` | publish | deploy | - | - | handoff-schema | hook | validate-handoff-schema | PCC-PITCH-008 | .claude/hooks/validation/validate-handoff-schema.ts |
| `design-system-motion` | assemble | publish | .claude/skills/dev-create-pitch/kit/pattern-motion-styles.css | .claude/skills/dev-create-pitch/subroutines/finalize/assemble-pitch-page.md | skill-gate-script | skill-gate-script | pitch-motion-coverage | DSM-PITCH-001 | .claude/skills/dev-create-pitch/scripts/verify-pitch-motion-coverage.js |
| `pitch-section-markdown-piping` | assemble | publish | - | - | skill-gate-script | skill-gate-script | markdown-leak-dist-pitch | MLP-PITCH-001 | .claude/skills/dev-create-pitch/scripts/verify-markdown-leak.js |

The `design-system-motion` binding covers both the mounted runtime contract and reveal-driver coverage at the assemble-to-publish boundary; the separately registered `pitch-motion-mount` gate remains blocking.

Upkeep owner for the markdown piping row: `meta-update-skill-subroutines`.

### Advisory

| id | produced_by | consumed_by | reason_blocking_not_owned |
|---|---|---|---|

### No Blocking Cross-Phase Contract

| phase | reason_no_blocking_contract |
|---|---|
