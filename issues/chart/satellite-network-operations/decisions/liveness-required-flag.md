# Wire or remove `liveness_check_required`?

## Question
Report liveness-propagation-race: the boolean is declared in the deploy contract, the config schema, both examples and the fixture, and read by no code.

### Carries
Leaf liveness-settle.

## Findings
(A) Remove it. Nothing reads it, the settle step plus configurable attempts make the gate pass in the common case, and the gate must stay mandatory. (B) Operator choice: wiring it gives a documented escape hatch.

## Resolution
Operator 2026-09-13: "3a". Remove the flag everywhere; the gate stays mandatory. Foreclosed: wiring the flag as an escape hatch.
