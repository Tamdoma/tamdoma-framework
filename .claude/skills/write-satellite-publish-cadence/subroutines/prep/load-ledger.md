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

Read the network ledger without mutation. Take `ledger_updated_at` from it for the proposal's `input_binding`, and read each handed-off site's `drip_history`.

Do not re-derive site classification, per-class recency, or the open-cycle state: `prep/load-proposal-context` prints the classification and recency from the engine's shared `drip-inputs` module, and `validation/preflight` reads the open `update_cycles` entry.
