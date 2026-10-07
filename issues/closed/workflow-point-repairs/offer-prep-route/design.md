# Design: offer-prep-route

## Binding decisions, verbatim

### Standing lens (all forks carry it)
Standing lens (operator 2026-10-06, composition-contract chart fork shape-acceptance Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.

### From workflow-point-repairs chart fork offer-route, Taken
Operator 2026-10-06: Rounds 24-26 "24: | 1a | 2a | 3a | 1a | 25: | 1a | 2a | 3a | 26: | 1a | 2a | 3a", clarified "36: 3a" as a typo for 26: 3a (the extra R24 "1a" is a typo). Round 24 Q2: 2a.

Reason (operator, recommended option): each route asks only for what it runs.

- New dev-build-astro route offer-data-extraction-prep = data-extraction-prep plus prep/offer-reservation in its current order. data-extraction-prep drops offer-reservation (SKILL.md:255-265).
- advertising-landing-page.md:99-103 and every direct offer caller select it. A bound offer_slug dispatch must use the offer route, and validation rejects a bound offer on the plain route.
- Plain repairs: offer-reservation frontmatter and body agree on workspace (offer-reservation.md:10-14,55). offer_slug and slug reconcile (:49,56,63). Bound reservation receives resolved workspace, project, form and variant facts (reserve-offer.ts:104-109).
- Union validator unchanged (validate-handoff-schema.ts:1197-1215).
- Designed from HEAD, not ported from Stopsol's local route.
- Done criteria: non-offer build with no offer facts, offer build with valid facts, bound offer missing a fact (refused), real route collision, no offers entry written on a non-offer run.

Foreclosed: conditional no-op reservation in one route (2b).

### Carried lock
L03 route split: closed issue fork-context-size/route-required brief (lines 16).

### Handoff decisions (operator 2026-10-06)
Verbatim: "O1a O2a O3a O4a, ok G1-G4 | a1 - no testing on GTM, we'll test it live later | A2 - they are | none of that for now, just do the lifecycle."
- O4a: debate 'no', phase plan.synthesis.
- "none of that for now": discarding Stopsol's local route patch is not done now and is not a prerequisite.

### Explicit exclusions
- workflow-point-repairs chart fork targeted-route Taken (apply-change routes, retiring the targeted bundles) belongs to apply-change-routes.
- The content-batch Write lane belongs to point-fixes.
- Gate binding to route names belongs to split-phase-gates/gate-route-binding, which is blocked by this leaf.

## Standing design
Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- Cheapest sufficient test: handoff validation runs through `validate-handoff-schema` on real handoffs for each Taken done case. Reservation runs through the real `reserve-offer.ts`.
- Fail-first: the non-offer handoff is refused at HEAD and passes after.
- Prompt change: the `offer-reservation` instruction text changes (field names and facts). So one real model run goes through `reserve-offer.ts` and is recorded (done-criterion 5). No merge needs a live run.
- Writer and checker: the route map in dev-build-astro SKILL.md is the one definition that both validation and blueprint callers use.

## Leaf architecture
- Owned surfaces:
  - `.claude/skills/dev-build-astro/SKILL.md` (routes)
  - `.claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md`
  - the `reserve-offer.ts` input wiring
  - `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:99-103`
  - other direct offer callers
  - `validate-handoff-schema.ts` (the bound-offer-on-plain-route refusal only)
  - tests
- Not changed: the union validator, other routes, anything in the issue tracker.
- Designed from framework HEAD 09f8b8047.
