# Plan: dataforseo-commands

Slot A synthesis from `brief.md` + `design.md` (final shape `issues/chart/dataforseo-integration/forks/integration-shape.md` Taken 1-10, env-example-format item 6a).

## Decisions

- **D1 — Module shape.** `integrations/dataforseo/{config.yaml,index.ts,README.md,shared.ts,commands/{doctor,serp,content-parsing,business-info,locations}.ts}`. config.yaml: `integration: dataforseo`, `status: active`, `profiles.local.credentials` = `api_key_env: DATAFORSEO_PASSWORD` + `login_env: DATAFORSEO_LOGIN`, `env_file: .env`, `commands: [doctor, serp, content-parsing, business-info, locations]`. `index.ts` exports `commands` map + `writeCommands: []`, no auth, no `credentialTolerantCommands` (the runner's built-in `doctor` tolerance covers C1; paid commands get the runner's `api_key_env` enforcement for free).
- **D2 — Credentials.** One shared `dataforseoCredentials(ctx)` reads `ctx.envValues['DATAFORSEO_LOGIN']` (via profile config `credentials.login_env`) and `ctx.apiKey`; throws `DataforseoMissingEnvError` naming the missing env var before any fetch. Builds the Basic header once. The header value never reaches errors, files, manifests or stdout.
- **D3 — Test seam.** `setDataforseoRuntimeForTests({fetch, sleep, now})` + `getDataforseoRuntime()`, cloned from `integrations/pagespeed/shared.ts:103-116`. Tests fake `fetch` by URL fragment and record `init` (headers, body, signal). No sandbox surface.
- **D4 — Request shape.** `REQUEST_TIMEOUT_MS = 300_000` via `AbortSignal.timeout(300_000)` on every fetch. One task per `POST [task]`. `CONCURRENCY = 4` (< 10, under `user_data` 6/min and business_data's 30-call ceiling). Sequential-with-bounded-pool is acceptable; the cap check must run per-attempt inside the pool.
- **D5 — Paid-command driver.** `runPaidBatch(ctx, {command, endpoint, allowedFields, tasks})` in `shared.ts`; each `commands/*.ts` is a thin wrapper supplying the wrapper-supplied endpoint path and its `ALLOWED_FIELDS` set. Input checks run in order, all before any fetch: parse `--input` JSON list → every entry a plain object → every key in `ALLOWED_FIELDS` (refuse `DataforseoInputError` naming the field) → fingerprint dedup (refuse naming duplicate) → `--out` required, must exist and be a directory → `--max-cost` required, must be a finite number → credentials (D2) → pick a free manifest name.
- **D6 — Fingerprint.** `fingerprintTask(endpoint, task)`: canonical JSON (object keys sorted recursively), first 16 hex chars of SHA-256. Answer file name: `<command>-<fingerprint>.json`. Exported for tests; task-only form `fingerprintTask(task)` is what the test file asserts for dedup (endpoint fixed per command).
- **D7 — Manifest.** Name `manifest-<YYYYMMDDTHHMMSS.mmm>-<8 hex rand>.json`; created only if free, else `DataforseoInputError` mentioning `manifest`; rewritten atomically (tmp + rename) after each task row settles. Rows: `{task, endpoint, fingerprint, state: answered|reused|failed|skipped, file?, time, http_status?, task_status?, cost (number|null), error?}`. `totals: {spent, highest_single_cost, cost_state: exact|lower_bound}` (`lower_bound` once any `cost` is null).
- **D8 — Retry.** Waits `[10_000, 30_000, 60_000]` (pagespeed precedent): retried up to 3 times = 4 attempts, on network throw, HTTP >= 500, and task `status_code >= 50000`. Never retried: HTTP 401, HTTP 402, task codes 40100, 40200, 40203, 40210, 40501. Cap check runs before every attempt including retries.
- **D9 — Classification.** HTTP 5xx → retry class. HTTP 401/402 → `DataforseoApiError` + batch stop. Other HTTP >= 300 → task failure. Top-level `status_code != 20000`: code in account-wide set {40100, 40200, 40203, 40210} → batch stop; >= 50000 → retry; else task failure. Task `status_code != 20000`: same ladder; 40501 lands on the else branch (task failure, never retried, batch continues). Every task failing the same way stops the batch early when every *settled* task has an identical failure signature.
- **D10 — Cost accounting.** `spent` = sum of task `cost` over attempts (answered rows contribute `body.cost` or `body.tasks[0].cost`). `highest_single_cost` = max `cost` seen across attempts. An attempt with no answer records `cost: null` but adds `highest_single_cost` to the charged estimate used by the cap check (`spent_for_cap = spent + null_count * highest`). Before each attempt: if `spent_for_cap + highest_single_cost > max_cost` → write manifest, throw `DataforseoMaxCostError`, row state `skipped`. Reused rows cost 0 and skip the check.
- **D11 — Batch exit.** `ok: true` result when all tasks answer or reuse. Any failed/skipped/stopped task → throw `DataforseoBatchError` naming failed tasks (keyword/url plus status); the manifest on disk holds every row including `skipped`. Account-wide stop aborts remaining unstarted tasks.
- **D12 — Redaction.** Before writing anything (answer file bytes, manifest rows, error fields, command result, warnings), every produced string is scrubbed of the literal login value and the literal `Basic <base64>` header value → `[redacted]`. `DataforseoApiError` carries `{url, requestBody, httpStatus, taskStatus, responseBody}` all scrubbed; the Authorization header itself is never stored.
- **D13 — doctor.** Credential-tolerant via the runner's built-in `doctor` tolerance. With both names present: GET `appendix/user_data` (real fetch, real credentials), read `result[0].money.balance` and `money.limits.day.total`, return `{ok, action: 'doctor', integration, profile, balance, daily_money_limit, steps}`; raw body is parsed for those two numbers only, never saved or returned. With either name missing: `ok: false`, one `steps` entry per missing name with `ok: false` and `detail` naming the env var, no fetch.
- **D14 — locations.** `locations --country <c> --out <dir>`: GET `serp/google/locations/<c>` (free, no `--input`, no `--max-cost`), write raw body to `locations-<c>.json` in `--out`, result `{ok, file, cost: 0}`. `--out` must exist (D5 rule); the runner never sees positionals so country is a flag.
- **D15 — .env.example.** Verbatim block appended after the PAGESPEED section, committed in the same commit as `config.yaml` (the drift verifier must see names declared and present on every head).

## Open-for-the-plan questions resolved

1. **Allowed-field lists (from the live docs pages, fetched 2026-11-15):**
   - `serp`: `keyword`, `location_code`, `location_name`, `location_coordinate`, `language_code`, `language_name`, `depth`, `resolve_goto_urls`, `device`, `os`, `load_async_ai_overview`, `tag`, `max_crawl_pages`, `search_param`, `remove_from_url`, `people_also_ask_click_depth`, `group_organic_results`, `calculate_rectangles`, `browser_screen_width`, `browser_screen_height`, `browser_screen_resolution_ratio`, `url`, `se_domain`, `target`.
   - `content-parsing`: `url`, `custom_user_agent`, `browser_preset`, `browser_screen_width`, `browser_screen_height`, `browser_screen_scale_factor`, `store_raw_html`, `disable_cookie_popup`, `accept_language`, `enable_javascript`, `enable_browser_rendering`, `enable_xhr`, `switch_pool`, `ip_pool_for_scan`, `markdown_view`.
   - `business-info`: `keyword`, `location_name`, `location_code`, `location_coordinate`, `language_name`, `language_code`, `tag`.
   Cost-multiplying fields stay *allowed* — the criterion is that caller values pass through, per Taken 4 ("values come from the caller"). The leaf's own live tasks carry no JS/rendering flag and depth ≤ 10 per the grant bound.
2. **Fingerprint hash**: SHA-256 over canonical (sorted-key) JSON of the task, first 16 hex chars, combined with the endpoint path and command name.
3. **Manifest file name**: `manifest-<YYYYMMDDTHHMMSS.mmm>-<8 hex>.json`, collision = refusal (D7).

## Read-first paths

- `integrations/docs/integration-contract.md`, `integrations/docs/add-integration.md` — contract and checklist.
- `integrations/pagespeed/shared.ts:103-116` — runtime override seam to clone.
- `integrations/pagespeed/commands/collect.ts:20-160` — retry waits, hold classification, identical-failure stop.
- `integrations/pagespeed/commands/doctor.ts` — credential-tolerant doctor shape.
- `integrations/_internal/profiles.ts:56-71`, `integrations/_runner.ts:60-107` — `envValues`, `missingCredentialEnv`, `apiKeyEnv` plumbing.
- `integrations/portal/shared.ts:11-25` — `PortalApiError` shape to mirror (`DataforseoApiError`).
- `integrations/tests/pagespeed.test.ts` — test conventions (fixtureRoot, installRuntime, expectThrow, makeContext).
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts:150-212` — collects every `credentials.*_env` name.
- `issues/chart/dataforseo-integration/forks/integration-shape.md` — Taken items 1-10, operation proofs P1-P6.
- `learnings/history/2026-09-13-leaf-artifacts-authoritative-checkout.md` — leaf artifacts live in the registered checkout, not the worktree issues/ tree.

## Needed interfaces (exported from `integrations/dataforseo/shared.ts`)

- `API_HOST = 'https://api.dataforseo.com'`, `API_VERSION = 'v3'`, `REQUEST_TIMEOUT_MS = 300_000`, `CONCURRENCY = 4`, `RETRY_WAITS_MS = [10_000, 30_000, 60_000]`
- `setDataforseoRuntimeForTests(runtime | null)`, `getDataforseoRuntime()`
- `dataforseoCredentials(ctx) → {header}`
- `fingerprintTask(task)` / `fingerprintTask(endpoint, task)`
- `runPaidBatch(ctx, {command, endpoint, allowedFields, tasks})`
- `DataforseoApiError`, `DataforseoInputError`, `DataforseoMissingEnvError`, `DataforseoMaxCostError`, `DataforseoBatchError`
- Per-command `ALLOWED_FIELDS` sets (in each `commands/*.ts`)

## File / criterion checklist, grouped into waves

### Unit U1 — integration surface, paid engine, tests, `.env.example` (all implementation)

Owns: `integrations/dataforseo/**` (new), `integrations/tests/dataforseo.test.ts` (committed), `integrations/tests/fixtures/dataforseo/*.json` (new), `.env.example`.

| File | Criterion |
|---|---|
| `config.yaml`, `index.ts`, `README.md` | module shape; `integrations:verify`; drives C10 |
| `.env.example` DataForSEO block | C10 |
| `shared.ts` | C2-C9 machinery |
| `commands/doctor.ts` | C1 |
| `commands/serp.ts`, `content-parsing.ts`, `business-info.ts` | C2-C7 |
| `commands/locations.ts` | C8 |
| `integrations/tests/fixtures/dataforseo/serp-live.json`, `content-parsing-live.json`, `business-info-live.json`, `locations-us.json` | C2, C8 replay |

### Unit U2 — live captures (serial after U1)

Real calls through the shipped commands, answers committed as recordings. Covered by grant `approved 2026-11-14` (operations list, $0.25 bound, depth ≤ 10, no JS/rendering flags — all our tasks comply).

| Step | Criterion |
|---|---|
| `bun run integration dataforseo serp --input serp-task.json --out <tmp> --max-cost 0.01` → copy answer to `fixtures/dataforseo/serp-live.json` | C2 |
| same for `content-parsing` (cost ~$0.00015) and `business-info` (cost ~$0.0054) | C2 |
| `bun run integration dataforseo locations --country us --out <tmp>` → `locations-us.json` | C8 |
| `bun run integration dataforseo doctor` live (free `appendix/user_data`) | C1 |

Every wave must hold ≤ 3 units; this leaf has 2 units in wave 1 + 1 serial step, so the run is effectively serial-solo (U1 and U2 share `integrations/dataforseo/` only via fixtures U2 adds).

## Criterion → proof map

| # | Observation proving it | Command | Size |
|---|---|---|---|
| 1 | doctor result `{ok:true, balance, daily_money_limit}` from a fake `user_data` body; no login/raw response in JSON.stringify(result); no fetch when a name is missing | `bun test ./integrations/tests/dataforseo.test.ts -t 'doctor'` | seconds |
| 2 | Each recorded answer replays through the command: `serp-<fp>.json` file written, manifest row `cost` equals the fixture's non-zero `cost`, fetch URL is the live path | same file, `recordings replay` describe | seconds |
| 3 | `DataforseoInputError`/`DataforseoMissingEnvError` thrown with `calls` still empty for each of: unknown field, duplicate task, bad `--out`, missing `--max-cost`, missing `DATAFORSEO_LOGIN` | same file, `paid command refusals` describe | seconds |
| 4 | Second run into same `--out`: 1 fetch total, second manifest marks row `reused`, cost 0, `totals.spent === 0`, all pre-existing file bytes unchanged | same file, `fingerprint reuse` describe | seconds |
| 5 | Retry classes: 4 calls for network/5xx/5xxxx, 1 call for each never-retry code; `cost: null` row + `lower_bound` totals; `DataforseoBatchError` naming failed tasks | same file, `retry classes` describe | seconds |
| 6 | `DataforseoMaxCostError` thrown, `calls` stays at the count before the capped task, manifest written with `skipped` row | same file, `cost cap` describe | seconds |
| 7 | `resolve_goto_urls: true` passes the field schema and reaches `init.body`; a request delayed past 260 s returns `ok: true` | same file, `endpoint field schemas` describe | seconds |
| 8 | `locations --country us` writes exactly one `locations-us.json`-pattern file in `--out`, `result.cost === 0`, GET to `serp/google/locations/us` | same file, `locations` describe | seconds |
| 9 | Saved answer, manifest text, error serialization and result JSON contain neither `LOGIN` nor `BASIC` nor `Authorization`; `[redacted]` present where the body echoed the login | same file, `redaction` describe | seconds |
| 10 | `.env.example` contains the verbatim block; `bun run validators:verify-secret-env-index` passes once `config.yaml` declares both names | `bun test ./integrations/tests/dataforseo.test.ts -t 'env.example'` + `bun run validators:verify-secret-env-index` | seconds |

**Proof commands**: `bun test ./integrations/tests/dataforseo.test.ts` (all replays) plus `bun run validators:verify-secret-env-index` and `bun run integrations:verify` (contract). `akrogon verify` runs the configured `cheap` check which includes `validators:verify-secret-env-index`.

**Grant count lines** (leaf seats, bound: ≤ $0.25 total paid spend, five listed operations, depth ≤ 10, no JS/rendering flags):

- Planning A: 0 paid launches; 1 free `user_data` GET in U2's doctor proof (grant operation, free).
- U2 live captures: 3 paid calls, expected ≤ $0.008 total (P3-P6 proofs).

## Deliberate-break checks recorded for the review pass

| Criterion | Temporary break that turns the test red | Observed red |
|---|---|---|
| 3 (unknown field) | remove `bogus_field` check / pass all fields | `bogus_field` test expects `DataforseoInputError` |
| 4 (reuse) | overwrite existing answer file | `dirSnapshot` byte-equality assert fails |
| 5 (no retry on 40501) | add 40501 to retry set | `calls` becomes 2 not 1 |
| 6 (cap) | skip the cap check | `calls` reaches the capped task |
| 7 (timeout) | set `REQUEST_TIMEOUT_MS` to 60_000 | `REQUEST_TIMEOUT_MS > 260_000` assert fails |
| 9 (redaction) | save raw body unscrubbed | `saved` contains `LOGIN` |
| 10 (drift) | `.env.example` block without `config.yaml` | `env-index-plan-red` log: `extra in .env.example: DATAFORSEO_LOGIN, DATAFORSEO_PASSWORD` |

## Verification

- `bun test ./integrations/tests/dataforseo.test.ts` — all replays.
- `bun run validators:verify-secret-env-index` — drift check green once config.yaml + .env.example both land.
- `bun run integrations:verify` — registry/contract green.
- `bun run integration dataforseo doctor` — live free proof of C1 (counted under grant).
- The three paid live captures under U2 (counted under grant, ≤ $0.008 expected).

## Notes

- Brief says "read a task list from `--input`"; design item 3 confirms. `--out` must exist before any paid call; `locations` takes `--country` and `--out` (flags only, runner's `parseCliArgs` drops positionals).
- `resolve_goto_urls` multiplies turnaround to up to 260 s, so `REQUEST_TIMEOUT_MS = 300_000` is a hard constant, not a flag.
- The `skipped` row state and `cost_state: lower_bound` are plan decisions; B should judge them against criterion 6's "writes the manifest" and criterion 5's "totals marked a lower bound".
- `.env.example` is committed in the test commit `1e84df93d` (before product code, per the test-first rule). The drift check is red on that head and on every head until `config.yaml` lands; U1's first product commit must include `config.yaml` to flip it green. `akrogon verify`/cheap must not be run between those commits.
