---
name: per-network
parent_skill: write-satellite-publish-cadence
inputs:
  required:
  - key: network_root
    type: path
    description: Satellite network root directory.
  optional: []
  variants: []
---

# Per Network

Resolve the active network, run preflight, classify sites from the ledger, then process each eligible site independently through `phases/per-site`. Wet runs finalize with per-site atomic writes and one network audit-log append; dry runs return the same proposal without final writes.

