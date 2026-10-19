---
name: load-drip-history
parent_skill: write-satellite-publish-cadence
inputs:
  required:
  - key: network_id
    type: string
    description: Satellite network id.
  optional: []
  variants: []
---

# Load Drip History

Consume the per-class recency keys from `prep/load-proposal-context`. They are the union of every committed `update_cycles` entry — refresh keyed to the page slug, internal link keyed to the `(source, target)` pair, dilutor keyed to the replaced URL — plus `drip_history` for handed-off sites.

Discarded cycles still count: recency tracks last suggested, not last applied. The audit log is not a recency source.

Do not emit an idea that repeats a key inside its configured window. The engine refuses `RECENCY_VIOLATION` when one slips through.
