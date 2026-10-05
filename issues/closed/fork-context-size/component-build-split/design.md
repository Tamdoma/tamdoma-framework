# Design: component-build-split

## Binding decisions, verbatim

Source: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/forks/component-build-split.md`

### Answer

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

Source: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/forks/routeless-phases.md`

### Answer
Operator 2026-10-04: "5a | 6a | 7a - make sure that all those are individual subroutines, too. That is too many steps for one thing. Or am I misunderstanding this? Eli, and explain to me. | 8a - this is a must. Also, eli explain: a route is just a set of subroutines that need to be loaded for that particular phase, right? I just need to upgrade my mental model |"
- Q5 5a: commit check in contracts-verify blueprint coverage, asserted from hooks/tests/contracts-verify.test.ts inside hooks:verify, covering raw blueprints, extensions, templates and composed phases. Handoff validation refuses a blueprint phase with no route before the fork starts, even when `handoff.route` is set. Silent `default` fallback removed from inject-context, subroutine-registry and validate-log-route; skill-shape-contract.md:88,100 and handoff-schema.md:162 updated. Direct mode and batch skills exempt. Explicit `route: default` allowed. Unknown routes error everywhere.
- Q6 6a: rows W2-W6, N1, N2, N5, N6, N7 as in slots/routeless-merged.md (After rebuttals). N3, N4 in Fog.
- Q7 7a plus operator addition: every job the whole-skill build does becomes its own subroutine. Existing: font-setup, plugin-dependency-setup, mockup-analysis, component-library-analysis, component-build, media-asset-integration, image-prop-wiring, team-data-integration, verification-gates, build-verify. To extract from whole-skill-default.md (move, no rewrite): Setup, Tailwind setup, Content Collections, Layouts, Islands. Then an ownership record assigns each subroutine to a blueprint phase (fresh, resumed, offer-scoped runs, one real run log as evidence), and routes are built from it. Until it lands, component-build keeps `default` (207K) and the parallel whole-build defect is recorded open. Owner phase per job is fork component-build-split.
- Q8 8a ("this is a must"): inserted extension phases move `subroutines:` to `route:`; the extension validator then rejects phase-level `subroutines:`. Contributions are fork 5.

Source: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/forks/leftover-owners.md`

### Answer, part 1 (2026-10-04)

Operator: "24a | 25a | 26 - Analytics is usually added after the website goes live. Check that statement, because your answer mabe doesn't make sense? Challenge me, maybe I just don't understand it | 27a | 28 - look at my 26 question"

- 24a: test-verify route `substrate-coverage` = `[verify/substrate-coverage]`, content per left-merged "After rebuttals" X1. `r0-substrate-verify` names it. Fix `journey-strategy-audit.md:188,378` and `test-audit-journey-strategy/SKILL.md:262`.
- 25a: `fixture-evidence-review` names `route: invariant-adherence`, one injector test asserts it. Docs claim structural route resolution only.
- 27a: four entries in the analytics job, each provider file opens with a written guard on `container.type` that ends the step as not applicable and logs it. One sentence in `common-boilerplate.md:87`: an entry may end itself through its own written guard and must log that. Covers 9a `setup` and `prep/offer-reservation`.
- 26, 28: reopened by the operator. Checked against the blueprint (see Recheck).

### Excluded here

- From routeless: only 7a belongs here (5a, 6a: route-required. 8a: extension-routes).
- From leftover part 1: only 27a's `common-boilerplate.md:87` sentence and its use by setup and offer-reservation belong here. The analytics entries and provider guards are analytics-early-install's. 24a: substrate-verify-route. 25a: extension-routes.
- Held disagreement (B): fonts and plugins in component-build, mount lines as a seventh subroutine, all resume and offer wording here. The operator took 9a and 16a.
- Other resume and offer wording: skill-model-rewrite chart (16a).
- The fresh local-business project run through data-extraction-prep: context-acceptance.

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Text moves, not rewrites: the moved text is byte-identical apart from the stated removals (font step, font pointer, mount lines moving to layouts). A diff check over the moved ranges is the cheapest proof.
- Cheapest sufficient test: injector tests that each blueprint phase resolves to its 9a route and that each route's delivered text holds exactly its subroutines in order. No live run here: context-acceptance runs a fresh project.
- Ownership evidence (B,C): the D&R Maintenance local-business run, project `dr-maintenance`, logs in `/home/ivan/Work/personal/Net Reach Consulting/D & R Maintenance & Office Cleaning/.spec/workspaces/website/logs/development/dev-build-astro/`: `2026-09-09-dr-maintenance-data-extraction-prep.md`, `-component-library-analysis.md`, `-component-build-c1.md`, `-component-build-c2.md`, `-data-extraction-finalize.md`, `2026-09-10-dr-maintenance-page-assembly-prep.md`, `-page-assembly-finalize.md`, with the run history in that project's `.spec/workspaces/website/orchestrator/state.md`. These ran under the old handoff `subroutines` field, so they support the fresh-run column only. Resumed and offer-scoped rows rest on the skill text (`font-setup.md:61,63`) (C). They prove the old run, not the new routes.
- No vanity tests: no test counts subroutines. Tests assert the resolved route per phase.

## Leaf architecture

Owned surfaces: `.claude/skills/dev-build-astro/` (SKILL.md routes and library map, `phases/whole-skill-default.md`, new subroutines, `verification-gates.md` split, `finalize/content-extraction-finalize.md` split, prohibitions library), `common-boilerplate.md:87`, the five blueprints' `development-component-build` route line, injector tests.

Line ranges are from 9a at the chart's inspected revision. If lines have shifted, move the same sections by heading.

Exclusions: no rewording beyond 16a's sentences, no change to analytics (analytics-early-install adds its entries to page-assembly-prep after layouts).

Line references were inspected at framework `89714d0ae`. origin/main was 26 commits ahead at handoff and none of those commits change the cited logic. If a line moved, find the same code by name.

Chart: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/CHART.md`. Peer leaf review: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/slots/leaf-review-B.md`, `leaf-review-C.md`. Tags (A), (B), (C) mark lines changed by that review.
