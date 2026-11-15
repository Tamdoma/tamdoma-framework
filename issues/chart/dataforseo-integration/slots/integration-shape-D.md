# Fork notes: integration-shape, slot D

Blind notes, 2026-11-14. No paid call made. Balance before and after: $42.804242.

Evidence tiers: T1 operator material (contract, carries). T2 named practitioner. T3 primary docs, code, or my own free probe. T4 my knowledge.
No T2 source found for any of the five questions. Searches were docs.dataforseo.com, dataforseo.com pricing and help centre.

Correction to the intake: its contract line numbers are stale. Current lines are integration-contract.md:35 (credentials), :56 (doctor), :69 (artifact scoping), add-integration.md:3, :10, :15.

Shared free-probe facts used below (T3, 2026-11-14):

- E1. `GET /v3/appendix/user_data` returns a live price table for this account. SERP live $0.002 per request unit, SERP task_post $0.0006 normal and $0.0012 high. `content_parsing_live` $0.00015. `instant_pages` $0.00015. `my_business_info` live $0.0054, task_post $0.0015 normal and $0.003 high. `locations`, `task_get`, `tasks_ready`, `user_data` $0.
- E2. Same response: `money.limits.day.total = 1000`, `money.balance = 42.804242`, `rates.limits.minute.total = 10000`, `rates.limits.minute.appendix.user_data = 6`. The result object contains a `login` field.
- E3. Sandbox returns `cost: 0` at top level and task level on every endpoint (SERP live advanced, content_parsing live, instant_pages, my_business_info live).
- E4. Sandbox `user_data` returns dummy account data (balance -122489, login not the real one).
- E5. Wrong credentials give HTTP 401 with body `status_code: 40100` on both sandbox and production.
- E6. An invalid field gives HTTP 200, top `status_code: 20000`, `tasks_error: 1`, task `status_code: 40501`, `cost: 0`.
- E7. Two tasks in one live POST on the sandbox gave HTTP 504 with an HTML body, not JSON.
- E8. `GET /v3/serp/google/locations/us`: 9.9 MB, 62,872 rows, cost 0, 1.5 s. Buffalo is `location_code 1022764`.
- E9. Sandbox body sizes: SERP live advanced depth 20 is 63 KB, content_parsing live 139 KB, my_business_info live 10 KB.

## 1 · Login and password

### Pick

1.O1. `credentials.api_key_env: DATAFORSEO_PASSWORD` plus `credentials.login_env: DATAFORSEO_LOGIN`, one profile with `env_file: .env`. One function in `shared.ts` reads the login from `ctx.envValues` and builds the Basic header.

Reason: the login and password are one credential pair. The contract allows extra `credentials.*_env` read command-locally (integration-contract.md:35). Portal and lens both do this (portal/config.yaml:8-9, portal/shared.ts:168-169, lens/config.yaml:7-8). The login is the account email, which is private. Filing it as a credential keeps it away from anything that prints settings.

This is a close call against 1.O2. The code is identical either way. I break the tie on leak direction: filing a private value as a secret costs nothing, filing it as a setting can leak it.

Cost: the runner enforces only the password (profiles.ts:61-64). The command must throw its own error for a missing login, as portal does (portal/shared.ts:170-172).

### Rejected

- 1.O2. Login in `settings.login_env`. The contract lists "users" under settings (integration-contract.md:35) and seo-spider does it (seo-spider/config.yaml:18). Rejected because that user is a host account name, and this one is an account email that is half of the auth pair.
- 1.O3. One combined variable holding `login:password`. The runner would then resolve everything. Rejected because N1 already supplied two keys and the operator would have to hand-build an invented value.
- 1.O4. Login as `api_key_env`. Rejected because the runner would enforce the non-secret half.

### Evidence

- T1. Contract text, integration-contract.md:35 and add-integration.md:9-10.
- T3. `.env.example` drift check collects every `credentials.*_env` and every `settings.*_env` (verify-secret-env-index-shared.ts:166-171, :195-197). Both options produce the same two `.env.example` rows.
- T3. `verify.ts:80` pattern-checks only `api_key_env`.
- T3. No integration uses Basic auth today. Every auth header is Bearer (portal/shared.ts:58, lens/shared.ts:245).
- T3. docs.dataforseo.com/v3/auth/ per intake, 2026-11-14. E2, E5.

### Pitfalls

- 1.P1. Missing login shows up as a 401 after a network call. Removed by one `resolveCredentials(ctx)` that throws with the env name before any fetch. `doctor` reports both names as findings and does not throw (add-integration.md:10).
- 1.P2. `user_data` echoes the login (E2). Removed by `doctor` returning only balance and limits and never saving the raw body.
- 1.P3. The coding rule says errors carry request context. The Authorization header must not be part of it. Removed by an error type with url, request body, status and response body only, like `PortalApiError` (portal/shared.ts:11-23).
- 1.P4. A 401 retried three times wastes 100 seconds. Removed by failing at once on 401 and 40100, as pagespeed does for `API_KEY_INVALID` (pagespeed/commands/collect.ts:28, :138-142).

### Question the fork does not ask

- 1.Q1. How is the sandbox host selected? My answer: a second profile `sandbox` with the same env names, host per profile in `settings`, and the main profile named `local` so it stays the default (profiles.ts:43-49). The manifest records the host so a sandbox file cannot pass as real data.

## 2 · Commands

### Pick

2.O1. Five thin commands, one endpoint each: `doctor`, `serp`, `page`, `business-info`, `locations`. Each paid command takes `--input <file>` holding a list of DataForSEO task objects and sends one live request per task. The command passes task fields through unchanged and knows nothing about IA or wireframes.

- `doctor`: checks both env names, then one free `appendix/user_data` call. Returns balance and the daily money limit.
- `serp`: `serp/google/organic/live/advanced`.
- `page`: `on_page/content_parsing/live`.
- `business-info`: `business_data/google/my_business_info/live`.
- `locations`: `serp/google/locations/<country>`, free.

Reason: one invocation is one run, one manifest and one cost cap. Two consumers with different page models (ia-revamp, serp-wireframing) can share it. S5 puts counting in skill scripts, so reduction stays there.

Cost: the caller writes an input file. `--input` has a precedent (portal/commands/input.ts:24).

### Rejected

- 2.O2. Task-level commands such as "scrape every planned page". Rejected because the integration would have to read IA output, and the hub schemas are not settled. An IA change would then force an integration change, against add-integration.md:3.
- 2.O3. One request per invocation with flags. Rejected because a build needs about 200 page calls. That is 200 process starts, no shared cap, and no concurrency.
- 2.O4. One generic `call --path <endpoint>` command. Smallest code. Rejected because every paid endpoint becomes callable, including Backlinks, which the map allows only if W5 flips.
- 2.O5. A separate `instant_pages` command now. Rejected until a consumer names a field only it returns. It costs the same as content parsing (E1).

### Evidence

- T1. Map X1: thin commands per endpoint, reduction in skill scripts. X3: no second client pattern.
- T3. Precedents are mixed. Portal and lens commands are thin (portal/commands/push-report.ts:7-14). pagespeed `collect` and seo-spider `pull` run whole jobs (pagespeed/README.md:3, seo-spider/commands/pull.ts:15).
- T3. Live calls take one task per POST (docs.dataforseo.com/v3/serp/google/organic/live/advanced/, 2026-11-14). E7 shows what two tasks do on the sandbox.
- T3. At most 30 simultaneous requests, code 40209 (docs.dataforseo.com/v3/appendix/errors/, 2026-11-14).
- T3. The runner parses `--key value` only and prints the result as JSON (_runner.ts:33-40, :206-209).

### Pitfalls

- 2.P1. Bodies in model context. E8 and E9 give the sizes. Removed by the command result holding only paths, counts and cost.
- 2.P2. More than 30 parallel requests. Removed by a fixed small concurrency inside the command.
- 2.P3. HTTP 200 with a failed task (E6). Removed by reading the task `status_code`, never the HTTP status alone.
- 2.P4. Non-JSON error bodies (E7). Removed by an error that carries the raw text and status.
- 2.P5. `locations` for one country is 9.9 MB. Removed by saving to a file. A skill script filters it.

### Question the fork does not ask

- 2.Q1. Who decides `enable_javascript` per URL? It is 10 times the plain price, and browser rendering is 34 times (dataforseo.com/pricing/on-page/onpage-api, 2026-11-14). The integration passes it through. The default belongs to serp-wireframing.

## 3 · Output location

### Pick

3.O1. A required `--out <dir>` on every command that saves data. No default. The command writes one raw response file per task and one `manifest.json`, each with tmp plus rename.

Reason: the evidence has one home, chosen by the consumer. The same flag serves a live run, a replay, and a recording committed under a skill's fixtures. S5 gates must trace sections to saved data, and that data must outlive `.temp/`.

Cost: no integration takes a free path today. The flag is new, though the idea is not: pagespeed and seo-spider already write durable output outside `.temp/` at a place the caller names with `--site` and `--run` (pagespeed/commands/collect.ts:582-601).

Manifest rows per task: request as sent, task id, status code and message, cost, file name, attempts. Manifest head: command, endpoint, host, start and end time, input file hash, total cost, cap. seo-spider is the manifest precedent (seo-spider/shared.ts:39-57).

Resume: a task whose response file already exists in `--out` is skipped and recorded as reused. pagespeed resumes the same way. This stops a crashed run from paying twice.

### Rejected

- 3.O2. `.temp/integrations/dataforseo/<run>/` through `artifactScopedCommands`. Rejected for three reasons. `resolveArtifactId` receives no CLI args, so a run id cannot reach it (_internal/types.ts:73-78, _runner.ts:107-109). `.temp/` is gitignored (.gitignore:5), so recordings cannot be committed from it. Skill scripts would need a copy step, which makes two copies of the evidence.
- 3.O3. A workspace-resolved path like pagespeed (`<artifact root>/<site>/crawls/<run>/`). Rejected because it fixes one workspace layout, and the two consumers store evidence in different places.
- 3.O4. `--out` optional with `.temp` as the default. Rejected because it is two modes and a silent fallback.

### Evidence

- T3. Only lens uses artifact scoping, keyed by a project id from env (lens/index.ts:40, lens/shared.ts:129-131).
- T3. formspark writes into `.spec/shared/business/` and derives the repo root from `ctx.artifactDir` (formspark/receipt.ts:36-41). Durable writes outside `.temp/` are established.
- T3. The contract has no rule on where consumers read output. The nearest text is lens/README.md:147, which gives durable state to the skill.
- T3. Atomic write pattern at pagespeed/commands/collect.ts:432-434.
- T1. N6: recordings may be committed.

### Pitfalls

- 3.P1. A different input pointed at a used `--out` mixes two runs. Removed by storing the input hash in the manifest and refusing a mismatch.
- 3.P2. Committed recording size. 200 parsed pages at the sandbox size is about 28 MB (E9). Removed by recording a small fixed set per fixture. The bound is a consumer decision.
- 3.P3. The runner still creates an empty `.temp/integrations/dataforseo/` on every command (_runner.ts:72). Harmless. Nothing to do.
- 3.P4. A crash between response and manifest write. Removed by writing the response file first and the manifest after each task.

### Question the fork does not ask

- 3.Q1. Must `--out` resolve inside the repository root? I would require it. A path outside is refused.

## 4 · Live or task queue

### Pick

4.O1. Live for all three paid endpoints.

Reason: the queue saves about $0.07 per build and costs a submit step, a polling loop, stored task ids and minutes of delay. No integration polls today.

Arithmetic for one Buffalo Exterminators build, about 20 pages with a target query (E1 prices):

| Item | Live | Queue, normal | Saving |
|---|---|---|---|
| SERP, 20 queries, depth 20 | $0.080 | $0.024 | $0.056 |
| GBP, 3 offices | $0.016 | $0.005 | $0.012 |
| Page parsing, 200 URLs, plain | $0.030 | $0.060 | none |

Cost: live SERP is 3.3 times the queue price per request.

### Rejected

- 4.O2. Standard queue. Average 5 minutes, target 45 minutes (dataforseo.com/pricing/serp/google-organic-serp-api, 2026-11-14). Rejected on the table above.
- 4.O3. Priority queue. $0.0012, up to 1 minute. Rejected because it still needs polling and saves $0.03.
- 4.O4. Queue for page parsing. Rejected because it costs more. The non-live `content_parsing` is a free read over a paid crawl task, and parsing is a $0.00015 add-on to the $0.00015 crawl price (same pricing page; E1 shows `content_parsing` at $0).
- 4.O5. Live for SERP, queue for GBP. Rejected because it is two code paths for one cent.

### Evidence

- T1. Map X2: live recommended.
- T3. E1. Depth is billed per 10 results (docs.dataforseo.com/v3/serp/google/organic/live/advanced/, 2026-11-14).
- T3. No polling loop in any integration. seo-spider blocks on one SSH call (seo-spider/shared.ts:824-829).
- T3. Retry precedent: 10, 30, 60 s on 429, 5xx and network errors with a structured warn (pagespeed/commands/collect.ts:26, :127-147).

### Pitfalls

- 4.P1. The async AI Overview price is unclear. The endpoint page says "extra $0.002". The overview page gives a multiplier of 2. At depth 20 that is $0.006 or $0.008. Removed by the first paid proof, read from the manifest cost. Low confidence until then.
- 4.P2. A retry after a timeout can pay twice if the first request finished server-side. Removed by a long request timeout and by recording every attempt with its cost.
- 4.P3. What to retry. Retry network errors, HTTP 5xx and task codes 5xxxx. Do not retry 401, 402, 40200, 40203, 40210 or 40501. Then raise the last error with request and body.
- 4.P4. pagespeed returns a value after its last retry instead of raising (collect.ts:151-154). The carried coding rule says raise. Follow the rule, not that detail.

### Question the fork does not ask

- 4.Q1. How old may a saved SERP be before a rerun must pay again? This is a consumer rule. The manifest's time field supports it.

## 5 · Cost guard and record

### Pick

5.O1. Three parts.

1. Record. Each manifest task row holds `cost` exactly as returned. The manifest head holds the sum.
2. Cap. A required `--max-cost <usd>` on every paid command, no default. Before each request the command stops if spent plus the highest single cost seen so far would pass the cap. It writes the manifest, then raises a typed error.
3. Account limit, set by the operator in the DataForSEO dashboard. It is a daily spending limit that returns code 40203 when reached. `doctor` shows the current value.

Reason: part 2 is one in-process sum, possible because one invocation is one run (2.O1). Part 3 holds even when the code is wrong. The planned-call count stays with the caller (W11), who wrote the input file and knows what is planned.

Cost: the cap acts on real cost, so a run can pass it by at most one request per parallel slot. That is cents. Part 3 is a human step.

### Rejected

- 5.O2. A price table in code for an estimate before the first call. Rejected because prices and billing units change, and add-on fields change the price up to 34 times.
- 5.O3. A balance check through `user_data` before each call. Rejected because this account allows 6 `user_data` calls per minute (E2).
- 5.O4. A budget ledger file shared across runs. Rejected as a new mechanism. Summing manifests gives the same number.
- 5.O5. Count cap only. Rejected because a count does not see price multipliers.
- 5.O6. Declaring paid commands as `writeCommands`. Rejected because that flag marks remote changes (integration-contract.md:68, portal/index.ts:24) and carries no number. A required `--max-cost` already makes each paid run deliberate.
- 5.O7. Record only, no cap. Rejected because N2 and N3 are hard bounds.

### Evidence

- T3. A required spend flag exists: `--max-network-spend` and `--max-account-spend` must be finite positive numbers or the script throws `PURCHASE_CAPS_MISSING` (.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts:200, :321-331).
- T3. Per-call cost recording exists only in the Ahrefs client (.claude/skills/_shared/libraries/ahrefs-client/index.ts:12-16). No integration records cost or caps calls.
- T3. E2: the account daily limit is $1,000, above the whole balance. It guards nothing today.
- T3. The daily expenses limit is set in the dashboard's API Settings, per account or per endpoint, resets at 00:00 UTC, and returns 40203 (dataforseo.com/help-center/limit-my-payments, updated 2024-07-17).
- T3. E3: the sandbox always returns cost 0.
- T3. Depth is rounded up to the next ten and unreturned results are refunded (dataforseo.com/pricing/serp/google-organic-serp-api, 2026-11-14).
- T1. N2 $5-$10 session budget. N3 leaf bound still open.

### Pitfalls

- 5.P1. The sandbox cannot prove cost recording (E3). Removed by a unit test over a saved response with a non-zero cost, plus the first paid proof under N2.
- 5.P2. The first request has no prior cost to compare. It always runs. The exposure is one request.
- 5.P3. Parallel requests overshoot the cap. Removed by the small fixed concurrency from 2.P2.
- 5.P4. Retries hide spend. Removed by summing the cost of every attempt.
- 5.P5. Reused files from a resume counted as spend. Removed by recording them with cost 0 and a `reused` mark.
- 5.P6. 40203 or 40210 treated as a retryable error. Removed by 4.P3.

### Questions the fork does not ask

- 5.Q1. Will the operator set the dashboard daily limit, and to what value? I suggest $5.
- 5.Q2. Is auto-recharge on? If it is, the $42.80 balance is not a ceiling.
- 5.Q3. Does N3's bound apply per leaf or across all leaves? Manifests can be summed either way.
