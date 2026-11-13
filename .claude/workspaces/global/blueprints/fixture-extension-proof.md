---
name: fixture-extension-proof
version: "1.0.0"
type: blueprint
workspace_package: global
workspace_scope: global
artifact_root: fixture-extension-proof/
planning_root: .spec/workspaces/global/
phases:
  - name: fixture-setup
    skill: manual
    checkpoint: true
  - name: fixture-final-check
    skill: test-verify
    checkpoint: false
    route: fixture-final
extension_points:
  - after_phase: fixture-setup
    extension_ids:
      - fixture-extension-proof
---

# Fixture Extension Proof

A minimal global fixture blueprint that exists only to exercise the extension
mechanism. It offers one attach point after `fixture-setup` and one downstream
`test-verify` phase, `fixture-final-check`, that the `fixture-extension-proof`
extension contributes into. It ships no production content and is never selected
for real project work; its sole job is to make the extension registry verifiable
end to end under `bun run framework:verify`.
