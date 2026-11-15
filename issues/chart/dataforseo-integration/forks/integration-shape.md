# Integration shape

## Question

### 1 · How should the integration hold the DataForSEO login and password?

DataForSEO uses HTTP Basic auth with an API login (the account email) and an API password. The keys are `DATAFORSEO_LOGIN` and `DATAFORSEO_PASSWORD`, already in the framework `.env` (N1). The integration contract resolves one secret per profile (`profiles.<name>.credentials.api_key_env`). Extra secrets are read by the command itself (portal `partner_api_key_env`). Non-secret names go under `settings` as `*_env` (seo-spider `ssh_user_env`). Choose where the login lives.

### 2 · Which commands should the integration offer?

Thin commands, one per DataForSEO endpoint the charts need (`doctor`, plus SERP results, page parsing, business info, locations), each saving the raw response with a manifest. Or task-level commands that run a whole job (for example "scrape every planned page"). Endpoints in scope come from the opening map: `serp/google/organic/live/advanced`, `on_page/content_parsing/live` (or `on_page/instant_pages`), `business_data/google/my_business_info/live`, `serp/google/locations`, and the free `appendix/user_data`.

### 3 · Where should command output land?

Under `.temp/integrations/dataforseo/<run>/` through the runner's artifact scoping (`artifactScopedCommands`), with skill scripts reading from there. Or in a path the caller passes (`--out`), so raw responses sit next to the wireframe or IA evidence in the client project's deliverables and can be replayed and committed as recordings.

### 4 · Live endpoints or the task queue?

DataForSEO offers each endpoint as `live` (one request, answer in seconds, higher price) or `task_post` plus `task_get` (cheaper, minutes of delay, needs polling). Choose for SERP and page parsing.

### 5 · How should cost be guarded and recorded?

Every DataForSEO response carries a `cost` field in dollars. Options include a per-run cap flag (`--max-cost`), a planned-call count checked before any paid call, and cost written into each manifest. The session budget is $5-$10 for charting proofs (N2). Leaf recording runs are approved with a bound still to confirm (N3). Serp-wireframing fork W11 (count planned calls before any live call, refuse over cap) sits on top of whatever this answer provides.

### Carries

- Operator, verbatim: "all of the technical aspects must fit the framework and not invent new mechanisms." and "When I say technical aspects, I mean subroutines, scripts, how the skills are built, etc. Do it all according to the framework patterns."
- Operator, verbatim: "Make DataForSEO a staple in `.env.example`."
- Signposts (issues/chart/dataforseo-integration/forks/signposts.md): S2 scrape only pages IA gives a target query; S3 no usable data stops that page; S5 scripts count, the model decides; Needs N1, N2, N3, N6 (real competitors may be committed).
- Opening map, section "dataforseo integration forks" X1-X3, and "Operations needing proof": issues/chart/serp-wireframing/slots/map-merged.md.
- Integration contract: integrations/docs/integration-contract.md; add-integration guide: integrations/docs/add-integration.md; examples integrations/pagespeed/, integrations/seo-spider/, integrations/lens/, integrations/portal/; runner integrations/_runner.ts; verifier integrations/verify.ts.
- `.env.example` rules: .claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts and verify-secret-env-index-shared.ts.
- Framework coding rule: external APIs retry with warnings, then raise the last error with full context (pagespeed collect retries 10/30/60 s).
- Consumers later: ia-revamp (GBP facts by place id, I2) and serp-wireframing (SERP and page capture, W1, W4, W10, W11).

## Findings

Exchange 2026-11-14: blind notes slots/integration-shape-{A,B,C,D}.md, merged slots/integration-shape-merged.md, rebuttals slots/integration-shape-rebuttal-{B,C,D}.md. No paid call by any slot.

- better-than-training · integrations/_internal/profiles.ts:43-64 and integration-contract.md:35, read 2026-11-14 · runner enforces only `credentials.api_key_env`; extra `credentials.*_env` are read by the command; profile can be picked by ambient `TAMDOMA_PROFILE` · login sits in credentials (A,C,D), sandbox kept off the profile list (C,D rebuttals).
- better-than-training · seo-spider/shared.ts:1260 · doctor prints its settings-sourced user · settings placement would echo the account email (D rebuttal). B keeps `settings.login_env`.
- better-than-training · pagespeed/shared.ts:103 `setPagespeedRuntimeForTests` · test-only runtime override exists · sandbox host can be a test seam, not a command flag (D rebuttal). B,C keep `--sandbox true`.
- better-than-training · docs.dataforseo.com/v3/appendix/sandbox/ · sandbox data is generic dummy data, same shape, free · useful only for response-shape and error tests.
- better-than-training · own free `user_data` call (C,D), 2026-11-14 · `rates.limits.minute.appendix.user_data = 6`, `money.limits.day.total = 1000`, balance $42.80, account price table: SERP live $0.002 per 10 results, queue $0.0006/$0.0012; business info live $0.0054, queue $0.0015/$0.003; content parsing live $0.00015 · a price read per call cannot run in a loop of hundreds; C dropped one-task-per-call for an `--input` list.
- better-than-training · C sandbox probe 2026-11-14 · a task with an unknown extra field returns 20000 "Ok." with `tasks_error: 0` · a misspelled field is silently dropped and the default applies; input needs a checked field list (B,C). D keeps pass-through, citing API defaults off for costly extras and 40501 for invalid values.
- better-than-training · C,D sandbox probes · HTTP 200 with task 40501 and `result: null`; HTTP 504 HTML body on a two-task live POST; 401/40100 on bad credentials, cost 0 · read task status, keep raw bodies, fail fast on auth.
- better-than-training · .claude/workspaces/website/manifest.yaml:3 `default_artifact_root: website/`; signposts N5 client folder outside the repo; skill recordings under `.claude/skills/*/kit/fixtures/recordings` · a workspace-root or inside-repo rule cannot hold both client evidence and leaf recordings; required existing `--out` (B,C,D after rebuttal; A adopts).
- better-than-training · _runner.ts:69-71, :107-109 · `resolveArtifactId` gets no command args; without an id all runs share one `.temp` folder · B dropped `.temp` scoping.
- better-than-training · docs.dataforseo.com/v3/appendix/id_list/, organic task_get docs · no endpoint returns a lost live result · reconcile-before-resubmit cannot recover data (C rebuttal).
- better-than-training · pagespeed/commands/collect.ts:26,:127-147,:452-469 · retry 10/30/60 s on network/5xx; batch stops early when every task fails the same way · D's retry and batch-stop rules follow it; C wants no retry without a parsed response.
- better-than-training · dataforseo.com pricing and live/advanced docs, 2026-11-14 · depth billed per 10 results (ceil), search operator x5, AI Overview +$0.002 per task (B, C read it as one base unit; D notes the overview page says x2), JS rendering 10x, browser rendering 34x · coded estimates carry drift risk (B,D); C keeps a pre-run estimate.
- better-than-training · D arithmetic, corrected in rebuttal · one Buffalo build: live $0.126 vs queue $0.059 with parsing live in both, saving $0.068 · live for all (A,B,C,D).
- better-than-training · admin-satellite-approve/scripts/resolve-gate.ts:200,:321-331 · required spend-cap flag precedent `--max-network-spend` · required `--max-cost` fits the framework.
- better-than-training · dataforseo.com/help-center/limit-my-payments · dashboard daily limit, resets 00:00 UTC, error 40203 · operator backstop; D suggested $5, C says set at or above the largest approved day run.
- model-knowledge · no practitioner write-up found for DataForSEO integration shape (D searched docs.dataforseo.com, pricing, help centre).

### Operation proofs (door A, 2026-11-14)

Identity: framework repo `.env` names `DATAFORSEO_LOGIN` and `DATAFORSEO_PASSWORD` (N1), loaded by Bun from the framework root; values never printed, login scrubbed from saved bodies. Host `https://api.dataforseo.com/v3`, API v3. One throwaway script in the session scratchpad (`probe.ts`: Basic header from the two names, one fetch per call, raw body saved, summary printed), deleted after the pass. No writes on the account, so no cleanup. Total paid spend $0.00955 of N2.

- P1 `GET appendix/user_data`: HTTP 200, status 20000, cost 0. `money.balance` 42.804242, `money.limits.day.total` 1000 (N9 not set yet), `money` keys `total, balance, limits, statistics` (no auto-recharge field). Body 142 KB holds the login. Limits: proves the pair works and where balance and day limit sit; not paid access.
- P2 `GET serp/google/locations/us`: HTTP 200, cost 0, 62,872 rows, 9.9 MB, 0.4 s. `Buffalo,New York,United States` is `location_code 1022764`, type City. Limits: US only.
- P3 `POST serp/google/organic/live/advanced` `[{keyword: "exterminator buffalo ny", location_code: 1022764, language_code: "en", depth: 10}]`: HTTP 200, task 20000, cost 0.002, 2.3 s, 22 KB. Item types local_pack, organic, people_also_ask, paid, related_searches. **Every organic `url` is a `https://google.com/goto?url=...` redirect and `domain` is `google.com`**; the real site shows only in `breadcrumb` and `website_name`. Limits: one keyword, desktop, depth 10.
- P4 same task plus `resolve_goto_urls: true`: HTTP 200, task 20000, cost 0.002 (no extra charge), **48 s**. Organic `url` and `domain` are the real sites (jcehrlich.com, buffaloexterminators.com, orkin.com, suburbanpestcontrolllc.com, ashlandpest.com, plus yelp, reddit, facebook, bbb). Docs: the flag adds up to 40 s, turnaround up to 260 s (docs.dataforseo.com/v3/serp/google/organic/live/advanced/, read 2026-11-14). Limits: one run; does not prove the 260 s ceiling.
- P5 `POST on_page/content_parsing/live` `[{url: "https://www.orkin.com/locations/new-york-ny/buffalo-pest-control"}]` (a real competitor from P4, N6): HTTP 200, task 20000, cost 0.00015, 1.2 s, 9.6 KB. Item keys `type, fetch_time, status_code, page_content, page_as_markdown`; `page_content` keys `header, footer, main_topic, secondary_topic, ratings, offers, comments, contacts`; six `main_topic` entries in page order with `h_title` and `level`. Limits: one static page, no JS rendering.
- P6 `POST business_data/google/my_business_info/live` `[{keyword: "cid:11030643876081962213", location_code: 1022764, language_code: "en"}]` (Fox Pest Control Buffalo, a local-pack competitor from P3): HTTP 200, task 20000, cost 0.0054, 6.2 s, 4 KB. Returns title, domain, url, category, rating (4.9, 6,044 votes), address. Limits: `cid:` form only; `place_id:` not tried.
- P7 checkers on main: `bun run validators:verify-secret-env-index` "ok"; `bun run integrations:verify` "integrations: ok". The secret-env verifier collects every `credentials.*_env` name (verify-secret-env-index-shared.ts:156-159), so `login_env` counts like Lens and Portal `partner_api_key_env` (lens/config.yaml:8, portal/config.yaml:9). The runner enforces only `api_key_env` and returns `envValues` to commands (profiles.ts:56-71).

Consequence for the leaf: the `serp` field schema must allow `resolve_goto_urls`, and the request timeout must exceed 260 s, or competitor URLs are unusable and long calls abort. Whether a caller sets the flag is the caller's choice (Taken 4).

## Taken

Round 1, 2026-11-14. Operator reply, verbatim: "1a | 2a | 3a | 4a | 5 - save them where appropriate according to the framework. Probably inside of the .spec/workspaces/website/ somewhere in there. | 6a | 7a | 8a | 9a | 10 - $50 |"

Final shape checked twice by B, C, D (slots/integration-shape-final-shape.md, final-check-{B,C,D}.md, final-check2-{B,C,D}.md). Wording fixes from check 2 applied below. K3 (duplicate tasks) folded into item 4's existing input check.

1. Login (1a): both in `profiles.local.credentials` (`api_key_env: DATAFORSEO_PASSWORD`, `login_env: DATAFORSEO_LOGIN`), `env_file: .env`. One shared function builds the Basic header and throws a named missing-env error before any fetch. `doctor` checks both names, calls free `appendix/user_data`, reports balance and daily limit only, never saves the raw body. Errors carry url, request body, status and response body, never the header. Reason: the email is never printed (seo-spider prints settings users, shared.ts:1260).
2. Sandbox (2a): no sandbox on the command surface. Host is a constant. Tests swap it through a test-only runtime override (pagespeed `setPagespeedRuntimeForTests`, integrations/pagespeed/shared.ts:103). Cost recording proven by a unit test over a saved response with non-zero cost plus the first paid proof. Reason: fake data can never reach client evidence.
3. Commands (3a): `doctor`, `serp` (`serp/google/organic/live/advanced`), `content-parsing` (`on_page/content_parsing/live`), `business-info` (`business_data/google/my_business_info/live`), `locations` (free, required country, saved to file). Paid commands take `--input <file>`, a list of task objects, one live POST per task, fixed concurrency under 10. Each raw answer and its cost row are written the moment the answer arrives. A failed task does not stop the batch; account-wide codes (401, 402, 40200, 40203, 40210) and every-task-same-failure stop it. Exit non-zero naming failed tasks. Reason: one running total in one place; `user_data` allows 6 calls a minute.
4. Input check (4a): allowed-field schema per endpoint; unknown fields refused before any call; a list holding the same task twice (same fingerprint) refused before any call. Values come from the caller. Reason: DataForSEO silently ignores unknown fields (C sandbox probe).
5. Output (operator free text): follows the framework output rule. Every deliverable-producing dispatched skill receives `outputs.deliverable_dir` (log-only skills exempt), canonical form `/.spec/workspaces/<workspace>/deliverables/<category>/<name>/` (handoff-schema.md:222, :32; handoff-resolver.ts:1208; Buffalo example `/.spec/workspaces/website/deliverables/architecture/ia/`). The calling skill's script resolves `deliverable_dir` with `resolveRepoPathField` (.claude/skills/_shared/libraries/repo-paths/index.ts:178), creates a per-run subfolder inside it named per dispatch, and passes that native path as `--out` (precedents: lens integration `--deliverable-dir`; dev-lens-connector script `--out <deliverable_dir>/_lens-publish/round-NNN/`, stage-publish-set.ts:233). The integration requires `--out`, requires it to exist before any paid call, never overwrites raw answers or another invocation's files (its own manifest is the one file it rewrites), does no workspace resolution and adds no path rule. Run-folder naming is decided in each consumer chart under the per-run rule, a consumer duty. Leaf test recordings: no general convention exists; decided per leaf, destination authority through the leaf's own workflow. Consequence: client projects ignore `.spec/` in git, so evidence stays on the machine.
6. Reuse (6a): file named by a fingerprint of endpoint plus canonical (sorted) task JSON. A matching file in `--out` is reused at $0 and marked `reused`. No `--force`; fresh data uses a new folder. Because `--out` is per run, reuse covers resume inside one run. One manifest per invocation, created only if its name is free (the run stops otherwise), rewritten atomically after each task. Folder spend is the sum of its manifests, a lower bound when any attempt has `cost: null`.
7. Live (7a) for all paid endpoints. Reason: about 7 cents more per build ($0.126 vs $0.059, D), no polling.
8. Retry (8a): up to 3 times with waits on network errors, HTTP 5xx and task 5xxxx; never on 401, 402, 40100, 40200, 40203, 40210, 40501. An attempt with no answer is recorded with `cost: null`, totals marked lower bound, and counted against the cap as the highest single cost seen. Raise the last error with context.
9. Cost stop (9a): required `--max-cost <usd>` per paid invocation. Running total from real `cost`; before each attempt, retries included, stop if spent plus highest single cost seen would pass the cap; write the manifest, then raise a typed error. No price table. Caller counts list lines before any call (W11). Best-effort stop: the first request and requests already in flight can pass it.
10. Daily limit (operator: $50): operator sets the DataForSEO dashboard daily limit to $50 (API Settings; 24-hour UTC day; error 40203). Owner: operator. Pending. Auto-recharge status pending. Done-check: `doctor` shows 50 once built. The limits code cannot pass are the account balance and this daily limit; the code cap (9) and charting budget N2 ($5-$10) are the per-run targets. $50 is above the $42.80 balance seen 2026-11-14, so the balance binds first if unchanged and no auto-recharge runs.

Chosen drawings, verbatim:

```text
3a
skill -> list.json (20 searches)
      -> dataforseo serp --input list.json --out <folder>
           --max-cost 1
      -> <folder>: 20 answers + 1 record of costs
```

```text
5a
<client>/.../serp-evidence/
  serp-<fingerprint>.json   raw answer
  serp-<fingerprint>.json
  manifest.json             request, time, status, cost
```

(Drawing 5a predates the correction: the folder is a per-run subfolder of the skill's `deliverable_dir`, and the manifest name is unique per invocation.)

Binding avoidance mechanisms (carry into the leaf): shared credential function and both-name doctor check; header never in errors or files; test-only host override; under-10 concurrency; write-on-arrival; account-wide stop codes; per-endpoint field schema with unknown-field and duplicate-task refusal; `--out` must exist; no overwrite; unique manifest names; fingerprint reuse; never-retry code list; `cost: null` counted at highest seen; required `--max-cost`.

Open (operator): the runner reads the client project's `.env` (integrations/_runner.ts:169, _internal/profiles.ts:56-59). Whether `DATAFORSEO_LOGIN` and `DATAFORSEO_PASSWORD` are in the Buffalo Exterminators `.env` is unchecked; only the operator can confirm until the leaf ships there (shell-exported names also work). Needs row N8.
