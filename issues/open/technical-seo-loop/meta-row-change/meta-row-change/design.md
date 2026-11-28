# Design: meta-row-change

## Binding decisions, verbatim

### Seed decision #938 (/home/ivan/Work/infra/tamdoma/framework/issues/chart/technical-seo-loop/forks/seed-938.md, `## Taken`, copied whole)

## Operator decision (Ivan Juras, 2026-11-27)

- For this walk, fix only the 9 writer page frontmatter descriptions that still say "guaranteed" (cheshire, darien, brookfield, greenwich, plymouth, wallingford, ant-control, rodent-control, home-protection-plan). Leave `meta-mapping.md` untouched. Do not regenerate the SEO plan.
- The framework needs a step that can fix single meta rows: a targeted meta change path that edits named rows in `meta-mapping.md` without regenerating the whole plan.

Not in scope: regenerating all titles and descriptions to remove one claim.


seed decision from Tamdoma/tamdoma-framework#938, taken at import on 2026-11-28, not asked, decided by ivanjuras

### Targeted meta row change (/home/ivan/Work/infra/tamdoma/framework/issues/chart/technical-seo-loop/forks/meta-row-route.md, `## Taken` and chosen option)

- 5a (recommended) Route `apply-change: [targeted/apply-change]` on test-audit-technical-seo; a thin wrapper over the shared skeleton requiring only `meta_mapping_path`; the objective names the rows; the worker writes the new title, description or H1 text and passes `{route, field, value}` edits to one script that rewrites the Quick Reference cell, the matching page-block cell with its character count, and the summary (regenerated through `meta-plan-summary.js`), fails on an unknown route, and leaves every other byte unchanged. The script is the only writer of the mapping in this route. The next build reads the plan, so no site file is edited.

Pitfalls avoided (binding): the second project's refusal (the route's subroutine declares no page plan or wireframes, P4); drift between row, block and summary (one script writes all three); untouched rows changing (by construction, tested); a title edit dropping the plan keyword where no page plan exists (the route runs the plan check only when `page_plan_path` is supplied and the log says when it was not); SKILL.md near its 500-line cap (about 5 lines); context-loading registration (the route's subroutine is listed where the skill lists the others).

A's pick under full autopilot, not operator words: 5a. Reason: signposts 1 (one writer, one home) and 5 (deterministic proof); the decision's "edits named rows" is made true by construction. Rejected: 5b (silent drift), steering planning routes by objective (refused without a page plan), letting another skill write the file (breaks ownership), syncing a site data file (two homes; the build reads the plan). Standing dissent: B (one paid recorded run).

### Signposts (/home/ivan/Work/infra/tamdoma/framework/issues/chart/technical-seo-loop/forks/signposts.md, `## Taken`, items that apply)

- 1a: one home per fact; fix once at the layer that owns the invariant; a deterministic test at the real boundary over fixtures; new walks only.
- 4a: the nine Yale descriptions and the second project's `meta-lookup.json` are consumer work (seed bullet 1), recorded only.
- 5a: done-criteria over local fixtures.

/home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Interpretation: the edit has one right answer per input, so a script owns it and gets a fixture test; byte-identity of untouched content is a property of the script, not of a model. The route's admission is proven with the real resolver. The worker's choice of new wording is a model choice the operator reads; that it calls the script is wiring through a model stage, stated as unproven rather than bought with a paid recording.

### Correction to A's Taken (meta-row-route.md `## Taken`, 2026-11-28, leaf review)

A's own pick, corrected under autopilot; the pick (one script writes row, block and summary) stands (B,C). `meta-plan-summary.js` prints JSON (`{plan, plan_violations, rendered}`) and writes no table, and the three recorded `## Summary` tables have three column sets, so "regenerated through `meta-plan-summary.js`" becomes: the script updates the route's existing summary cells by header and prints `plan_violations` for the log; a file without `## Summary` gets none (B V14, C 3b). `check-seo-plan.ts` needs `--plan`, `--wireframes`, `--business` and `--deliverables`, so the plan check runs only when page plan, wireframes and business data are all supplied (B V16, C 3c).

## Held disagreements

- not a decision, the decision stands. Against 5a's "no recording": B holds that one paid recorded run of the route is needed to show the worker calls the script rather than editing the file. Fact: without it, a worker that edits with `Edit` passes the script and admission tests and brings back drift. Consequence: the wrapper's rule is read, not observed. Raised by B (map-rebuttal-B.md R4, lower weight; asks at least that the subroutine forbid `Edit` on the mapping, which done-criterion 3 carries). State: unanswered (A's pick under autopilot).

## Leaf architecture

- Owned: `.claude/skills/test-audit-technical-seo/SKILL.md` routes map (one route line), `## Subroutines` catalog (one row) and `context_loading.targets.subroutines` (one entry) (B,C); `.claude/hooks/tests/context-loading-coverage.md` (C); new `subroutines/targeted/apply-change.md` wrapper (precedent: `skills/write-content/subroutines/targeted/apply-change.md`, 46 lines); new row-edit script and its test under the skill; one case in `.claude/hooks/tests/handoff-resolver.test.ts` and one in `.claude/hooks/tests/validate-handoff-schema.test.ts` (B).
- Reused: `_shared/libraries/meta-slice/meta-mapping.js` `parseMetaMapping` (Quick Reference row wins; read-back check); `test-verify/scripts/meta-plan-summary.js` (summary regeneration).
- Charting proof (/home/ivan/Work/infra/tamdoma/framework/issues/chart/technical-seo-loop/forks/charting-proofs.md P4, corrected 2026-11-28): `resolveReceivingManifest` (`hooks/infrastructure/subroutine-registry.ts`) takes the route's first subroutine's `inputs`, so a wrapper declaring only `meta_mapping_path` is not asked for a page plan or wireframes; `outputs.deliverable_dir` is still required per skill `output-type` (B,C); the planning-local route reproduces the missing page plan and wireframes; the second project's block came from handoff schema validation, which the draft does not run (B).
- Consumers: `dev-build-astro/scripts/build-entry.ts` `--meta-mapping` (the build reads the plan since e5229aeda3; `hooks/tests/page-data-build-entry.test.ts` shows a row value reaches the built page); test-verify meta slice.
- Open for the plan: the script's input shape (argument list or a small JSON file of edits); where the write guard's `outputs.deliverable_dir` window places the mapping for the forked worker (the mapping's own folder).
- Off route: the nine Yale descriptions and `meta-lookup.json` (consumer work).
