---
rule_id: ai-color-palette
category: slop-color
severity: advisory
upstream_band: P1
provenance: pbakaus/impeccable
binds_to_pass: 1
threshold:
  state: not_applicable
failure_output:
  blocks_phase: false
---

# Rule: ai-color-palette

Purple/violet gradients, cyan-on-dark accents, and purple heading colors are common generated-UI palette fingerprints. Choose a palette grounded in the brand and product context.

