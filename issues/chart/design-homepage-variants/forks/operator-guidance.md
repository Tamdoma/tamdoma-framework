# Operator guidance

## Question
Operator 2026-09-23, on the prototype: "There was also no guidance and nothing, which is something the operator does."

G1 · How does the operator's design guidance reach the variant planner, and how does it shape the 3 briefs?

### Carries
- exploration-freedom Q1-A (reference optional, inspiration unless re-skin) and Q3-A (planner writes one brief per variant).
- Prototype: briefs were written with no operator guidance (forks/e2e-proof.md "Operator verdict").

## Findings
Round: slots/operator-guidance-B.md (B). A's draft was the first version of this file. A adopted B's mechanism, so no disagreement is left for a rebuttal.
- (both) The planner reads `client_direction` but only variant-01 follows it, and the others are pushed away (`.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md:142-149`). A shared requirement becomes optional for 2 of 3 variants.
- (both) Nothing produces `client_direction`. It has no declared input in the skill (`design-create-mockup/SKILL.md:17-69`) or planner (`variant-planner.md:9-24`), and no blueprint gathers it.
- (B) Planner-to-builder transport already exists (`subroutines/build/variant-builder.md:99-109`). The missing pieces are intake before planning and keeping shared requirements in every brief.
- (B) Optional-only guidance repeats the prototype failure: the planner can run before the operator has said anything.

## Options
- G1-A (both, B's mechanism, recommended): one guidance step before the planner runs. Reuse guidance already given. If none was given, ask once for direction, things to avoid and optional references. "Explore freely" is a valid answer. Store the operator's words in the existing `handoff.inputs.client_direction`, declared in the skill and planner contract. Every brief keeps the hard requirements and avoids, and each reads the softer direction its own way. No variant-01 baseline. A reference URL alone never means re-skin (Q1-A). Conflicting requirements are clarified before planning.
- G1-B (A's first draft): same shaping, but guidance is optional. It is used only when the operator gives it, and otherwise the planner decides alone.
- G1-C: keep today's rule. Variant 1 follows the direction and variants 2 and 3 move away from it.

## Taken
Operator 2026-09-23: "g1a"

- G1-A: one guidance step before the planner runs. Guidance already given is reused. If none was given, the operator is asked once for direction, things to avoid and optional references, and "explore freely" is a valid answer. The operator's words go into `handoff.inputs.client_direction`, declared in the skill and planner contract. Every brief keeps the hard requirements and avoids and reads the softer direction its own way. The variant-01 baseline rule is removed (`variant-planner.md:142-149`). A reference URL alone never means re-skin. Conflicting requirements are clarified before planning. Foreclosed: optional-only guidance (G1-B), variant-01 baseline (G1-C).

## Operator addition (industry bounds)
Operator 2026-09-23: "One more thing, when the agent explores freely, it has to explore within industry standards. So it shouldn't be building agency type layouts for a medical aesthetics company, for example."

- Free exploration (including "explore freely") stays inside the client's industry norms. The planner keeps its web research of the industry (`variant-planner.md:97-109`, Step 4). It turns that research into a short industry frame covering what visitors of this industry expect: tone, key sections, trust and booking patterns, and layout types that don't fit (for example agency or portfolio-style experimental layouts for a medical clinic). Every brief follows the frame, and variety happens inside it.
- The frame is researched per job, not taken from a fixed industry table. This keeps the chart's lock ("no hardcoded design") and Q3-A's deletion of the industry-fit table.
- The P2 review treats the frame's shared conventions like G1 hard requirements: sharing them is not a repeat that needs repair.
