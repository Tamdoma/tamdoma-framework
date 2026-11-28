# Brief 2: U2 planner and kit (geo per office route, no-geo variant, SAB without geo)

## 1. Goal

The schema planner stamps each office route's coordinates from `facts/office-coordinates.yaml`, binds a no-geo template variant where the office has none, and SAB templates carry no `geo`. Plan decisions D9, D10, D11 (plan.md in the leaf folder).

## 2. Numbered acceptance criteria

The planned test is already committed (HEAD `49a2113267`).

1. `schema-spine.test.ts` "office coordinates reach the plan ... > storefront routes carry their office coordinates, ..." passes. It builds a hand plan from the kit's `### HOME Template`, `### LOCATION Template` and `### SERVICE-AREA Template` JSON blocks, injects it and runs the schema gate. Today it is red: `residual geo tokens on /service-areas/erie-county/` because the kit's SERVICE-AREA example carries `geo`.
2. The subroutine text tells the planner (a model) exactly the D9 rule below, and the kit defines the `-NO-GEO` suffix once. The re-records in U3 (a later wave) prove the planner's reading. Your text is their model-facing input.
3. `schema-graph-rendering.md` says `[LAT]`/`[LONG]` come from the plan's route tokens.

The second producer-local case in the same describe ("the recorded producer-local plan binds no geo ...") stays red until U3 re-records. Do not try to make it green.

## 3. Read-first list

- `.claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md` (version 1.0.3; Input, sections 3 and 4, Base Templates A to D, `## Machine Plan` near line 410, Validation).
- `.claude/skills/test-audit-technical-seo/kit/schema-recommendations-template.md` (SERVICE-AREA at line 233, `## Machine Plan` at 401, Implementation Notes item 6 at 456).
- `.claude/skills/_shared/scripts/inject-schema-facts.ts:100-117` (merge order: globals, route facts, then plan route tokens win; tokens are canonicalized, `[LAT]` → `lat`).
- `.claude/skills/_shared/libraries/schema-plan/index.js:129-154` (any template name present in `templates` is accepted; route tokens must be string maps).
- `.claude/skills/dev-build-astro/libraries/schema-graph-rendering.md:43`.
- `.claude/hooks/tests/schema-spine.test.ts:846-1000` (the test).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Worktree: `/home/ivan/.akrogon/worktrees/framework/office-coordinates-reach-schema-u2`, created detached at `49a2113267`. Prerequisites: none. Owned paths: the three docs above. Shared test resource: none.

Record the planner reads (written by U1): `<business_data_path>/facts/office-coordinates.yaml`, `offices: [{name, coordinates: {latitude: number, longitude: number} | null}]`, one row per office of `facts/gbp-profiles.yaml`, same order. SAB offices are always null.

D9, the planner rule (`schema-recommendation.md`, bump frontmatter version to 1.0.4):
- Input: add `facts/office-coordinates.yaml` from `business_data_path`.
- Each route's geo office: for `LOCATION`, the office of that route's view. For `HOME` and every other template with the compact organization, the office whose address the organization entity carries.
- When the geo office has coordinates, the route binds the base template, and its `routes[].tokens` stamp `lat` and `long` as strings of the record numbers.
- When they are null, the route binds `<TEMPLATE>-NO-GEO` (for example `LOCATION-NO-GEO`), whose graph is the base template's graph with every `geo` key removed. Emit that variant in `templates` only when a route binds it.
- `SERVICE-AREA` and `SERVICE-AREA-COMBO` graphs carry no `geo`. Base Template B is shared by SERVICE, SERVICE-LOCATION and SERVICE-AREA: SERVICE and SERVICE-LOCATION keep `geo`, the SERVICE-AREA types drop it. Update the compact table (section 3) and the Machine Plan `templates`/`routes`/`tokens` bullets to match.
- A plan with no geo-bearing route declares no `lat`/`long` token.
- Add one Validation line for the rule.

D10, kit (`schema-recommendations-template.md`):
- Remove the `geo` object from the `### SERVICE-AREA Template (SAB only)` JSON example. The COMBO note inherits it.
- Keep every `### <NAME> Template` heading prefix unchanged (the test finds blocks by them).
- Define the `-NO-GEO` suffix and rule once, beside the Machine Plan text.
- Implementation note 6: geo comes from the plan's route tokens, and is absent on SAB templates and no-geo variants.

D11, `schema-graph-rendering.md:43`: move `[LAT]`, `[LONG]` out of the Step 0.5 row into their own row whose source is the schema plan's route tokens (stamped by the planner from `facts/office-coordinates.yaml`). Build prep adds no coordinates row.

Write current state, short plain sentences, no leaf names or history.

## 5. Do-not, reasons and exceptions

- Do not edit any test, fixture or recording. Tests are locked after planning, and recordings are re-recorded by U3 through real runs, never hand-patched.
- Do not change `inject-schema-facts.ts`, `schema-plan/index.js` or the verifier. They already accept the variant and string tokens.
- Do not touch the admin-add-business-records files. They belong to U1.
- Do not change other kit templates' `geo` (HOME, LOCATION, SERVICE, SERVICE-LOCATION, CUSTOM, SECONDARY keep it).
- Never run any `git stash` subcommand. Every worktree shares one stash. To set work aside, make a WIP commit, and before returning `git reset --soft 49a2113267` and make one unit commit.
- Do not run any capture script or paid session, `akrogon verify` or the full suite.

Reasons and exceptions: tests and recordings are A's and U3's (no worker exception). Scope or interface changes go back to A as a mismatch (exception: a revised brief from A). The stash is shared across leaves (no exception).

## 6. Ordered steps

1. Kit edits (D10). Run the targeted command: the "storefront routes carry ..." case turns green. (criterion 1)
2. Subroutine edits and version bump (D9). (criterion 2)
3. Rendering doc line (D11). (criterion 3)
4. One commit, message `feat(schema-plan): office geo from the coordinates record, no-geo variant`, no Co-Authored-By line.

Advisory size: 3 files, under 15 turns.

## 7. Commands

Through `akrogon run-check --name <label> -- <cmd>`:

- `bun test ./.claude/hooks/tests/schema-spine.test.ts -t 'office coordinates'` (expect the storefront case green and the producer-local case red with `/ template carries no geo` until U3).

Run `bun install --frozen-lockfile --backend=copyfile` in the worktree first if `node_modules` is missing.

## 8. Done-when, evidence and report

The storefront case passes. Cite the `check <label>: <exit> <path>` line and paste the pass/fail summary. The commit touches no test file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
