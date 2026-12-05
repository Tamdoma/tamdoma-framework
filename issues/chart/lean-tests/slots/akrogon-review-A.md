# akrogon lean-review proposals: slot A notes (before reading B, C, D)

- P1 (L1) framework `issues/config.yaml` `implement: subagents`. The operator's hold reads "until I merge something in Akrogon ... removing the subagents". The akrogon change does not flip framework, so the resume needs this key flipped too. Place: lean-tests cut-rule hold (2) as a finding, asked once: flip to inline at resume (rec) or keep subagents. It touches every framework leaf, not only tests, so the question names that.
- P2 (L2) path-gated heavy suites. `renderer-sweep-gate.ts` (0b723d6b34) fails closed on unreadable input and diff failure. It contradicts the lean-tests Destination "Full verify at merge stays", an operator decision, so it is a keep-or-change question in lean-tests. It overlaps cut-rule 4a (6-minute verify by splitting two lanes): gating is a second route to the same goal. Place: lean-tests, new fork merge-gate, or as an option inside the 4a lane leaf.
- P3 (L3) whole-file cuts are already cut-rule 1a (2026-12-05). The git-history scan before 2026-11-12 adds a source to "the exact case that caught a regression". Place: cut-rule finding, no question; the new leaves run the scan.
- P4 (L4) posttool-read lease refresh is lease state: lean-walk-control intake (boundary test in lean-check-classes wrong-stops).
- P5 (L5) hooks do not run on the pi slot A path: every hook-based check is absent there. Place: lean-walk-control intake (where checks live), with a lean-check-classes Fog line, and N3 (the protection list must name where each protection runs).
- P6 (L6) short-deadline timeout probes: lean-tests 4a lane leaf (verify time), no question.
- P7 (L7) browser reuse: lean-tests 4a lane leaf measures it, no question.
