# Plan: dataforseo-keyword-commands

Base `a6069248b019a5f95627b83e8aa8f7b494926c7a`. Test commit `dfc18712575e0bda407d4f7e813f319eaf00b11f` (tests only, no product code).

## Read first

- `integrations/dataforseo/shared.ts` — `runPaidBatch`, `PaidSpec`, the pre-request validation loop (allowed fields, duplicate fingerprints), raw-answer save path.
- `integrations/dataforseo/commands/business-info.ts` — the command shape to copy.
- `integrations/dataforseo/index.ts`, `integrations/dataforseo/config.yaml`, `integrations/dataforseo/README.md` — registration.
- `integrations/_internal/registry.ts:55-90` — module commands must exactly match `config.yaml` commands.
- `integrations/_runner.ts:164-200` — `runIntegrationCli`, the entry the criterion 4 test drives.
- `integrations/tests/dataforseo.test.ts` — existing suite plus the new cases at the end of the file.
- `integrations/docs/README.md` (from `docs/reference-index.md`, Integrations line).
- Closed sibling `issues/closed/dataforseo-integration/dataforseo-commands/{plan.md,implementation/report.md}` — how the first recordings were captured (inputs and manifests kept under `implementation/live-capture/`, captures through `bun --env-file=<framework .env> integrations/_runner.ts`).
- DataForSEO docs read 2026-11-15: `docs.dataforseo.com/v3/keywords_data/google_ads/keywords_for_keywords/live/` (keywords required, max 20, 80 chars; `location_coordinate` returns data "for the country the specified coordinates belong to"; result items carry `search_volume`, null when no data) and `.../search_volume/live/` (keywords max 1,000; same location fields and coordinate note; `search_volume` null when no data).
- `learnings/LESSONS.md`: no lesson names this integration. The 2026-10-28 line ("record one real run and replay it bound to its inputs") matches this leaf's approach.

## Decisions

- **D1 — Two command files on `runPaidBatch`.** `commands/keyword-ideas.ts` (endpoint `keywords_data/google_ads/keywords_for_keywords/live`, command `keyword-ideas`) and `commands/search-volume.ts` (endpoint `keywords_data/google_ads/search_volume/live`, command `search-volume`), each one `runPaidBatch` call like `business-info.ts`. Answer files are `<command>-<fingerprint>.json`, manifest and cost handling unchanged.
- **D2 — Allowed fields.** Both lists, from the docs above: `keywords`, `location_name`, `location_code`, `language_name`, `language_code`, `search_partners`, `date_from`, `date_to`, `sort_by`, `include_adult_keywords`, `tag`. `location_coordinate` is left out on purpose, with a comment citing the docs' country-level note.
- **D3 — Coordinate refusal is the allowed-field check.** A task with `location_coordinate` is refused by the existing allowed-field loop, which names the field. No new code path.
- **D4 — Per-command task check in `runPaidBatch`.** `PaidSpec` gains optional `validateTask: (task: Readonly<Record<string, unknown>>, index: number) => void`, called inside the existing allowed-field loop in `runPaidBatch`, right after a task's field check. That loop runs over every task before the duplicate check, the manifest write and any fetch. Existing commands pass no `validateTask` and behave as before. The check throws `DataforseoInputError` and never changes the task.
- **D5 — Location required.** `requireTaskLocation(task, index)` exported from `shared.ts`: refuses unless `location_code` is an integer or `location_name` is a non-empty string. Message names `location_code or location_name`. Used by both commands (search-volume passes it directly as `validateTask`).
- **D6 — Seed cap on keyword-ideas only.** keyword-ideas' `validateTask` refuses unless `keywords` is an array of 1 to 20 entries (message names "20"), then calls `requireTaskLocation`. search-volume has no 20 cap: the docs allow 1,000 phrases and the brief's 20 limit names seeds. Note for review below.
- **D7 — Raw answer kept as-is.** The answer file stays the scrubbed raw body that `runPaidBatch` already writes. No parsing, so `search_volume` values, nulls included, reach the file unchanged.
- **D8 — Recordings.** One real call per command through the runner entry, under the grant, written to `implementation/live-capture/outputs/` in the leaf folder. The answer file is copied byte-for-byte to `integrations/tests/fixtures/dataforseo/keyword-ideas-live.json` and `search-volume-live.json`. Inputs kept in `implementation/live-capture/inputs/`. Tasks: keyword-ideas `{"keywords":["bed bug exterminator","mouse exterminator","pest control"],"location_code":1022764,"language_code":"en"}` (P34 seeds). search-volume `{"keywords":["pest control western new york","pest control buffalo niagara","exterminator sanborn ny"],"location_code":21167,"language_code":"en"}` (P35 phrases, all null on 2026-11-15).
- **D9 — Registration.** Keys `'keyword-ideas'` and `'search-volume'` in `index.ts`. Same names appended to `config.yaml` `commands`. README gets two command lines plus one sentence: keyword-ideas refuses more than 20 seeds, both refuse a task with no location, `location_coordinate` is not accepted.

Open-for-the-plan questions in the design: none for this leaf. Exclusions kept: no grouping, capping or head-term logic.

## Interfaces

- CLI: `bun run integration dataforseo keyword-ideas|search-volume --input <tasks.json> --out <existing dir> --max-cost <usd>`.
- Task: `keywords` (string list, ≤ 20 for keyword-ideas), `location_code` (int) or `location_name` (canonical string), `language_code`, plus the D2 optional fields.
- Output: `<command>-<fp>.json` raw answer plus `manifest-<stamp>-<nonce>.json` with the per-task `cost` and `totals.spent`, unchanged from `runPaidBatch`.
- `shared.ts` additions: `PaidSpec.validateTask?` and exported `requireTaskLocation`.

## Waves

Serial-solo: every wave holds one unit, so A implements with no workers.

### Wave 1 — U1 product code

Owns: `integrations/dataforseo/shared.ts`, `integrations/dataforseo/commands/keyword-ideas.ts` (new), `integrations/dataforseo/commands/search-volume.ts` (new), `integrations/dataforseo/index.ts`, `integrations/dataforseo/config.yaml`, `integrations/dataforseo/README.md`. Shared test resource: none. Prerequisites: test commit `dfc187125`.

| File | Criterion |
|---|---|
| `shared.ts` (D4, D5) | 3 |
| `commands/keyword-ideas.ts` (D1, D2, D3, D6) | 1, 3 |
| `commands/search-volume.ts` (D1, D2, D3, D5) | 2, 3 |
| `index.ts`, `config.yaml` (D9) | 4 |
| `README.md` (D9) | doc |

After U1, the refusal, module and registry cases are green. Replay and entry cases stay red until U2 adds the recordings.

### Wave 2 — U2 live captures

Owns: `integrations/tests/fixtures/dataforseo/keyword-ideas-live.json`, `integrations/tests/fixtures/dataforseo/search-volume-live.json` (new), leaf `implementation/live-capture/`. Shared test resource: operator DataForSEO account under the grant. Prerequisite: U1.

1. Write the D8 inputs to `<leaf>/implementation/live-capture/inputs/{keyword-ideas,search-volume}.json`.
2. Write the count line, then: `akrogon run-check --name capture-keyword-ideas -- bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env integrations/_runner.ts dataforseo keyword-ideas --input <leaf>/implementation/live-capture/inputs/keyword-ideas.json --out <leaf>/implementation/live-capture/outputs --max-cost 0.1`. Complete the count line with outcome and cost.
3. Same for `search-volume` (`--name capture-search-volume`).
4. `cp` each `<command>-<fp>.json` answer to its fixture name, then `cmp` it against the answer file.
5. Commit the fixtures with a `Test-Change:` trailer per new fixture path, naming the capture command, the date and "real API output; no expectation changed". Each added fixture matches the test-file path rule and is outside the planning record.

`--max-cost 0.1` lets at most one charged attempt per launch go out: after the first charge of about $0.09, the cap check (`charged + highest > max`) blocks a charged retry.

### Docs

- `integrations/dataforseo/README.md` — add the two commands and the refusal sentence (U1).
- No other agent or human doc is affected. `integrations/docs/*` describe the generic contract, which does not change.

## Criterion → proof

Runner: `bun test` (configured toolkit `bun:test`). Every proof runs through `akrogon run-check`.

### Criterion 1 — keyword-ideas recording

- Boundary: the `keyword-ideas` command with the fetch seam replaying the committed real answer, and the real call through `_runner.ts` in U2.
- Before: no command, no recording. After: `keyword-ideas-<fp>.json` byte-equal to the recording, every result item has a `search_volume` key (number or null) and at least one is a number, recorded `data.keywords` equals the three seeds and `data.location_code` is 1022764, the request body sent equals `[task]`, and the manifest row and `totals.spent` equal the recorded non-zero cost.
- Catches: dropped or rewritten volumes, a request differing from the input, missing cost.
- Tests: `committed recordings replay through the commands (criterion 2) > keyword-ideas ...` and `keyword-ideas and search-volume recordings (brief criteria 1 and 2) > keyword-ideas sends the three Buffalo seeds ...`.
- Command: `akrogon run-check --name c1 -- bun test ./integrations/tests/dataforseo.test.ts -t 'keyword-ideas'`. Size: seconds.
- Rerun trigger (recorded outside stage): re-record only when a model-facing input changes, meaning the task input (D8), the allowed-field list or task shape (D2), or DataForSEO's request or response contract, or when the recording is missing or unreliable. Recording: `integrations/tests/fixtures/dataforseo/keyword-ideas-live.json`, captured by the U2 step 2 command, date in its `time` field and the report. Consumers replaying it: the two tests above and the criterion 4 entry test.
- Conditions:
  - Volumes stay unchanged from response to file (D7). Traced reason it cannot break in this leaf: the save line `fsp.writeFile(filePath, scrubSecrets(bodyText, credentials))` is not touched by D1-D9, and `scrubSecrets` replaces only the login, password and auth header strings. The byte-equality assertion catches any change anyway.
  - Request equals the input task (D4 `validateTask` takes `Readonly` and returns void). Case: `expect(calls[0]!.body).toEqual([KEYWORD_IDEAS_TASK])`.
- Red at planning: `check plan-red-missing-commands: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/dataforseo-keyword-commands/implementation/check-plan-red-missing-commands-1794771140402-2027667.log` — `Cannot find module '../dataforseo/commands/keyword-ideas'`. (An earlier run of the same label at `...-1794771135243-2027237.log` failed on missing `node_modules` before setup. That was a setup gap, not the planned red.)

### Criterion 2 — search-volume recording, nulls kept

- Boundary and after-state as criterion 1, for `search-volume` at 21167. Also: the recording holds at least one null `search_volume`, and the keywords with null volume in the saved file are exactly those in the recording.
- Catches: a null turned into 0 or dropped.
- Tests: the replay-table `search-volume` case and `... > search-volume sends the three region phrases at 21167 and keeps null volumes as null`.
- Command: `akrogon run-check --name c2 -- bun test ./integrations/tests/dataforseo.test.ts -t 'search-volume'`. Size: seconds.
- Rerun trigger: as criterion 1, for `search-volume-live.json` and the U2 step 3 command.
- Conditions: nulls stay null from response to file (D7). Same traced reason as criterion 1. Case: the null-keyword list equality.
- Red, deliberate break (temporary product plus synthetic recording, both discarded): the save path rewrote `search_volume: null` to `0` through a parse and re-serialize step. `check plan-break-null-volume-2: 1 .../implementation/check-plan-break-null-volume-2-1794771182922-2030282.log` (`toEqual` failed, expected 3 null keywords, received none). A first attempt with a string replace (`plan-break-null-volume: 0`, `...-1794771174704-2029630.log`) stayed green because the synthetic file had a space after the colon, so the break never applied. It is not evidence.
- Open limitation: if the live call returns a number for all three phrases, the "at least one null" assertion goes red. U2 then records that output in the report and makes at most one more search-volume capture with three other region phrases at 21167, inside the grant.

### Criterion 3 — refusals before any request

- Boundary: each command's real call with the no-network guard runtime.
- After: `DataforseoInputError`, no fetch (`calls` empty), no manifest or answer file in `--out`.
- Tests (`keyword command refusals before any request (brief criterion 3)`): `keyword-ideas refuses more than 20 seeds`, `both commands refuse a task with no location_code or location_name`, `both commands refuse a coordinate location by field name`, `a refused task later in the list stops the earlier valid tasks too`.
- Command: `akrogon run-check --name c3 -- bun test ./integrations/tests/dataforseo.test.ts -t 'keyword command refusals'`. Size: seconds.
- Conditions and their cases:
  - Nothing is sent before a refusal, including earlier valid tasks in the same list. This is the loop condition, since `runTask` runs per row. D4 puts `validateTask` in the pre-loop. Case: the mixed-list test. Red when `validateTask` was moved into `runTask` (temporary break): `check plan-break-validate-per-row: 1 .../implementation/check-plan-break-validate-per-row-1794771174365-2029462.log` (received a batch error instead of `DataforseoInputError`, because the valid first task was sent).
  - A coordinate is refused as a coordinate (D3). Case: pattern `/location_coordinate/`. Red with `location_coordinate` added to both allowed lists: `check plan-break-coordinate-allowed: 1 .../implementation/check-plan-break-coordinate-allowed-1794771174537-2029540.log` (received "needs location_code or location_name").
  - The 20-seed cap holds (D6). Red with the cap raised to 2000: `check plan-break-seed-cap: 1 .../implementation/check-plan-break-seed-cap-1794771174868-2029742.log`.
  - Missing location is refused (D5). Red with `requireTaskLocation` emptied to a no-op (temporary break): `check plan-break-no-location-check: 1 .../implementation/check-plan-break-no-location-check-1794771302703-2033936.log` (the no-location case and the mixed-list case failed, the seed-cap and coordinate cases passed).

### Criterion 4 — entry, registry, existing tests

- Boundary: `runIntegrationCli(['dataforseo', <command>, ...])`, the same function `bun run integration` calls. It loads the registry, which refuses a module and config mismatch.
- After: `result.ok`, `result.action` equals the command, one fetch to the live endpoint path, saved answer byte-equal to the recording. The module command list equals the seven names. `integrations:verify` finds both command files. All pre-existing cases in the file still pass.
- Tests: `keyword commands through the integration entry (brief criterion 4)` (two cases), `module and config declaration (criterion 10)`, plus the whole file.
- Commands: `akrogon run-check --name c4-suite -- bun test ./integrations/tests/dataforseo.test.ts` and `akrogon run-check --name c4-verify -- bun run integrations:verify`. Size: seconds. The U2 captures are also real runs through `_runner.ts`.
- Condition: config and module stay in step. Registry `validateDeclaredCommands` enforces this on every runner load. The entry case fails if either side is missing.
- Red at planning: the missing-module log above.

### Planning sanity run (temporary, discarded)

With a temporary product matching D1-D9 and two synthetic recordings shaped like the docs: `check plan-temp-green: 0 .../implementation/check-plan-temp-green-1794771157684-2028700.log` (60 pass), `check plan-temp-green-final: 0 .../check-plan-temp-green-final-1794771183210-2030359.log` after all breaks were reverted, and `check plan-temp-integrations-verify: 0 .../check-plan-temp-integrations-verify-1794771187870-2030858.log`. The entry test reaches the test fetch seam through the runner's dynamic registry import, which shares one module instance. Product files and synthetic fixtures were removed before the test commit (`git status` showed only the test file).

### Whole-leaf verification at implement end

`bun test ./integrations/tests/dataforseo.test.ts`, `bun run integrations:verify`, then `akrogon verify` (configured `cheap` check: lint, typechecks, secret-env index). No `merge_checks` or whole-suite requirement is added.

## Credentials

The design names `DATAFORSEO_LOGIN` and `DATAFORSEO_PASSWORD` (holder: framework repo `.env`, N1). `akrogon status dataforseo-keyword-commands` printed no `Missing:` lines on 2026-11-15, so there is no blocker. Captures read them only inside the run process via `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env`.

## Grant count lines

Grant: readiness `grants[0]` (operator 2026-11-15, signposts N3). Operations `keywords_for_keywords/live`, `search_volume/live`. Bound: at most $0.50 total and at most 10 API requests for this leaf, counting every request that reaches a paid endpoint whatever its outcome. stop_line: no account, limit or billing changes, no other endpoint.

- Prior use: none. This is the leaf's first pass. Chart proofs P34 and P35 ($0.18) ran under N2 before this leaf and do not count against this grant.
- Planning (A): 0 paid launches, 0 requests, $0.
- U2 planned: 2 launches, expected 2 requests, about $0.18. Worst case per launch with `--max-cost 0.1` is one charged request plus uncharged network or 5xx retries, up to 4 requests. Before each launch, A checks that requests so far + 4 ≤ 10 and spend so far + $0.10 ≤ $0.50, and takes the operator-blocker stop otherwise. Headroom after a clean U2 is about $0.32 and 8 requests, enough for the criterion 2 contingency capture and one re-proof per command at check.fix.

## Notes for review

- Brief vs design: the design's Interfaces line says "a task holds `keywords` (max 20)" for both commands. The brief scopes the 20 cap to keyword-ideas seeds, and the docs allow 1,000 phrases for search-volume. D6 caps keyword-ideas only. This is not a design conflict: the design's K-a fill places the 20-seed limit on keyword ideas.
- D4 adds an optional hook to the shared batch. The alternative was having each command load and check the input itself, which would duplicate `loadTasks`.
- `keyword-ideas-live.json` may be around 1 MB (P34 returned 1,636 ideas). The repo already commits the 9.9 MB `locations-us.json`.
- No slow run, so there are no restart boundaries.
