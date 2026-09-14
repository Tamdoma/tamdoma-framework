---
name: load-approved-pools
parent_skill: write-satellite-publish-cadence
inputs:
  required:
  - key: network_root
    type: path
    description: Satellite network root directory.
  optional: []
  variants: []
---

# Load Approved Pools

Load approved authority targets, approved dilutor targets, banned domains, and the per-network site-domain list. Hard-fail approved authority entries missing `source_url`, `topic_category`, `authority_rationale`, or `last_curated_at`.

