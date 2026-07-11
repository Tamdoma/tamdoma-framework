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
    subroutines: [prep/select-mode, prep/resolve-voice-engine, prep/discover-pitch-sources]
  - name: outline
    skill: dev-create-pitch
    checkpoint: true
    subroutines: [composition/draft-pitch-outline]
  - name: pitch-copy
    skill: write-draft-pitch-copy
    checkpoint: false
  - name: narration-synthesis
    skill: dev-create-pitch
    checkpoint: false
    subroutines: [prep/estimate-narration-cost, media/synthesize-narration]
  - name: composition
    skill: dev-create-pitch
    checkpoint: true
    subroutines: [composition/emit-tailwind-token-block, composition/clip-hook-intro, composition/clip-data-viz, composition/clip-site-walkthrough, composition/clip-talking-points-reveal, composition/clip-before-after-comparison, composition/clip-cta-outro, composition/author-bespoke-clip]
  - name: render
    skill: dev-create-pitch
    checkpoint: true
    subroutines: [media/render-clip]
  - name: assemble
    skill: dev-create-pitch
    checkpoint: true
    subroutines: [finalize/assemble-pitch-page]
  - name: publish
    skill: dev-create-pitch
    checkpoint: false
    subroutines: [finalize/atomic-publish, finalize/build-deploy-handoff]
  - name: deploy
    skill: dev-cf-pages-deploy
    checkpoint: false
    inputs:
      deploy_mode: pitch
---

# Client Pitch Presentation

Build and deploy a client-facing pitch page with approved outline, dedicated pitch copy, narrated Hyperframes clips, staged assembly, and Cloudflare Pages deployment.

`write-draft-pitch-copy` and `dev-cf-pages-deploy` run as their own blueprint phases. `dev-create-pitch` subroutines must not spawn sibling skills.

## Phase Contracts

### Blocking

| id | produced_by | consumed_by | source_artifact | consumer_artifact | enforced_by | blocks_at_kind | blocks_at_target | failure_code | evidence |
|---|---|---|---|---|---|---|---|---|---|
| `pitch-setup-outline-config` | setup | outline | .claude/workspaces/pitch/blueprints/client-pitch-presentation-config.json | .claude/workspaces/pitch/schemas/pitch-outline.schema.json | handoff-schema | hook | validate-handoff-schema | PCC-PITCH-001 | .claude/hooks/validation/validate-handoff-schema.ts |
| `pitch-outline-copy-handoff` | outline | pitch-copy | .claude/workspaces/pitch/schemas/pitch-outline.schema.json | .claude/workspaces/pitch/blueprints/client-pitch-presentation-config.json | handoff-schema | hook | validate-handoff-schema | PCC-PITCH-002 | .claude/hooks/validation/validate-handoff-schema.ts |
| `pitch-copy-narration-handoff` | pitch-copy | narration-synthesis | - | - | handoff-schema | hook | validate-handoff-schema | PCC-PITCH-003 | .claude/hooks/validation/validate-handoff-schema.ts |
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
