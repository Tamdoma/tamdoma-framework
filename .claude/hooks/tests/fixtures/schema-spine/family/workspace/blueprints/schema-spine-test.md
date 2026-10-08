---
name: schema-spine-test
version: 1.0.0
type: blueprint
_schema_version: "1.0.0"
workspace_package: schema-spine
workspace_scope: named
artifact_root: schema-spine/
planning_root: .spec/workspaces/schema-spine/
phases:
  - name: technical-seo-planning
    skill: test-audit-technical-seo
    checkpoint: false
    scope: planning
    route: planning-local
  - name: development-page-assembly
    skill: dev-assemble-batch
    checkpoint: false
    scope: page-assembly
    parallelizable: true
    inputs:
      schema_recommendations_path: /.spec/workspaces/[workspace]/deliverables/testing/seo-planning/spine-local/schema-recommendations.md
  - name: development-render-verify
    skill: test-verify
    checkpoint: false
    scope: render
    route: render
    repairs_with: dev-assemble-batch
---

# schema-spine-test

Fixture blueprint for the schema-spine recordings/test. Stages the schema
planning producer, the batch page assembly lane, and the render verifier so
phase-sequence resolves real phase names.
