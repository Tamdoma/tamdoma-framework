---
name: load-proposal-context
parent_skill: write-satellite-publish-cadence
inputs:
  required:
  - key: network_id
    type: string
    description: Satellite network id.
  optional: []
  variants: []
---

# Load Proposal Context

Run `bun .claude/skills/write-satellite-publish-cadence/scripts/proposal-context.ts --network-id <network_id>` and use its output verbatim.

It prints:

- `config_hash` and `ledger_updated_at`, copied unchanged into the proposal's `input_binding`.
- Every site's classification into `full` or `typed_empty`, with the pause or halt evidence for `typed_empty` sites.
- The per-class recency keys.
- The citation URLs from `00-network/citations.json`.
- The network-level `dilutor_count_range` bounding each appended page's fit.
- The banned and sibling domain sets.

The helper shares the engine's `drip-inputs` module, so classifications, eligibility, and recency are engine-derived rather than re-implemented here. When the helper fails, stop with its code; never substitute your own derivation.
