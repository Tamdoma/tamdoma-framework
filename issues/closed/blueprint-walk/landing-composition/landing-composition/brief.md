# Brief: landing-composition

## What
design-create-compositions has a landing route. Page planning takes the page set from the census of landing-census instead of IA, keeps component inventory, batching and the composer manifest, and plans one CUSTOM base page and the legal pages as SECONDARY. Routes come from the existing offer route calculation in `reserve-offer.ts`, shared as a pure function called with the bound offer slug, so composition never reserves (A,B). Gate 0, Gate 12 and extraction prep take the same census: Gate 0 and extraction through the existing family rule, Gate 12 through a census input to its checker, so landing links and fragments resolve without IA or route frontmatter (A,B). The landing route requires no IA file and no writer manifest, and website routes are unchanged. This leaf consumes the census, the route-aware drafting of receiving-contract-draft, the fresh copy recordings of landing-copy-sequence, the capture entry of phase-capture, and the state-aware component loader of check-accuracy's component-loader leaf (#276), which lets Gate 12 read a producer map whose unbuilt entries have empty paths (A,B).

## Why
Composition maps require `ia_path` and a write-content manifest that the landing walk never produces (`design-create-compositions/SKILL.md:50`, `:184`, `:194`, `page-planner.md:11`, `:53`), so every landing run blocks there (#273). Gate 0 and extraction prep read the same manifest (`composition-validator.md:63`, `:67`, `dev-build-astro/subroutines/prep/compute-content-batch-assignments.md:83`, `:95`), and Gate 12 finds routes only in writer frontmatter or IA (`check-candidate-bindings.js:228-238`).

## Done-criteria
1. A resolver draft for advertising-landing-page composition-maps passes admission with no IA file and no writer manifest.
2. A real composition run on the fresh copy from landing-copy-sequence, captured through phase-capture, plans the base page as CUSTOM and the legal pages as SECONDARY on the offer routes, and Gate 0 and Gate 12 pass on its output. The recording names the copy recording it consumed (A,B).
3. Gate 12 resolves a link to a known landing or legal route and fails a broken link or fragment (A,B).
4. Extraction prep assigns the landing pages through the family rule from the same census.
5. A missing base page or section sequence halts naming it.
6. Reservation writes the same routes as before for the same slug and variants (A).
7. The recorded website composition (stage 2) and extraction keep their results.
