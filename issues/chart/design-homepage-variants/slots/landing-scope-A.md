# Landing scope, slot A

## Findings
- The landing route is `prep/variant-planner → validation/above-the-fold → validation/mobile-first` (`design-create-mockup/SKILL.md:183-186`). No build subroutine is on it, yet the blueprint expects `variant-01..07-[style].html` (`advertising-landing-page.md:497`). The builds happen off-contract in the skill agent's own context.
- variant-planner is the DNA selector. Q1-A deletes DNA, so the landing route breaks unless it moves to the new planner.
- The blueprint already has Lens client review and an impeccable audit phase, the same slots P1-P3 rework on the website blueprints.

## L1
- A (recommended): same process. Landing uses the new planner (one loose brief per variant) and one isolated worker per variant. Its own conversion checks (above-the-fold, single primary CTA, mobile-first) stay as functional checks. One process, no second planner to maintain.
- B: keep a separate landing planner. More moving parts, and it still needs rewriting because DNA is gone.

## L2
- A (recommended): 3, same as homepage. Isolated workers make each variant cost a full worker, and the client picks one. The copy A/B variants are a separate thing and stay.
- B: keep 7-10. More options for the client, about 3x the cost, and more sameness risk.

## L3
- A (recommended): all of them apply. Motion, fonts, trim and review are properties of the variant process, not of the website blueprint. Landing's above-the-fold and mobile-first checks fold into P1's rendered review.
- B: only DNA removal and the planner. Motion, fonts and review stay as they are for landing.
