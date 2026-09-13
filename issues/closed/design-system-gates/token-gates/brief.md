# Brief: token-gates

## What
Gate surface_foreground in brand-tokens and re-run the contrast gate on targeted palette changes.

## Why
Intake A85, A95. `design-create-design-system/subroutines/finalize/brand-tokens.md` never checks `surface_foreground`, and `targeted/apply-change.md` can rewrite the palette without re-running contrast.

## Done-criteria
1. `finalize/brand-tokens.md` fails when any surface token lacks a paired foreground meeting the contrast rule in `tokens/color-system.md`.
2. `targeted/apply-change.md` re-runs the contrast gate and rewrites `contrast_verified` whenever a color token changes.
3. Fixtures: a token set missing a foreground fails; a targeted palette change without re-verification fails; both pass when corrected.
