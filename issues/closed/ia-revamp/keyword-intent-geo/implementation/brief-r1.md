# Brief R1 (check.fix round 1): keyword scripts and settings for the amended output contract

## 1. Goal

Change the `arch-research-keywords` scripts and settings so they follow the amended contract: geo areas as plain `{office, area}` rows with no lookup, the `service` key, `overrides.yaml` pins, per-term volumes and strict keys. Plan decisions E1-E8 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-intent-geo/plan.md`, section "Replan (2026-11-16, check.fix round 1)". Those decisions bind. The values below are copied from them.

## 2. Numbered acceptance criteria

The planned tests are in `.claude/hooks/tests/ia-spine.test.ts`, stage 2. They are committed at your HEAD (0d1e70d4e4, 5cd4337392). Many stage 2 cases replay the committed recordings. Those recordings still hold the old `plan.yaml` shape, so replay cases stay red until A re-records them. That is expected, and it is not a mismatch.

1. These cases are green, because they need no recording replay:
   - kig-c1 "hand-written groups", "a record phrase naming the office city"
   - kig-c2 "hand-written volumes"
   - kig-c3
   - kig-c4 "a hand-written geo-areas.md mixing bullets and a table"
   - kig-c7 "targeted head_terms: writes overrides.yaml" and "pins at two offices"
   - "targeted planning creates a fresh office run folder"
   - the national MISSING_BUSINESS_DATA and read_place cases
2. kig-c9 is green except for doc hits. The settings file and scripts name none of `geo_min_volume`, `geo_tasks_per_call`, `service_search_limit_per_office` or `town_search_limit_per_office`. R2 owns the docs in parallel.
3. Your diff implements E1-E8 below, so the replay cases go green once A re-records them. These are kig-c1 Buffalo, kig-c2 Buffalo, kig-c4 Buffalo, kig-c6, kig-c7 replace merge, kig-c8, kig-c11 and kig-c12.

## 3. Read-first list

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/skills/arch-research-keywords/scripts/keyword-research.ts` in full, and the 5 CLIs beside it
- `.claude/skills/arch-research-keywords/data/settings.yaml`
- The stage 2 cases named above, in the test file
- Pattern for strict keys: `refuseUnknownKeys` at `.claude/skills/admin-add-business-records/scripts/business-facts.ts:82`

## 4. Change list and needed interfaces

You own `.claude/skills/arch-research-keywords/scripts/*.ts` and `.claude/skills/arch-research-keywords/data/settings.yaml`, and nothing else. A's test commits have landed. You share no test resource with R2 (docs).

- E1 Settings: remove `geo_min_volume` and `geo_tasks_per_call` from the file and from `SETTINGS_SHAPE`.
- E2 Geo areas:
  - `officeTowns` returns `{office, area}` rows with no Ads lookup and no code or type. Area parsing stays the same: USPS code and parentheses stripped, so "Kaisertown (Buffalo), NY" gives "Kaisertown".
  - `geoAreaTexts` must keep file order across bullets and table rows. Today it lists table cells first.
  - `plan.geo_areas` and `phrases.geo_areas` are both `[{office, area}]` for the planned offices.
  - Remove all of these: `geoTaskFiles`, geo task files, the printed search-volume commands, geo files in `ANSWER_MISSING`, `GEO_PHRASE_SHAPE`, geo volumes, eligibility, the `unresolved geo area:` line, `GEO_REASONS`, and the geo sort.
  - `cut-ideas.ts` prints only `candidates: N` and `volume tasks: N`.
- E3 Keys:
  - `plan.yaml` `offerings[].slug` becomes `offerings[].service`.
  - `offices[].city_phrases` becomes `[{service, term}]`.
  - The hub page is `service/<service>`.
  - No `slug` key remains in `plan.yaml` or `phrases.yaml`, and the `SlugTerm` type goes.
- E4 `overrides.yaml`:
  - Shape: `{pins: {<service>: {<office>: <term>}}}`. The top level is strict, and the inner maps are keyed by data.
  - `plan-keywords.ts` gains an optional `--overrides <file>`.
    - It is valid only with `--route local`. Any other route is a usage error, exit 2.
    - An absent file means no pins.
  - `--head-terms <file>` needs both `--office` and `--overrides`. Without either, it is a usage error, exit 2.
  - The head-terms file is a YAML map from service to term.
  - Order of work. Every check runs before any write:
    1. Build the plan.
    2. Read overrides.
    3. Read head terms. A service that is not a plan offering, or a blank term, is `ENTRIES_INVALID`.
    4. Merge the head terms into pins at `--office`. An existing service+office entry is replaced in place. A new service is appended, and a new office under an existing service is appended.
    5. Check every merged pin, over all GBP profiles and not only the planned offices. A failing pin is `OVERRIDE_STALE` (a new `KeywordResearchCode`), with `<file>: pins.<service>: not a plan offering` or `<file>: pins.<service>.<office>: not an office in facts/gbp-profiles.yaml`.
    6. Set `plan.pins = [{service, office, term}]` for the planned offices, in overrides order: services in file order, then offices.
    7. Write `overrides.yaml` (only when `--head-terms` is given, creating its folder), then `plan.yaml`, then `ideas-tasks.json`.
  - Exit 1 writes nothing and leaves an existing `overrides.yaml` and `plan.yaml` byte-equal.
  - `plan.head_terms` is gone.
- E5 Pinned build:
  - For a `plan.pins` entry at an office:
    - `head_term` is the pin term;
    - `volume` is the saved answer at the office code, else null with `unsure: [unknown_volume]`;
    - `pinned` is true;
    - `city_phrase` is true when the term equals that office's city phrase.
  - A pin joins no task, never changes `grouped_volume` or the hub, and applies on full and targeted runs. Volume tasks today hold only record, city and region phrases, so pins stay out of them.
- E6 `terms` becomes `[{term, volume}]`.
  - `volume` is the saved answer at that office code. It is null when no row exists, and a saved 0 stays 0.
  - The existing sort holds: volume descending, null last, then text.
- E7 `merge-office.ts --phrases --office --entries [--head-terms <file>]`:
  - With the flag, for each named service, only these change from the entries: `head_term`, `volume`, `unsure`, `pinned`, `city_phrase` and its `city/<city>/<service>` page query, which becomes `[head_term]`. A service missing from the entries office is `ENTRIES_INVALID`. Everything else comes from the base.
  - Without the flag, use replace mode as today, but drop the base-pin carry (`basePins`).
  - Office order and the `office total:` and `hub not recomputed:` lines stay unchanged.
  - `merge-office.ts` writes only `phrases.yaml`.
- E8 Strict keys:
  - `object` refuses an undeclared key through `bad`, with detail `unknown key; allowed <keys>`.
  - Add `openObject`, which ignores extra keys. Use it at every `ANSWER_SHAPE` level: answer, task, data, `ROW_SHAPE` and monthly.
  - `fieldInvalid(file)` appends `; rerun keyword research`.
  - `checkGroups` takes the groups file path. Shape errors read `GROUPS_INVALID: <file>: <where>: <detail>; rerun keyword research`. Placement errors keep today's text.
  - Merge entries stay `ENTRIES_INVALID`.
  - Add no version field.

## 5. Do-not, reasons and exceptions

- Edit no test, recording, fixture or doc. Tests are A's locked proof, recordings belong to A's re-record, and docs are R2's. A planned test that stays red when your code is correct comes back as a mismatch, with the assertion, the received value and the brief line.
- Add no fallback, compatibility reader for the old shape, or version field. The brief makes an old file a refusal.
- Run nothing paid (no DataForSEO, no model run) and no capture script. The grants belong to A's re-record.
- Do not stop processes by pattern. Use `akrogon stop-run <id>`.
- Use no `git stash`. Commit messages carry no `Co-Authored-By` line.

Reasons restated: locked tests, a parallel docs owner, paid grants, and the brief's refusal rule. The only exception is a revised brief from A.

## 6. Ordered steps

1. Install: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. E1, E2, E3 in `keyword-research.ts`, `cut-ideas.ts` and `settings.yaml` (criteria 1, 2).
3. E8 strict and open shapes, then `checkGroups` with its file in `check-groups.ts` and `build-phrases.ts` (criterion 3).
4. E4 in `plan-keywords.ts` and `keyword-research.ts`, then E5 and E6 in `buildPhrases` (criterion 1, the kig-c7 cases).
5. E7 in `merge-office.ts` and `mergeOffice` (criterion 1).
6. Run section 7. Run `git grep -n -e geo_min_volume -e geo_tasks_per_call -- .claude/skills/arch-research-keywords/scripts .claude/skills/arch-research-keywords/data` and expect no hit.
7. Commit once.

Advisory size: 6 files, under 30 turns.

## 7. Commands

- `akrogon run-check --name r1-green -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'hand-written|record phrase naming|close variants|mixing bullets|writes overrides.yaml|pins at two offices|fresh office run folder|MISSING_BUSINESS_DATA|read_place wins'`
- `akrogon run-check --name r1-typecheck -- bun run skills:typecheck`
- `akrogon run-check --name r1-lint -- bunx biome lint .claude/skills/arch-research-keywords/scripts`

## 8. Done-when, evidence and report

Done when the criteria hold, the three commands are green with their `check <label>: <exit> <path>` lines cited, and one commit sits on your detached HEAD. Return the commit ID and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
