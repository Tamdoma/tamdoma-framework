# Position

Codex supports the planning brief's main direction: create a new `dev-cf-workers-setup` skill that owns first-time Cloudflare Workers account setup, readiness diagnosis, and guarded disposable smoke preparation, while leaving `dev-cf-workers-deploy` focused on project deploy execution. The host codebase already treats Cloudflare Workers deploy as three explicit project actions, `prep`, `bring_up`, and `go_live`, and its skill invariant says repository creation and first push remain outside deploy execution; a setup wizard would fill the prerequisite gap without turning the deployer into a multi-mode account bootstrapper (`.claude/skills/dev-cf-workers-deploy/SKILL.md`).

The issue should resolve the seed's `admin-cf-workers-setup` naming toward `dev-cf-workers-setup`. The reference index groups Cloudflare execution skills under `dev-cf-*`, while `admin-*` entries are operator lifecycle wrappers and project controls, so a heavy Cloudflare API/CLI/browser worker belongs beside `dev-cf-workers-deploy`, `dev-cf-pages-deploy`, and `dev-cf-domain-purchase` (`.claude/docs/reference-index.md`).

The setup skill should be account-scoped and automation-first. It should inspect local environment visibility, Cloudflare API reachability, GitHub owner/repo identity, Cloudflare GitHub App access, registry state, and smoke handoff readiness before asking the operator for anything. The existing secret-env guide establishes that the framework stores env var names, not secret values, and that Bun scripts may read secrets from process env only at explicit credential boundaries (`.claude/docs/secret-env-operator-setup.md`).

The persisted-state boundary in the brief is correct. `.spec/shared/infrastructure/deploy-accounts.yaml` should hold reusable account identity and env-var bindings, because the deploy account schema requires `cf_account_id_env`, `cf_api_token_env`, `github_owner`, `github_provider_account_id`, and `workers_dev_subdomain`, with optional `build_token_uuid_env`, and rejects additional account fields (`.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json`). Zone IDs, custom domains, canonical hosts, repository IDs, and smoke worker details belong in generated smoke/project deploy config because the project deploy schema owns those per-project fields (`.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`).

The strongest precedent is `dev-cf-domain-purchase`, not the deploy skill. It already pairs Cloudflare account readiness, dashboard-only setup, browser automation routing, explicit approval gates, and read-only inventory modes in a beginner-facing operator skill (`.claude/skills/dev-cf-domain-purchase/SKILL.md`). Its readiness schema is too domain-purchase-specific to reuse directly, but its shape is the right model for a Workers setup classifier: status, safe-to-run booleans, account facts, confirmations, and manual actions (`.claude/skills/dev-cf-domain-purchase/data/operator-readiness.schema.json`).

# Recommended Direction

Build `dev-cf-workers-setup` as a new skill with a narrow but complete setup contract:

- Scaffold it under `.claude/skills/dev-cf-workers-setup/` using the standard `SKILL.md`, `kit/quickref.md`, `scripts/`, `data/`, and optional subroutine layout required by the skill creation guide (`.claude/guides/creating-skills.md`).
- Give it a read-only doctor/default mode, explicit repair/write modes, and a guarded smoke mode that can generate `handoff-v1` inputs for `dev-cf-workers-deploy` without ever invoking `go_live`.
- Model every prerequisite item as one of `automated`, `operator_secret`, `operator_approval`, `operator_dashboard_action`, or `blocked_external_state`, with an item id, status, non-secret derived value, doc-anchor key, reason for any operator ask, and next agent command.
- Reuse the shared secret-env library for env presence and redaction instead of re-reading `process.env` ad hoc (`.claude/skills/_shared/libraries/secret-env/index.ts`).
- Reuse or extend the Workers deploy REST client for Cloudflare probes that already exist, such as Workers script listing, Builds token listing, DNS record lookup, and redacted retry-aware REST failures (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`).
- Add only the missing discovery surfaces needed by setup, such as account/zone listing and GitHub identity/App-access probes, in setup-owned libraries or carefully extracted shared helpers.
- Keep setup halt codes setup-owned unless a deploy halt already expresses the same runtime failure. `MISSING_ENV`, `GITHUB_APP_NOT_CONNECTED`, and `BUILDS_TOKEN_MISSING` are useful precedents, but setup needs clearer classes for missing secret, missing approval, dashboard-only action, provider access, local tool absence, and provider UI/API drift (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`).
- Route dashboard-only work through the shared `connectors/browser-automation` contract, not raw browser-core subprocess calls (`.claude/skills/_shared/subroutines/connectors/browser-automation.md`).
- Write non-secret registry repairs to `.spec/shared/infrastructure/deploy-accounts.yaml` only when the operator approves the account label/state being changed; keep any local env template secret-free (`.spec/shared/infrastructure/deploy-accounts.yaml`).
- Generate the disposable smoke project config and deploy handoff so `dev-cf-workers-deploy` can run `prep` and `bring_up` against real account state; setup must refuse production DNS cutover.
- Update the reference index, Workers deploy quickref/SKILL cross-links, and secret-env guide so future operators find the setup path before they reach deploy preflight (`.claude/docs/reference-index.md`).

# Risks

- The largest risk is recreating deploy logic in setup. The setup skill should not become a second deployer; it should generate validated handoffs and call or instruct the existing deploy skill for `prep` and `bring_up` (`.claude/skills/dev-cf-workers-deploy/SKILL.md`).
- Cloudflare dashboard labels and permission names can drift faster than framework docs. The setup skill should keep maintained doc anchors in `data/` and optionally probe/fetch freshness before showing dashboard instructions, instead of hardcoding UI prose inside `SKILL.md`.
- `cf-rest.ts` currently exposes account-scoped endpoints used by deploy, but not a general zone/account discovery client. Adding setup-only discovery should be done through small typed functions with redaction and response-body context, not a broad generic REST wrapper (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`).
- The live registry already differs from the deploy quickref example: the registry uses `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`, while the quickref example uses `TAMDOMA_CF_WORKERS_BUILDS_TOKEN` (`.spec/shared/infrastructure/deploy-accounts.yaml`, `.claude/skills/dev-cf-workers-deploy/kit/quickref.md`). Setup must read actual registry values as source of truth and treat docs/examples as repair targets, not as runtime truth.
- A wizard that asks too many questions would miss the issue intent. The classifier should prove why a question is needed and should regression-test that automatable values do not slide back into manual prompts.

# Simpler Alternative

The smaller alternative is a `dev-cf-workers-deploy` doctor mode that only validates env vars, registry shape, GitHub IDs, and Workers Builds access. That would reduce new skill surface, but it would leave the one-time account setup boundary inside a project deploy skill whose frontmatter deliberately only supports `prep`, `bring_up`, and `go_live` (`.claude/skills/dev-cf-workers-deploy/SKILL.md`).

Codex does not recommend that alternative for this issue. It is useful only as a later internal helper if `dev-cf-workers-setup` delegates final smoke validation to existing deploy preflight.

# Checklist

- [ ] Settle the skill name as `dev-cf-workers-setup`; defer any `admin-` wrapper unless a later operator-command issue needs it.
- [ ] Define setup inputs, modes, outputs, and validation checklist in a new `SKILL.md` following the local skill guide.
- [ ] Author `data/setup-readiness.schema.json` with the five automation-boundary classes and strict `additionalProperties: false`.
- [ ] Add setup-owned TypeScript contracts for readiness items, doc anchors, smoke config generation, and setup halt/error evidence.
- [ ] Reuse `readSecret`, `registerSecret`, and redaction helpers for all secret presence checks.
- [ ] Add Cloudflare discovery probes for account/zone/build-token/Workers access with redacted response-body context and no secret logging.
- [ ] Add GitHub CLI/API probes for owner numeric ID, private repo numeric ID, and repository access failure distinction.
- [ ] Verify Cloudflare GitHub App access before Workers Builds setup; emit a dashboard-action item when access cannot be modified through tooling.
- [ ] Keep account registry writes limited to non-secret account fields accepted by `deploy-accounts.schema.json`.
- [ ] Generate smoke project deploy config fields accepted by `project-deploy.schema.json`, including zone/host/repo identity as project-scoped data.
- [ ] Generate a `handoff-v1` smoke handoff for `dev-cf-workers-deploy` `prep` and `bring_up`; refuse or omit `go_live`.
- [ ] Add doc-anchor data for Cloudflare token creation, account/zone discovery, Workers GitHub integration, Workers custom domains, and GitHub App repository access.
- [ ] Ensure every operator ask includes why automation stopped, the exact requested action/value, the doc anchor, and the next command the agent will run.
- [ ] Add fixtures for missing env vars, missing/placeholder registry fields, missing GitHub auth, private repo numeric ID lookup, missing Cloudflare App access, missing token permission, missing zone, and provider UI/API drift.
- [ ] Add a regression fixture proving automatable values are never classified as manual asks when the required authenticated API/tooling context exists.
- [ ] Cross-link the setup skill from `dev-cf-workers-deploy`, `secret-env-operator-setup.md`, and `.claude/docs/reference-index.md`.
- [ ] Verify with the setup skill's targeted tests, `bun run hooks:verify`, and `bun run framework:verify`.

## Rebuttal Addendum

Claude's independent position is well aligned with the planning brief and with Codex's initial recommendation: the issue should create a new operator-invocable `dev-cf-workers-setup` skill, not an `admin-cf-workers-setup` heavy worker and not a fourth `setup` action inside `dev-cf-workers-deploy`. That agreement is strongly grounded in the host codebase: Cloudflare execution skills are already `dev-cf-*`, while the Workers deploy skill's public action surface is explicitly project-scoped as `prep | bring_up | go_live` (`.claude/docs/reference-index.md`, `.claude/skills/dev-cf-workers-deploy/SKILL.md`).

Codex agrees with Claude that `dev-cf-domain-purchase` is the closest precedent, especially for readiness reporting, explicit operator gates, read-only account status, and dashboard-only work through `connectors/browser-automation` (`.claude/skills/dev-cf-domain-purchase/SKILL.md`, `.claude/skills/dev-cf-domain-purchase/data/operator-readiness.schema.json`, `.claude/skills/_shared/subroutines/connectors/browser-automation.md`). The synthesis should carry that precedent forward, but should avoid copying domain-purchase status names directly; Workers setup needs the seed's five automation-boundary classes because its asks are about secrets, approval, dashboard access, and external provider state rather than billable registrar readiness.

The main refinement Codex would make to Claude's direction is on the "reuse deploy libraries" seam. Claude is right that duplicating the Cloudflare REST client, env resolver, and halt vocabulary would add unnecessary parallel infrastructure, but direct cross-skill imports from `dev-cf-workers-deploy/scripts/libraries/*` should not be the default answer without a small extraction decision. The current `cf-rest.ts` type surface is deploy-shaped: it accepts `ProjectDeployConfig`, returns deploy-specific evidence values, and halts with deploy phase names such as `connectors/builds-wiring` and `validation/preflight` (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`). Setup should either promote genuinely shared Cloudflare request/redaction primitives into `_shared`, or create setup-owned typed discovery functions that reuse the same redaction/retry/error pattern without binding the setup skill to deploy-only phases and config types. The existing shared `secret-env` library is already a clean shared boundary and should be reused directly (`.claude/skills/_shared/libraries/secret-env/index.ts`).

Codex also agrees with Claude's doctor-first staging as an implementation tactic, but not as the planning endpoint. A read-only doctor would satisfy the beginner "what is missing?" experience and is the safest first workstream, yet the user's requested outcome explicitly includes safe writes, non-secret registry repair, smoke handoff generation, and a guarded disposable deploy smoke. The final planning synthesis should therefore define staged delivery inside one issue: doctor/readiness first, approved non-secret repair second, smoke handoff plus `prep`/`bring_up` validation third. It should not redefine acceptance down to a report-only tool unless the operator explicitly narrows scope.

Finally, Claude's token-scope caution is important and should be made visible in the merged plan. Non-mutating probes can prove some token capabilities, but not every future mutating permission without doing the mutation. The classifier should represent that honestly: safely derived facts are `automated`, dashboard-only or unprovable steps become `operator_dashboard_action`, `operator_approval`, or `blocked_external_state`, and the wizard must never turn "not fully provable without mutation" into a success-shaped setup pass (`.claude/docs/secret-env-operator-setup.md`, `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`).

Codex's synthesis recommendation is therefore a merged path: accept Claude's core placement, precedent, staging, doc-anchor, and smoke-guard direction; add an explicit shared-library extraction decision so implementation does not accidentally couple setup to deploy internals; keep the final acceptance broader than doctor-only; and preserve the account-vs-project persisted-state split already recorded in the planning brief (`.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json`, `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`).

## Addendum Log

- Replaced the placeholder with Codex's independent planning position from `planning/plan.md` and live host-codebase grounding, without reading `planning/claude.md`.
- Added Codex's planning rebuttal against Claude's independent position, without reading or answering Claude's rebuttal addendum.
