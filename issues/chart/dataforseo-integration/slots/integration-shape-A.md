# integration-shape: slot A notes

## 1 · Login and password

- Pick: `credentials.api_key_env: DATAFORSEO_PASSWORD`, `credentials.login_env: DATAFORSEO_LOGIN`, the login read command-locally through one shared helper in `integrations/dataforseo/shared.ts`. Reason: the portal already keeps a second credential beside `api_key_env` (integrations/portal/config.yaml: `partner_api_key_env`), and the contract allows extra `credentials.*_env` read by the command (integration-contract.md:75). Both values are needed for every call, so both sit in the same profile. Cost: profile resolution checks only the password, so a missing login must be caught by the helper and by `doctor`.
- Rejected `settings.login_env` (seo-spider `ssh_user_env` pattern): settings hold non-secret names. The login is an account email and pairs with the password; splitting a credential pair across buckets reads oddly in a year.
- Evidence: integration-contract.md:75 (better-than-training, read 2026-11-14); docs.dataforseo.com/v3/auth/ HTTP Basic login:password (better-than-training, 2026-11-14).
- Pitfalls: verify-secret-env-index must see both names. Removed by running `bun run validators:verify-secret-env-index` as a done-criterion and adding both `.env.example` rows.
- Extra question: one profile `local` (pagespeed, seo-spider) or `prod` (portal, lens)? DataForSEO has one account, so `local` with `env_file: .env` as pagespeed does.

## 2 · Commands

- Pick: thin commands. `doctor` (free `appendix/user_data`, prints balance, never a secret), `serp` (organic live advanced), `page` (on_page content parsing), `business-info` (my_business_info by place id), `locations` (free). Each saves the raw response plus a manifest (request, time, cost, status) and prints the path. Reduction, counting and consensus live in the calling skill's scripts (S5). Reason: the integration stays a transport. The serp-wireframing and ia-revamp forks still decide what to count, and those decisions change no integration code.
- Rejected task-level commands (scrape every planned page): the integration would hold wireframing logic and would need changes whenever W-forks change.
- Pitfalls: page parsing engine is undecided (W1: content_parsing vs instant_pages). Removed by naming the command for its job (`page`) and choosing the endpoint after W1's proof; if W1 adds a second endpoint it becomes a flag, not a new pattern.
- Extra question: does `page` take one URL or a list? One URL per call keeps manifests simple; the caller loops.

## 3 · Output location

- Pick: the caller passes a run id and a target folder in the client project, and the command writes `<target>/<run>/raw/<call>.json` plus `manifest.json` with tmp + rename. This is the pagespeed and seo-spider pattern: both write into a named run under a workspace artifact root, not `.temp` (pagespeed/shared.ts:363 `runDirFor` → `<seo artifact root>/<site>/crawls/<run>`; seo-spider/shared.ts:414-421 reads `default_artifact_root` from the workspace manifest). Reason: raw responses are evidence that wireframes trace to (S5) and may be committed as recordings (N6). `.temp` is wiped and git-ignored.
- Rejected `.temp/integrations/dataforseo/` via `artifactScopedCommands` (lens pull): fits short-lived pulls, not evidence that later phases and gates read.
- Pitfalls: a bare `--out` invites writes anywhere. Removed by resolving the folder from the active workspace's `default_artifact_root` plus a caller-given subpath, refusing paths outside it.
- Extra question: does the website workspace manifest declare `default_artifact_root` today? To check before handoff.

## 4 · Live or queue

- Pick: live for every endpoint. Reason: a wireframing or IA run waits on the answer; the queue needs polling and seconds-to-minutes delay, and adds a second request shape per endpoint. Cost: live SERP is dearer than the standard queue (docs pricing, to confirm with the first paid proof); at a few dozen pages per build the gap is cents.
- Rejected task_post/task_get: cheaper but adds a polling loop, retry states and partial results for no gain at this volume.
- Evidence: docs.dataforseo.com/v3/serp/google/organic/live/advanced and task_post pages (better-than-training, 2026-11-14).

## 5 · Cost

- Pick: every command writes the response `cost` into its manifest and prints it. Every paid command takes `--max-cost <dollars>` and refuses when the call's worst-case price is above it. A run-level planned-call check belongs to the caller (W11), which sums manifests. Reason: the integration knows one call's price; only the caller knows the plan.
- Rejected a session ledger inside the integration: a new state file the framework has no pattern for.
- Pitfalls: price changes. Removed by reading the actual `cost` from each response, never trusting a hardcoded rate beyond the refusal check, and logging it.
- Extra question: retries. The framework rule (retry with warnings, raise last error) applies; DataForSEO task-level status codes (e.g. 40501) need mapping to retry vs fail.
