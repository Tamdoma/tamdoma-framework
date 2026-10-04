# Fork: component-build split (W1)

## Question
Which blueprint phase owns each dev-build-astro job, so each phase's route lists only its own subroutines?

## Carries
- Taken in forks/routeless-phases.md Q7 7a. Operator 2026-10-04: "7a - make sure that all those are individual subroutines, too. That is too many steps for one thing."
- Every job is its own subroutine. Existing: font-setup, plugin-dependency-setup, mockup-analysis, component-library-analysis, component-build, media-asset-integration, image-prop-wiring, team-data-integration, verification-gates, build-verify. To extract from whole-skill-default.md by moving text, not rewording: Setup, Tailwind setup, Content Collections, Layouts, Islands.
- Until this lands, development-component-build keeps `default` (207K, delivered in full by paging). Open defect: it is told to run the whole build while development-data-extraction runs in parallel.

## Open
- Q9 Owner phase and order for each of the 15 jobs, on fresh, resumed and offer-scoped runs. Evidence needed: one real component-build run log, and a read of finalize/page-assembly-finalize (84.8K) and finalize/content-extraction-finalize for jobs they already repeat.
- Q10 Whether mockup-analysis belongs in the route: it needs `mockup_path` (`mockup-analysis.md:9-10,30`), unchecked in the component-build handoff.
- Q11 Fidelity checks: the strict check exists in `verification-gates.md:128-137`, but that file also carries post-build work and 9 libraries (163K as a route). Split it or route only the applicable part.

## Round (2026-10-04)

Views: slots/cbsplit-A.md, cbsplit-B.md, cbsplit-C.md. Merge and rebuttals: slots/cbsplit-merged.md ("After rebuttals"), cbsplit-rebuttal-B.md, cbsplit-rebuttal-C.md.

Presented to the operator:
- Q9 owner table. 9a: prep = environment-check, setup, tailwind-setup, font-setup, content-collections, offer-reservation, shared-data-prepass, compute-content-batch-assignments. build = component-library-analysis, content-rendering-helpers (new, whole default :858-998), component-build, islands, fidelity gate. efin = content-extraction-finalize split so completion, media, image-prop-wiring, team, coverage run once each in that order. aprep = plugin-dependency-setup, layouts (with mount lines 763-764), pre-page gate, compute-batch-assignments. afin = page-assembly-finalize, build-verify, post-build gate. 9b: B's variant (font and plugin in build, mount lines as a seventh subroutine).
- Q10 mockup-analysis stays in `default` only (A,B,C).
- Q11 split verification-gates into three gate subroutines. Prohibitions as a library for the writing routes, the rest with the post-build gate (11a), or all with the post-build gate (11b).
- Q16 resume and offer wording: offer skip sentences here, rest to skill-model-rewrite (16a), or all here (16b).
- Fog (not asked yet): who mounts `Analytics.astro` into BaseLayout. Needs a read of the arch-create-analytics-config apply phases first.

## Answer

Operator 2026-10-04: "9a | 10a | 11a | 16a"

- Q9 9a. Routes, in order:
  - data-extraction-prep: environment-check, setup, tailwind-setup, font-setup, content-collections, offer-reservation, shared-data-prepass, compute-content-batch-assignments.
  - component-build: component-library-analysis, content-rendering-helpers (whole default :858-998), component-build, islands, fidelity gate.
  - data-extraction-finalize: content-extraction-finalize split by moving text into once-each steps: completion check, media-asset-integration, image-prop-wiring, team-data-integration, coverage.
  - page-assembly-prep: plugin-dependency-setup, layouts (with whole default :763-764 mount lines moved in), pre-page gate, compute-batch-assignments.
  - page-assembly-finalize: page-assembly-finalize, build-verify, post-build gate.
  - New subroutines move text from whole-skill-default.md: setup :232-265, tailwind-setup :749-771 without :763-764, content-collections :772-781, layouts :999-1042 plus :763-764, islands :1043-1081, content-rendering-helpers :858-998. Tailwind's font step and "Load: `font-setup.md`" pointer leave Tailwind so font-setup runs once. `default` lists the new subroutines in place of the moved text. `SKILL.md:490-492` changes in the same commit.
  - The same split applies to every blueprint with the routeless component-build phase (advertising-landing-page, `_template.md`).
- Q10 10a. mockup-analysis only in `default`.
- Q11 11a. verification-gates splits into fidelity (component-build), pre-page (page-assembly-prep), post-build (page-assembly-finalize). Composition parity `:144-146` early, `:147-151` post-build. Prohibitions `:455-end` become a library mapped to component-build and the page-assembly worker. Output, hook gates and recovery (`:333-454`) go with the post-build gate. Each gate gets its own library list.
- Q16 16a. One offer-run skip sentence each in tailwind-setup and layouts, restating `font-setup.md:61,63`. Other resume and offer wording goes to skill-model-rewrite.
- Held disagreement (B): fonts and plugins in component-build, mount lines as a seventh subroutine, all resume and offer wording here.
