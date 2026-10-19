---
name: per-network
parent_skill: write-satellite-publish-cadence
inputs:
  required:
  - key: network_id
    type: string
    description: Satellite network id.
  optional: []
  variants: []
---

# Per Network

Resolve the network from the handoff, run preflight, then judge each engine-processed site through `phases/per-site`. Assemble one proposal document: the run header with `network_id`, `generated_at`, `producer`, and `input_binding` from `prep/load-proposal-context`, plus one `sites` entry per processed site. Finalize through `finalize/atomic-write-proposal` on a wet run and `phases/dry-run` on a preview. This skill never runs the cadence engine and writes no per-site artifact.
