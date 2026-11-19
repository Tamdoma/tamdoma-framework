# Brief 2: widen AREA_SECTION_MISSING and fix the gate fixtures (U2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/page-briefs-name-their-area-u2`, created at commit `3367b876c` (the leaf's test commit).

## 1. Goal

The traceability gate's existing `AREA_SECTION_MISSING` rule also fires on a stem holding any page whose route facts hold `area`, and the gate's own fixture suite stays green. Plan decisions D3 and D5 (`plan.md` in `/home/ivan/Work/infra/tamdoma/framework/issues/open/page-briefs-name-their-area/page-briefs-name-their-area/`).

## 2. Numbered acceptance criteria

1. In `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts:181-182`, the predicate becomes `stemPages.some((page: RouteFactsPage) => page.page_role === 'city_service' || page.area !== undefined)`, and the detail becomes `a stem holding a city_service page or a page with an area needs local-area`. The code `AREA_SECTION_MISSING`, the subject (`stem`) and the field (`sections`) stay.
2. `bun run test:section-traceability` prints `6/6 fixtures match`. Before the fixture fix it prints `2/6`, because the `location` stem of four fixtures holds the Amherst geo page (`area: Amherst`) without `local-area`.
3. The fixture fix applies to each of `fixture-pass`, `fixture-unbacked-section`, `fixture-unmapped-card-topic` and `fixture-unmapped-card-topic-waived`, under `.claude/skills/arch-create-wireframe/test/section-traceability/<fixture>/wireframes/`, in five files:
   - `wireframes/location.md`: insert `local-area` after `services-grid` and renumber the list.
   - `_section-source-map/location.yaml`: add a `local-area` section after `services-grid`, copied from that fixture's `_section-source-map/service-location.yaml` `local-area` entry (`source_tier: client_fact`, `source_name: locations/buffalo-ny/geo-areas.md`, `topics: []`, its `resolution_brief`).
   - `wireframes/briefs/location.yaml` (stem brief): add the `local-area` `SectionEntry` at the same position, copied from that fixture's `wireframes/briefs/service-location.yaml` `local-area` entry.
   - `wireframes/briefs/location/locations/buffalo-ny.yaml` (landing page brief): add the same entry at the same position.
   - `wireframes/briefs/location/locations/buffalo-ny/amherst.yaml` (geo page brief): add the same entry, with `required_topics` holding one entry: `{topic: "Local facts about Amherst, this page's own area", source: {kind: client_fact, ref: locations/buffalo-ny/geo-areas.md}}`. This is what assembly writes after U1.

   A page brief's section ids must equal its stem list ids in order. `expected.json` files do not change. `fixture-area-section-missing` and `fixture-source-map-missing` are left untouched, and they keep their verdicts.
4. The planned ia-spine test `[wf-a2]` asserts the gate refuses an area stem without `local-area`. It also needs U1's assembly change, so in your worktree it still fails earlier (at `toHaveLength(1)`), which is expected. Report it, but don't fix it.

## 3. Read-first list

- `verify-section-traceability.ts:116-161` (`resolve` and `checkSections`: every page brief `required_topics` source resolves, so the Amherst topic's `client_fact` ref must name an existing file, which `locations/buffalo-ny/geo-areas.md` does in each fixture's `business/`), and `:175-182`.
- `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts` (the runner).
- `fixture-pass/wireframes/` (the pattern to copy: its `service-location` files already hold `local-area`).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- The gate script (criterion 1), plus 20 fixture files (criterion 3).
- Owned paths: the gate script and the four fixtures' `wireframes/` trees.
- Prerequisites: none. No shared test resource. U1 (assembly) and U3 (docs) run in parallel in other worktrees.

## 5. Do-not, reasons and exceptions

- Do not edit `.claude/hooks/tests/ia-spine.test.ts` or the ia-spine recordings. They are A's and U4's.
- Do not touch `assemble-wireframes.ts`, `wireframe.ts` or any doc. U1 and U3 own them, and an edit here would conflict at cherry-pick.
- Do not change `expected.json`, and do not edit `fixture-area-section-missing` or `fixture-source-map-missing`. Their verdicts already hold, and changing expectations would hide a gate regression.
- Do not add a new gate code or check. The design widens one existing rule's page set only.
- Never run any `git stash` subcommand. Every worktree shares one stash. To set work aside, make a WIP commit. Before returning, `git reset --soft 3367b876c` and make one commit for the unit.
- Return a mismatch with evidence instead of changing scope or an interface. The exception is a revised brief from A.

Reasons and exceptions restated: tests and recordings are A's and U4's, other code and docs belong to sibling units (cherry-pick conflicts), expected verdicts guard the gate, the design allows no new gate, and the stash is shared (WIP commit plus soft reset instead). Scope changes go back to A as a mismatch, and only a revised brief authorizes them.

## 6. Ordered steps

1. Install dependencies: `bun install --frozen-lockfile --backend=copyfile`.
2. Edit the gate script (criterion 1). Run `test:section-traceability` and see `2/6`.
3. Apply the fixture edits (criterion 3). Run it again and see `6/6`.
4. Run `skills:typecheck`.
5. Commit once: `feat(wireframe): AREA_SECTION_MISSING covers stems holding a page with an area`. The commit message ends with one trailer per fixture directory, each on its own line, in the final trailer block:
   `Test-Change: .claude/skills/arch-create-wireframe/test/section-traceability/<fixture>/wireframes 5 files: location stem gains local-area, which the widened AREA_SECTION_MISSING rule requires for the Amherst geo page (plan D5); expected.json unchanged`
   Do not add a co-author line.

Advisory size: about 21 files (20 small fixture edits) and under 25 turns.

## 7. Commands

- `akrogon run-check --name u2-sectrace -- bun run test:section-traceability`
- `akrogon run-check --name u2-typecheck -- bun run skills:typecheck`

## 8. Done-when, evidence and report

Done when `6/6 fixtures match`, typecheck is green, and one commit carries the four trailers. Keep output only through `akrogon run-check` and cite each `check <label>: <exit> <path>` line. Return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
