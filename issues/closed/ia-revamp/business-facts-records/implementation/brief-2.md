# Brief 2: Google Ads location list (U2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/business-facts-records-u2` (detached at the leaf HEAD). Run `bun install --frozen-lockfile --backend=copyfile` there first.

## 1. Goal

`locations --country <cc> --out <dir> --list ads` saves the Google Ads location list (plan D9), so the record check can test every `read_place` against both lists.

## 2. Acceptance criteria

1. `--list ads` sends one `GET keywords_data/google_ads/locations/<cc>` and writes the raw body to `<out>/locations-ads-<cc>.json` with the same envelope checks, `wx` refusal and `cost: 0` result as today's SERP path.
2. `--list` absent or `serp` behaves exactly as today (`serp/google/locations/<cc>`, `locations-<cc>.json`).
3. Any other `--list` value, including a bare `--list` (parsed as `true`), throws `DataforseoInputError` before any request.

Planned test that exercises 1: `.claude/hooks/tests/ia-spine.test.ts` `saveLists()` replays `recordings/locations-ads-us.json` through `locations(ctx({ country: 'us', list: 'ads', out }))` and asserts the request path `/v3/keywords_data/google_ads/locations/us` and the saved file `locations-ads-us.json`. The rest of that test needs U1's scripts (a sibling worker), so in your worktree the records cases will then fail on a missing `build-gbp-profiles.ts` instead of `locations answer file already exists`. That change of failure is your evidence. Criterion 2 is covered by the existing `integrations/tests/dataforseo.test.ts` locations tests, which must stay green.

## 3. Read-first list

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `integrations/dataforseo/commands/locations.ts` (the whole command; extend it, do not add a new command: the command list is pinned in a test another leaf owns)
- `integrations/dataforseo/shared.ts` (`dataforseoFetch`, `DataforseoInputError`, `requireOutDir`)
- `integrations/dataforseo/README.md` (the `locations` line under Commands, and the Run block)

## 4. Change list and interfaces

Owned paths (only these): `integrations/dataforseo/commands/locations.ts`, `integrations/dataforseo/README.md`. No prerequisite. No shared test resource.

- In `locations.ts`, read `ctx.args.list`: `undefined` or `'serp'` -> endpoint `serp/google/locations/<cc>`, file `locations-<cc>.json`; `'ads'` -> endpoint `keywords_data/google_ads/locations/<cc>`, file `locations-ads-<cc>.json`; anything else -> `DataforseoInputError` naming `--list` and the allowed values, thrown before `dataforseoFetch`. Keep it one mapping, not two code paths.
- README: the `locations` Commands line names `--list serp|ads` (default `serp`), the Ads endpoint and file name; add one Run example. Keep the existing wording otherwise.

## 5. Do-not, reasons and exceptions

- Do not edit any test or fixture (planned tests are A's; `integrations/tests/dataforseo.test.ts` is owned by another leaf). Exception: none; a wrong test is a mismatch returned with evidence.
- Do not register a new command or change `index.ts`/`config.yaml` (pinned command list in another leaf's test). Exception: a revised brief from A.
- Do not call the real API or read any `.env`.

Reasons and exceptions restated: tests are A's or another leaf's (mismatch); no new command (revised brief); no live call, no `.env`.

## 6. Ordered steps

1. Edit `locations.ts` (criteria 1-3).
2. Run the existing integration tests (criterion 2 green).
3. Run the spine test and confirm the records cases now fail on the missing U1 script rather than on `locations answer file already exists` (criterion 1).
4. Edit the README line.

Advisory size: 2 files, under 8 turns.

## 7. Commands

- `akrogon run-check --name u2-dataforseo -- bun test --isolate ./integrations/tests/dataforseo.test.ts` (must be green)
- `akrogon run-check --name u2-spine -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts` (report the failure message of the records cases)

## 8. Done-when, evidence and report

Done when the integration tests are green and the spine's records cases get past `saveLists()`. Commit only the two owned files in one commit (no co-author line) and return its id. Cite each `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
