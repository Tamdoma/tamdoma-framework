# Brief: component-build-split

## What
dev-build-astro's whole-build jobs become individual subroutines, moved without rewording out of `whole-skill-default.md`. Each blueprint phase's route then lists only its own jobs in the 9a order. `verification-gates` splits into three gates plus a prohibitions library. `development-component-build` names `route: component-build` in every blueprint that has it.

## Why
`development-component-build` gets the 207K whole-skill default and is told to run the entire 18-phase build while `development-data-extraction` runs in parallel. Five jobs (Setup, Tailwind setup, Content Collections, Layouts, Islands) exist only inside that default, so no narrow route can carry them today.

## Done-criteria
1. New subroutines setup, tailwind-setup, content-collections, layouts, islands and content-rendering-helpers hold the text moved from the 9a line ranges of `whole-skill-default.md`. Layouts includes the moved mount lines `:763-764`. Tailwind no longer carries the font step or its `font-setup.md` pointer. `default` lists the new subroutines where the text was.
2. The routes data-extraction-prep, component-build, data-extraction-finalize, page-assembly-prep and page-assembly-finalize list exactly the 9a subroutines in 9a order. content-extraction-finalize is split into once-each steps. mockup-analysis appears only in `default`.
3. `verification-gates` is replaced by fidelity, pre-page and post-build gate subroutines, each with its own library list. The prohibitions become a library mapped to component-build and the page-assembly worker.
4. `development-component-build` names `route: component-build` in local-business, national-brand, ecommerce, advertising-landing-page and `_template.md`, replacing any explicit `route: default`.
5. `common-boilerplate.md:87` allows an entry to end itself through its own written guard and requires logging it. setup and `prep/offer-reservation` use that guard. tailwind-setup and layouts each carry one offer-run skip sentence restating `font-setup.md:61,63`. `SKILL.md:490-492` matches.
6. An ownership record in the skill assigns each subroutine to its blueprint phase for fresh, resumed and offer-scoped runs. Each row says whether it rests on the D&R run logs or on the skill text. (A,B,C)
