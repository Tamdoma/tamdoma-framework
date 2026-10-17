---
name: load-approved-pools
parent_skill: write-satellite-publish-cadence
inputs:
  required:
  - key: network_id
    type: string
    description: Satellite network id.
  optional: []
  variants: []
---

# Load Approved Pools

Load approved authority targets and approved dilutor targets. Hard-fail approved authority entries missing `source_url`, `topic_category`, `authority_rationale`, or `last_curated_at`.

