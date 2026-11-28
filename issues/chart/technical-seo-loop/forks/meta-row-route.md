# Targeted meta row change (#938)

## Question

The seed decision (taken) asks for "a targeted meta change path that edits named rows in `meta-mapping.md` without regenerating the whole plan". It leaves open the route's shape, inputs, who writes the file, which fields, and whether the built site needs a second edit.

Research: better-than-training · `skills/test-audit-technical-seo/SKILL.md` routes (no targeted route); `skills/_shared/subroutines/targeted/apply-change.md` (focused-change skeleton used by 10 skills); `hooks/infrastructure/subroutine-registry.ts` `resolveReceivingManifest` and charting proof P4; `skills/_shared/libraries/meta-slice/meta-mapping.js` `parseMetaMapping` (the Quick Reference row wins; page blocks and the summary are separate copies); `skills/test-verify/scripts/meta-plan-summary.js`; `skills/dev-build-astro/scripts/build-entry.ts` and `hooks/tests/page-data-build-entry.test.ts` (a row edit reaches the built page) · the route can carry only its own inputs, and the file holds each value in up to three places · it made "route plus a script that writes all three places" the recommendation.

- 5a (recommended) Route `apply-change: [targeted/apply-change]` on test-audit-technical-seo; a thin wrapper over the shared skeleton requiring only `meta_mapping_path`; the objective names the rows; the worker writes the new title, description or H1 text and passes `{route, field, value}` edits to one script that rewrites the Quick Reference cell, the matching page-block cell with its character count, and the summary (regenerated through `meta-plan-summary.js`), fails on an unknown route, and leaves every other byte unchanged. The script is the only writer of the mapping in this route. The next build reads the plan, so no site file is edited.
- 5b Same route, the worker edits the file with `Write`. Less code; block and summary drift silently because the parser reads only the row, and "every other row byte-identical" rests on a model.

Pitfalls avoided: the second project's refusal (the route's subroutine declares no page plan or wireframes, P4); drift between row, block and summary (one script writes all three); untouched rows changing (by construction, tested); a title edit dropping the plan keyword where no page plan exists (the route runs the plan check only when `page_plan_path` is supplied and the log says when it was not); SKILL.md near its 500-line cap (about 5 lines); context-loading registration (the route's subroutine is listed where the skill lists the others).

Reply `5a`.

Challenge check: B asks for one paid recorded run of the route to show the worker calls the script rather than editing the file. Answer: whether the worker follows its subroutine is wiring through a model stage; the route admission, the script and the build link are proven without a model, and the leaf states that the worker's script call stays unproven (C agrees, rebuttal 5). Fields: all three cells of a row (the decision says "meta rows"; the second project needed titles and H1s).

### Carries

Lock: forks/seed-938.md `## Taken` (bullet 1 is consumer work for that walk; `Not in scope:` regenerating all titles and descriptions). Signposts 1a, 4a (no consumer live state), 5a.

## Findings

Merged notes F5; map-rebuttal-B.md R4; map-rebuttal-C.md 5; charting-proofs.md P4. Finding against the decision: none.

## Taken

A's pick under full autopilot, not operator words: 5a. Reason: signposts 1 (one writer, one home) and 5 (deterministic proof); the decision's "edits named rows" is made true by construction. Rejected: 5b (silent drift), steering planning routes by objective (refused without a page plan), letting another skill write the file (breaks ownership), syncing a site data file (two homes; the build reads the plan). Standing dissent: B (one paid recorded run).

Correction 2026-11-28 (A's, leaf review B V14 V16, C 3b 3c; the pick stands): `meta-plan-summary.js` prints JSON and writes no table, and recorded `## Summary` tables have three column sets, so the script updates the route's existing summary cells by header and prints `plan_violations` for the log, and a file without `## Summary` gets none. `check-seo-plan.ts` needs all four flags, so the plan check runs only when page plan, wireframes and business data are all supplied; otherwise the log says it did not run.
