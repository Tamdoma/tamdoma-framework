---
rule_id: color-theory
category: color-judgment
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

# Heuristic: color-theory

Pass 2 judges whether the palette has a committed color strategy rather than category defaults, decorative gradients, or generic purple-blue AI palettes. Evidence should reference the artifact's named color roles and visual hierarchy.

