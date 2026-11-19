# Design: geo-service-pages

## Binding decisions, verbatim

Copied from the chart `issues/chart/local-page-plan/`. Seed-decision Taken sections are copied whole. A's picks and corrections are A's under the operator's full-autopilot grant, never operator words.

### Geo service pages (issues/chart/local-page-plan/forks/geo-service-pages.md, Taken)

A's pick under full autopilot, 2026-11-19 (signposts 2a, 3a, 5a; operator values: removing over adding). Proposed final shape, pending the peers' check.

1. New role `geo_service`, TYPE SERVICE-AREA-COMBO (ROLE_TYPES and the Template Type Registry). Keys: `office`, `area`, `services` (one service), `parent` (the office landing, as for geo_area), `borrows`. Keyword cell: main keyword + area (main-keyword.md point 4).
2. `borrows: <route>` is one stamped field on every borrowing entry, written by the page-identity stamp and recomputed by check-page-plan. For geo_area it is the route holding the office landing key. For geo_service it is the route holding `city/<office city>/<service>`. `reads` and `services` are checked against the lender. `plan-units.ts` borrows through `borrows` for every role and deletes the geo_area branch, and its output on the recorded cases stays byte-equal.
3. A geo_service entry's office and area must match a planned geo_area entry. A lender with no read makes the page facts-only.
4. The model plans geo_service rows only when a business record asks for them. Each row is named under Handoff Notes with its record path. No volume is pulled (N2).
5. `verify-section-traceability.ts` gets the local-area case. For carry-wireframe-briefs' `sibling_place` mark, whichever of this leaf and the writer chart's town leaf lands second adds the geo_service case.
6. A route that collides with an existing route is refused by the existing route check, and the leaf proves this with a case.

Rejected: an opt-in `facts/services.yaml` field (C; a second record of the same client request, no owning skill); measuring town volumes (N2); a role named `service_area_combo` (C moved); a borrow derived only by the check (C, D; plan-units would need phrases or a copy of the rule). Standing dissent: D on the stamped field.

##### Correction 2026-11-19 (A's, after the final-shape check; checks: slots/final-shape-B.md, -C.md, -D.md, brief final-shape-brief-<X>.md)

- Point 2 (B D5, C 5): `reads` must equal the lender's, and the entry's one service must be among the lender's services, so merged lenders pass.
- Point 2 (B D6): `resolveStem` in `_shared/libraries/wireframe/wireframe.ts` takes the stem of the `borrows` route for every borrowing role, replacing the geo_area `parent` case. A geo_service page lands in the office city-service stem.

##### Correction 2026-11-19 (A's, after the leaf review; reviews: slots/leaf-review-B.md, -C.md, -D.md, brief leaf-review-brief-<X>.md)

- Point 5 (B R5, C 6): no `verify-section-traceability.ts` change. A geo_service page lands in the office city-service stem, whose `city_service` page already triggers the local-area rule.
- Point 2 (B R6, D LR2): this leaf adds the stamp's phrases input and owns the IA SKILL stamp line. It stamps `borrows` on the five plan copies named in page-identity.md's leaf-review correction.
- The blocked-by on one-main-keyword is dropped. This leaf consumes no output of it, and the geo service cell form is a contracts sentence that one-main-keyword owns.

### Seed decision #696 (geo service cell) (issues/chart/local-page-plan/forks/seed-decision-696.md, Taken)

#### Operator decision (Ivan Juras, 2026-11-19)

- One main keyword per service across all offices, never a "near me" variant.
- `/<service>`: main keyword + wider area (market region).
- Location page: homepage term + location. Location service page: main keyword + location.
- Geo page: homepage term + geo area. Geo service page: main keyword + geo area.

seed decision from Tamdoma/tamdoma-framework#696, taken at import on 2026-11-19, not asked, decided by ivanjuras

### Page identity (the stamp this leaf extends) (issues/chart/local-page-plan/forks/page-identity.md, Taken)

A's pick under full autopilot, 2026-11-19 (seed decision #694; signposts 2a, 3a, 7a; operator values: removing over adding). Proposed final shape, pending the peers' check.

1. A new script in `arch-create-ia/scripts/` stamps, from each tree row, onto its plan entry: `name`, `type` (TYPE column), `page_type` (pageType column), `keyword` (keyword column, `-` stays `-`), and `tree_parent` (route of the nearest ancestor row, absent on root rows). The IA SKILL runs it after the model writes `ia.md` and `page-plan.yaml`. The model writes none of these fields.
2. `check-page-plan.ts` recomputes the stamp with the same function and refuses a missing or different field, naming the stamp script to rerun. This is the existing check's tree comparison, like ROLE_TYPE_MISMATCH, not a new gate.
3. The row parser keeps the pageType column and lives in arch-create-ia. Outside arch-create-ia nothing parses tree rows: `plan-units.ts`, `map-unit-types.ts` (classify and `page_title` from the entry), `page-planner.md` and the wireframe stem lookup read the plan fields, and delete their row parsing in the same diff.
4. The three recorded ia-spine page plans are regenerated by running the stamp on the recorded `ia.md` files (script output, signposts 4a); the fixture README says so.
5. A tree row with no parseable prefix fails the stamp loud; an old plan without the fields fails consumers loud, naming the stamp (7a).
6. No Page Summary or Template Registry returns to `ia.md`. Chrome and content-area guidance per template is Off route (design-create-compositions).

Rejected: the model writes the fields and the check compares (C, D first maps; both moved to the stamp in rebuttal); B's lower-case `template` key (B moved to `page_type`).

##### Correction 2026-11-19 (A's, after the final-shape check; checks: slots/final-shape-B.md, -C.md, -D.md, brief final-shape-brief-<X>.md)

- Point 3 (C 4): `design-create-compositions/SKILL.md` gains a website-variant `page_plan_path` input, and the three website blueprints pass it to `composition-maps-prep`, so `page-planner.md` can read the plan.
- Points 1 and 5 (D FSD2): an empty prefix means a root row, and only inside `## Page Hierarchy`. The flat `## Page Inventory` form is refused, naming the tree form, and `contracts.md` stops offering it.

##### Correction 2026-11-19 (A's, after the leaf review; reviews: slots/leaf-review-B.md, -C.md, -D.md, brief leaf-review-brief-<X>.md)

- Point 4 (B R1, C 1): the stamp also covers the five other committed plan copies the later stages replay on. `evidence/{buffalo,national,ecommerce}/scope.yaml` are re-cut by `cut-scope.ts` from the stamped plans. `wireframes/buffalo/inputs/scope.yaml` and `scope-first.yaml` are re-cut and then get the README's documented hand edits.
- Point 3 (B R2, C 2): "nothing outside arch-create-ia parses tree rows" means skill modules. `url-rule.test.ts`, `map-unit-types.test.ts`, `keyword-duplicates.test.ts`, `keyword-intent.test.ts` and `workflow/scripts/run-batch-lane-trace.ts` move to the tree form plus a stamped plan. `write-content/subroutines/prep/extract-unit-specs.md` Step 4 passes the plan path to `map-unit-types.ts`.
- `classify` takes a plan entry. segment-pages-are-services calls it on the entry if this leaf has landed, and on the row otherwise. Whichever lands second converts the call (B R4).

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: Borrow resolution has one right answer from the plan and phrases. The stamp writes it and the check recomputes it with one function. It is proven on hand plans with one deliberate break. plan-units output must stay byte-equal on recorded cases, which proves stage 6 sees no new input. Planning geo_service rows is the model's choice from records, recorded under Handoff Notes, and read by the reviewing seat. No record in the fixtures asks for one, so no paid call.

## Held disagreements

- not a decision, the decision stands. Against geo-service-pages.md point 2 (a stamped `borrows`). D holds that the borrow should be derived by the check only, because a field is a second source. Evidence: slots/map-rebuttal-D.md K5. State: A kept the stamp, which the check recomputes, so it cannot drift. Unanswered.

## Leaf architecture

Owned surfaces: `arch-create-ia/scripts/ia-plan.ts` (ROLE_TYPES `geo_service: ['SERVICE-AREA-COMBO']`, PLAN_ENTRY_SHAPE `borrows`, `entryProblems` borrow checks, the geo_area match), the page-identity stamp (adds `borrows` and a phrases path input), `arch-create-ia/SKILL.md` stamp line (passes phrases), the five plan copies named in page-identity.md (re-stamped with `borrows`), `arch-create-ia/kit/contracts.md` (role row, Template Type Registry SERVICE-AREA-COMBO, Page Plan keys, borrow rule), `arch-create-ia/subroutines/mapping/local-pages.md` (planning rule and Handoff Notes line), `arch-create-wireframe/scripts/plan-units.ts` (borrow by `borrows`), `_shared/libraries/wireframe/wireframe.ts` `resolveStem` (stem of the `borrows` route). No `verify-section-traceability.ts` change: the lender stem's `city_service` page already triggers the local-area rule.

Interfaces: `borrows: <route>`. For geo_area it is the route holding the office landing key (`home` or `city/<c>`). For geo_service it is the route holding `city/<office city>/<service>`, where the office city comes from phrases `offices[].read_place`. Checks: `reads` equal the lender's, and the one service is in the lender's `services`.

State changes and consumers: the geo_area `parent` borrow in plan-units and resolveStem is replaced by `borrows`. Criterion 2 proves byte-equal output. carry-wireframe-briefs' `sibling_place` mark: if it exists at this leaf's base, add the geo_service case. Otherwise the writer chart's town leaf adds it when it lands second (writer-follows-spec INTAKE "## Agent findings").

Exclusions: town volume measurement (Off route, N2). Which services a client wants in which towns (consumer records). Keyword cell printing (one-main-keyword).
