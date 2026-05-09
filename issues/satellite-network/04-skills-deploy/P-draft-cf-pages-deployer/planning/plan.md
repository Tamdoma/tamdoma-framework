# Planning — Cloudflare Pages Deployer

## User Intent Snapshot

- **Requested change**: Stand up the per-site Cloudflare Pages deploy skill that uploads each built site's `dist/` directory to a CF Pages project on a hosting account chosen from `infra.cf_hosting_pool[]` per `infra.rotation_strategy`, attaches the custom domain purchased by Leaf 12, honors per-site `deploy_at` jitter, and writes the per-site `deploy_log.json` plus advances the ledger from `built` → `handoff` (v1).
- **Outcome sought**: A deterministic per-site deploy pass that (a) picks the correct hosting account per the configured rotation strategy and records the assignment stickily, (b) swaps `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` per Wrangler invocation, (c) uploads `dist/` to the named CF Pages project, (d) attaches the per-site domain, (e) verifies the live URL responds, (f) emits `deploy_log.json` capturing every action with timestamps + retries + the resolved hosting account, and (g) advances the ledger.
- **Why this matters now**: This is the first phase that crosses the framework/external-world boundary. Everything before (persona, content, build, anonymize, audit) lives on disk; this skill is the single point of contact with paid Cloudflare infrastructure. Without a clean account-rotation contract here, the nameserver-pair-cluster footprint (seed risk-register row 2) is unmitigated and the network ships visible.
- **Constraints and exclusions**: The deployer does not purchase domains (Leaf 12). The deployer does not modify `dist/` (read-only consumer). The deployer does not perform DNS configuration beyond CF Pages's built-in custom-domain attachment — registrar-side DNS delegation happens at domain purchase time (Leaf 12). The deployer does not perform indexing submission (out of scope per seed line 320). The deployer does not perform git push or repo creation; uploads are direct via Wrangler/REST, no GitHub round-trip.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Decision trigger**: Locked when 10 sites in one network deploy across N≥2 distinct CF accounts with timestamps spread across the configured jitter band, each site reachable on its custom domain, and the ledger advances per-site.

## Scope

This issue produces a new sibling skill at `.claude/skills/dev-cf-pages-deploy/`, heavyweight production skill, `disable-model-invocation: true`, `workspace: development`, single mode (`per-site`).

In scope:

- New skill `.claude/skills/dev-cf-pages-deploy/` with one mode (`mode: per-site`).
- Hosting-account picker subroutine that reads `infra.cf_hosting_pool[]` + `infra.rotation_strategy` + per-site `cf_hosting_label` override + ledger's prior assignment for this site, returns the chosen pool entry. Sticky assignment after first deploy: ledger records the resolved label so resume always picks the same one.
- Wrangler CLI subprocess invoker that swaps `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` per invocation, captures stdout/stderr, parses the deploy result, surfaces structured errors.
- Direct upload via `wrangler pages deploy <dist>` — no GitHub repo creation, no git integration.
- CF Pages project naming convention: `<network_id>-<site_id>` (deterministic, idempotent on resume — Wrangler creates the project on first deploy and reuses on subsequent).
- Custom domain attachment via Wrangler `pages domain add` (or REST equivalent if Wrangler doesn't expose it cleanly): attach the per-site domain from the ledger to the freshly-deployed project.
- Liveness verification: after attachment, fetch the custom-domain URL via `browser-core` (or simple HTTP if browser-core not needed for auth), assert HTTP 200 + non-empty `<title>`, record the response in `deploy_log.json`. Halt with `LIVENESS_CHECK_FAILED` on failure.
- Per-site `deploy_log.json` written under `07-build/deploy_log.json` (sibling to `dist/`). Required fields: `_schema_version`, `iso_timestamp`, `_deployer_skill_version`, `_wrangler_version`, `cf_hosting_label`, `cf_account_id`, `cf_pages_project_name`, `domain`, `live_url`, `cf_pages_preview_url`, `deploy_at_planned`, `deploy_at_actual`, `wrangler_invocations: [{ command, env_vars_used, exit_code, stdout_excerpt, stderr_excerpt, duration_seconds, retry_index }]`, `liveness_check: { url, status_code, title, duration_seconds }`, `dry_run: boolean`.
- Ledger advancement: `built` → `handoff` (v1). The `cf_hosting_label`, `deploy_log` (full deploy_log.json content or pointer), `live_url` are populated. `phase_log[]` gets a new entry for `09-deploy` (or whatever the deploy phase folder is named — coordinate with Leaf 1).
- Dry-run support: when `operational_toggles.dry_run == true`, the skill performs every step *except* the actual Wrangler subprocess call. It emits a fully-shaped `deploy_log.json` with `dry_run: true`, the planned account assignment, the planned project name, and the (would-be) commands. Ledger does not advance to `handoff`.
- Rate-limit handling: exponential backoff with bounded retries (`cf_api_max_retries`, default 5; `cf_api_initial_backoff_seconds`, default 2; max backoff capped at 60s). Halt with `CF_API_RATE_LIMIT_EXCEEDED` after exhaustion. Each retry recorded in `wrangler_invocations[].retry_index`.
- Jitter compliance: the orchestrator (Leaf 17) computes `deploy_at` per site within `[deployment.jitter_min_hours, deployment.jitter_max_hours]` from network deploy start, optionally clamped by `deployment.deploy_window_local`. The deployer trusts the `deploy_at` it is invoked with — does NOT block waiting; orchestrator is responsible for scheduling. Deployer records `deploy_at_planned` (from input) and `deploy_at_actual` (from clock at invoke).
- Build-artifact freshness check: read `07-build/anonymizer-summary.json` (Leaf 8 output), recompute `dist_tree_hash` via Leaf 8's pinned algorithm (`sha256(sorted-list-of(<rel-path> || sha256(file-content)))` with the same exclusion list). Halt with `STALE_BUILD_DETECTED` on mismatch — the deployer refuses to ship a build whose anonymizer manifest doesn't match.

Out of scope:

- Domain purchase and DNS delegation. Owned by Leaf 12.
- GitHub integration / private repo verification. Direct upload is the chosen path; the seed's "Repos created private under CF Pages git integration; deploy skill verifies private flag pre-push" footprint-defense item from line 287 is moot under direct upload (no repos exist).
- Indexing submission. Out of scope per seed line 320.
- The `deploy_at` scheduler itself. Owned by Leaf 17 orchestrator.
- Multi-tenant analytics setup, edge functions, KV bindings, R2 bindings — none are needed for static-only PBN deploys.

## Non-Goals

- Subroutine on `dev-build-astro`. Rejected: dev-build-astro is the build skill; deploy is a separate concern with separate dependencies (Wrangler CLI vs Astro/Bun, CF API tokens vs no tokens).
- REST API as primary interface. Considered (one of the seed's open decisions); rejected because Wrangler abstracts multipart upload, project creation, and incremental upload protocols that would otherwise need re-implementation. REST stays as fallback for operations Wrangler doesn't expose cleanly (e.g., domain attachment in some Wrangler versions).
- Git-integration deploy path. Rejected per the rationale above — direct upload eliminates an entire class of footprint risk (no GitHub orgs, no repos, no commit metadata clusters) and removes a Wrangler precondition (no `git remote` setup needed).
- Blocking on `deploy_at` inside the deployer. Rejected: blocking a long-lived process for hours is a bad pattern; orchestrator owns scheduling.
- Owning the rotation_strategy semantics globally. The skill *implements* rotation per `infra.rotation_strategy` but the strategy enum is owned by Leaf 1 (network config schema).

## Deliverables

1. `.claude/skills/dev-cf-pages-deploy/SKILL.md` — heavyweight production skill, `disable-model-invocation: true`, `workspace: development`, `model: opus`, `tools: Read, Write, Glob, Grep, Bash, WebFetch`.
2. `subroutines/pick/hosting-account/` — implements rotation strategy: `round_robin` (read ledger for prior assignments, pick the next pool entry by index modulo pool size), `random` (per-site PRNG `sha256(network_id|site_id|"hosting-pick"):pick`), `sticky` (require per-site `cf_hosting_label` override, halt if absent).
3. `subroutines/upload/wrangler-deploy/` — invokes Wrangler with per-site env vars; parses deploy output; captures preview URL + project ID.
4. `subroutines/attach/custom-domain/` — invokes Wrangler `pages domain add` (or REST fallback); polls until CF reports the domain attached + active.
5. `subroutines/verify/liveness/` — fetches the custom-domain URL via `browser-core`; asserts HTTP 200 + non-empty `<title>`; records evidence.
6. `subroutines/verify/preflight/` — checks Wrangler is installed at compatible version, env vars for the assigned hosting account are set, the assigned domain exists on the assigned account (via Wrangler `pages project list` or REST), the build artifact freshness hash matches anonymizer-summary.json, the per-site folder structure is complete. Halts with `MISSING_INPUT: <list>` listing every problem at once.
7. `subroutines/verify/post-deploy/` — asserts `deploy_log.json` is well-formed, asserts the ledger was advanced to `handoff`, asserts `live_url` is reachable.
8. New schema file `data/deploy-log.schema.json` defining `07-build/deploy_log.json` shape.
9. Operator quickref at `kit/quickref.md` covering: per-site invocation, dry-run workflow, account-pool setup (env var naming convention, how to pre-create N CF accounts, how to verify pool membership), failure-trace lookup, rate-limit recovery procedure, sticky-assignment semantics on resume.
10. Additions to `pbn-network-config.schema.json` (owned by Leaf 1, edited here): `cf_api_max_retries` (integer, default 5), `cf_api_initial_backoff_seconds` (integer, default 2), `cf_api_max_backoff_seconds` (integer, default 60), `cf_pages_project_name_template` (string, default `<network_id>-<site_id>`), `cf_pages_compatibility_date` (string, default current date — passed to Wrangler if relevant), `liveness_check_timeout_seconds` (integer, default 30), `liveness_check_required` (boolean, default true), `wrangler_min_version` (string, default `>= 3.0.0`).

## Inputs Reviewed

- Seed `issues/P-draft-seo-satellite-network-blueprint.md` lines 125–137 (CF infrastructure config: purchasing account + cf_hosting_pool[] + rotation_strategy), 139–142 (deployment jitter bands + deploy_window_local), 144–149 (operational_toggles incl. dry_run), 159–161 (per-site cf_hosting_label + deploy_at), 282–283 (server IP + nameserver pair cluster mitigations), 287 (private repo verification, now moot under direct upload), 322–329 (CF topology two-account-role split), 524–533 (Leaf 11 spec).
- `.claude/skills/dev-build-astro/kit/pattern-env.example` — confirmed CF_PAGES_URL is auto-injected by Cloudflare; build artifact already understands CF Pages context. No env-var collisions to worry about for the deployer's API token vars (`CLOUDFLARE_API_TOKEN` is build-time invisible; only the deployer sets it for the Wrangler subprocess).
- Glob `.claude/skills/{dev-deploy*,cast-*deploy*,cast-cloudflare*}/SKILL.md` — confirmed no existing CF deploy skill. Net-new is correct.
- Sibling Leaf 8 brief — confirmed `07-build/anonymizer-summary.json` carries the canonical `dist_tree_hash` for the freshness check; `input_dist_hash` algorithm is `sha256(sorted-list-of(<rel-path> || sha256(file-content)))` with exclusion list `data/idempotency-exclusions.json`.
- Sibling Leaf 9 brief — confirmed audit emits `08-audit/deploy-readiness.json` with `overall_status: pass|fail`; orchestrator is the gate that calls the deployer only after audit passes + human gate approves.
- Sibling Leaf 12 brief (referenced) — confirmed domain purchase is a separate skill; the deployer reads the domain from the ledger and trusts it exists on the assigned hosting account.

## Creation Path

Per the Skill Creation Standard in `SERIES.md`, the implementation phase does NOT hand-author `dev-cf-pages-deploy/SKILL.md`, its kit, or its quickref. The skill is generated by `meta-create-skill` invoked through a Task subagent. The 6 subroutines (pick / upload / attach / verify), the deploy-log schema, and the quickref body are post-generation enrichment edits.

### `meta-create-skill` handoff fields

- **name**: `dev-cf-pages-deploy`
- **description** (40-80 words): "Deploys each satellite-network site's `dist/` folder to a Cloudflare Pages project on a hosting account from the configured pool. Sticky-after-first-deploy account assignment, jittered `deploy_at` honoring (orchestrator-scheduled), CF account-fingerprint preflight, build-artifact freshness check against Leaf 8's anonymizer-summary, deployment-promotion verification, custom-domain attachment with HTTP liveness verification. Wrangler over REST; direct upload (no GitHub repos). Network deploy-index for orchestrator polling. Halt-on-failure preserves forensic state."
- **output-type**: `artifact`
- **process-steps** (distilled from Detailed Checklist): mode dispatch (`per-site` or `rollback`); preflight (Wrangler installed at compatible version, env vars set, `wrangler whoami` matches expected `cf_account_id`, account quota check, build-artifact freshness check via `dist_tree_hash` recompute against Leaf 8's `anonymizer-summary.json`, domain delegated); pick hosting account per `infra.rotation_strategy` (or read sticky assignment from ledger on resume); resolve project name with deterministic truncation; swap env vars and invoke `wrangler pages deploy <dist> --branch=main --json` with retry budget; verify deployment promotion via `wrangler pages deployment list`; attach custom domain via Wrangler/REST; HTTP liveness check on custom domain (5 retries, 30s backoff); record `_deployed_dist_tree_hash`, `cf_account_id`, `cf_pages_project_name`, `deploy_at_planned`, `deploy_at_actual`, retry log, liveness evidence; emit `09-deploy/deploy_log.json`; advance ledger to `handoff` and update `09-network/deploy-index.json` atomically; on failure halt with structured error.
- **validation-checks** (distilled from Acceptance Criteria): 10 sites in one network deploy across N≥2 distinct CF accounts; deploy timestamps spread across configured jitter band; each site reachable on its custom domain; sticky assignment holds on resume (same site → same account); build-freshness halt fires on synthetic stale-build fixture; account-fingerprint mismatch halt fires on swapped credentials; rollback mode promotes prior deployment and updates ledger.
- **subroutines**: partition on. Suggested mapping using recognized partitions:
  - `phases/per-site` — entry for the per-site deploy mode.
  - `phases/rollback` — emergency revert mode (per claude.md M3).
  - `prep/pick-hosting-account` — rotation strategy with sticky-after-first-deploy.
  - `connectors/wrangler-deploy` — Wrangler CLI subprocess invocation with env-var swap.
  - `connectors/cf-domain-attach` — Wrangler `pages domain add` (or REST fallback) + active-state poll.
  - `validation/preflight` — Wrangler version + env vars + `wrangler whoami` fingerprint + account quota + build freshness.
  - `validation/liveness` — HTTP fetch (Bun) + 200 + non-empty `<title>` (browser-core fallback only on documented exceptions).
  - `validation/post-deploy` — `deploy_log.json` well-formed; ledger advanced; `live_url` reachable; deploy-index atomic-write succeeded.

### Direct-authored enrichment files (post-generation edits)

- 7+ scripts under each subroutine folder — TypeScript modules.
- `data/deploy-log.schema.json` — JSON Schema, draft 2020-12, strict; includes `_schema_version`, `_deployer_skill_version`, `_wrangler_version`, `_deploy_log_parser_version`, `cf_account_id`, `cf_api_token_env`, `cf_pages_project_name`, `_deployed_dist_tree_hash`, `wrangler_invocations`, `liveness_check`.
- `data/deploy-index.schema.json` — JSON Schema for `09-network/deploy-index.json`.
- Acceptance harness under `test/` — fingerprint mismatch, pool drift, stale build, deployment promotion failure, rate-limit storm, custom-domain-not-delegated, liveness-timeout-vs-error, atomic ledger write on Windows.
- `kit/quickref.md` template-stub filled with: per-site invocation, dry-run workflow, account-pool setup (env-var convention, minimum CF API token scope = Pages-Edit, warning against `wrangler login`), failure-trace lookup, rate-limit recovery, sticky-assignment semantics on resume, rollback workflow, expected wall-clock per network size.

### Cross-skill considerations

- Network-config additions (Leaf 1): `cf_api_max_retries`, `cf_api_initial_backoff_seconds`, `cf_api_max_backoff_seconds`, `cf_pages_project_name_template`, `cf_pages_compatibility_date`, `liveness_check_timeout_seconds`, `liveness_check_required`, `wrangler_min_version`, `cf_deploy_max_concurrent_per_account` (default 2), `cf_account_quota_warn_threshold_pct` (default 80), `cf_account_drift_acceptance_required` (default true). Drop `random` rotation strategy from the strategy enum (per claude.md). Direct edits at this leaf's implementation phase.
- Reads `data/idempotency-exclusions.json` from Leaf 8's skill folder for the build-freshness recompute.
- Build-artifact must include `_headers` with `noindex` rules for `*.pages.dev` paths (per claude.md M2). Coordination ask: Leaf 11/dev-build-astro must emit `_headers`.
- Leaf 12 (cf-domain-purchaser): deployer halts `DOMAIN_NOT_DELEGATED` if Leaf 12 incomplete; reads `domain` from ledger.
- Leaf 13 (status report): renders `09-network/deploy-index.json` + per-site `live_url` + `cf_account_id`.
- Leaf 16 (tear-down): reads `deploy_log.json` + project name + account label.
- Leaf 17 (orchestrator): reads `09-network/deploy-index.json` once per scheduler tick instead of N file reads; respects `cf_deploy_max_concurrent_per_account`; handles `*_DRIFT` halts.
- Browser-core peer dependency only when liveness fallback is needed.
- No existing-skill extensions: `dev-build-astro` is left untouched.

### Implementation phase contract

Per the Skill Creation Standard, the implementation phase MUST in order: assert Wrangler installed at compatible version (peer dependency); compose the meta-create-skill handoff above; write the handoff JSON; spawn a Task subagent invoking meta-create-skill (partitioned-skill template applies given the 8-entry `subroutines` array); verify the generated folder; direct-author the schemas FIRST; direct-author the per-subroutine script bodies; direct-author the harness; fill the quickref stub; coordinate Leaf 1 schema additions (~11 fields + drop `random`); coordinate Leaf 8 file-read path; coordinate the `_headers` requirement with Leaf 11/dev-build-astro; coordinate Leaf 17 deploy-index polling contract; run framework verification.

## Findings

1. **Wrangler over REST.** Wrangler abstracts: project creation on first deploy, multipart upload, incremental file upload (only changed files re-uploaded), preview-URL generation, project-to-domain attachment. Re-implementing these against the REST API is a multi-week subproject. Wrangler is the CF-blessed CLI, version-pinned via npm, multi-account-friendly via env-var swap. The seed's open decision (`Wrangler CLI vs REST API`) is closed in favor of Wrangler with REST as a narrow fallback for operations Wrangler doesn't expose.

2. **Direct upload over git integration.** Two reasons. First, footprint defense: a network of 10 sites with git integration creates 10 GitHub repos on whatever account Wrangler is linked to. Even with private flag set, the existence of N niche-aligned repos under one account is itself a footprint signal if anyone audits the account. Direct upload (`wrangler pages deploy <dist>`) creates no repo. Second, simpler dependency surface: no git remote configuration, no SSH key per site, no GitHub OAuth scopes for the deployer to manage.

3. **Sticky assignment is the only safe default.** `round_robin` and `random` pick a hosting account at first deploy time. On resume after a failure, the rotation logic must produce the same answer or the network state diverges (the failed site might end up on a different account, leaving the original CF Pages project orphaned). Solution: ledger records the resolved `cf_hosting_label` at first deploy; subsequent invocations read it back and use it directly. The picker's strategy logic only fires when the ledger has no prior assignment.

4. **The `deploy_at` scheduler belongs in the orchestrator, not the deployer.** Blocking a deployer subprocess for 4–72 hours is a fundamentally bad pattern (any process restart kills the deploy). The orchestrator runs a scheduler that wakes per `deploy_at` and invokes the deployer in a fresh process per site. Deployer stays stateless w.r.t. timing — it records actual vs planned, doesn't sleep.

5. **Liveness check via browser-core is the right tool but not strictly required.** A simple HTTP fetch with a 30-second timeout works for static sites. Browser-core adds: cookie/JS handling (irrelevant for static PBN sites), full DOM parsing (we only need `<title>` extraction). Recommend HTTP fetch as primary path; browser-core as fallback for sites that 200 with a JS-rendered title (shouldn't happen with Astro static output but defensive). Keep it as a single subroutine that can swap implementations.

6. **Build-artifact freshness check is mandatory.** Without it, an operator who edits `dist/` between audit and deploy ships unaudited content. The check recomputes `dist_tree_hash` against Leaf 8's `anonymizer-summary.json` value; mismatch halts. Resume after manual `dist/` edits requires re-running anonymize → re-running audit → re-deploying.

7. **CF Pages project naming convention pins the resume contract.** `<network_id>-<site_id>` is deterministic, idempotent, and unique-per-network across the pool. CF Pages project names have constraints (lowercase, hyphens, length limit ~58 chars); the convention must respect them. Network and site IDs are already lowercase-hyphen slugs per Leaf 1's slug rule. Long network IDs combined with long site IDs could exceed the limit; truncate via `<network_id_truncated>-<site_id>` deterministic-truncation rule (record the truncation in `deploy_log.json` so resume picks the same name).

8. **Rate-limit handling needs to distinguish hard 429 from soft retry.** CF API can return 429 for both rate limit exceeded (real backoff needed) and "quota exhausted on this account" (no retry helps). Read the `Retry-After` header when present; on quota-exhausted (no Retry-After + structured error body indicating quota), halt immediately with `CF_ACCOUNT_QUOTA_EXHAUSTED` and surface the exhausted account label so the operator can adjust the pool.

9. **The `deploy_at` jitter band default (4–72 hours) is wide.** Networks of 10 sites at average 38 hours = 16-day deploy spread. Operators wanting tighter spreads (e.g., 4–24 hours over 3 days) override at the network config. Operators wanting same-day deploys violate the footprint-defense intent — quickref documents that override is allowed but flagged.

10. **Deployer does not own the deploy phase folder name.** Per-site filesystem in seed lines 211–241 lists `01-persona/` through `08-audit/`. The deploy phase is unnamed in the seed (the seed says "08-audit/" is the last named folder; deploy artifacts go alongside `07-build/`). Recommend a new `09-deploy/` folder for `deploy_log.json` and any future deploy artifacts. Coordinate with Leaf 1 to add `09-deploy/` to the canonical filesystem template.

## Decision Framing

Sibling skill at `.claude/skills/dev-cf-pages-deploy/` is the chosen direction. Wrangler CLI as primary interface; REST as narrow fallback. Direct upload (no git). Sticky assignment after first deploy. Orchestrator owns `deploy_at` scheduling; deployer stays stateless. Liveness check via simple HTTP with browser-core fallback. Build-artifact freshness mandatory.

Open forks for synthesis:

1. **Liveness implementation primary path.** HTTP fetch via Bun's native fetch (lightweight) vs browser-core (heavier but consistent with Leaf 9 audit's dilutor liveness check). Recommend Bun fetch primary; browser-core fallback only for documented exceptional cases.
2. **CF Pages project name template.** `<network_id>-<site_id>` (default) vs `<site_id>-<random-suffix>` (truly unique-globally, prevents accidental collision if two networks share an id) vs operator-overridable. Real fork; default `<network_id>-<site_id>` is simple and the IDs are already namespaced.
3. **Custom domain attachment polling.** Wrangler `pages domain add` returns when CF accepts the request; CF then performs SSL-cert provisioning + DNS verification asynchronously, taking up to ~5 minutes. The deployer can: (a) return immediately after the API accepts (and let the liveness check verify), (b) poll until CF reports `active`, (c) poll until the custom domain returns 200. Recommend (c) — the liveness check naturally handles the wait.
4. **Wrangler version pin.** `>= 3.0.0` is permissive; tighter pins (`~3.50.0`) buy reproducibility but force operator upgrades. Real fork.
5. **`cf_pages_compatibility_date`.** Mostly irrelevant for static deploys (only matters for Workers/Functions). Default to current date or omit.
6. **Subprocess implementation.** `Bash` tool to spawn Wrangler vs a Bun-native subprocess wrapper with structured stdout parsing. Bash tool is the framework default; Bun wrapper is more controllable but adds complexity.
7. **Liveness retry semantics.** Single attempt with timeout vs N attempts with backoff (custom-domain attachment can take minutes after deploy). Recommend N=5 attempts with 30-second backoff = 2.5 minutes total grace.
8. **Output path for `deploy_log.json`.** `07-build/deploy_log.json` (alongside dist/, current proposal) vs `09-deploy/deploy_log.json` (new dedicated folder, requires Leaf 1 schema update). Recommend `09-deploy/` for clean separation.
9. **What "handoff" means precisely in the ledger.** Per seed line 184, future states are `deployed`, `submitted`, `indexed`, `linked`. v1's `handoff` advance suggests the operator takes over after deploy for any further work (manual indexing, etc.). Recommend `handoff` semantics: live + reachable, no further automated work.
10. **Project deletion on failed deploy.** A failed deploy may leave a half-created CF Pages project. Cleanup options: (a) leave it, operator manually deletes; (b) deployer deletes on failure; (c) deployer leaves it but records the orphan in deploy_log so resume can detect + reuse. Recommend (c) — Wrangler's deploy is idempotent against existing project names; resume just re-uploads to the existing project.
11. **Whether to include a `--skip-liveness-check` flag.** Useful for operators debugging deploys on broken DNS. Recommend yes; recorded in deploy_log + ledger.

## Detailed Checklist

### Workstream A — Skill scaffolding

- [ ] Create `.claude/skills/dev-cf-pages-deploy/SKILL.md` with `disable-model-invocation: true`, `workspace: development`, `model: opus`, `tools: Read, Write, Glob, Grep, Bash, WebFetch`.
- [ ] Declare single mode `mode: per-site` and the input variant table: `site_id`, `network_id`, `dry_run` (boolean), `skip_liveness_check` (boolean, optional).
- [ ] Declare Wrangler CLI as a peer dependency in `SKILL.md` (documented in front-matter `peer_dependencies` block + checked at runtime via `verify/preflight`).
- [ ] Document network config additions in `SKILL.md` referenced fields list.
- [ ] Add operator quickref at `kit/quickref.md` covering per-site invocation, dry-run workflow, account-pool setup (env var naming convention, pre-creating N CF accounts), failure-trace lookup, rate-limit recovery, sticky-assignment semantics on resume, the operator override flags.

### Workstream B — Hosting-account picker

- [ ] `subroutines/pick/hosting-account/` reads `infra.cf_hosting_pool[]`, `infra.rotation_strategy`, per-site `cf_hosting_label` override, ledger's prior assignment.
- [ ] Strategy `round_robin`: read every prior site's `cf_hosting_label` from ledger, count assignments per pool entry, pick the entry with the lowest count (ties broken by pool-array order). Recorded answer is sticky in ledger.
- [ ] Strategy `random`: per-site PRNG `sha256(network_id|site_id|"hosting-pick"):pick` selects pool entry. Sticky in ledger.
- [ ] Strategy `sticky`: require per-site `cf_hosting_label` override; halt with `STICKY_REQUIRES_LABEL` if absent.
- [ ] On resume: if ledger already records `cf_hosting_label` for this site, use it directly without re-rolling.
- [ ] Halt with `EMPTY_HOSTING_POOL` if `infra.cf_hosting_pool[]` is empty.
- [ ] Halt with `INVALID_HOSTING_LABEL` if the resolved label doesn't match any pool entry.

### Workstream C — Wrangler subprocess invoker

- [ ] `subroutines/upload/wrangler-deploy/` builds the Wrangler command: `wrangler pages deploy <abs-dist-path> --project-name <pages-project-name> --commit-dirty=true --branch=main`.
- [ ] Spawns Wrangler with env: `CLOUDFLARE_API_TOKEN=<resolved-from-pool-entry-api_token_env>`, `CLOUDFLARE_ACCOUNT_ID=<resolved-from-pool-entry-account_id_env>`. Token + account_id values are read from the *current process env* using the names from the pool entry; halt with `MISSING_ENV: <var-name>` if absent.
- [ ] Captures stdout, stderr, exit code, wall-clock duration.
- [ ] Parses Wrangler stdout for: deployment URL, project name confirmation, deploy ID. Wrangler output format is line-based; pin the parser against Wrangler's documented output schema and halt with `WRANGLER_OUTPUT_PARSE_ERROR` if unexpected.
- [ ] On rate-limit (HTTP 429 in Wrangler's error output): exponential backoff with `cf_api_initial_backoff_seconds` * 2^retry, capped at `cf_api_max_backoff_seconds`, max `cf_api_max_retries` retries. Each retry recorded in `wrangler_invocations[].retry_index`.
- [ ] On quota-exhausted (Wrangler error indicates account quota): halt immediately with `CF_ACCOUNT_QUOTA_EXHAUSTED`, surface the exhausted account label.
- [ ] Wrangler version check at preflight: `wrangler --version` → parse → assert satisfies `wrangler_min_version`. Record `_wrangler_version` in deploy_log.

### Workstream D — Custom domain attachment

- [ ] `subroutines/attach/custom-domain/` invokes Wrangler `pages domain add <domain> --project-name <pages-project-name>` with the same per-pool-entry env vars.
- [ ] Polls Wrangler `pages domain list` (or REST equivalent) until the domain shows status `active` or polling timeout (`liveness_check_timeout_seconds` × 5 = ~150 seconds default).
- [ ] On polling timeout: halt with `DOMAIN_ATTACHMENT_TIMEOUT`.
- [ ] Records the attached domain + final status in deploy_log.

### Workstream E — Liveness verification

- [ ] `subroutines/verify/liveness/` fetches `https://<domain>/` via Bun fetch with `liveness_check_timeout_seconds` timeout.
- [ ] Asserts HTTP 200, content-type starts with `text/html`, response body contains a `<title>` tag with non-empty content.
- [ ] On failure: retry up to 5 times with 30-second backoff (custom-domain attachment can take several minutes).
- [ ] Records final `liveness_check: { url, status_code, title, duration_seconds, attempts }` in deploy_log.
- [ ] Halts with `LIVENESS_CHECK_FAILED` after retry exhaustion.
- [ ] If `skip_liveness_check == true`: skip entirely, record `liveness_check: { skipped: true, reason: "operator override" }` in deploy_log.

### Workstream F — Output artifacts + ledger

- [ ] Schema file `data/deploy-log.schema.json` defining `09-deploy/deploy_log.json`. Required fields per the brief's Scope section.
- [ ] Per-site `09-deploy/deploy_log.json` written; consumed by Leaf 13 status report.
- [ ] Ledger advancement: `state: built` → `state: handoff`; populate `cf_hosting_label`, `deploy_log` (full content or path), `live_url`; append `phase_log[]` entry for `09-deploy` with `status: ok` (or `failed`).
- [ ] Ledger writes use file-locking (or atomic-rename pattern) to prevent corruption when orchestrator runs deployer for multiple sites concurrently.
- [ ] On any halt: do NOT advance ledger; record `phase_log[]` entry with `status: failed`, `halt_reason: <error-code>`.

### Workstream G — Network config additions (coordinate with Leaf 1)

- [ ] Add to `pbn-network-config.schema.json`: `cf_api_max_retries` (default 5), `cf_api_initial_backoff_seconds` (default 2), `cf_api_max_backoff_seconds` (default 60), `cf_pages_project_name_template` (default `<network_id>-<site_id>`), `cf_pages_compatibility_date` (default current date), `liveness_check_timeout_seconds` (default 30), `liveness_check_required` (default true), `wrangler_min_version` (default `>= 3.0.0`).
- [ ] Coordinate with Leaf 1 to add `09-deploy/` to the canonical per-site filesystem template.

### Workstream H — Verification & integrity

- [ ] `subroutines/verify/preflight/` checks: Wrangler installed at compatible version; resolved env vars are set; build-artifact freshness hash matches anonymizer-summary; the assigned domain exists on the assigned hosting account (via `wrangler pages project list` or REST); per-site folder structure complete (dist/ exists, anonymizer-summary.json exists).
- [ ] Halts with `MISSING_INPUT: <list>` listing every problem at once (operator sees full picture, not first failure).
- [ ] `subroutines/verify/post-deploy/` asserts: deploy_log.json well-formed; ledger advanced to handoff; live_url reachable (re-checks liveness, since post-deploy verification is independent of mid-deploy liveness check).
- [ ] Halt-on-failure renames the failed deploy's output to `09-deploy.failed.<ISO-timestamp>/` so resume doesn't conflict.
- [ ] `_deploy_run_id` (random UUID per run) written into deploy_log so multiple deploy runs on the same site can be distinguished.
- [ ] On dry-run: emit fully-shaped deploy_log with `dry_run: true`, all planned values populated, all subprocess invocations skipped; ledger does NOT advance.

### Workstream I — Documentation

- [ ] `kit/quickref.md` covering: per-site invocation, dry-run workflow with example, account-pool setup walkthrough (operator pre-creates N CF free accounts, generates API tokens with Pages-Edit scope, sets env vars per pool entry naming convention), failure-trace lookup procedure, rate-limit recovery procedure (when to wait vs when to swap accounts), sticky-assignment semantics on resume, the `--skip-liveness-check` operator override.
- [ ] Document the security boundary: deployer reads CF API tokens from process env only — never logs them, never writes them to deploy_log, never includes them in error messages.

## Acceptance Criteria

- A 10-site network deploys to N≥2 distinct CF accounts under `round_robin` with deploy timestamps spread across `[deployment.jitter_min_hours, deployment.jitter_max_hours]`.
- A single site re-deployed (resume after failure) lands on the same hosting account it landed on the first time (sticky behavior verified).
- A site whose env var for the assigned hosting account is unset halts with `MISSING_ENV: <var-name>` at preflight (before any Wrangler invocation).
- A site with `dry_run: true` emits a fully-shaped deploy_log with `dry_run: true`, no Wrangler subprocess invocations, no ledger advancement to `handoff`.
- A site whose CF account hits 429 with `Retry-After: 30` retries after 30s; after exhausting `cf_api_max_retries`, halts with `CF_API_RATE_LIMIT_EXCEEDED`.
- A site whose CF account quota is exhausted halts immediately with `CF_ACCOUNT_QUOTA_EXHAUSTED`, naming the exhausted account label.
- A site whose `dist/` was edited between audit and deploy halts with `STALE_BUILD_DETECTED`.
- A site whose custom-domain SSL cert hasn't provisioned yet retries the liveness check 5 times with 30-second backoff before halting with `LIVENESS_CHECK_FAILED`.
- A site with `--skip-liveness-check` deploys without the liveness assertion; deploy_log records `liveness_check.skipped: true`.
- A successful deploy advances the ledger from `built` → `handoff`, populates `cf_hosting_label`, `live_url`, `deploy_log`, and appends a `phase_log[]` entry.
- Deploying two sites concurrently against the same ledger does not corrupt the ledger (atomic write verified).
- A deploy whose CF Pages project name would exceed CF's 58-char limit triggers deterministic truncation; resume of the same site picks the same truncated name.

## Done Means

- New skill folder + `SKILL.md` + 8 subroutines + 1 schema file + kit committed.
- `pbn-network-config.schema.json` extended with the 8 new fields; `09-deploy/` added to canonical filesystem template; Leaf 1 brief flagged with the coordination ask.
- Operator quickref documents per-site invocation + dry-run + account-pool setup + failure-trace + rate-limit recovery + sticky semantics + override flags + security boundary.
- All 12 acceptance bullets pass via fixture invocations against a test CF account (or fully-mocked Wrangler in CI).
- Cross-leaf flags filed: Leaf 1 (network-config + filesystem additions); Leaf 8 (deployer reads anonymizer-summary's `dist_tree_hash`); Leaf 9 (deployer runs only after audit passes — orchestrator gating); Leaf 12 (deployer reads domain from ledger, trusts existence on assigned hosting account); Leaf 13 (status report renders deploy_log + live_url + cf_hosting_label); Leaf 16 (tear-down skill needs deployer's project name + account label to archive); Leaf 17 (orchestrator owns `deploy_at` scheduling + invokes deployer per site).

## Addendum Log

- (none yet)
- 2026-05-09: Coordination from Leaf 12 (`dev-cf-domain-purchase`). Deployer's `DOMAIN_NOT_READY` precondition should read `08-domain/purchase_log.json` and require `propagation_check.all_resolved == true` plus `cf_assigned_hosting_account_id` matching the deployer's resolved hosting account for the site. The deployer should treat same-account stickiness as a hard contract and should not infer readiness from the ledger `domain` string alone.
