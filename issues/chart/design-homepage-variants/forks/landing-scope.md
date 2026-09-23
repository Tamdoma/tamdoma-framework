# Landing scope

## Question
Fog promoted after e2e-proof: "Whether landing-variants (advertising-landing-page) takes the same brief model or keeps its own route."

L1 · Does advertising-landing-page adopt the new variant process (one loose brief per variant, one isolated worker each), or keep its own route?
L2 · How many landing variants: keep 7-10, or 3 like the homepage (Q4-A)?
L3 · Which taken forks apply to the landing route: motion (M1-M4), client fonts (T1-T4), context trim (K1-K5), pre-selection review (P1-P3)?
L4 · Do all 3 variants use the same approved copy, or may each pick headline/CTA alternatives?

### Carries
- Lock: no hardcoded design; libraries and instructions stay loose.
- exploration-freedom Q1-Q4 taken: DNA deleted, one planner brief per variant, 3 variants, one worker each.
- The landing route shares `prep/variant-planner` (`.claude/skills/design-create-mockup/SKILL.md:183-186`), which is the DNA selector (`subroutines/prep/variant-planner.md:111-135`). Deleting DNA changes this route whether or not it is in scope.
- Blueprint: `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:40-57,486-515` (7-10 variants, above-the-fold and mobile-first validators, Lens client review).

## Findings
Full round: slots/landing-scope-A.md, slots/landing-scope-B.md, slots/landing-scope-merged.md (F37-F41), slots/landing-scope-rebuttal-B.md.
- L2 already answered by exploration-freedom Q4-A (3 variants in all four blueprints). Dropped from the round.
- L4 added by B.

## Taken
Operator 2026-09-23: "1a - same process | 3a | 4a"

- L1-A: advertising-landing-page uses the shared planner, 3 isolated workers and the shared review path. Briefs carry audience, offer, conversion action, approved copy and form intent. The prep-then-preview-validator `landing-variants` route is removed; its useful checks (clear first screen, one conversion action, mobile use) move into P1's rendered review. Foreclosed: thin route alias (B).
- L2: already answered by exploration-freedom Q4-A (3 variants).
- L3-A: M1-M4, T1-T4, K1-K5 and P1-P3 apply to landing with no exception. Old landing prose fixing spacing/form/button tokens, 7-10 layouts and static-fallback previews is removed. No forced nav removal, fixed hero or animation cap. Foreclosed: landing-specific policies (B).
- L4-A: all 3 variants use the same approved primary copy and CTA wording. Headline/CTA alternatives stay for a later copy decision. Coverage verifier unchanged. Never stuff all alternatives onto a page or paraphrase. Foreclosed: per-variant copy map (B).
