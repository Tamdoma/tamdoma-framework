---
rule_id: motion-restraint
category: motion-judgment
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

# Heuristic: motion-restraint

Pass 2 judges whether motion clarifies state, focus, or spatial change. It flags decorative scroll tricks, bounce/elastic motion, layout-property animation, and animated effects that make a page feel generated.

