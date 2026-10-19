---
name: dry-run
parent_skill: write-satellite-publish-cadence
inputs:
  required:
  - key: network_id
    type: string
    description: Satellite network id.
  optional: []
  variants: []
---

# Dry Run

Use the same path as `phases/per-network` and stop at the finalize boundary. Print the proposal JSON and the summary line without writing `drip-proposal.json` and without touching the ledger. A dry run never advances recency.
