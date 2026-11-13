---
name: fix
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
  - name: apply
    skill: test-verify
    checkpoint: false
extension_points:
  - after_phase: setup
    extension_ids:
      - quality-audit
---

# Fix
