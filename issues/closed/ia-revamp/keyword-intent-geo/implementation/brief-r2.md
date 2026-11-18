# Brief R2 (check.fix round 1): keyword skill docs for the amended output contract

## 1. Goal

Update the `arch-research-keywords` agent and human docs to match the amended contract that R1 implements in parallel: geo areas as plain `{office, area}` rows with no volume lookup, the `service` key, operator pins in `<deliverable_dir>/overrides.yaml`, and the two merge modes chosen by `--head-terms`. Plan decision E9, plus E2, E4 and E7 for the binding values, in `/home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-intent-geo/plan.md`, section "Replan (2026-11-16, check.fix round 1)".

## 2. Numbered acceptance criteria

1. Each doc in section 4 states the new contract. None names a geo volume, a geo task file, a printed geo command, `unresolved geo area`, an Ads code for a geo area, or an offering `slug` key.
2. `git grep -n -e geo_min_volume -e geo_tasks_per_call -e service_search_limit_per_office -e town_search_limit_per_office -- .claude` finds nothing in your files. Settings and scripts are R1's.
3. `SKILL.md` frontmatter still validates: `bun run skills:scan` passes. The blueprint case in the IA spine stays green.
4. Flags, file names and stdout line kinds match section 4 exactly, because R1 implements the same values.

Planned tests are A's. You run only the commands in section 7, and you write or edit no test.

## 3. Read-first list

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- Every file in section 4, read whole before editing
- `.claude/skills/arch-research-keywords/scripts/*.ts`, header comments only
- Pattern to copy: the step style in `subroutines/targeted/select-office.md`, including its project-root `cd` and `<rel>` path rule

## 4. Change list and needed interfaces

You own these paths and nothing else. There is no prerequisite and no shared test resource.

- `.claude/skills/arch-research-keywords/SKILL.md`:
  - Description: geo areas are listed per office from the geo-area records, with no volume. Drop "geo-area volumes in place of town pages" and "unresolved geo areas". Keep it one paragraph.
  - `business_data_path` input: unchanged.
  - `head_terms` input description: "Service to accepted head term, pinned for that office in overrides.yaml (route targeted only, valid only with office)".
  - Produces line: replace "geo-area volumes" with "geo areas per office".
  - Run Rules: the "never edit by hand" line names `overrides.yaml` as its one exception. The operator may edit `overrides.yaml` to pin or unpin a head term, and scripts also write it. This session still writes only `groups.yaml`, `head-terms.yaml` and the log.
- `subroutines/prep/local-offerings.md`:
  - Purpose: geo areas come from geo-area records in file order, with no Ads resolve.
  - The command adds `--overrides <deliverable_dir>/overrides.yaml`, so pins apply on full runs. An absent file means no pins.
  - Halt step: `OVERRIDE_STALE` means a pin names a service or office that no longer exists. The halt goes to the operator, who edits or deletes that pin in `overrides.yaml`.
- `subroutines/targeted/select-office.md`:
  - The command always adds `--overrides <deliverable_dir>/overrides.yaml`. This is the base deliverable path, never the run folder. It adds `--head-terms <run>/head-terms.yaml` only when this request supplies `inputs.head_terms`.
  - With `--head-terms`, `plan-keywords.ts` writes the pins into `overrides.yaml` before `plan.yaml`. Exit 1 leaves both unchanged.
  - `OVERRIDE_STALE` and `ENTRIES_INVALID` halt the same way as the other codes.
- `subroutines/targeted/apply-change.md`:
  - `merge-office.ts --phrases <deliverable_dir>/phrases.yaml --office <office> --entries <run>/phrases.yaml`, plus `--head-terms <run>/head-terms.yaml` when the request supplied `head_terms`.
  - With the flag, only the named services change: head term, volume, unsure, pinned, city phrase, and the `city/<city>/<service>` query.
  - Without the flag, the office entry, its geo rows and its `city/<city>` and `city/<city>/*` pages are replaced from the run. The run already read the pins from `overrides.yaml`. Drop the "base services marked pinned keep their pin" carry.
  - Office order never changes. Copy the `office total:` and `hub not recomputed:` lines whole into the log.
- `subroutines/discovery/keyword-volume.md`:
  - `cut-ideas.ts` writes only `candidates.yaml` and `volume-tasks.json`, and prints `candidates: N` and `volume tasks: N`.
  - Drop the geo task files, step 7 (printed geo lines) and the geo file in Output.
- `subroutines/output/write-phrases.md`: the stdout line kinds are `unfit:` and `refused region:`, plus `homepage:` and `pages:`. The log body has no unresolved geo areas.
- `subroutines/mapping/group-terms.md`: say "service" where it says offering "slug". Keys are `plan.yaml` `offerings[].service` values.
- `.claude/workspaces/website/blueprints/local-business-website.md`: line 765 says "geo areas per office (no volume, no town phrases or town pages)". Check lines 346 and 754 and leave them unless they claim volumes.
- `.claude/hooks/tests/fixtures/ia-spine/README.md`, stage 2 text only:
  - Line 26: the answers hold the keyword-ideas and city-phrase `search-volume` answers, with no geo-area answers.
  - Add one sentence: each `geo-areas.md` row becomes a `geo_areas` row with no lookup, and North Buffalo is a plain row.
  - Keep the re-record triggers.
  - This README is a doc, not a test, so it needs no `Test-Change` trailer.

## 5. Do-not, reasons and exceptions

- Edit no script, settings, test or recording. R1 owns scripts and settings in parallel, tests are A's locked proof, and recordings are A's re-record.
- Add no subroutine, route or heading scheme. The design locks the skill's shape.
- Name no library in a subroutine. That would force regenerating `context-loading-coverage.md`.
- Run nothing paid (no DataForSEO, no model runs).
- Do not stop processes by pattern. Use `akrogon stop-run <id>`.
- Use no `git stash`. Commit messages carry no `Co-Authored-By` line.

Reasons restated: parallel ownership, locked tests, locked skill shape, and paid grants. The only exception is a revised brief from A. A contract question comes back as a mismatch with the exact text you need.

## 6. Ordered steps

1. Install: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Edit `SKILL.md` (criteria 1, 3).
3. Edit the six subroutines (criteria 1, 4).
4. Edit the blueprint line and the README (criterion 1).
5. Run section 7. Then run `git grep -n -i -e geo -e slug -- .claude/skills/arch-research-keywords/SKILL.md .claude/skills/arch-research-keywords/subroutines` and check that each hit is intended.
6. Commit once.

Advisory size: 9 files, under 36 turns.

## 7. Commands

- `akrogon run-check --name r2-scan -- bun run skills:scan`
- `akrogon run-check --name r2-blueprints -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'blueprints'`

## 8. Done-when, evidence and report

Done when the criteria hold, both commands are green with their `check <label>: <exit> <path>` lines cited, and one commit sits on your detached HEAD. Return the commit ID and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
