# Slot B leaf-review findings

## F1. The binding rationale claims convergence not established by #505

**File:** Draft `archetype-copy-rules/design.md`, Binding decisions, “Taken, forks/heading-repeats.md,” first bullet: “the floor re-flags only exact current collisions and converged on the #505 network.”

**Evidence:** Operator tier, seed `issues/seeds/505-content-verify-cross-site-copy-judgment.md`, supplied 2026-10-29, explicitly unverified: the reported existing floor runs have 49 then 2 repair entries before the judged runs rise to 39, 96 and 101. This is reported progress, not a completed convergent heading-repair sequence. Better-than-training, current `write-satellite-content/scripts/verify-network.ts`, inspected 2026-10-29: the existing floor compares paragraph sentences and has no heading-repeat implementation. The proposed heading floor therefore has no measured convergence result on that network. The design's later detection-only scope does not correct this factual rationale.

**Fix:** Preserve the quoted decision if needed for provenance, then add an explicit correction: the seed reports existing floor repair entries falling from 49 to 2; heading-floor convergence and total repair cost remain unmeasured. Use reproducible detection and existing paragraph routing as the rationale for the selected implementation. This changes no behavior, ownership or done-criterion and requires no paid model call.
