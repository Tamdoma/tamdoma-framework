# Direct single-mockup build

## Question
Q1: Is a direct build a single-candidate job from a brief, a repair of a selected candidate, or both, and which declared route owns it?

### Carries
- phase-outcomes/forks/selection.md answer (operator builds designs custom and in direct mode).

## Findings
- A F6.3: declared variant-build route vs reuse targeted.
- B practitioner question: initial single-candidate job vs repair of a selected candidate have different obligations.
- Round 9 exchange (2026-10-06): A view slots/direct-route-A.md, B blind round slots/direct-route-B.md, merged slots/direct-route-merged.md (B rebuttal F1-F3 applied), rebuttal slots/direct-route-rebuttal-B.md.
- Operator 2026-10-06 verbatim: "1 - It has to be a part of the blueprint, inside of the blueprint mode. Why would it be direct mode? Direct mode should be allowed, But the default is always the blueprint mode. Inside of the blueprint mode, it can pick however many designs the operator wants to do. | 2a | 3a"
- Final shape slots/direct-route-final-shape.md, B check slots/direct-route-final-check-B.md F1-F4. Accepted (A,B):
  - Count and supplied briefs enter as `inputs.variant_count` (positive integer, explicit vs default 3 kept distinct) and `inputs.supplied_briefs` on the variant-planner handoff (handoff-resolver.ts:671-710 merges blueprint inputs and operator overlays). Validated before planning writes anything: positive count, readable nonempty briefs, supplied <= count. No truncation, no silent N increase (validate-handoff-schema.ts:756-845 does not enforce this today).
  - Each supplied brief becomes a prepared unit spec: supplied text verbatim with provenance, plus resolved section order, requirements, fonts and staged assets, delivered through the existing single spec_path injection. Supplied text is exempt from the planner's structural-repeat rewrite (variant-planner.md:167-196); conflicts are reported. Review reads the same requirements.
  - Planner's own handoff example (variant-planner.md:344-374) drops removed outputs.deliverable_path and subroutines fields.
  - Edits keep selection S4's refine-round review exemption; content coverage and freshness still apply.
- Open (Round 9b): HEAD prep, review and repair refuse a null blueprint (batch-lane.ts:210-225, rendered-variant-review.md:39-41, gate-repairs.ts:93-101). How direct mode is allowed.

## Taken
Operator 2026-10-06: Round 9 "1 - It has to be a part of the blueprint, inside of the blueprint mode. Why would it be direct mode? Direct mode should be allowed, But the default is always the blueprint mode. Inside of the blueprint mode, it can pick however many designs the operator wants to do. | 2a | 3a", Round 9b "1a |".

Reason (operator): blueprint mode is the default home for design builds, with any count the operator wants. Direct mode is allowed but not the default.

- No new route. The blueprints' existing mockup phases build N >= 1 designs (default 3): variant-planner -> design-variant-batch -> variant-finalize -> test-verify mockup-content -> rendered-variants.
- Count and supplied briefs: `inputs.variant_count` and `inputs.supplied_briefs` on the variant-planner handoff, validated before planning writes (positive count, readable nonempty briefs, supplied <= count, explicit vs default kept distinct). Each supplied brief becomes a prepared unit spec (verbatim text with provenance plus resolved section order, requirements, fonts, staged assets) delivered through the single spec_path injection, exempt from the structural-repeat rewrite. Review reads the same requirements.
- Direct mode (9b 1a): a design request outside a project run is served by an orchestrator-built mini-blueprint walk running the same phases. Prep, review and repair keep requiring real blueprint identity; none is fabricated. Mini-blueprint guidance (admin-design-mini-blueprint/SKILL.md:132) and the planner handoff example (variant-planner.md:344-374) are corrected to the explicit-route handoff contract.
- Edits (3a): review findings -> batch repair; operator edit -> targeted (mandatory external reference removed, at most one, required only when the change depends on it); Lens feedback -> mockup-refine. Edited revision refreshes selection identity through the guarded writer and reruns affected review and content coverage, keeping the refine-round review exemption (selection S4).
- Done-criteria: one-design blueprint walk with staged assets and real review; supplied brief kept verbatim; mini-blueprint walk for a direct request; targeted edit without reference; missing-target edit stays a repair failure.

Foreclosed: standalone variant-build route (1b, Stopsol patch); caller-prepared units (2b); combined create/edit route (3b); null-blueprint execution of prep, review and repair (9b 1b).
