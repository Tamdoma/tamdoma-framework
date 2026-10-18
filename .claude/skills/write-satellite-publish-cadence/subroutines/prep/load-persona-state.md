---
name: load-persona-state
parent_skill: write-satellite-publish-cadence
inputs:
  required:
  - key: network_id
    type: string
    description: Satellite network id.
  optional: []
  variants: []
---

# Load Persona State

Load each processed site's `01-persona/persona.json`. Record `persona_id`, `persona_schema_version`, and a content hash.

The engine refuses `PROPOSAL_PERSONA_MISMATCH` when a site entry disagrees with disk, so read the persona before writing the entry. The hash is for the run summary.
