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

Per-class cadence ranges guide how many ideas to propose. The engine enforces their max side (`CAP_OVERFLOW`) and treats their min side as producer guidance, so under-production is valid. Each appended page's `dilutor_fit` must satisfy both bounds of the separate network-level `dilutor_count_range` from `prep/load-proposal-context`. Banned outbound domains and sibling domains also come from that context; do not read them twice from the config.
