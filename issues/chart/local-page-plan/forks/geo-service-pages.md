# Service-in-geo pages (#703 open part)

## Question

Q1. Who plans service-in-town pages, with which role, TYPE, keys and borrowed read?
Q2. How do check-page-plan and plan-units find the borrowed read without a second rule?

### Carries

Lock: /home/ivan/Work/infra/tamdoma/framework/issues/chart/local-page-plan/forks/seed-decision-703.md (segment part only; this part is open). Related: /home/ivan/Work/infra/tamdoma/framework/issues/chart/local-page-plan/forks/page-identity.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/local-page-plan/forks/main-keyword.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/place-pages/forks/seed-decision-719.md, writer-follows-spec INTAKE.md "## Agent findings" (`inputs.sibling_place`). Signposts 2a, 3a, 5a; needs N2.

## Findings

- Research (tier: code, 2026-11-19): `entryProblems` derives services and reads from page keys, with one hard-coded borrow for geo_area (`arch-create-ia/scripts/ia-plan.ts:391-392`); `plan-units.ts` special-cases geo_area borrowing through `parent`; SERVICE-AREA-COMBO is already in `map-unit-types.ts` TYPE_RULES and `wireframe.ts` BASE_STEMS.local; recorded `city_service` entries hold `pages: [city/<c>/<s>]` and `parent` (`ia/buffalo/run/page-plan.yaml`), and `parent` is optional on them (contracts "## Page Plan").
- B rebuttal: plan-units has no phrases input, so it cannot derive the lender; a stamped field avoids a second copy of the rule. A geo-service area must be a planned geo page (`geoPages` refuses areas with no facts).
- D rebuttal: a free `borrows` field is a second source. It is not when the stamp writes it and the check recomputes it (page-identity.md point 2).
- D: carry-wireframe-briefs' `sibling_place` mark needs a geo-service case; C: `verify-section-traceability.ts:166` local-area case.
- Notes: slots/map-merged.md K5; slots/map-D-rest.md F5; slots/map-rebuttal-{B,C,D}.md.

## Taken

A's pick under full autopilot, 2026-11-19 (signposts 2a, 3a, 5a; operator values: removing over adding). Proposed final shape, pending the peers' check.

1. New role `geo_service`, TYPE SERVICE-AREA-COMBO (ROLE_TYPES and the Template Type Registry). Keys: `office`, `area`, `services` (one service), `parent` (the office landing, as for geo_area), `borrows`. Keyword cell: main keyword + area (main-keyword.md point 4).
2. `borrows: <route>` is one stamped field on every borrowing entry, written by the page-identity stamp and recomputed by check-page-plan. For geo_area it is the route holding the office landing key. For geo_service it is the route holding `city/<office city>/<service>`. `reads` and `services` are checked against the lender. `plan-units.ts` borrows through `borrows` for every role and deletes the geo_area branch, and its output on the recorded cases stays byte-equal.
3. A geo_service entry's office and area must match a planned geo_area entry. A lender with no read makes the page facts-only.
4. The model plans geo_service rows only when a business record asks for them. Each row is named under Handoff Notes with its record path. No volume is pulled (N2).
5. `verify-section-traceability.ts` gets the local-area case. For carry-wireframe-briefs' `sibling_place` mark, whichever of this leaf and the writer chart's town leaf lands second adds the geo_service case.
6. A route that collides with an existing route is refused by the existing route check, and the leaf proves this with a case.

Rejected: an opt-in `facts/services.yaml` field (C; a second record of the same client request, no owning skill); measuring town volumes (N2); a role named `service_area_combo` (C moved); a borrow derived only by the check (C, D; plan-units would need phrases or a copy of the rule). Standing dissent: D on the stamped field.

### Correction 2026-11-19 (A's, after the final-shape check; checks: slots/final-shape-B.md, -C.md, -D.md, brief final-shape-brief-<X>.md)

- Point 2 (B D5, C 5): `reads` must equal the lender's, and the entry's one service must be among the lender's services, so merged lenders pass.
- Point 2 (B D6): `resolveStem` in `_shared/libraries/wireframe/wireframe.ts` takes the stem of the `borrows` route for every borrowing role, replacing the geo_area `parent` case. A geo_service page lands in the office city-service stem.

### Correction 2026-11-19 (A's, after the leaf review; reviews: slots/leaf-review-B.md, -C.md, -D.md, brief leaf-review-brief-<X>.md)

- Point 5 (B R5, C 6): no `verify-section-traceability.ts` change. A geo_service page lands in the office city-service stem, whose `city_service` page already triggers the local-area rule.
- Point 2 (B R6, D LR2): this leaf adds the stamp's phrases input and owns the IA SKILL stamp line. It stamps `borrows` on the five plan copies named in page-identity.md's leaf-review correction.
- The blocked-by on one-main-keyword is dropped. This leaf consumes no output of it, and the geo service cell form is a contracts sentence that one-main-keyword owns.

Correction 2026-11-19 (A's under full autopilot, after check.fix; issues/open/local-service-pages/geo-service-pages/implementation/report.md "check.fix", F2): brief done-criterion 3 said "the five plan copies pass check-page-plan", which contradicts page-identity's leaf-review point 4 (the copies are partial `cut-scope.ts` cuts, so check-page-plan refuses them with `ROUTE_UNPLANNED`/`PAGE_UNCOVERED`). Criterion 3 now reads: each copy is the cut of a stamped plan that passes check-page-plan and carries that plan's stamped `borrows`. A restatement of what the decision intended; no mechanism added (seat's O1). Rejected O2 (complete copies, against point 4 and the C2 byte-equal output) and O3 (a partial-scope check mode, new machinery no criterion names).
