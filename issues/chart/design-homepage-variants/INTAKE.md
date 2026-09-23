# Intake: design-homepage-variants

## Scope
Website blueprint design phases (local-business, national-brand, ecommerce, advertising-landing-page): remove Design DNA, stop homepage variants from repeating, cut wasted context, add real motion design, prove the result with an end-to-end run producing 3-4 homepage variants for a medical aesthetics company (injectables and lasers). Model/effort work is the sibling chart `opus-effort-tiers`.

## Provenance
- Operator: /chart-issues note 2026-09-23
- Operator: mid-turn addition 2026-09-23
- Operator: round-1 reply 2026-09-23 (pasted motion techniques kept at sources/motion-techniques.md)
- Operator: mid-round correction 2026-09-23 (applies to every fork)
- Operator: E2E correction 2026-09-23 (context-trim round)

## Source: operator 2026-09-23 note
I want you to look at the design phases For all website blueprints. This is something I don't like. I don't like the design DNA file, so we need to remove it. On the other hand, maybe we need to revamp the design system as well, not to be restrictive. Or maybe it's not as restrictive as I think. What we always get from the client is the color palette, sually, the logo, and that's basically it. Even the typography we get from the client. Everything else is up to us when we build websites. Right now, having the design DNA is very restrictive Because all of the designs repeat themselves consistently. I need you to think hard about this problem. How can we make it more elegant, simple, that doesn't waste that many tokens while also getting great variations for the homepage? How can we simplify the process the phase of creating the homepage variations So that we get the best that the model can output. I'm also doing this change because of Claude Opus 5.5. So look it up, what its strengths are. Another chart is using Opus 5.5 everywhere inside of the skills, but with different efforts. We need to come up with different efforts for different types of work based on recommendations.

## Source: operator 2026-09-23 mid-turn addition
The chart also has to contain E to E testing by creating one specific type of homepage, let's say three to four design variations, for a medical aesthetics company that focuses on injectables and lasers.

## Source: operator 2026-09-23 round-1 reply
s1 - That was a mistake. I thought maybe we needed to create another chart, which is what you proposed anyways. | 1a | 2a | 3 - I agree with your recommendation, but what is the planner, and where does it come into play? Also, motion is very very important. We don't have any motion design inside. This is an example of motion design techniques: [pasted block, verbatim in sources/motion-techniques.md] , do we need a library for that? If yes, we should also expand it? Or should we maybe let the agent come up with motion design techniques on its own every time? | 4a

## Source: operator 2026-09-23 mid-round correction
no hardcoding for design, Every library and instruction has to be loose enough so that the creativity of the model can come out.

## Source: operator 2026-09-23 E2E correction
let's not do the 3 test variations inside of the lifecycle. I'm using different models for the buildout. I'll give it to you here, so you can mimic it, because I'm using you as the model (Claude Opus 5.5).

## Agent findings
Opening maps: slots/map-A.md, slots/map-B.md, merged slots/map-merged.md, rebuttal slots/map-rebuttal-B.md. Key mechanisms: mandatory one-to-one reference fidelity (`design-create-mockup/kit/contracts.md:59-67`), all variants in one batch context (`units_per_agent_per_round: 8`), pooled slots strip worker model/effort (`inject-context.ts:222-238`, `meta-batch-slot-1/SKILL.md`), design-system aesthetic prose contradicting its boundary (`design-create-design-system/SKILL.md:114-150` vs `:152`), variant count 7-10 vs 3 vs 5, build motion capped to five reveal effects (`_shared/libraries/motion-vocabulary/README.md`).
