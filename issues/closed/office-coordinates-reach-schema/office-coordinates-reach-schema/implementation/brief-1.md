# Brief 1: U1 records (office coordinates record, writer, parser, docs)

## 1. Goal

Office coordinates from the saved business listings reach a new record `facts/office-coordinates.yaml`, printed by a new script and required by the local facts check. Plan decisions D1 to D8 and D12 (plan.md in the leaf folder).

## 2. Numbered acceptance criteria

The planned tests are already committed (HEAD `49a2113267`). Make them green with product code only.

1. `bun .claude/skills/admin-add-business-records/scripts/build-office-coordinates.ts` on the three Buffalo responses prints the rows in `.claude/hooks/tests/fixtures/ia-spine/buffalo/office-coordinates.yaml`: both storefronts carry their listing numbers, `sanborn-ny` (office_type sab) is null although its listing has numbers. `build-gbp-profiles.ts` stdout stays byte-identical. Test: ia-spine stage 1 cases "Buffalo office coordinates: ..." and "Buffalo: build-gbp-profiles.ts stdout stays byte-identical ...".
2. The new script prints nothing on stdout and exits 1 when any office carries a stop (CONFIRMATION_REQUIRED) or the shared office list check refuses (e.g. a `read_place` outside the Ads list). Stderr names the reason. A storefront listing without latitude/longitude gives null.
3. `check-business-facts.ts --scope local` requires `facts/office-coordinates.yaml` (MISSING_BUSINESS_DATA naming the file and `build-office-coordinates`), and refuses unknown keys, names that differ from `gbp-profiles.yaml` names in the same order (or a missing or extra office), non-null coordinates on a sab office, and latitude/longitude that is not a number, not finite, or outside -90..90 / -180..180 (edges allowed). Refusals name the file, the office and the field.
4. The business-record lane case passes: `.claude/workflow/orchestrator/halt.md` names `facts/office-coordinates.yaml`.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/office-coordinates-reach-schema/office-coordinates-reach-schema/implementation/prototype-records.patch`: a working prototype of D2 to D6 that made criteria 1 to 3 green at planning. Apply it with `git apply` and review it. Where it differs from the decisions below, the decisions win.
- `.claude/skills/admin-add-business-records/scripts/build-gbp-profiles.ts`, `business-facts.ts`, `check-business-facts.ts`.
- Tests: `.claude/hooks/tests/business-facts-check.test.ts` (describes "office-coordinates.yaml ..." and "build-office-coordinates.ts stops ..."), `business-record-lane.test.ts`, `ia-spine.test.ts` stage 1.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Worktree: `/home/ivan/.akrogon/worktrees/framework/office-coordinates-reach-schema-u1`, created detached at `49a2113267`. Prerequisites: none. Owned paths: the four scripts below, `admin-add-business-records/SKILL.md`, `.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workflow/orchestrator/halt.md`, `.claude/skills/AREA.md`. Shared test resource: none.

- `build-gbp-profiles.ts` (D2): `Listing` gains `latitude: number | null; longitude: number | null` from `items[0]`. Export `BuildError`, `Built`, `type CheckedBuild = { built: Built[]; stops: string[] }` and `buildCheckedProfiles(officesFile: string, confirmFile: string | null, lists: LocationLists): CheckedBuild`, which runs `buildGbpProfiles`, builds the stop lines `CONFIRMATION_REQUIRED: <office>: confirm place_id <id>: <reasons>` with no prefix, and runs `checkGbpProfiles` on the built offices. The CLI uses it and prefixes `build-gbp-profiles: `. `GbpOffice` output and stdout unchanged.
- New `build-office-coordinates.ts` (D3, D4): same options and usage style as the builder. On any stop: stderr lines prefixed `build-office-coordinates: `, nothing on stdout, exit 1. `BusinessFactsError`/`BuildError` also exit 1, nothing on stdout. Otherwise prints `dump({ offices })`, rows `{name, coordinates: {latitude, longitude} | null}`, null when `office_type` is `sab` or the listing lacks either number. Writes no file. Exit 2 on usage.
- `business-facts.ts` (D5): `COORDINATES_FILE = 'facts/office-coordinates.yaml'`, `COORDINATES_REBUILD` (text naming `admin-add-business-records/scripts/build-office-coordinates.ts`), types `Coordinates`, `OfficeCoordinates`, and `parseOfficeCoordinates(value: Yaml, profiles: GbpProfiles): OfficeCoordinates`.
- `check-business-facts.ts` (D6): each `CHECKS` entry gets `localMissing: string | null`. The coordinates entry is last, with detail `facts/office-coordinates.yaml: <rebuild text>`, parsing against `readGbpProfiles`. A due file absent on `--scope local` throws MISSING_BUSINESS_DATA with that detail. Update the header comment.
- Docs (D12):
  - `local-business-website.md` Phase 1 step 4: after sub-step 6 (Write gbp-profiles), run `build-office-coordinates.ts` with the same arguments and `--confirm` as the successful builder run and `Write` its stdout to `/.spec/shared/business/facts/office-coordinates.yaml`. A stopped builder run writes neither. Add the record shape under "Record shapes".
  - `halt.md` `MISSING_BUSINESS_DATA: facts/gbp-profiles.yaml` bullet: cover both records. Add `MISSING_BUSINESS_DATA: facts/office-coordinates.yaml` with the same recovery, the `build-office-coordinates.ts` stdout as `records[].content`.
  - `admin-add-business-records/SKILL.md`: add `facts/office-coordinates.yaml` to the render list (from supplied facts, null coordinates when none are supplied) and its record shape.
  - `.claude/skills/AREA.md:26`: name the new script. Keep the file at most 40 lines.

## 5. Do-not, reasons and exceptions

- Do not edit any test or fixture. The tests are locked after planning. A wrong or still-red planned test is a mismatch returned to A with evidence.
- Do not change `GbpOffice` or the builder's stdout. The recorded IA sessions read `gbp-profiles.yaml` (design 2).
- Do not touch the planner, kit or schema files. They belong to U2.
- Do not add fallbacks, catch-alls or extra options beyond the builder's.
- Never run any `git stash` subcommand. Every worktree shares one stash. To set work aside, make a WIP commit, and before returning `git reset --soft 49a2113267` and make one unit commit.
- Do not run `akrogon verify` or the full suite.

Reasons and exceptions: tests and fixtures are A's (exception: none for a worker). Scope or interface changes go back to A as a mismatch (exception: a revised brief from A). The stash is shared across leaves (no exception).

## 6. Ordered steps

1. Apply the patch, read it against section 4, adjust where it differs. (criteria 1 to 3)
2. Run the targeted tests in section 7. Fix product code until green.
3. Edit the four docs. (criterion 4, D12)
4. `bun run hooks:typecheck` clean.
5. Squash to one commit, message `feat(office-coordinates): coordinates record, writer and local check`, no Co-Authored-By line.

Advisory size: 8 files, under 30 turns.

## 7. Commands

Each through `akrogon run-check --name <label> -- <cmd>`:

- `bun test ./.claude/hooks/tests/business-facts-check.test.ts ./.claude/hooks/tests/business-record-lane.test.ts ./.claude/hooks/tests/trust-facts.test.ts`
- `bun test ./.claude/hooks/tests/ia-spine.test.ts -t 'stage 1: records'`
- `bun run hooks:typecheck`

Run `bun install --frozen-lockfile --backend=copyfile` in the worktree first if `node_modules` is missing.

## 8. Done-when, evidence and report

All three commands exit 0. Cite each `check <label>: <exit> <path>` line. The commit touches no test file, so it needs no `Test-Change:` trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
