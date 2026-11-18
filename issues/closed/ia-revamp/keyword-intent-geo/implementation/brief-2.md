# Brief 2 (U2): skill docs and subroutines

## 1. Goal

Update the agent and human docs of `arch-research-keywords` so the model follows the new contract: the provider map in `groups.yaml`, geo-area volumes instead of towns, one printed geo command per file, the `head_terms` input on the targeted route, and the two targeted merge modes. Plan decisions D1, D10-D18 and N1 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-intent-geo/plan.md` (read Decisions, Interfaces and Implementation notes; they bind).

## 2. Numbered acceptance criteria

1. Each doc below states the new contract, and no doc in your list mentions towns, town phrases, town pages, `unresolved town` or `town/` pages, except where it says they are gone.
2. `.claude/skills/arch-research-keywords/SKILL.md` frontmatter still validates: `bun run skills:scan` passes. Run `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'blueprints'` to confirm that the blueprint case ("the keyword-research phase sits after ...") stays green.
3. `git grep -n -e service_search_limit_per_office -e town_search_limit_per_office -- .claude/skills .claude/workspaces` finds nothing in your files. Settings and scripts are U1's files.
4. Your docs and U1's scripts agree on file names, flags and stdout line kinds. The binding values are in section 4, and U1 implements them from the same plan.

Planned tests are A's. You run only the commands in section 7 and write or edit no test.

## 3. Read-first list

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- the plan.md sections named in section 1
- every file in your owned list (section 4), read whole before editing
- `.claude/skills/arch-research-keywords/scripts/*.ts`, header comments only, for the current CLI usage lines
- Pattern to copy: the current subroutine step style in `subroutines/discovery/keyword-volume.md`, including its project-root `cd` and `<rel>` path rule

## 4. Change list and needed interfaces

You own these paths and nothing else (no prerequisite, no shared test resource):

- `.claude/skills/arch-research-keywords/SKILL.md`:
  - The description says geo-area volumes replace town pages. It also names the provider-seeking head terms and grouped-volume order, but stays one paragraph.
  - Add an optional input `head_terms` (`type: object`): an offering slug to an accepted head term, valid only with `office`.
  - The produces line says "head terms per offering and place, grouped volume order, the homepage term, office home read pages, geo-area volumes and page queries".
  - Dispatch: `head_terms` without `office` halts with `HALT: MISSING_INPUT: office`.
  - The Run Rules writable-files line lists `groups.yaml`, `head-terms.yaml` and the log.
  - Update the `prep/local-offerings` table row ("towns" becomes "geo areas").
- `subroutines/mapping/group-terms.md`: on the local route, also write `provider: {<slug>: [<term>, ...]}`.
  - A provider term is a grouped term that a searcher types to hire a provider for that offering, such as "ant exterminator", not "how to get rid of ants".
  - Every marked term must sit in that slug's own group. A slug may have none.
  - National and e-commerce write no `provider` key.
  - The rule "Add no term and no key" stays. The script adds the city phrase and pinned terms, never the model.
  - Give one short local example.
- `subroutines/discovery/keyword-volume.md`:
  - `cut-ideas.ts` now also writes `geo-volume-tasks-<n>.json` and prints one `bun run integration dataforseo search-volume --input "<abs>" --out "<abs answers>" --max-cost <max>` line per file. These lines use absolute paths.
  - Run each printed line from the project root, one at a time, and copy each cost line to the log.
  - City phrases ride the existing `volume-tasks.json`.
  - Keep the existing `<rel>` rule for the commands that use `<run>`.
- `subroutines/output/write-phrases.md`: the stdout line kinds are `unfit:`, `refused region:` and `unresolved geo area:`. The log body names unresolved geo areas instead of unresolved towns. Stdout also shows `homepage:` and `pages:`, unchanged.
- `subroutines/targeted/select-office.md`:
  - Write `inputs.head_terms` verbatim to `<run>/head-terms.yaml` when given.
  - Copy every file of `<deliverable_dir>/answers/` into `<run>/answers/` without overwriting, on every targeted run, so each saved task is reused at $0.
  - Call `plan-keywords.ts ... --office <name>` plus `--head-terms <run>/head-terms.yaml` when the file exists.
  - A targeted run then makes no paid call for a pinned term.
- `subroutines/targeted/apply-change.md`:
  - `merge-office.ts` keeps its flags.
  - Pinned mode applies when the run's `phrases.yaml` has pinned services. Only those services' head term, volume, unsure, pinned, city phrase and `city/<city>/<slug>` page query change. Everything else comes from the base file.
  - Replace mode applies otherwise. The office entry, its geo rows and its `city/<city>` and `city/<city>/*` pages are replaced, and base services marked `pinned` keep their pin.
  - Office order never changes. Copy the `office total:` and `hub not recomputed:` stdout lines whole into the log.
- `subroutines/prep/local-offerings.md`: the Purpose says geo areas from geo-area records, resolved against the Ads location list. Drop towns.
- `.claude/workspaces/website/blueprints/local-business-website.md`, the line near 765 that says "town phrases": it now says geo-area volumes, with no town phrases or pages. Change only that line.
- `.claude/hooks/tests/fixtures/ia-spine/README.md`, the stage 2 text only:
  - Geo areas replace towns. "North Buffalo" is logged as an unresolved geo area.
  - The recordings include the geo-area and city-phrase `search-volume` answers.
  - The re-record triggers stay.
  - This README is a doc, not a test, so it needs no `Test-Change` trailer.

Binding values (also implemented by U1): settings keys `read_services_per_office` (10), `geo_min_volume` (20) and `geo_tasks_per_call` (10). Geo `reason` values are `no_ads_code`, `neighborhood`, `null_volume`, `low_volume` and `eligible`. Unsure values are `city_only` and `unknown_volume`.

## 5. Do-not, reasons and exceptions

- Do not edit scripts, settings, tests or recordings. U1 owns the scripts and settings in parallel, the tests are A's locked proof, and recordings belong to wave 2.
- Do not touch `orchestrator/domain-routing.md`, `skill-dependencies.yaml`, the national and e-commerce blueprints, or `context-loading-coverage.md`. The plan judged them correct unchanged.
- Add no new subroutine, route or section heading scheme. The design locks "no new script, route or subroutine".
- Do not name a library in a subroutine. That would require regenerating `context-loading-coverage.md`.
- Run nothing paid (DataForSEO, model runs).
- Do not stop processes by pattern. Use `akrogon stop-run <id>`.

Reasons restated: parallel ownership, locked tests, locked scope, and no paid work in wave 1. The only exception is a revised brief from A. A contract question, for example a flag U1 may name differently, comes back as a mismatch with the exact text you need.

## 6. Ordered steps

1. Install dependencies: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Edit SKILL.md (criteria 1, 2).
3. Edit the six subroutines (criterion 1, 4).
4. Edit the blueprint line and the README stage 2 (criterion 1).
5. Run section 7, then `git grep -n -i town -- .claude/skills/arch-research-keywords` and check that every remaining hit is intended.
6. Commit once, with no `Co-Authored-By` line.

Advisory size: 9 files, under 36 turns.

## 7. Commands

- `akrogon run-check --name u2-scan -- bun run skills:scan`
- `akrogon run-check --name u2-blueprints -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'blueprints'`

## 8. Done-when, evidence and report

- Done when the criteria hold, both commands are green with their `check <label>: <exit> <path>` lines cited, the town grep is clean apart from intended hits, and one commit sits on your detached HEAD.

Return the commit ID and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
