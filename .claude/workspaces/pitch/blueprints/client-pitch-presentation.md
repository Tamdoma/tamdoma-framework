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
