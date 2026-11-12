# Rebuttal: review-capture (slot C)

Disagreements only. Evidence tier is this repo, read 2026-11-12, unless named.

## Verified at HEAD
- None.

## Mechanisms
- None.

## Options
- Attribution: "Renderer `:where()` nowrap: rejected by B,C,D" with rail, override and clipping reasons. My map-C F6 floated a `:where()` default as viable and picked the site-design unit instruction instead; the listed rejection reasons are not lines I wrote. Change: tag the rejection B,D, tag C only "unit instruction alongside the measure". My current position is at differ 1 below.
- Scope: the settle bullet says "before every screenshot and every state read" (A,B,C,D). My F1 and L1 said screenshots and the header measure. Change: settle before screenshots and layout or visibility reads, not as a blanket precondition of the interactive proofs in `captureMenuOpen` (Tab-walk, tap-close), which judge live behavior. Source: map-C F1, L1; `.claude/skills/_shared/libraries/page-measure.mjs` `captureMenuOpen`.
- Correction to my own F4, carried in the fact-or-block bullet as "no code block": calling the reported-fact route "no gate change" was wrong, per differ 3.

## Pitfalls
- Attribution: "Motion inventory and reduced-motion visibility must still report after settling (B,C)". I wrote only that `EXPR_MOTION` stays because it does a different job (map-C R2). The reduced-motion visibility timing point is not mine. Change: tag that half to its author; the inventory half holds anyway because `EXPR_MOTION` also reads computed `animationName`, which `finish()` does not erase.

## Split proposals
- None. The merged text already carries D's dependency, which only arises under the B,D element scope; under my scope at differ 5 the two leaves stay independent.

## Where slots differ: current positions
1. Against a renderer `:where()` nowrap default, for measure plus reported fact: a rail label wrapping between words is a decided pass (`issues/closed/satellite-nav-contract/package-desktop-nav/brief.md` item 5, read 2026-11-12), and a global nowrap would break that decision.
2. Infinite animations: leave running (now with A,D; I withdraw cancel). A loop has no resting state, and cancelling to its first frame invents a state no visitor settles in, one that can itself be opacity 0. Finish finite effects only.
3. Needs N4 (now with D,A): the rubric enumerates its P1 fail conditions (`.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`, "P1 fails that page at that width on any of:" and "fail their P1 entry on:", read 2026-11-12), so a reviewer sentence failing wrapped labels changes what blocks even with no code change. The N4 item must name that exact sentence.
4. Elements: whole chrome root minus brand (now with B,D) while the field is a reported fact, because it reaches the CTA with no new producer hook; if the field ever becomes a code block, narrow it to the nav item set first.
5. Open phone menu links: exclude (with A). Stacked panel links wrapping across lines is normal, no harm was reported there, and including them buys noise plus D's settle-first dependency.
6. Producer instruction: keep the one site-design sentence (with D), scoped to the inline bar and CTA at desktop width so it does not contradict the rail pass; repairing one package at a time does not stop the next package.
