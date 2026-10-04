# Slot A: component-build split (Q9-Q11)

2026-10-04, framework HEAD 89714d0ae. Sizes are injector output in characters with handoff `{"objective":"measure"}`, measured on a scratch copy with candidate routes added (scratchpad/cbsplit). Today `default` is 207,192.

## Evidence

- E1 Blueprint order (`local-business-website.md:125-180`): data-extraction-prep (route), data-extraction batch, component-build (no route, `parallel-with: development-data-extraction`), data-extraction-finalize (route), foundation-verify, page-assembly-prep (route), page-assembly batch, page-assembly-finalize (route), forms-declaration (route), render-verify.
- E2 The whole-skill DAG (`whole-skill-default.md:130-155`): 5.0 config, then 5.1a collection schema, then extraction and component build in parallel, then 5.2.5 plugin setup (single writer), barrier, then page assembly, then polish.
- E3 D&R 2026-09-09 (state.md round 6, log `dev-build-astro/...-component-build-c1.md`): the orchestrator hand-wrote c1/c2 handoffs whose route was environment-check, font-setup, component-library-analysis, component-build. 86/86 components compiled. The Astro scaffold was done in data-extraction-prep (round 6) and BaseLayout/ProseLayout plus `app.css` surface utilities in page-assembly-prep (round 7). Neither is in those phases' routes. The workers improvised them from the objective.
- E4 `environment-check.md:115-123` says "NO project: proceed to setup", but no route contains a setup subroutine. Setup has no owner outside the whole-skill default.
- E5 `content-extraction-finalize.md:84-117` already runs media-asset-integration (Step 2) and team-data-integration (Step 3).
- E6 image-prop-wiring is referenced by no route or finalize step. It needs the media manifest (finalize) and the component map (component-build).
- E7 `compute-batch-assignments.md:41-47` (page-assembly-prep) halts when no components exist. It is the de facto pre-page gate.
- E8 No code fills `mockup_path`. `handoff-resolver.ts` only resolves `chosen_variant_path` for page-assembly. The blueprint's 4e→5a/5b context list (`local-business-website.md:1373-1388`) has `component_library_path`, not `mockup_path`. `mockup-analysis.md:30` runs only when `mockup_path` is given.

## Q9 Owner table

| # | Job | Owner phase | Position | Needs | Later users | Fresh / resumed / offer |
|---|-----|-------------|----------|-------|-------------|------------------------|
| J1 | environment-check | data-extraction-prep | 1 (already) | project dir | all | decides setup vs skip; resumed skips setup |
| J2 | Setup (new, 232-265) | data-extraction-prep | 2 | J1 verdict | everything | fresh only, skipped when project exists |
| J3 | Tailwind setup (new, 749-771) | data-extraction-prep | 3 | design_system_path | J7, J8, J12 | idempotent, rewrite from tokens on resume |
| J4 | Content Collections (new, 772-781) | data-extraction-prep | 4 | IA template types | data-extraction batch | must precede extraction (DAG 5.1a) |
| — | offer-reservation, shared-data-prepass, content batch assignments | data-extraction-prep | 5-7 (already) | | | unchanged |
| J5 | font-setup | component-build | 1 | design system | components | idempotent |
| J6 | mockup-analysis | none | dropped from blueprint routes | mockup_path (never set, E8) | | stays in `default` only |
| J7 | component-library-analysis | component-build | 2 | component_library_path | J8 | resumed: reports gaps only |
| J8 | component-build | component-build | 3 | J7 map | page assembly | c1/c2 split by batch works today (E3) |
| J9 | Islands (new, 1043-1081) | component-build | 4 | J8 | page assembly | Svelte only, no-op otherwise |
| J10 | media-asset-integration | data-extraction-finalize | inside content-extraction-finalize (E5) | media manifest | J11 | offer-scoped writes already defined |
| J11 | image-prop-wiring | data-extraction-finalize | 2, after content-extraction-finalize | J10, J8 map | render-verify | finalize runs after component-build (E1) |
| J12 | team-data-integration | data-extraction-finalize | inside content-extraction-finalize (E5) | | | already owned |
| J13 | plugin-dependency-setup | page-assembly-prep | 1 | J8 components | page assembly | single writer before the barrier (DAG 5.2.5) |
| J14 | Layouts (new, 999-1042) | page-assembly-prep | 2 | J3, J5 | page assembly | D&R did it here already (E3) |
| — | compute-batch-assignments | page-assembly-prep | 3 (already) | | | unchanged |
| J15 | build-verify | page-assembly-finalize | last | all pages | render-verify | |

Done twice today: J10 and J12 (whole default plus finalize). Never done today in routed phases: J2, J3, J4, J9, J11, J13, J14 (workers improvise from objectives, E3). Under this table every job has one owner. J6 runs nowhere in the blueprint, which matches what D&R actually did.

## Q10

No. Nothing fills `mockup_path` for component-build (E8). The library is the authority (`component-library-analysis.md:106`). Drop mockup-analysis from the routed path and keep it in `default`.

## Q11

Split verification-gates into its three gates plus the prohibitions:
- Gate 1 fidelity (119-179): component-build, but its automated check needs `mockup_path`. Rewrite it against the library, or drop it from the route. Open.
- Gate 2 pre-page (180-211): page-assembly-prep, folded next to E7.
- Gate 3 post-execution (212-332): page-assembly-finalize.
- Prohibitions (455-end): shared rules, belong in the kit or an always-library, not a subroutine.
Routing the whole file adds 57K (cb 123,474 → 180,732) and loads gates that cannot run.

## Routes with sizes

| Route | Subroutines | Size |
|-------|-------------|------|
| component-build | font-setup, component-library-analysis, component-build (+ islands ~1K) | 123,474 |
| data-extraction-prep | today's 4 (+ setup, tailwind, collections ~4.9K) | 65,647 |
| data-extraction-finalize | content-extraction-finalize, image-prop-wiring | 84,397 |
| page-assembly-prep | plugin-dependency-setup, compute-batch-assignments (+ layouts ~1.9K) | 34,722 |
| page-assembly-finalize | page-assembly-finalize, build-verify | 115,527 |

All under 280K. New-subroutine figures are text only. Their library mappings are not chosen yet.

## Pitfalls

- P1 Component-build at 123K is mostly libraries mapped to component-build and component-library-analysis. Fits, but it is cost. Trimming is skill-model-rewrite.
- P2 Moving Setup into data-extraction-prep changes a passing prep (65K, D&R did it by improvisation). Needs an acceptance run on a fresh project.
- P3 `default` must keep working for direct full builds: it should list the new subroutines in place of the moved text, or it loses those steps.
- P4 Unowned whole-skill jobs beyond the 15: Step 0.5 business data discovery, 3C composition resolution, 4C writer integration, middleware, SEO, optimize, document, post-execution verification. Most belong to batch workers or verify phases. Out of this fork, but the split must not drop them from `default`.

## Missing forks

- N1 Gate 1 against the library or dropped (Q11).
- N2 Prohibitions: kit or always-library.
- N3 Library mapping for the 5 new subroutines.
