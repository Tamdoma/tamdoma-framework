---
rule_id: overused-font
category: slop-typography
severity: advisory
upstream_band: P1
provenance: pbakaus/impeccable
binds_to_pass: 1
threshold:
  state: not_applicable
failure_output:
  blocks_phase: false
---

# Rule: overused-font

Inter, Roboto, Fraunces, Geist, Plus Jakarta Sans, Space Grotesk, Arial, and similar defaults are overrepresented in generated interfaces. Use typography that gives the interface a specific voice. Families recorded in the design system `client_fonts` are exempt from this rule.

