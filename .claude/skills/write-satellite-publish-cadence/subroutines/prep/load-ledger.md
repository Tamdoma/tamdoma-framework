---
name: load-ledger
parent_skill: write-satellite-publish-cadence
inputs:
  required:
  - key: network_id
    type: string
    description: Satellite network id.
  optional: []
  variants: []
---

# Load Ledger

Read the network ledger without mutation. Classify every site with the `(current_state, drip_state)` cross-product table from the planning brief, producing full-output, typed-empty, or skipped work records.

