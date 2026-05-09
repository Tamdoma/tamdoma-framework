# Planning — Cloudflare Pages Deployer

## User Intent Snapshot

- **Requested change**: Stand up the per-site Cloudflare Pages deploy skill that uploads each built site's `dist/` directory to a CF Pages project on a hosting account chosen from `infra.cf_hosting_pool[]` per `infra.rotation_strategy`, attaches the custom domain purchased by Leaf 12, honors per-site `deploy_at` jitter (orchestrator-scheduled), and writes the per-site `deploy_log.json` plus advances the ledger from `built` → `handoff` (v1).
- **Outcome sought**: A deterministic per-site deploy pass that (a) reads `08-domain/purchase_log.json` and asserts domain-readiness (`propagation_check.all_resolved == true`, `cf_assigned_hosting_account_id` matches deployer's resolved account), (b) picks the correct hosting account per the configured rotation strategy and records the assignment stickily with the literal account ID, (c) authenticates the env-var-to-account binding via `wrangler whoami` before any mutation, (d) explicitly lists/creates the CF Pages project non-interactively, (e) uploads `dist/` to that project, (f) attaches the per-site domain via the Cloudflare API, (g) verifies the live URL responds, (h) emits `deploy_log.json` capturing every action with timestamps + retries + the resolved hosting account, and (i) advances the ledger from `built` to `handoff` (per-site lifecycle: `<initial> → domain_ready → built → handoff`).
- **Why this matters now**: This is the first phase that crosses the framework/external-world boundary. Everything before (persona, content, build, anonymize, audit) lives on disk; this skill is the single point of contact with paid Cloudflare infrastructure. Without a clean account-rotation contract here, the nameserver-pair-cluster footprint (seed risk-register row 2) is unmitigated and the network ships visible.
- **Constraints and exclusions**: The deployer does not purchase domains (Leaf 12). The deployer does not modify `dist/` (read-only consumer; never silently injects `_headers` or any other file). The deployer does not re-verify DNS propagation — Leaf 12's multi-resolver `propagation_check` is the authoritative readiness gate; the deployer reads it from `08-domain/purchase_log.json` and trusts it. The deployer does not perform indexing submission. The deployer does not perform git push or repo creation; uploads are direct via Wrangler/REST. The deployer does not own rollback (Leaf 16). The deployer does not own `deploy_at` scheduling (Leaf 17). Path-1 topology (every domain on its assigned hosting account) is assumed; the deployer's resolved account for a site MUST agree with Leaf 12's `purchase_log.cf_assigned_hosting_account_id` for the same site.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Decision trigger**: Locked when 10 sites in one network deploy across N≥2 distinct CF accounts with timestamps spread across the configured jitter band, each site reachable on its custom domain, sticky assignment holds on resume, and the ledger advances per-site.

## Scope

This issue produces a new sibling skill at `.claude/skills/dev-cf-pages-deploy/`, heavyweight production skill, `disable-model-invocation: true`, `workspace: development`, single mode (`per-site`), generated through `meta-create-skill`.

In scope:

- New skill `.claude/skills/dev-cf-pages-deploy/` with one mode (`mode: per-site`). No rollback mode in v1.
- Hosting-account picker that reads `infra.cf_hosting_pool[]` + `infra.rotation_strategy` + per-site `cf_hosting_label` override + ledger's prior assignment. Sticky-after-first-deploy: ledger records the resolved label AND literal `cf_account_id`; resume always picks the same one. Two strategies: `round_robin` and `sticky`. (`random` dropped from v1.)
- Account-fingerprint preflight via `wrangler whoami` (or REST `/accounts/<account_id>` GET): assert the resolved env vars authenticate against the expected `cf_account_id`. Halt with `CF_ACCOUNT_FINGERPRINT_MISMATCH` and surface both expected and actual.
- Resume drift detection: compare ledger's recorded `cf_account_id` against freshly-resolved. Halt with `POOL_ACCOUNT_DRIFT` on mismatch. No `--accept-pool-drift` convenience flag; drift remediation is a future operator-command surface that writes an explicit ledger event.
- Project-count quota preflight (Pages-Edit scope): `GET /accounts/<id>/pages/projects`; warn at ≥`cf_account_quota_warn_threshold_pct`; halt with `CF_ACCOUNT_PROJECT_LIMIT_PROJECTED` if the deploy would exceed the hard limit.
- Optional build-minute forecast (Account-Read scope, gated): runs only when token has Account-Read scope detected via `wrangler whoami`; otherwise records `quota_forecast_skipped: "insufficient_token_scope"`. Not a v1 invariant.
- Build-artifact freshness check: read `<leaf-8-skill-path>/data/idempotency-exclusions.json` and `07-build/anonymizer-summary.json`; recompute `dist_tree_hash` per Leaf 8's algorithm. Halt with `STALE_BUILD_DETECTED` on mismatch; the error message names whether `dist/` drifted or `anonymizer-summary.json` is stale.
- `_headers` presence preflight: halt with `MISSING_HEADERS_NOINDEX_RULE` if `dist/_headers` lacks a noindex rule for `*.pages.dev` paths. Deployer never modifies `dist/`. The build skill (dev-build-astro) owns emission.
- Domain-readiness preflight: read `08-domain/purchase_log.json` (Leaf 12's output). Halt with `DOMAIN_NOT_READY` if any of: (a) the file is missing, (b) `propagation_check.all_resolved != true`, (c) `cf_assigned_hosting_account_id` does not match the deployer's resolved account for this site. The deployer does NOT re-run multi-resolver DNS verification — Leaf 12's recorded evidence is the authoritative gate.
- Non-interactive CF Pages project handling: `wrangler pages project list --json` → `wrangler pages project create <name> --production-branch=main` (only if absent) → `wrangler pages deploy <abs-dist> --project-name <name> --branch=main --commit-dirty=true`. No reliance on first-deploy-creates-project; no reliance on cached Wrangler login state.
- Wrangler subprocess invoker that swaps `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` per invocation, captures stdout/stderr verbatim, parses JSON output for commands that document it (`pages project list`, `pages deployment list`), captures text-only output for commands that don't (`pages deploy`). Records `_deploy_log_parser_version`.
- Production-deployment verification: after upload, call `wrangler pages deployment list --project-name <name> --environment=production --json` and assert the latest deployment ID matches the one created. Halt with `DEPLOYMENT_PROMOTION_FAILED` otherwise.
- Custom-domain attachment via Cloudflare REST API (Wrangler does not document a stable non-interactive `pages domain add`): `POST /accounts/<id>/pages/projects/<project>/domains` with `{name: <domain>}`; poll `GET .../domains/<domain>` until status `active` or polling timeout. Halt with `DOMAIN_ATTACHMENT_TIMEOUT` on timeout.
- Liveness verification via Bun HTTP fetch (browser-core not v1): GET `https://<domain>/` with `liveness_check_timeout_seconds` per-attempt timeout; assert HTTP 200, content-type starts with `text/html`, response body contains `<title>` with non-empty content. Up to 5 attempts with 30-second backoff (cert provisioning lag). Distinguishes connection errors (retry) from HTTP 4xx/5xx (halt immediately).
- `--skip-liveness-check` operator flag: halts with `LIVENESS_SKIPPED` after attachment, records `liveness_check.skipped: true`, does NOT advance the ledger to `handoff`. A follow-up invocation without the flag re-runs only the liveness subroutine and advances the ledger on success.
- Per-site `09-deploy/deploy_log.json`. Required fields: `_schema_version`, `_deployer_skill_version`, `_wrangler_version`, `_deploy_log_parser_version`, `_deploy_run_id`, `_deployed_dist_tree_hash`, `iso_timestamp`, `cf_hosting_label`, `cf_account_id`, `cf_account_id_env`, `cf_api_token_env`, `cf_pages_project_name`, `cf_pages_preview_url`, `_deployment_id`, `domain`, `live_url`, `deploy_at_planned`, `deploy_at_actual`, `wrangler_invocations: [{ command, env_vars_used: [<names-only>], exit_code, stdout_excerpt, stderr_excerpt, duration_seconds, retry_index }]`, `liveness_check: { url, status_code, title, duration_seconds, attempts } | { skipped: true, reason }`, `quota_check: { project_count, project_limit, build_forecast?: {...} | quota_forecast_skipped }`, `dry_run: boolean`. Token VALUES never written.
- `09-deploy/deploy_error.json` written on halt: structured error code, message, captured invocation excerpts, retry history, account label.
- Network-level deploy index at `09-network/deploy-index.json`: shipped if any of Leaves 13/16/17 confirms consumption; otherwise dropped from v1 deliverables. Default toward "produce it" (cost is one ~1KB atomic write per deploy). When produced: `_schema_version`, `iso_timestamp`, `last_updated_by_site`, `deploys: [{ site_id, state, deploy_at_planned, deploy_at_actual, cf_hosting_label, cf_account_id, live_url, _deployment_id, _deployed_dist_tree_hash }]`. Halt with `DEPLOY_INDEX_CORRUPTED` if missing required fields after deploy.
- Ledger advancement: `built` → `handoff` (v1). Populates `cf_hosting_label`, `cf_account_id`, `cf_account_id_env`, `cf_api_token_env`, `cf_pages_project_name`, `_deployed_dist_tree_hash`, `live_url`, `deploy_log` (full content or pointer). `phase_log[]` gets a new entry for `09-deploy` with `status: ok` (or `failed` on halt with `halt_reason: <error-code>`). Atomic-rename ledger writes; Bun's `fs.renameSync` handles platform differences; regression test for concurrent ledger updates on Windows.
- Dry-run support: when `operational_toggles.dry_run == true`, the skill performs every step *except* CF mutation calls. Emits a fully-shaped `deploy_log.json` with `dry_run: true`. Ledger does not advance.
- Rate-limit handling: exponential backoff with bounded retries (`cf_api_max_retries`, default 5; `cf_api_initial_backoff_seconds`, default 2; `cf_api_max_backoff_seconds`, default 60). Honor `Retry-After` when present. Halt with `CF_API_RATE_LIMIT_EXCEEDED` after exhaustion. On quota-exhausted indicators, halt immediately with `CF_ACCOUNT_QUOTA_EXHAUSTED` and surface the exhausted account label.
- Jitter compliance: orchestrator (Leaf 17) computes `deploy_at`; deployer trusts the input, records `deploy_at_planned` + `deploy_at_actual`, never blocks waiting.
- Subprocess implementation: Bash tool spawns Wrangler with controlled env (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, optionally clearing `WRANGLER_HOME` to defeat cached `wrangler login` state).
- Half-created project on failure: leave it. Wrangler's deploy is idempotent against existing project names; resume re-uploads. Cleanup is Leaf 16's responsibility.

Out of scope:

- Rollback / emergency revert. Owned by Leaf 16; coordination ask filed; deployer files no partition slot, no stub.
- Domain purchase and DNS delegation. Owned by Leaf 12.
- GitHub integration / private repo verification.
- Indexing submission.
- The `deploy_at` scheduler. Owned by Leaf 17.
- Multi-tenant analytics, edge functions, KV bindings, R2 bindings.
- The `_headers` file's contents and emission. Owned by Leaf 11.
- Build-minute forecast as a v1 mandatory check (scope-gated, optional).

## Non-Goals

- Subroutine on `dev-build-astro`. Rejected: separate dependencies and surfaces.
- REST API as primary interface for everything. Rejected: REST is the chosen interface for **custom-domain attach/status only**, where Wrangler does not document a stable non-interactive command. Wrangler is primary for project list/create/deploy/deployment-list. REST is not a generic fallback.
- Git-integration deploy path. Rejected: footprint defense + simpler dependency surface.
- Blocking on `deploy_at` inside the deployer. Rejected: orchestrator owns scheduling.
- `random` rotation strategy. Dropped from v1 strategy enum.
- Owning the rotation_strategy semantics globally. Leaf 1 owns the enum; this skill implements.
- Wrangler-creates-project-on-first-deploy. Rejected: that path can prompt and consult cached state.
- `pages deploy --json` reliance. Rejected: not documented stable.
- `--accept-pool-drift` flag. Rejected: drift may indicate accidental token swap; halt-on-drift is the only behavior.
- Success-shaped `--skip-liveness-check`. Rejected: skip routes to `LIVENESS_SKIPPED` halt that does not advance to `handoff`.
- Modifying `dist/` (silently injecting `_headers` or anything else). Rejected: deployer is read-only consumer.

## Deliverables

1. `.claude/skills/dev-cf-pages-deploy/SKILL.md` — generated by `meta-create-skill`. Heavyweight production skill, `disable-model-invocation: true`, `workspace: development`, `model: opus`, `tools: Read, Write, Glob, Grep, Bash, WebFetch`. Direct authoring is reserved for: per-subroutine TypeScript modules, JSON Schemas, test harness, and the body of `kit/quickref.md`.
2. Subroutine partitions (8 entries in the meta-create-skill handoff):
   - `phases/per-site` — entry for the per-site deploy mode.
   - `prep/pick-hosting-account` — rotation strategy with sticky-after-first-deploy.
   - `validation/preflight` — Wrangler version + env vars + `wrangler whoami` fingerprint + project-count quota + build freshness + `_headers` presence + Leaf 12 `08-domain/purchase_log.json` domain-readiness check (file present, `propagation_check.all_resolved == true`, account match) + ledger `state == built`.
   - `connectors/wrangler-project` — `pages project list --json` + `pages project create --production-branch=main` (idempotent, non-interactive).
   - `connectors/wrangler-deploy` — `pages deploy <dist>` with env-var swap + retry/backoff + production-deployment verification via `pages deployment list --json`.
   - `connectors/cf-custom-domain` — Cloudflare REST API for domain attach + status polling.
   - `validation/liveness` — Bun HTTP fetch + 200 + non-empty `<title>`; up to 5 attempts with 30s backoff.
   - `validation/post-deploy` — `deploy_log.json` well-formed + ledger advanced + `live_url` reachable + deploy-index atomic-write succeeded (when produced).
3. `data/deploy-log.schema.json` — JSON Schema, draft 2020-12, strict; defines `09-deploy/deploy_log.json`.
4. `data/deploy-index.schema.json` — JSON Schema for `09-network/deploy-index.json` (only authored if Leaves 13/16/17 coordination keeps the index in v1).
5. `data/deploy-error.schema.json` — JSON Schema for `09-deploy/deploy_error.json`.
6. Test harness under `test/` covering: missing env vars, fingerprint mismatch, pool drift, stale build, `_headers` missing, project-count limit projection, deployment promotion failure, rate-limit storm, custom-domain attach timeout, custom-domain not delegated, liveness timeout vs error, `LIVENESS_SKIPPED` + flag-less follow-up advances ledger, atomic ledger write on Windows, concurrent per-account deploy interaction with `cf_deploy_max_concurrent_per_account`. One opt-in real-Cloudflare smoke path that proves direct upload + custom domain + liveness when credentials are present.
7. `kit/quickref.md` — direct-authored. Covers per-site invocation, dry-run, account-pool setup (Pages-Edit scope minimum; Account-Read for optional forecast), warning against `wrangler login` and the `WRANGLER_HOME` mitigation, expected wall-clock per network size, failure-trace lookup, rate-limit recovery, sticky-assignment semantics on resume, the `--skip-liveness-check` two-step workflow, drift-handling policy, security boundary (token VALUES never logged).
8. Leaf 1 schema additions to `pbn-network-config.schema.json`: `cf_api_max_retries` (default 5), `cf_api_initial_backoff_seconds` (default 2), `cf_api_max_backoff_seconds` (default 60), `cf_pages_project_name_template` (default `<network_id>-<site_id>`), `cf_pages_compatibility_date` (default current date or omit), `liveness_check_timeout_seconds` (default 30), `liveness_check_required` (default true), `wrangler_min_version` (caret-pinned to a verified 3.x major; exact version pinned in implementation), `cf_deploy_max_concurrent_per_account` (default 2), `cf_account_quota_warn_threshold_pct` (default 80), `cf_account_project_hard_limit` (default 25). Drop `random` from rotation_strategy.
9. Leaf 1 filesystem-template additions: `09-deploy/` per-site folder; `09-network/` network-level folder (conditional on consumer confirmation).
10. Cross-leaf coordination notes propagated to siblings (Leaves 1 / 8 / 11 / 12 / 13 / 16 / 17).

## Inputs Reviewed

- Seed `issues/P-draft-seo-satellite-network-blueprint.md` lines 125–137, 139–142, 144–149, 159–161, 282–283, 287, 322–329, 524–533.
- `.claude/skills/dev-build-astro/kit/pattern-env.example` — confirmed CF_PAGES_URL is auto-injected; deployer's API-token env vars are build-time invisible.
- Glob `.claude/skills/{dev-deploy*,cast-*deploy*,cast-cloudflare*}/SKILL.md` — confirmed no existing CF deploy skill.
- Sibling Leaf 8 brief — `dist_tree_hash` algorithm + exclusion list at `<leaf-8-skill-path>/data/idempotency-exclusions.json`.
- Sibling Leaf 9 brief — audit gates the deployer via `08-audit/deploy-readiness.json`.
- Sibling Leaf 12 brief — domain purchase is separate; deployer reads domain from ledger.
- Current Cloudflare Pages and Wrangler documentation — `pages project list --json`, `pages project create --production-branch=main`, `pages deployment list --json` documented; `pages deploy --json` not documented; no documented stable `pages domain add` in the Wrangler Pages CLI surface.
- Skill Creation Standard in `SERIES.md` — generation through `meta-create-skill` is binding.
- Both consultant files (`planning/claude.md`, `planning/codex.md`) including independent positions, rebuttal addendums, and (Claude only) the user-requested rebuttal-of-rebuttal.

## Creation Path

Per the Skill Creation Standard, the implementation phase does NOT hand-author `dev-cf-pages-deploy/SKILL.md`, its kit, or its quickref scaffolding. The skill is generated by `meta-create-skill` invoked through a Task subagent. The 8 subroutines (per the partition list above), the JSON schemas, the test harness, the script bodies, and the quickref content are post-generation enrichment edits.

### `meta-create-skill` handoff fields

- **name**: `dev-cf-pages-deploy`
- **description** (40-80 words): "Deploys each satellite-network site's `dist/` folder to a Cloudflare Pages project on a hosting account from the configured pool. Sticky-after-first-deploy account assignment, jittered `deploy_at` honoring (orchestrator-scheduled), `wrangler whoami` account-fingerprint preflight, project-count quota check, build-artifact freshness check against Leaf 8's anonymizer-summary, `_headers` noindex preflight, explicit non-interactive Wrangler project list/create/deploy, production-deployment verification, custom-domain attachment via Cloudflare REST API, HTTP liveness verification via Bun fetch. Network deploy-index for orchestrator polling. Halt-on-failure preserves forensic state."
- **output-type**: `artifact`
- **process-steps**: mode dispatch (`per-site` only); pick hosting account per `infra.rotation_strategy` (or read sticky assignment from ledger on resume); preflight (Wrangler version, env vars, `wrangler whoami` fingerprint, project-count quota, build-artifact freshness, `_headers` noindex presence, **Leaf 12 domain-readiness via `08-domain/purchase_log.json` (file present, `propagation_check.all_resolved == true`, `cf_assigned_hosting_account_id` matches deployer's resolved account)**, ledger `state == built`); resolve project name with deterministic truncation; `wrangler pages project list --json` then `wrangler pages project create` if absent; swap env vars and invoke `wrangler pages deploy <dist> --project-name <name> --branch=main --commit-dirty=true` with retry budget; verify production deployment via `wrangler pages deployment list --environment=production --json`; attach custom domain via Cloudflare REST API; poll domain status until `active`; HTTP liveness check on custom domain (5 retries, 30s backoff); record full deploy_log fields; emit `09-deploy/deploy_log.json`; advance ledger to `handoff` and update `09-network/deploy-index.json` (if consumer-confirmed) atomically; on `--skip-liveness-check`, halt with `LIVENESS_SKIPPED` after attachment with no ledger advancement; on failure halt with structured error and write `09-deploy/deploy_error.json`.
- **validation-checks**: 10 sites in one network deploy across N≥2 distinct CF accounts; deploy timestamps spread across configured jitter band; each site reachable on its custom domain; sticky assignment holds on resume (same site → same account, same literal account ID); build-freshness halt fires on synthetic stale-build fixture; account-fingerprint mismatch halt fires on swapped credentials; pool-drift halt fires on edited pool config; project-count limit projection halt fires when account is at hard limit; `_headers` missing halt fires when build skill omits noindex rule; `LIVENESS_SKIPPED` halt does NOT advance ledger; follow-up liveness-only invocation advances ledger to `handoff`; `DOMAIN_NOT_READY` halt fires for missing `08-domain/purchase_log.json`, for `propagation_check.all_resolved == false`, and for `cf_assigned_hosting_account_id` mismatch against deployer's resolved account; `LEDGER_STATE_NOT_BUILT` halt fires when ledger state is anything other than `built` at preflight.
- **subroutines**: 8 entries — `phases/per-site`, `prep/pick-hosting-account`, `validation/preflight`, `connectors/wrangler-project`, `connectors/wrangler-deploy`, `connectors/cf-custom-domain`, `validation/liveness`, `validation/post-deploy`.

### Direct-authored enrichment files (post-generation)

- TypeScript modules under each subroutine folder.
- `data/deploy-log.schema.json`, `data/deploy-error.schema.json`, conditionally `data/deploy-index.schema.json`.
- Test harness under `test/`.
- `kit/quickref.md` body.

### Cross-skill coordination

- **Leaf 1**: 11 schema fields above; drop `random`; add `09-deploy/` to canonical filesystem template; conditionally add `09-network/`. **Numbering reconciliation ask**: Leaf 12's I-synth plan adds `08-domain/` per-site; the seed's existing `08-audit/` shares the same numeric prefix. Leaf 1 owns the canonical template and must resolve the collision (likely renumber audit, since domain purchase executes earlier in the lifecycle than audit). Deployer references the audit-readiness output by role until Leaf 1 pins the path.
- **Leaf 8 (anonymizer)**: deployer reads `<leaf-8-skill-path>/data/idempotency-exclusions.json`.
- **Leaf 11 (dev-build-astro)**: must emit `_headers` with noindex rules for `*.pages.dev` paths.
- **Leaf 12 (cf-domain-purchaser)**: per Leaf 12's I-synth plan, deployer's contract is to read `08-domain/purchase_log.json` and halt with `DOMAIN_NOT_READY` if (a) the file is missing OR (b) `propagation_check.all_resolved != true` OR (c) `cf_assigned_hosting_account_id` does not match the deployer's resolved account for this site. Path-1 topology (every domain on its assigned hosting account) is the assumed v1 shape — Leaf 12 registers the domain on the same account the deployer will deploy to. Both leaves use sticky-via-ledger picker logic so the resolved account agrees by construction; the account-mismatch halt is the safety net. Deployer does not re-run multi-resolver DNS verification.
- **Shared network-config fields with Leaf 12**: `cf_api_max_retries`, `cf_api_initial_backoff_seconds`, `cf_api_max_backoff_seconds` are SHARED — both leaves add them to `pbn-network-config.schema.json`. First-to-land wins; whoever lands second references existing fields rather than redeclaring. `cf_account_lock_max_age_seconds` is owned by Leaf 12; deployer does not acquire its own per-account lock (purchase and deploy are temporally separated by audit, so collision is impossible in practice; orchestrator's `cf_deploy_max_concurrent_per_account` cap handles in-flight deploy concurrency).
- **Ledger lifecycle**: Leaf 12 introduces a new state `domain_ready` between `<initial>` and `built`. Deployer's transition `built → handoff` is unchanged; preflight asserts `state == built` (which implicitly proves Leaf 12 already advanced past `domain_ready`).
- **Leaf 13 (status report)**: confirms whether it consumes `09-network/deploy-index.json`; renders `cf_account_id` + `live_url`.
- **Leaf 16 (tear-down/maintenance)**: confirms whether it consumes deploy-index for project enumeration; OWNS rollback (deployer files this as a coordination ask).
- **Leaf 17 (orchestrator)**: confirms whether it consumes deploy-index for scheduler polling; respects `cf_deploy_max_concurrent_per_account`; handles `*_DRIFT` halts; owns `deploy_at` scheduling.

### Implementation phase contract

In order: assert Wrangler installed at compatible version; pin exact 3.x; compose meta-create-skill handoff; spawn Task subagent invoking meta-create-skill (partitioned-skill template, 8 subroutines); verify generated shape; direct-author schemas; direct-author per-subroutine TypeScript bodies; direct-author test harness; fill quickref body; coordinate Leaf 1 schema additions; coordinate Leaf 8 read path; coordinate Leaf 11 `_headers`; resolve Leaves 13/16/17 deploy-index consumption; coordinate Leaf 16 rollback handoff; run framework verification (`bun run hooks:typecheck`, `bun run hooks:verify`).

## Findings

1. **Wrangler over REST as primary, with REST narrow-and-pinned for custom-domain only.** Wrangler abstracts project create/list, multipart upload, incremental upload, preview-URL generation, deployment-list verification. REST is the chosen interface for custom-domain attach/status because Wrangler's Pages CLI does not document a stable non-interactive `pages domain add` command. REST is NOT a generic fallback.

2. **Direct upload over git integration.** Footprint defense (no GitHub repos under any account) + simpler dependency surface (no git remote, no SSH keys, no OAuth).

3. **Sticky assignment + literal `cf_account_id` recording.** Pool labels are operator-editable; relying on label alone lets edits silently retarget the account. Recording `cf_account_id` (hex), `cf_account_id_env`, and `cf_api_token_env` (env-var NAMES, never values) gives a forensic trail and supports resume-time drift detection.

4. **Account-fingerprint preflight closes a window resume-drift detection can't see.** Drift detection only fires from the second deploy onward. On the first deploy a copy-pasted token can silently land `host-b`'s site on `host-a`. `wrangler whoami` at preflight asserts the env-var-to-account binding before any mutation. Both checks ship; they cover different windows.

5. **The `deploy_at` scheduler belongs in the orchestrator.** Blocking a deployer subprocess for 4–72 hours is a fundamentally bad pattern. The orchestrator wakes per `deploy_at` and invokes the deployer in a fresh process per site.

6. **Liveness via Bun fetch is sufficient for v1.** Static PBN sites have no JS-rendered titles. Browser-core spin-up overhead is unjustified for v1.

7. **Build-artifact freshness check is mandatory and reads Leaf 8's exclusions list.** Without the freshness check, an operator who edits `dist/` between audit and deploy ships unaudited content. Without reading Leaf 8's actual exclusions list, the recomputed hash differs for innocent reasons (`.DS_Store`, etc.). The error message names whether `dist/` drifted or `anonymizer-summary.json` is stale; both fixes are the same: re-run anonymize.

8. **CF Pages project naming pins the resume contract; deterministic truncation is required.** `<network_id>-<site_id>` default. CF limits names to 58 chars, lowercase, hyphens. Truncation rule: if length ≤ 58 use as-is; else `network_id_truncated = network_id[:max(8, 58 - len(site_id) - 1 - 8)]` then append `-<sha256(network_id)[:7]>-<site_id>`. Site_id stays intact (operator recognition); 7-char content-hash suffix disambiguates.

9. **Rate-limit handling distinguishes hard 429 from soft retry.** Read `Retry-After` when present; on quota-exhausted indicators in error body, halt immediately with `CF_ACCOUNT_QUOTA_EXHAUSTED`. Project-count preflight catches the most common failure mode proactively.

10. **`_headers` + `noindex` for `*.pages.dev` is a real footprint-defense concern with cross-leaf ownership.** Every CF Pages deploy auto-publishes a `<deployment-id>.<project>.pages.dev` URL serving identical content to the custom domain. If project names follow `<network_id>-<site_id>` and crawlers find one preview URL, the project-name pattern enumerates the entire network. Leaf 11 emits `_headers` with the noindex rule; deployer halts at preflight if absent. Deployer never modifies `dist/`.

11. **Project-count quota preflight is v1 mandatory; build-minute forecast is scope-gated optional.** Pages-Edit token authorizes project listing; Account-Read scope is required for plan/billing endpoints. Splitting honors minimum-privilege token-scope while keeping the proactive-over-reactive intent.

12. **`wrangler pages deploy --json` is not documented stable; verify via `pages deployment list --json`.** Capture deploy stdout/stderr verbatim into the invocation record; verify the promoted production deployment via `wrangler pages deployment list --project-name <name> --environment=production --json`.

13. **The `--skip-liveness-check` flag must not produce a `handoff`-shaped success.** The decision trigger requires reachability. Skip-flag routes to halt with `LIVENESS_SKIPPED`; ledger does NOT advance. A follow-up invocation without the flag re-runs only the liveness subroutine and advances on success. Operator escape hatch preserved without violating the correctness invariant.

14. **Rollback is out of v1.** A half-specified rollback path is worse than no rollback path because operators trust it during emergencies. Rollback's surface (target deployment resolution, production-promotion semantics, ledger event shape, post-rollback liveness) is its own contract. Owned by Leaf 16; coordination ask filed.

15. **`--accept-pool-drift` flag is unsafe.** Drift may indicate accidental token swap, indistinguishable from legitimate operator-rename from the deployer's vantage. Per-site drift-acceptance threads a security decision through the worst possible decision point. Halt-on-drift is the only behavior; remediation is a future operator command that writes an explicit ledger event with justification.

16. **`random` rotation drops from v1.** `round_robin` plus `sticky` covers footprint and resume requirements. Random's marginal benefit is undercut by assignments not being published anywhere; testing surface for sticky resume is also reduced.

17. **Network deploy-index ships if any of three consumers confirms.** Leaves 13, 16, 17 are plausible consumers. Cost is one ~1KB atomic write per deploy; one confirmed consumer justifies producing it. Default toward "produce it" unless all three opt out.

## Decision

The synthesized direction is the original brief's skeleton with Codex's three tightenings folded in (explicit non-interactive list/create/deploy; CF API for custom-domain attach; deployment-list `--json` for promotion verification, no `pages deploy --json` reliance) plus the rebuttal-round refinements:

- **Skill placement**: sibling at `.claude/skills/dev-cf-pages-deploy/`. Generated by `meta-create-skill` with 8 partitions. No rollback partition.
- **Primary interface**: Wrangler for project list/create/deploy/deployment-list; Cloudflare REST API for custom-domain attach/status.
- **Account model**: pool with `round_robin` and `sticky` strategies. Sticky-after-first-deploy via ledger. Record literal `cf_account_id` + env-var names. `wrangler whoami` fingerprint at preflight. Halt-on-drift with no convenience override.
- **Verification**: build-freshness against Leaf 8's exclusions list; `_headers` noindex preflight; project-count quota preflight (mandatory) + build-minute forecast (scope-gated optional); production-deployment verification post-upload.
- **Liveness**: Bun fetch primary, browser-core not v1. `--skip-liveness-check` halts with `LIVENESS_SKIPPED` (no `handoff` advance); follow-up flag-less invocation runs liveness-only and advances on success.
- **Output**: `09-deploy/deploy_log.json` + `09-deploy/deploy_error.json` per-site; `09-network/deploy-index.json` conditional on consumer confirmation (Leaves 13/16/17).
- **Cross-leaf coordination**: 11 Leaf 1 schema fields + filesystem additions + drop `random`; Leaf 8 read path; Leaf 11 `_headers` emission; Leaf 12 domain handoff; Leaf 16 owns rollback; Leaf 17 owns scheduling and (conditionally) consumes deploy-index.

No remaining decision forks. The plan is approval-ready.

## Detailed Checklist

### Workstream A — Skill scaffolding (via meta-create-skill)

- [ ] Compose meta-create-skill handoff JSON with the 8 subroutines, description, process-steps, validation-checks per Creation Path.
- [ ] Spawn Task subagent invoking meta-create-skill with partitioned-skill template.
- [ ] Verify generated `.claude/skills/dev-cf-pages-deploy/` shape: `SKILL.md` with `disable-model-invocation: true`, `workspace: development`, `model: opus`, `tools: Read, Write, Glob, Grep, Bash, WebFetch`; partition folders for the 8 subroutines; `kit/quickref.md` template-stub.
- [ ] Declare Wrangler CLI as a peer dependency in `SKILL.md` front-matter.
- [ ] Declare network config additions in `SKILL.md` referenced fields list.

### Workstream B — Hosting-account picker

- [ ] `subroutines/prep/pick-hosting-account/` reads `infra.cf_hosting_pool[]`, `infra.rotation_strategy`, per-site `cf_hosting_label` override, ledger's prior assignment.
- [ ] Strategy `round_robin`: count prior site assignments per pool entry from the ledger; pick lowest-count entry (ties by pool-array order). Sticky in ledger.
- [ ] Strategy `sticky`: require per-site `cf_hosting_label`; halt with `STICKY_REQUIRES_LABEL` if absent.
- [ ] On resume: if ledger records `cf_hosting_label` AND `cf_account_id`, use them; resolve current pool entry; halt with `POOL_ACCOUNT_DRIFT` on `cf_account_id` mismatch.
- [ ] Halt with `EMPTY_HOSTING_POOL` if pool is empty.
- [ ] Halt with `INVALID_HOSTING_LABEL` if the resolved label doesn't match any pool entry.

### Workstream C — Preflight (fingerprint, quota, freshness, headers)

- [ ] `subroutines/validation/preflight/` resolves env vars from the picked pool entry's `account_id_env` + `api_token_env` fields. Halt with `MISSING_ENV: <var-names>` if any are unset.
- [ ] Verify Wrangler installed at compatible version: `wrangler --version` → assert satisfies `wrangler_min_version`. Record `_wrangler_version`.
- [ ] `wrangler whoami` (or REST `/accounts/<id>` GET) with resolved env vars; assert returned account ID equals the pool entry's `account_id`. Halt with `CF_ACCOUNT_FINGERPRINT_MISMATCH` and surface both expected and actual.
- [ ] Project-count preflight: `GET /accounts/<id>/pages/projects`; compare count to `cf_account_project_hard_limit`. Warn at ≥`cf_account_quota_warn_threshold_pct`; halt with `CF_ACCOUNT_PROJECT_LIMIT_PROJECTED` if deploy would exceed hard limit.
- [ ] Optional build-minute forecast: detect Account-Read scope from `wrangler whoami`; if available, GET plan info and record forecast in `quota_check`. Otherwise record `quota_forecast_skipped: "insufficient_token_scope"`.
- [ ] Build-artifact freshness: read `<leaf-8-skill-path>/data/idempotency-exclusions.json`; recompute `dist_tree_hash`; compare to `07-build/anonymizer-summary.json`. Halt with `STALE_BUILD_DETECTED` on mismatch.
- [ ] `_headers` presence: assert `dist/_headers` exists and contains a noindex rule for `*.pages.dev` paths. Halt with `MISSING_HEADERS_NOINDEX_RULE` otherwise. Deployer never modifies `dist/`.
- [ ] Domain-readiness check (Leaf 12 contract): read `08-domain/purchase_log.json`; halt with `DOMAIN_NOT_READY` if file missing OR `propagation_check.all_resolved != true` OR `cf_assigned_hosting_account_id != <deployer's resolved account for this site>`. Deployer does not re-run multi-resolver DNS verification — Leaf 12's recorded evidence is authoritative.
- [ ] Per-site folder structure: `dist/`, `07-build/anonymizer-summary.json`, `08-domain/purchase_log.json`, audit-readiness output (path coordinated with Leaf 1; see Cross-leaf coordination) exist. Halt with `MISSING_INPUT: <list>` listing every problem at once.
- [ ] Ledger state precondition: assert per-site ledger `state == built` at preflight. Halt with `LEDGER_STATE_NOT_BUILT: <actual-state>` otherwise. Implicit invariant: `built` is downstream of `domain_ready` per the new lifecycle, so reaching `built` proves Leaf 12 already advanced the ledger past `domain_ready`.

### Workstream D — Wrangler project list/create

- [ ] `subroutines/connectors/wrangler-project/` resolves the project name with deterministic truncation per Finding 8.
- [ ] `wrangler pages project list --json`; parse JSON; check whether the resolved project name exists.
- [ ] If absent: `wrangler pages project create <name> --production-branch=main`. Capture exit code + stdout/stderr.
- [ ] Halt with `PROJECT_CREATE_FAILED` on non-zero exit.

### Workstream E — Wrangler upload + production-deployment verification

- [ ] `subroutines/connectors/wrangler-deploy/` invokes `wrangler pages deploy <abs-dist-path> --project-name <name> --branch=main --commit-dirty=true`.
- [ ] Spawn with controlled env: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, optionally clear `WRANGLER_HOME`.
- [ ] Capture stdout, stderr, exit code, wall-clock duration. No `--json` reliance for the deploy command.
- [ ] On rate-limit (HTTP 429 in stderr): exponential backoff; honor `Retry-After`. Each retry recorded in `wrangler_invocations[].retry_index`.
- [ ] On quota-exhausted indicators: halt immediately with `CF_ACCOUNT_QUOTA_EXHAUSTED`.
- [ ] After upload: `wrangler pages deployment list --project-name <name> --environment=production --json`; parse JSON; assert latest deployment's id matches the one created. Halt with `DEPLOYMENT_PROMOTION_FAILED` if not.
- [ ] Record deployment ID, creation time, preview URL, project name in `wrangler_invocations[]` + top-level `cf_pages_preview_url` + `_deployment_id`.

### Workstream F — Custom domain attach (Cloudflare REST API)

- [ ] `subroutines/connectors/cf-custom-domain/` calls `POST /accounts/<id>/pages/projects/<project>/domains` with `{name: <domain>}` using `Authorization: Bearer <CLOUDFLARE_API_TOKEN>`.
- [ ] Polls `GET /accounts/<id>/pages/projects/<project>/domains/<domain>` until status `active` or polling timeout (`liveness_check_timeout_seconds` × 5 ≈ 150s default).
- [ ] On polling timeout: halt with `DOMAIN_ATTACHMENT_TIMEOUT`.
- [ ] On HTTP error from CF API: structured error with status + body excerpt; halt with `DOMAIN_ATTACH_FAILED`.
- [ ] Records the attached domain + final status in deploy_log.

### Workstream G — Liveness verification + skip-flag two-step

- [ ] `subroutines/validation/liveness/` fetches `https://<domain>/` via Bun fetch with `liveness_check_timeout_seconds` per-attempt timeout.
- [ ] Asserts HTTP 200, content-type starts with `text/html`, response body contains a `<title>` tag with non-empty content.
- [ ] On connection error (DNS/SSL/TCP): retry up to 5 times with 30-second backoff (cert provisioning lag).
- [ ] On HTTP 4xx/5xx: halt immediately with `LIVENESS_HTTP_ERROR`.
- [ ] Records final `liveness_check: { url, status_code, title, duration_seconds, attempts }` in deploy_log.
- [ ] Halts with `LIVENESS_CHECK_FAILED` after retry exhaustion on connection errors.
- [ ] If `--skip-liveness-check`: skip the fetch entirely, halt with `LIVENESS_SKIPPED`, record `liveness_check: { skipped: true, reason: "operator override" }` in deploy_log, do NOT advance ledger to `handoff`.
- [ ] Liveness-only follow-up mode: when invoked with the same site after `LIVENESS_SKIPPED` and without the flag, run only this subroutine; on success, advance ledger to `handoff`.

### Workstream H — Output artifacts + ledger

- [ ] Schema file `data/deploy-log.schema.json` per Scope.
- [ ] Schema file `data/deploy-error.schema.json` for halt-state structured errors.
- [ ] Per-site `09-deploy/deploy_log.json` written; consumed by Leaf 13.
- [ ] Per-site `09-deploy/deploy_error.json` written on halt.
- [ ] Ledger advancement: `state: built` → `state: handoff`; populate `cf_hosting_label`, `cf_account_id`, `cf_account_id_env`, `cf_api_token_env`, `cf_pages_project_name`, `_deployed_dist_tree_hash`, `live_url`, `deploy_log` (full content or path); append `phase_log[]` entry for `09-deploy` with `status: ok` or `failed`.
- [ ] Ledger writes use atomic-rename (Bun's `fs.renameSync`). Regression test for concurrent ledger updates on Windows.
- [ ] On any halt: do NOT advance ledger; record `phase_log[]` entry with `status: failed`, `halt_reason: <error-code>`, `halt_run_id: <_deploy_run_id>`.
- [ ] `_deploy_run_id` (random UUID per run) written into deploy_log.
- [ ] Token VALUES never written to deploy_log, deploy_error, or any log message.

### Workstream I — Network deploy-index (conditional)

- [ ] Coordinate with Leaves 13/16/17 to confirm consumption of `09-network/deploy-index.json`.
- [ ] If any one confirms: schema file `data/deploy-index.schema.json`; atomic update on every per-site deploy; halt with `DEPLOY_INDEX_CORRUPTED` if missing required fields after deploy.
- [ ] If all three opt out: drop `09-network/deploy-index.json` from v1 deliverables; consumers derive from per-site ledgers.

### Workstream J — Network config additions (Leaf 1 coordination)

- [ ] Add 11 fields to `pbn-network-config.schema.json` per Deliverables item 8.
- [ ] Drop `random` from rotation_strategy enum.
- [ ] Add `09-deploy/` to canonical per-site filesystem template.
- [ ] Add `09-network/` to canonical network-level filesystem template if Workstream I keeps deploy-index.

### Workstream K — Verification & integrity

- [ ] `subroutines/validation/post-deploy/` asserts: deploy_log.json well-formed; ledger advanced to handoff; live_url reachable (independent re-check); deploy-index atomic-write succeeded (when produced).
- [ ] Halt-on-failure renames the failed deploy's output to `09-deploy.failed.<ISO-timestamp>/` so resume doesn't conflict.
- [ ] On dry-run: emit fully-shaped deploy_log with `dry_run: true`, all planned values populated, all subprocess + REST invocations skipped; ledger does NOT advance.

### Workstream L — Documentation (kit/quickref.md)

- [ ] Per-site invocation example.
- [ ] Dry-run workflow with example output.
- [ ] Account-pool setup walkthrough: pre-create N CF accounts; generate Pages-Edit-scope tokens (Account-Read for optional forecast); set env vars per pool entry naming convention.
- [ ] Warning against `wrangler login`; document `WRANGLER_HOME` mitigation.
- [ ] Expected wall-clock per network size (10MB sites × N).
- [ ] Failure-trace lookup procedure (deploy_log + deploy_error).
- [ ] Rate-limit recovery procedure (when to wait vs swap accounts).
- [ ] Sticky-assignment semantics on resume.
- [ ] `--skip-liveness-check` two-step workflow (initial halt with `LIVENESS_SKIPPED`; follow-up flag-less invocation).
- [ ] Security boundary: token VALUES never logged; only env-var NAMES recorded.
- [ ] Drift-handling: halt-only-no-flag policy + future operator command path.

## Acceptance Criteria

- A 10-site network deploys to N≥2 distinct CF accounts under `round_robin` with deploy timestamps spread across `[deployment.jitter_min_hours, deployment.jitter_max_hours]`.
- A single site re-deployed (resume after failure) lands on the same hosting account it landed on the first time AND the same literal `cf_account_id`.
- A site whose env var for the assigned hosting account is unset halts with `MISSING_ENV: <var-name>` at preflight.
- A site whose `CLOUDFLARE_API_TOKEN` authenticates against a different account than the pool entry's `account_id` halts with `CF_ACCOUNT_FINGERPRINT_MISMATCH` (no mutation occurred).
- A site whose pool config was edited between deploys (label remapped to a different account) halts on resume with `POOL_ACCOUNT_DRIFT`. The deployer offers no override flag.
- A site whose `dist/` was edited between audit and deploy halts with `STALE_BUILD_DETECTED`.
- A site whose `dist/_headers` lacks a noindex rule for `*.pages.dev` halts with `MISSING_HEADERS_NOINDEX_RULE`.
- A site missing `08-domain/purchase_log.json` halts with `DOMAIN_NOT_READY` at preflight; deployer makes no Wrangler or REST call.
- A site whose `08-domain/purchase_log.json` shows `propagation_check.all_resolved == false` halts with `DOMAIN_NOT_READY`; deployer does not re-run multi-resolver DNS verification itself.
- A site whose `08-domain/purchase_log.json` records `cf_assigned_hosting_account_id` that does not match the deployer's resolved account for that site halts with `DOMAIN_NOT_READY` (path-1 invariant; same-account registration + DNS hosting + Pages deploy).
- A site whose ledger state at preflight is anything other than `built` halts with `LEDGER_STATE_NOT_BUILT: <actual-state>` (proves Leaf 12's `domain_ready` and the build skill's `built` advance both completed before the deployer is invoked).
- A site with `dry_run: true` emits a fully-shaped deploy_log with `dry_run: true`, no Wrangler/REST mutation calls, no ledger advancement.
- A site whose CF account hits 429 with `Retry-After: 30` retries after 30s; after exhausting `cf_api_max_retries`, halts with `CF_API_RATE_LIMIT_EXCEEDED`.
- A site whose CF account quota would be exceeded by the next project halts at preflight with `CF_ACCOUNT_PROJECT_LIMIT_PROJECTED`, naming the projected exhausted account.
- A site whose CF account quota is exhausted at deploy time halts with `CF_ACCOUNT_QUOTA_EXHAUSTED`, naming the exhausted account label.
- A site whose CF Pages project must be created first deploys via explicit `pages project list --json` → `pages project create` → `pages deploy` (no first-deploy-creates-project reliance).
- A site whose latest production deployment after upload doesn't match the freshly-created deployment ID halts with `DEPLOYMENT_PROMOTION_FAILED`.
- A site whose custom-domain SSL cert hasn't provisioned yet retries the liveness check 5 times with 30-second backoff before halting with `LIVENESS_CHECK_FAILED`.
- A site invoked with `--skip-liveness-check` halts with `LIVENESS_SKIPPED`, records `liveness_check.skipped: true`, and does NOT advance the ledger to `handoff`.
- A site invoked WITHOUT `--skip-liveness-check` after a prior `LIVENESS_SKIPPED` halt runs only the liveness subroutine and advances the ledger to `handoff` on success.
- A successful deploy advances the ledger from `built` → `handoff`, populates `cf_hosting_label`, `cf_account_id`, env-var names, `_deployed_dist_tree_hash`, `live_url`, `deploy_log`, and appends a `phase_log[]` entry.
- Deploying two sites concurrently against the same ledger does not corrupt the ledger (atomic write verified on Windows).
- A deploy whose CF Pages project name would exceed CF's 58-char limit triggers deterministic truncation per Finding 8; resume of the same site picks the same truncated name.
- (Conditional) If deploy-index ships, a successful deploy atomically updates `09-network/deploy-index.json`; a corrupted/missing post-write index halts with `DEPLOY_INDEX_CORRUPTED`.
- (Optional smoke) When real Cloudflare credentials are present, an opt-in smoke test uploads a tiny fixture site, attaches a test domain, and verifies liveness end-to-end.

## Done Means

- New skill folder generated by `meta-create-skill` with the 8 partitions (no rollback partition); SKILL.md verified; subroutine TypeScript bodies authored; schemas authored; test harness committed; quickref body authored.
- `pbn-network-config.schema.json` extended with the 11 new fields; `random` removed from rotation_strategy enum; `09-deploy/` added to canonical per-site filesystem template; `09-network/` added if Workstream I keeps deploy-index.
- Operator quickref documents per-site invocation + dry-run + account-pool setup + failure-trace + rate-limit recovery + sticky semantics + skip-liveness two-step + drift handling + security boundary.
- All acceptance bullets pass via fixture invocations against fully-mocked Wrangler/REST in CI; the optional opt-in real-Cloudflare smoke passes when credentials are configured.
- Cross-leaf coordination filed: Leaf 1 (config + filesystem additions, drop `random`, plus `08-domain/`-vs-`08-audit/` numbering reconciliation; shared-with-Leaf-12 fields `cf_api_*` flagged); Leaf 8 (read-path for idempotency exclusions); Leaf 11 (`_headers` emission with noindex for `*.pages.dev`); Leaf 12 (deployer reads `08-domain/purchase_log.json`, asserts `propagation_check.all_resolved == true` + `cf_assigned_hosting_account_id` matches deployer's resolved account, halts `DOMAIN_NOT_READY` otherwise; new ledger state `domain_ready` lives upstream of `built`); Leaf 13 (deploy-index consumption confirmation + status rendering of `cf_account_id` + `live_url`); Leaf 16 (rollback ownership + tear-down deploy-index consumption); Leaf 17 (orchestrator owns `deploy_at` + respects `cf_deploy_max_concurrent_per_account` + handles `*_DRIFT` halts + deploy-index consumption confirmation).

## Addendum Log

- 2026-05-08: Planning synthesis pass. Merged Codex's three tightenings (explicit non-interactive `pages project list/create/deploy`; CF REST API primary for custom-domain attach/status; deployment-list `--json` for promotion verification with no `pages deploy --json` reliance). Resolved F1 with two-step `LIVENESS_SKIPPED` shape (flag exists but does not advance to `handoff`; follow-up flag-less invocation runs liveness-only). Dropped F2 rollback fully from v1 (no partition slot; coordination ask filed against Leaf 16). Dropped the `--accept-pool-drift` convenience flag entirely; halt-on-drift is the only behavior. Refined F3 deploy-index to ship-on-any-of-three-consumer-confirmation (Leaves 13/16/17). Refined F4 quota check into mandatory project-count preflight (Pages-Edit scope) + optional build-minute forecast (Account-Read scope-gated). Kept F5 (account-fingerprint preflight + resume drift detection cover different windows). Confirmed F6 (`_headers` ownership: build emits, deployer asserts, deployer never modifies). Closed open decisions D1/D3/D5/D6/D7/D8/D9/D10/D11. Resolved D2 to `<network_id>-<site_id>` default with deterministic truncation. Resolved D4 to caret-pin to a verified 3.x major (exact version pinned in implementation phase). 17 findings now numbered. 12 workstreams. 21 acceptance bullets (1 conditional, 1 optional). Issue root advanced from `P-draft-cf-pages-deployer` to `P-synth-cf-pages-deployer` in both worktree and main checkout.
- 2026-05-09: Cross-leaf reconciliation pass against Leaf 12's I-synth plan (`cf-domain-purchaser` worktree, `I-synth-cf-domain-purchaser/planning/plan.md`). The deployer's contract with Leaf 12 is now concrete instead of vague: replaced the prior `DOMAIN_NOT_DELEGATED` CF-API delegation lookup with a `DOMAIN_NOT_READY` halt that reads `08-domain/purchase_log.json` and asserts (a) file present, (b) `propagation_check.all_resolved == true`, (c) `cf_assigned_hosting_account_id` matches the deployer's resolved account for this site. Path-1 topology (every domain registered on its assigned hosting account) is now stated explicitly in the User Intent Snapshot constraint and the Leaf 12 cross-leaf entry. Added ledger-state precondition: deployer asserts `state == built` at preflight, which proves Leaf 12 already advanced past the new `domain_ready` state. Flagged `08-domain/` vs `08-audit/` filesystem-numbering collision as a Leaf 1 reconciliation ask (Leaf 12 claims `08-domain/`, seed has `08-audit/` at the same prefix; deployer references audit-readiness output by role until Leaf 1 pins the path). Marked `cf_api_max_retries` / `cf_api_initial_backoff_seconds` / `cf_api_max_backoff_seconds` as SHARED with Leaf 12 (first-to-land wins). Noted `cf_account_lock_max_age_seconds` is owned by Leaf 12 and the deployer does not acquire its own per-account lock (purchase and deploy temporally separated by audit; orchestrator's `cf_deploy_max_concurrent_per_account` cap handles in-flight deploy concurrency). Updated meta-create-skill handoff `process-steps` and `validation-checks` to surface the new preflight bullets. Added 4 acceptance bullets covering `DOMAIN_NOT_READY` (3 trigger conditions) + `LEDGER_STATE_NOT_BUILT`. Total acceptance bullets now 25 (1 conditional, 1 optional). No structural changes to subroutine partition list (still 8); no new schemas; no rollback re-introduction.
