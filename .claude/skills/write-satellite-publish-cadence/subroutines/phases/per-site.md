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

A dilutor URL may sit on at most 3 sites in the network. Reuse within a site is free: `dilutor_fit` and refresh candidates may always reuse URLs in the site's own `dilutor_urls`, but a URL outside them must have a positive count in `dilutor_url_remaining_admissions` or the engine refuses `DILUTOR_SITE_CAP`. Prefer the site's `over_cap_dilutor_targets` as `dilutor_refresh` `replace_url` values.

`typed_empty` sites get empty class arrays plus `paused_reason` or `halt_evidence` copied from the classification. They emit no ideas.
