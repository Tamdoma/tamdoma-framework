# Brief: substrate-verify-route

## What
test-verify gains a `substrate-coverage` route with one new subroutine `verify/substrate-coverage`, and the journey-strategy-audit phase `r0-substrate-verify` names it.

## Why
`r0-substrate-verify` has no route, so it gets test-verify's default render, image, meta and nav checks, which do not verify a substrate. The blueprint text says verification is resolved at execution time, which is the skippable step the destination forbids.

## Done-criteria
1. test-verify's `routes:` has `substrate-coverage: [verify/substrate-coverage]` with libraries `audience-concept-substrate.md` and `input-distillation.md`.
2. The subroutine checks the X1 list: slots, provenance, measured data, labeling, fork seeds, the producer's `source-choice.json` and `## Capabilities` carry, and the six diffusion fields, covering every quoted claim and figure, with no exact-word checks and no diffusion-curve output.
3. `r0-substrate-verify` in `journey-strategy-audit.md` names `route: substrate-coverage`, and the injector delivers that route to it.
4. `journey-strategy-audit.md:188,378` and `test-audit-journey-strategy/SKILL.md:262` no longer say verification intent is resolved at execution time.
