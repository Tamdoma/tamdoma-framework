---
name: per-site
parent_skill: write-satellite-publish-cadence
inputs:
  required:
  - key: network_id
    type: string
    description: Satellite network id.
  optional: []
  variants: []
---

# Per Site

Produce one `sites` entry. Take `site_id`, `output_mode`, `persona_id`, and `persona_schema_version` from the loaded context and persona state; they are read, never invented.

`full` sites get all five classes: `new_articles`, `refresh_without_rewrite`, `internal_links`, `outbound_authority_links`, `dilutor_refreshes`. A class with nothing eligible is an empty array; that is valid.

`typed_empty` sites get empty class arrays plus `paused_reason` or `halt_evidence` copied from the classification. They emit no ideas.
