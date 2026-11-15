# integration-shape: merged notes

Sources: slots/integration-shape-{A,B,C,D}.md, all blind, 2026-11-14. No paid call made by any slot. Tags name the slots whose own lines support the item.

## 1 · Login and password

- Pick: both under `profiles.local.credentials` (`api_key_env: DATAFORSEO_PASSWORD`, `login_env: DATAFORSEO_LOGIN`), `env_file: .env`. One shared function in `shared.ts` reads the login from `ctx.envValues`, builds the Basic header and throws a named missing-env error before any fetch. Doctor checks both names itself (portal pattern). (A,C,D)
  - Reason: login and password are one credential pair issued together. Portal keeps a second credential beside `api_key_env` (portal/shared.ts:168-172, doctor.ts:27,:32). The login is the account email, so filing it as a secret costs nothing while filing it as a setting can leak it. (A,C,D)
  - Cost: the runner enforces only the password (profiles.ts:61-64). (A,C,D)
- Alternative: login in `settings.login_env`, seo-spider `ssh_user_env` pattern. The contract lists users under settings (integration-contract.md:35). (B)
  - Rejected by A,C,D: an SSH user is a host account name, this login is half of the auth pair. C adds: settings reach handlers as `ctx.settings` and are more likely to be echoed into results.
- Rejected by all: login as `api_key_env` (runner would enforce the non-secret half); one combined env var (invents a value, N1 already gave two keys). (A,B,C,D)
- Same `.env.example` rows either way: the index collects every `credentials.*_env` and every `settings.*_env` (verify-secret-env-index-shared.ts). (C,D)
- Sandbox host (sandbox.dataforseo.com, free, dummy data, same shape):
  - a per-command flag `--sandbox true` swaps the host; a profile is a credential set and sandbox uses the same credentials. (C)
  - a second profile `sandbox` with the same env names; main profile named `local` stays the default (profiles.ts:43-49). (D)
  - A's check: the runner's per-profile base URL (`auth.base_urls`, _internal/auth.ts:4) exists only for session-exchange APIs (integration-contract.md:37-52), so it does not apply. Settings allow a per-profile map only for `*_env` keys (integration-contract.md:35). A sandbox profile therefore needs its host from a setting or a constant chosen by profile name.

Pitfalls and removals:
- Basic header or login leaks into a log or error. One function builds the header; errors carry url, request body, status and response body only, like `PortalApiError` (portal/shared.ts:11-23); scrub login, password and base64 form. (C,D)
- `user_data` echoes the login. Doctor returns balance and limits only and never saves the raw body. (C,D)
- 401/40100 retried wastes time. Fail at once, as pagespeed does for `API_KEY_INVALID` (pagespeed/commands/collect.ts:28,:138-142). (D)
- Index must see both names. `bun run validators:verify-secret-env-index` as a done-criterion. (A)

Open: is the account email secret under the operator's policy? (B)

## 2 · Commands

- Pick: thin, one per endpoint, no reduction inside. Reduction, counting and consensus live in skill scripts (S5). (A,B,C,D)
  - `doctor` (checks both names, free `appendix/user_data`, reports balance and daily limit) (A,B,C,D)
  - SERP: `serp/google/organic/live/advanced` (A,B,C,D)
  - page: `on_page/content_parsing/live`, not `instant_pages`. Content parsing keeps section order (header, footer, `main_topic`, `secondary_topic`, markdown); Instant Pages is an audit with headings grouped by level. Same base price $0.00015. (B,C,D). A named the command `page` and left the endpoint to W1's proof.
  - `business-info`: `business_data/google/my_business_info/live` with `place_id:` in `keyword` (A,B,C,D)
  - `locations`: free, required country, saved to a file; US list is 9.9 MB, 62,872 rows (C,D)
- Command names: `page` (A,D) vs `content-parsing` (C).
- Shape of one invocation:
  - one task per invocation, the skill loops; matches live endpoints taking one task per POST; planned count stays visible in the skill. (A,C)
  - `--input <file>` holding a list of DataForSEO task objects, one live request per task, small fixed concurrency (limit 30, code 40209). One invocation = one run, one manifest, one cost cap. A build needs about 200 page calls. Precedent `--input` (portal/commands/input.ts:24). (D)
  - B did not pick between these.
- Request parameters: keyword, location, language and depth required; costly extras (AI Overview, operators, JS rendering) opt-in and default off. (C). D passes task fields through unchanged; the `enable_javascript` default belongs to serp-wireframing. (D)
- Rejected by all: task-level commands such as "scrape every planned page" (integration would read IA output and change when W-forks change). (A,B,C,D)
- Rejected: generic `call --path` (any paid endpoint becomes callable, loses per-endpoint checks) (C,D); `instant-pages` command now (no consumer names a field it needs) (B,C,D).

Pitfalls and removals:
- HTTP 200 with failed task: observed on sandbox, top 20000, `tasks_error: 1`, task 40501, `result: null`. Read task `status_code`, save raw either way, exit non-zero. (B,C,D)
- Non-JSON 504 HTML body (D saw it on two tasks in one live POST). Error carries raw text and status. (D)
- Bodies in model context (SERP depth 20 sandbox 28-63 KB, content parsing 139 KB). Command result holds paths, counts and cost only. (C,D)
- Live coverage on real targets unproven. A bounded paid leaf proof before relying on it. (B)

## 3 · Where output lands

- Required `--out <dir>`, no default. Caller (a skill script) picks the folder. Raw response file per task plus manifest, tmp + rename, never overwrite. (C,D)
  - Reason: evidence must outlive `.temp/` (gitignored, .gitignore:5) and may be committed as recordings (N6). `resolveArtifactId` gets no CLI args (_runner.ts:107-109), so the runner cannot scope by run id. Pagespeed and seo-spider already write durable output outside `.temp/` at a place the caller names (pagespeed/commands/collect.ts:582-601). (C,D)
  - `--out` must exist before any paid call (pagespeed pattern). (C). `--out` must resolve inside the repository root. (D)
- Workspace-resolved: caller gives run id and subpath, command resolves under the workspace manifest's `default_artifact_root` and refuses paths outside it (pagespeed `runDirFor`, seo-spider/shared.ts:414-421). (A)
  - D rejects: fixes one workspace layout while the two consumers store evidence in different places.
- Runner artifact scoping under `.temp/integrations/dataforseo/<run>/`, consumers copy selected files out. (B)
  - C,D reject: two copies of evidence, a forgotten copy loses paid data, and `resolveArtifactId` cannot see a run id. A checked: with no artifact id the runner writes to the shared base dir (_runner.ts:69-71), so runs would share one folder.
- Manifest fields: endpoint, request as sent (no auth header), host/sandbox flag, start and end time, HTTP status, task id, task status and message, cost, raw file name. C adds estimated cost and raw sha256; D adds attempts, input file hash, total cost and cap. (A,B,C,D)
- Re-run behavior:
  - replay: hash endpoint + parameters; a matching manifest in `--out` returns the saved file with `replayed: true`, cost 0, unless `--force true`. (C)
  - resume: a task whose response file exists is skipped and recorded `reused`, cost 0; a different input in a used `--out` is refused by input hash. (D)
- Rejected by C,D: optional `--out` with a `.temp` default (two modes, silent fallback); stdout capture.

Pitfalls and removals:
- Parallel writers race one manifest. One manifest per call (C) or one manifest per invocation written by one process (D).
- Paid data lost when a post-call check throws. Write raw and manifest first, then report failure. (C,D)
- Committed recording size (200 pages at sandbox size about 28 MB). Record a small fixed set per fixture; consumer decides. (D)
- Credentials in artifacts. Never saved. (B,C,D)

Open: which evidence belongs in the client project and which recordings in the framework repo (B); does the website workspace manifest declare `default_artifact_root` (A).

## 4 · Live or queue

- Pick: live for SERP, page and business info. (A,B,C,D)
  - Prices from this account's `user_data` table, 2026-11-14 (C,D): SERP live $0.002 per 10 results vs queue $0.0006 normal, $0.0012 priority. Business info live $0.0054 vs $0.0015/$0.003. Content parsing live $0.00015; queued parsing needs a paid crawl task and costs more.
  - One Buffalo build (~20 queries depth 20, 3 offices, 200 pages): live $0.126 vs queue ~$0.089, saving about $0.07 (D table). 20 SERPs depth 20: $0.08 vs $0.024 (C).
  - Queue costs a task-id store, polling, resume after a session ends mid-wait, minutes of delay (standard averages ~5 min, target 45). No integration polls today. (A,B,C,D)
- Rejected: standard queue, priority queue, live-SERP-plus-queue-GBP (two code paths for one cent). (A,B,C,D)
- Reopen trigger: a planned run above 500 paid SERP calls, or a monthly figure the operator names. (C). B asks what latency and spend would justify it.

Pitfalls and removals:
- Depth billing: depth 20 is two billed SERPs; request the needed depth and price it. (B,C)
- Timeout after a paid POST can pay twice on retry:
  - record as uncertain and reconcile before resubmitting (B)
  - raise with context, let caller decide; retry only when a response came back with a retryable status (C)
  - long request timeout, record every attempt with its cost (D)
- Retry list: retry network errors, HTTP 5xx, task 5xxxx; never 401, 402, 40100, 40200, 40203, 40210, 40501; raise the last error. Pagespeed returns a value after its last retry (collect.ts:151-154); follow the raise rule instead. (D, C partly)
- AI Overview async price unclear ($0.002 extra vs x2). First paid proof reads it from manifest cost. (D)

## 5 · Cost guard and record

- Record: every manifest keeps `cost` exactly as returned, every attempt included; sums at six decimals; skill sums manifests for run total; no central ledger. (A,B,C,D)
- Guard before or during spend (slots differ):
  - per-call `--max-cost`, refuse when one call's worst-case price exceeds it; run check belongs to the caller. (A)
  - caller computes a conservative run bound from current prices, parameters and allowed retries before dispatch, refuses over budget, reserves worst case per call, checks remaining budget before each retry. No unverified hard-coded estimate. (B)
  - required `--max-cost`; before each call the command reads the account price table from free `user_data`, applies multipliers (depth ceil/10, x5 operator, +base AIO, rendering rates), refuses over cap or over balance; `--estimate-only true` lets the skill sum a run before any paid call. (C)
  - required `--max-cost` per invocation; before each request stop if spent + highest single cost seen so far would pass the cap; no price table. Overshoot bounded by one request per parallel slot, cents. (D)
- Conflict on C's per-call price read: `user_data` is limited to 6 calls a minute on this account (`rates.limits.minute.appendix.user_data = 6`). (D). A loop of 200 one-task invocations would hit it. C's design needs either `--input` batching or a price table outside the call.
- Conflict on price tables: C uses the account table plus coded multipliers (docs say `user_data` prices exclude paid parameters). D and B reject coded estimates as drift-prone (add-ons change price up to 34x).
- Account limit: operator sets a daily spending limit in the DataForSEO dashboard (API Settings, resets 00:00 UTC, error 40203) as a backstop the code cannot bypass. Current value $1,000, above the whole balance. D suggests $5. Doctor reports the configured limit. (B,C,D)
- Required spend flag precedent: `--max-network-spend` (admin-satellite-approve/scripts/resolve-gate.ts:200,:321-331). (D)
- Rejected by C,D: paid commands as `writeCommands` / `--agent-acknowledged-write` (that marks remote writes, carries no number). Rejected by A,D: ledger file. Rejected by all: after-the-fact cap only.
- Bounds passed in, never hard-coded; $10 not baked in. (C)
- `--tag <client-or-run>` passthrough so dashboard groups spend per client. (C)

Pitfalls and removals:
- Sandbox always reports cost 0. Unit test over a saved response with non-zero cost, plus first paid proof under N2; manifest records host. (C,D)
- Actual beats estimate. Save, then exit non-zero naming both; skill stops remaining pages (S3). (C)
- First request has no prior cost to compare (D design). Exposure is one request. (D)
- Reused/replayed files counted as spend. Record cost 0 with `reused`/`replayed`. (C,D)
- Parallel calls and retries pass a naive cap. Reserve worst case before dispatch (B) or small fixed concurrency (D).

Open: who confirms leaf dollar and call limits, price source, retry allowance and uncertain-charge rule (B); is auto-recharge on (D); does N3's bound apply per leaf or across leaves (D); will the operator set the daily limit and to what (C,D).

## Where slots differ (rebuttal targets)

1. Login placement: credentials (A,C,D) vs settings (B).
2. Sandbox: `--sandbox` flag (C) vs `sandbox` profile (D).
3. Invocation shape: one task per call (A,C) vs `--input` task list per call (D).
4. Output: required `--out` (C,D) vs workspace artifact root + subpath (A) vs `.temp` + consumer copy (B).
5. Re-run: request-hash replay with `--force` (C) vs file-exists resume with input-hash refusal (D).
6. Cost guard: per-call worst case (A) vs caller run bound with reservations (B) vs `user_data` price table + multipliers + `--estimate-only` (C) vs running cap on real cost (D).
7. Paid-POST timeout: reconcile before resubmit (B) vs raise to caller (C) vs long timeout and count attempts (D).
8. Request arguments: typed required flags (C) vs task objects passed through (D).
