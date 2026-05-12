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
