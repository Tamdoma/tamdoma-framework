---
name: load-drip-history
parent_skill: write-satellite-publish-cadence
inputs:
  required:
  - key: network_root
    type: path
    description: Satellite network root directory.
  optional: []
  variants: []
---

# Load Drip History

Read prior drip suggestions and downstream execution evidence to derive refresh recency, internal-link recency, and dilutor-swap recency maps. The maps prevent repeat suggestions inside configured windows.

