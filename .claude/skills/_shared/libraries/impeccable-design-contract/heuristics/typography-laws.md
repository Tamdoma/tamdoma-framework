---
rule_id: typography-laws
category: typography-judgment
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

# Heuristic: typography-laws

Pass 2 judges whether type choices create hierarchy, rhythm, and intentional register fit. It flags converged SaaS typography, flat scales, ornamental serif defaults, and heading treatments that look generated rather than designed.

