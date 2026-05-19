---
rule_id: layout-rhythm
category: layout-judgment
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

# Heuristic: layout-rhythm

Pass 2 judges whether spacing, section cadence, and composition create deliberate visual rhythm. It flags equalized padding, endless centered stacks, and repeated sections whose sameness hides weak information hierarchy.

