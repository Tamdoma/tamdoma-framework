---
name: site
version: "1.0.0"
type: blueprint
workspace_package: fixture
workspace_scope: named
artifact_root: fixture/
planning_root: .spec/workspaces/fixture/
phases:
  - name: setup
    skill: manual
    checkpoint: false
  - name: build
    skill: dev-build-astro
    checkpoint: false
    inputs:
      evidence_path: fixture/evidence.md
      render:
        formats:
          - html
          - pdf
        strict: true
extension_points:
  - after_phase: setup
    extension_ids:
      - quality-audit
---

# Site
