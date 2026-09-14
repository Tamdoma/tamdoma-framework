---
name: load-persona-state
parent_skill: write-satellite-publish-cadence
inputs:
  required:
  - key: network_root
    type: path
    description: Satellite network root directory.
  optional: []
  variants: []
---

# Load Persona State

Load each eligible site's persona artifact. Return persona content, `persona_id`, `persona_schema_version`, and a content hash for audit logging and wrapper persona-change detection.

