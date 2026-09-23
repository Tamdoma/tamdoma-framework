# Landing scope, merged (A + B)

## Findings
- F37 Landing is already in scope. INTAKE names advertising-landing-page, and Q4-A fixes 3 variants in all four blueprints (`forks/exploration-freedom.md:26`). L2 is already answered and drops from the round. (B; A agrees)
- F38 The landing route shares the DNA planner (`design-create-mockup/SKILL.md:183-186`, `prep/variant-planner.md:111-138`). It cannot stay unchanged once DNA is deleted. (both)
- F39 The route runs preview validators right after prep, with no build step between, while the blueprint expects 7 built HTML files (`advertising-landing-page.md:497`) and the validators require a Cloudflare preview with a static fallback (`validation/above-the-fold.md:10,18,32-50`, `validation/mobile-first.md:10,18,32-50`). Contract mismatch, not an observed failed run. (both, B adds the preview detail)
- F40 Landing brings real business inputs: approved copy, headline/CTA alternatives, legal copy and form mapping (`advertising-landing-page.md:439-457,490-494`). Rule of One means one CTA action, not one button (`write-draft-landing-copy/subroutines/validation/rule-of-one.md:5,24`). (B)
- F41 The coverage verifier pairs every variant with the same writer copy (`_shared/libraries/mockup-paragraph-coverage/scripts/lib/pairing.ts:18-25`). Per-variant copy choices are not modelled. (B)

## L1 · Same process or own route
- A (recommended, both): landing uses the shared planner, 3 isolated workers and the shared review path. Its briefs carry the audience, offer, conversion action, approved copy and form intent. The prep-then-preview-validator route is removed, and its useful checks (clear first screen, one conversion action, mobile use) move into P1's rendered review.
- B: keep a thin `landing-variants` route name that calls the same new process. Only worth it if something still calls that name.

## L3 · Which taken forks apply
- A (recommended, both): all of M1-M4, T1-T4, K1-K5 and P1-P3, with no landing exception. Remove the old landing prose that fixes spacing/form/button tokens, 7-10 layouts and static-fallback previews. No forced nav removal, fixed hero or animation cap.
- B: landing keeps its own versions of those rules. Duplicate ownership without an operator reason.

## L4 · Copy per variant (new, B)
- A (recommended, B): all 3 variants use the same approved primary copy and CTA wording. Headline/CTA alternatives stay for a later copy decision. Keeps the comparison visual-only and leaves the coverage verifier unchanged.
- B: each brief may pick approved alternatives, with an exact per-variant copy map the coverage check reads. More testing, needs verifier work.
- Never: stuffing every alternative onto a page to pass coverage, or silently paraphrasing.

## Rebuttal resolution (slots/landing-scope-rebuttal-B.md)
No disagreements.
