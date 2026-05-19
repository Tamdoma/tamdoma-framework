---
rule_id: surface-confirmation
category: surface-judgment
severity: advisory
upstream_band: P3
provenance: pbakaus/impeccable
binds_to_pass: 2
pass_2_applicability: applicable
threshold:
  state: not_applicable
failure_output:
  blocks_phase: false
---

# Heuristic: surface-confirmation

Pass 2 judges whether surfaces are chosen because the content needs them. It flags glass cards, nested containers, floating panels, and ornamental shells used as default composition instead of information structure.

