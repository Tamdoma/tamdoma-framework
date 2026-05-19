---
rule_id: hero-eyebrow-chip
category: slop-typography
severity: advisory
upstream_band: P2
provenance: pbakaus/impeccable
binds_to_pass: 2
pass_2_applicability: applicable
threshold:
  state: not_applicable
failure_output:
  blocks_phase: false
---

# Heuristic: hero-eyebrow-chip

Tiny uppercase labels or pill chips immediately above oversized hero headlines are a common AI SaaS hero scaffold. Pass 2 judges whether the pattern is contextually justified.

