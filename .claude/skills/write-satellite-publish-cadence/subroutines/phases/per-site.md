---
name: per-site
parent_skill: write-satellite-publish-cadence
inputs:
  required:
  - key: network_root
    type: path
    description: Satellite network root directory.
  optional: []
  variants: []
---

# Per Site

Produce one site's drip suggestion bundle from resolved config, ledger classification, persona state, page inventory, drip history, and approved pools. Full-output sites receive all five suggestion classes. Typed-empty sites receive schema-shaped artifacts with halt or pause evidence.

