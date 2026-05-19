---
rule_id: repeated-section-kickers
category: slop-typography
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

# Heuristic: repeated-section-kickers

Repeating small tracked kicker labels above every section heading can make a brand page feel scaffolded. Pass 2 judges repeated-use context before blocking is considered in a future runtime.

