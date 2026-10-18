---
name: load-network-config
parent_skill: write-satellite-publish-cadence
inputs:
  required:
  - key: network_id
    type: string
    description: Satellite network id.
  optional: []
  variants: []
---

# Load Network Config

Read the control-root `satellite-network-config.json` and the skill-local `data/cadence-defaults.json`, then apply only the per-network `drip_cadence` overrides that are declared. Consume the config's declared schema version; do not invent a local one.

Per-class caps and configured ranges are guidance for how much to propose. The engine enforces the max side (`CAP_OVERFLOW`) and treats the min side as producer guidance, so under-production is valid. Banned outbound domains and sibling domains come from `prep/load-proposal-context`; do not read them twice from the config.
