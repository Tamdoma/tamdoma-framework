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
extension_points:
  - after_phase: missing-phase
    extension_ids: []
  - after_phase: setup
    extension_ids:
      - missing-extension
      - Bad_Id
  - after_phase: setup
    extension_ids:
      - quality-audit
---

# Site
