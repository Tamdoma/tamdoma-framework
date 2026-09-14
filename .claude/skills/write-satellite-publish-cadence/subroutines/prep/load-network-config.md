---
name: load-network-config
parent_skill: write-satellite-publish-cadence
inputs:
  required:
  - key: network_root
    type: path
    description: Satellite network root directory.
  optional: []
  variants: []
---

# Load Network Config

Read the foundation network config and skill-local cadence defaults, then merge only declared per-network drip overrides. Record each override in run evidence. Do not invent a local schema-version regime; consume Leaf 1's declared schema version when available.

