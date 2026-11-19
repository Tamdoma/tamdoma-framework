# Brief 4: regenerate the stage 6 recordings (U4)

Worktree: `/home/ivan/.akrogon/worktrees/framework/page-briefs-name-their-area-u4`, created at commit `704754292` (the lane after U1, U2 and U3 landed).

## 1. Goal

Rerun the wireframe scripts over each recording's own inputs and model outputs, so the recorded page briefs carry `page_role`, `services`, `area` and the area topic that U1's assembly now writes. Plan decision D7 and brief criterion 4 (`plan.md` in `/home/ivan/Work/infra/tamdoma/framework/issues/open/page-briefs-name-their-area/page-briefs-name-their-area/`). Nothing is edited by hand, and no model output is rewritten.

## 2. Numbered acceptance criteria

1. All four targets regenerate by running scripts:
   - Buffalo `run/`
   - Buffalo `first/`
   - national `run/`
   - e-commerce `run/`
2. `git --no-pager diff --stat` shows only page brief files under `.claude/hooks/tests/fixtures/ia-spine/wireframes/<case>/<round>/deliverables/architecture/wireframes/<case>/wireframes/briefs/`. A changed `route-facts.yaml`, `units/` file, card, `_section-source-map/` sidecar, stem list or `_wireframe-notes.md` means a wrong input. Stop and return a mismatch with the diff.
   - Expected from the planning dry run: about 82 Buffalo files across `run/` and `first/`, 2 national and 1 e-commerce.
3. A sample regenerated Buffalo geo brief (for example `.../wireframes/briefs/location/locations/buffalo-ny/amherst.yaml`) holds `page_role: geo_area`, `services: []`, `area: Amherst`, and in `local-area` a topic `Local facts about Amherst, this page's own area` with source `{kind: client_fact, ref: locations/buffalo-ny/geo-areas.md}`.
4. These planned tests pass:
   - `[wcp-a1]`
   - `[wf-c4a-recorded]`
   - `[wf-c8]`

## 3. Read-first list

- `.claude/hooks/tests/fixtures/ia-spine/README.md` §Stage 6 (recording layout, restart boundary).
- `.claude/hooks/tests/ia-spine.test.ts`: `replayFrom` and `replayOf` (how the suite reruns these same scripts and compares by value, which shows the right inputs per case).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Paths below are relative to the worktree root. `F=.claude/hooks/tests/fixtures/ia-spine`. `<case>` is buffalo, national or ecommerce. `<round>` is `run`, plus `first` for Buffalo only. `R=$F/wireframes/<case>/<round>`.

The procedure runs once per target, from the worktree root, in a fresh `T=$(mktemp -d)`:

1. Make the business folder at `T/business`:
   - Buffalo: `cp -r $F/buffalo/business T/business`, then `cp $F/wireframes/buffalo/inputs/gbp-profiles.yaml T/business/facts/gbp-profiles.yaml`.
   - National and e-commerce: `cp -r $F/<case>/business T/business`.
2. `cp -r $R/deliverables T/deliverables`.
3. Run plan-units:
   `bun .claude/skills/arch-create-wireframe/scripts/plan-units.ts --plan <scope> --competition $F/reads/<case>/run --business T/business --deliverables T/deliverables --project <case> --specs T/specs`

   The scope:
   - Buffalo `run`: `$F/wireframes/buffalo/inputs/scope.yaml`
   - Buffalo `first`: `$F/wireframes/buffalo/inputs/scope-first.yaml`
   - National and e-commerce: `$F/evidence/<case>/scope.yaml`
4. Run assembly:
   `bun .claude/skills/arch-create-wireframe/scripts/assemble-wireframes.ts --evidence T/deliverables/architecture/evidence/<case> --wireframes T/deliverables/architecture/wireframes/<case> --business T/business`
5. Copy the outputs back:
   - `cp T/deliverables/architecture/evidence/<case>/route-facts.yaml $R/deliverables/architecture/evidence/<case>/route-facts.yaml`. This must come out byte-identical.
   - `rm -rf $R/deliverables/architecture/wireframes/<case>/wireframes && cp -r T/deliverables/architecture/wireframes/<case>/wireframes $R/deliverables/architecture/wireframes/<case>/wireframes`.
6. `rm -rf T`.

If a script's flags differ from the above, read its argument parsing and the suite's `replayFrom`. Use the inputs the suite uses, and record the difference in the report.

- Owned paths: `$F/wireframes/{buffalo,national,ecommerce}/run/deliverables/architecture/wireframes/<case>/wireframes/` and `$F/wireframes/buffalo/first/deliverables/architecture/wireframes/buffalo/wireframes/`. Write-only check: the matching `route-facts.yaml`, which must not change.
- Prerequisites: U1 (assembly writes the new fields), landed in the creation commit. No shared test resource.

## 5. Do-not, reasons and exceptions

- Do not hand-edit any file under the recordings. The plan's evidence is that scripts made every byte, and the replay tests compare by value with what the scripts write.
- Do not edit any test, product script or doc. They are A's or landed units', and changing them would hide a real mismatch.
- Do not touch `session/`, `log.md`, `meta.json`, cards, sidecars or `inputs/`. These are model outputs and recording inputs, and D8 leaves the re-record to another leaf.
- Never run any `git stash` subcommand. Every worktree shares one stash. To set work aside, make a WIP commit. Before returning, `git reset --soft 704754292` and make one commit for the unit.
- Return a mismatch with evidence instead of widening scope. The exception is a revised brief from A.

Reasons and exceptions restated: recordings must be script-made (no hand edits), tests, scripts and docs are not this unit's, model outputs stay as recorded, and the stash is shared (WIP commit plus soft reset instead). Scope changes go back to A as a mismatch, and only a revised brief authorizes them.

## 6. Ordered steps

1. Install dependencies: `bun install --frozen-lockfile --backend=copyfile`.
2. Run the procedure for each of the four targets (criterion 1), each wrapped as `akrogon run-check --name regen-<case>-<round> -- sh -c '<steps 1-6 inline>'`.
3. Check the diff (criterion 2) and the sample brief (criterion 3).
4. Run the section 7 commands (criterion 4).
5. Commit once: `test(wireframe): regenerate stage 6 recordings with page_role, services, area and the area topic`. End the message with one trailer per changed directory, each on its own single line in the final trailer block, for example:
   `Test-Change: .claude/hooks/tests/fixtures/ia-spine/wireframes/buffalo/run/deliverables/architecture/wireframes/buffalo/wireframes <N> files: regenerated by plan-units.ts and assemble-wireframes.ts (log <regen-buffalo-run path>); page briefs gain page_role, services, area and the area topic (brief criterion 4, plan D7)`

   Use one such line for each of the four targets, with its real file count and its regen log path. Do not add a co-author line.

Advisory size: 4 regeneration runs and under 20 turns.

## 7. Commands

- `akrogon run-check --name u4-replays -- bun test ./.claude/hooks/tests/ia-spine.test.ts -t 'wcp-a1|wf-c4a-recorded|wf-c8'`

## 8. Done-when, evidence and report

Done when four regen logs exit 0, the diff holds only page brief files, the sample matches, the section 7 command passes, and one commit carries the four trailers. Keep output only through `akrogon run-check` and cite each `check <label>: <exit> <path>` line. Return the commit ID and the per-target file counts.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
