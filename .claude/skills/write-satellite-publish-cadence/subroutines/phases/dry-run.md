---
name: dry-run
parent_skill: write-satellite-publish-cadence
inputs:
  required:
  - key: network_root
    type: path
    description: Satellite network root directory.
  optional: []
  variants: []
---

# Dry Run

Use the same orchestration path as `phases/per-network`, but stop at the finalize boundary. Print the proposed per-site JSON and run summary without writing `drip-suggestions.json`, appending `drip-cadence.log.jsonl`, or mutating the ledger.

