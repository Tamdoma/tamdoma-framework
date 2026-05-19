---
rule_id: gradient-text
category: slop-color
severity: hard-fail
upstream_band: P0
provenance: pbakaus/impeccable
binds_to_pass: 1
pass_2_applicability: applicable
threshold:
  state: not_applicable
failure_output:
  blocks_phase: true
---

# Rule: gradient-text

Gradient-clipped text is decorative rather than meaningful, especially in headings and metrics. Use a solid text color and create emphasis through hierarchy, weight, spacing, or actual content.

