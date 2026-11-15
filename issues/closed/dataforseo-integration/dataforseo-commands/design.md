# Design: dataforseo-commands

## Binding decisions, verbatim

### Integration shape (issues/chart/dataforseo-integration/forks/integration-shape.md, Taken)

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

### env-example-format item 6 (issues/chart/dataforseo-integration/forks/env-example-format.md, Taken)

6. DataForSEO entry (6a), verbatim target:

```text
# --- DataForSEO ---

# API login and API password for search results, page content and business data:
# app.dataforseo.com -> API Access. The password is not your sign-in password.
# It is hidden 24 hours after sign-up: click "Send by e-mail" there.
# Paid per call. Set a daily spending limit: app.dataforseo.com -> API Settings.
# Check both: `bun run integration dataforseo doctor`.
DATAFORSEO_LOGIN=
DATAFORSEO_PASSWORD=
```

   The rows land in the same change as `integrations/dataforseo/config.yaml` (the drift check fails on an undeclared name, verify-secret-env-index-shared.ts:207-212).

Exclusions: env-example-format items 1-5, 7 and 8 (sections, comment shape, removal list, `EMDASH_TOKEN`, `<LABEL>_` note, top note, side findings) belong to `env-example-tidy`, not here. This leaf adds the DataForSEO block where the current file layout allows, without moving or rewording any other line. Signposts S1-S7 govern the consumer charts (ia-revamp, serp-wireframing), not this integration. Taken item 10 (dashboard daily limit $50) is the operator's action (needs row N9); no done-criterion depends on its value. The Open item (client project `.env`, needs row N8) belongs to consumer charts.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- Real outside calls are the cheapest proof of the request wiring and of `cost` recording, so each paid command makes one fresh live call through the command under the grant, and the answer becomes a committed recording with date and capture command. Every other behaviour (refusals, reuse, retry, stop, cap, redaction) is proven by replaying recordings or hand-written error bodies through the test-only host override, with no fresh call.
- The host override is a test seam inside the integration's own module, the same pattern as `setPagespeedRuntimeForTests` (integrations/pagespeed/shared.ts). It is not machinery under the standing rule: the repo's test runner and its fixtures are used as they are.
- No hardcoded secrets: both values come from the profile `envValues`. The `user_data` body holds the login, so its recording, if kept, has the login replaced before commit.
- A deliberate break is shown once for each refusal criterion (for example, removing the unknown-field check turns its test red).

## Leaf architecture

Owned surfaces: `integrations/dataforseo/` (new), DataForSEO tests and recordings under `integrations/tests/` (new files only, following the pagespeed test and `integrations/tests/fixtures/<integration>/` layout), and the DataForSEO block in the root `.env.example`.

Interfaces:
- `integrations/dataforseo/config.yaml`: `integration: dataforseo`, `status: active`, `profiles.local.credentials` with `api_key_env: DATAFORSEO_PASSWORD` and `login_env: DATAFORSEO_LOGIN`, `env_file: .env`, `commands: [doctor, serp, content-parsing, business-info, locations]`. Discovery, `bun run integration dataforseo <command>`, `bun run integrations:verify` and the secret-env index all read this file (add-integration.md).
- Credentials: the runner enforces only `credentials.api_key_env` and passes `envValues` and `config` to the command (`resolveIntegrationProfile` in integrations/_internal/profiles.ts). One shared function reads both names from the resolved profile, throws a named missing-env error before any fetch, and builds the Basic header. `doctor` runs credential-tolerant (add-integration.md step 4) and reports each missing name as a finding.
- Endpoints and observed facts (chart proofs P1-P6, issues/chart/dataforseo-integration/forks/integration-shape.md "Operation proofs"): host `https://api.dataforseo.com/v3`; one task per live POST; success is HTTP 200 with top `status_code` 20000 and task `status_code` 20000; `cost` sits at top level and on the task; `user_data` exposes `money.balance` and `money.limits.day.total`; `locations/us` is 9.9 MB, so the list goes to a file, never stdout.
- `serp` organic URLs are `google.com/goto` redirects unless the task sets `resolve_goto_urls: true` (P3, P4); with the flag a call took 48 s and the docs allow up to 260 s. The `serp` allowed-field list includes `resolve_goto_urls`, and the request timeout is above 260 s. Whether to set it is the caller's value (Taken 4).
- Allowed-field lists come from each endpoint's documentation page (docs.dataforseo.com/v3/...). Open for the plan: the exact list per endpoint, keeping fields that multiply cost (search operators, AI overview, JavaScript or browser rendering) allowed only as the caller's explicit values, as the docs name them.
- Manifest: one per invocation, unique name, rewritten atomically after each task; rows hold request, time, HTTP and task status, `cost` (or `null`), and `reused` when reused. Open for the plan: the fingerprint hash and the exact manifest file name pattern.
- Errors: a typed error carrying url, request body, status and response body, never the header, in the shape of `PortalApiError` (integrations/portal/shared.ts).

Exclusions with owners: `.env.example` layout and all other comments (env-example-tidy); run-folder naming inside `deliverable_dir` and which tasks to send (consumer charts ia-revamp and serp-wireframing); the dashboard daily limit (operator, N9); credentials in client project `.env` files (operator, N8).

Changed preconditions: the secret-env drift check (`verify-secret-env-index-shared.ts`, which collects every `credentials.*_env` name) will require `DATAFORSEO_LOGIN` and `DATAFORSEO_PASSWORD` in `.env.example` once the config lands; this leaf adds both rows in the same change. No existing consumer reads DataForSEO output.
