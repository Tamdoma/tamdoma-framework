# Planning Brief — deploy-setup-wizard

Seed: `issues/open/deploy-setup-wizard.md`
Phase: `planning`

## User Intent Snapshot

- **Requested change**: Add a first-class, automation-first setup path for Cloudflare Workers deploy accounts so a beginner can go from "I have a GitHub repo and a Cloudflare account" to "the framework can run a disposable deploy smoke" with the agent doing every safe API/CLI/file-system/browser step itself and asking the operator only for non-automatable secrets, approvals, account choices, or dashboard actions.
- **Outcome sought**: An operator-invoked Workers-deploy setup wizard/doctor that inspects, derives, writes, validates, and probes account prerequisites; classifies every setup item by automation boundary; asks narrow operator questions only when forced; and immediately pairs each ask with a current-doc-grounded explainer (why it cannot be automated, exact value/action, exact dashboard/CLI location, official doc link, and the next command the agent will run).
- **Why this matters now**: Project deploy automation (`dev-cf-workers-deploy`) already exists, but credentialed smoke validation stalls on a loose prerequisite bundle (tokens, account/zone IDs, GitHub App access, numeric IDs, registry placeholders, local env visibility) that is not represented as a framework workflow. Every new operator/account/owner/repo/domain/machine hits the same gap before real deploy work can be trusted.
- **Constraints and exclusions**: No secrets in tracked files, issue files, docs, registry YAML, handoffs, logs, or smoke evidence; never ask the operator to paste secrets into chat; never ask for values authenticated GitHub/Cloudflare/git/env/repo inspection can derive; no production DNS cutover during setup; no mutation of public DNS, custom domains, GitHub App access, or repo contents without an explicit operator approval step; no broad fallback that makes failed setup look successful; private repositories must be supported; one-time account setup must not live inside project-specific deploy config.
- **Decision trigger**: Planning is approved when the skill placement, the automation-boundary classifier shape, the persisted-state boundary (account registry vs. project/smoke config vs. local env), the doc-anchor strategy, and the smoke-handoff contract are settled and grounded against the host codebase.

## Scope

The missing automation-first setup layer for Cloudflare Workers deploy accounts and disposable smoke validation, covering at least:

- Cloudflare API token creation **guidance** (only after the wizard confirms it cannot mint the token itself), with current official token docs and current permission-name guidance.
- Cloudflare account ID discovery via API/derivation where possible; manual ask only before token context exists.
- Cloudflare zone discovery via API once a token exists; operator choice only when multiple candidates or missing access force it.
- Disposable hostname proposal + validation from discovered zones, with operator approval before any public hostname mutation.
- Cloudflare GitHub App installation verification for the selected owner, and access verification for a private smoke repository, before Workers Builds setup.
- Operator guidance for granting the Cloudflare GitHub App access to all current and future repos under the selected owner when that policy is chosen and the access cannot be modified by API/tooling.
- GitHub owner numeric ID and private repository numeric ID discovery through authenticated `gh` CLI / GitHub API.
- Local secret-presence checks (no value printing) for the Cloudflare and GitHub tokens the deploy tooling uses, plus verification that the Bun process sees the same env vars.
- Local-only env template generation/update without storing secrets in tracked files.
- Non-secret registry write/verify for `.spec/shared/infrastructure/deploy-accounts.yaml`.
- Disposable smoke repo/site creation or validation through GitHub/local git automation where credentials and operator approval allow.
- Smoke deploy handoff/config generation consumable by `dev-cf-workers-deploy`.
- A real-account smoke entrypoint that fails with exact next actions instead of broad prerequisite errors, guarded from accidental production cutover.
- Runtime retrieval/verification of current official doc anchors before presenting provider-UI instructions.

## Non-Goals

- Production DNS cutover, custom-domain go-live, or any `go_live` action as part of setup.
- Creating the operator's real client GitHub repository or performing the first push as a mandatory step (repo creation/first push stays operator-owned, mirroring the deploy skill invariant).
- Owning a specific smoke repository name (`Tamdoma/tamdoma-workers-smoke` is run evidence, not a contract).
- A secret store: the framework still only binds env-var names; secret transport stays operator-owned.
- Re-implementing Cloudflare REST, env resolution, halt codes, or atomic writes that already exist in `dev-cf-workers-deploy/scripts/libraries/`.

## Deliverables

- A new operator-invocable setup skill (proposed `dev-cf-workers-setup`) under `.claude/skills/`, with `SKILL.md`, `kit/quickref.md`, partitioned subroutines, `scripts/`, and `data/` schemas, following the established skill shape.
- An automation-boundary classifier contract + JSON schema (`automated` / `operator_secret` / `operator_approval` / `operator_dashboard_action` / `blocked_external_state`) modeled on `dev-cf-domain-purchase/data/operator-readiness.schema.json`.
- A doc-anchor data file capturing the official Cloudflare/GitHub doc URLs the operator asks cite, with an optional runtime freshness probe.
- A disposable smoke handoff/project-config generator producing a valid `handoff-v1` + project deploy config for `dev-cf-workers-deploy`.
- A guarded real-account smoke entrypoint (prep + bring-up only; never `go_live`).
- Typed halts with exact missing value, affected command/API, and next operator action, distinguishing missing secret / missing approval / missing provider access / missing local tool / provider UI-API drift.
- Tests/fixtures for the boundary classifier and each blocking case.
- Documentation cross-links from `dev-cf-workers-deploy`, `secret-env-operator-setup.md`, and the reference index.

## Inputs Reviewed

- Imported seed: `issues/open/deploy-setup-wizard.md`.
- `issues/config.yaml` (grounding config), `issues/.scripts/lifecycle.ts` (lifecycle/state model).
- `.claude/docs/framework-overview.md`, `.claude/docs/secret-env-operator-setup.md`, `.claude/docs/reference-index.md`, `.claude/guides/creating-skills.md`.
- `.claude/skills/dev-cf-workers-deploy/` (SKILL.md, kit/quickref.md, validation/preflight, scripts/libraries/{env-resolver,cf-rest,halt-codes}.ts, data/{deploy-accounts,project-deploy}.schema.json).
- `.claude/skills/_shared/libraries/secret-env/index.ts` (already-shared redaction/presence boundary; `cf-rest.ts` imports `redact` from it).
- `.claude/skills/dev-cf-domain-purchase/` (SKILL.md, data/operator-readiness.schema.json, data/account-status-report.schema.json) — closest operator-facing CF analog.
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md`.
- `.spec/shared/infrastructure/deploy-accounts.yaml` (live registry state).

## Findings

1. **A near-exact precedent already exists.** `dev-cf-domain-purchase` is an operator-facing Cloudflare skill (`disable-model-invocation: true`, `AskUserQuestion` in allowed-tools) that already: generates an operator readiness report from `data/operator-readiness.schema.json`; runs a read-only `phases/account-status-report`; gates billable/mutating actions behind one explicit operator approval; and routes dashboard-only setup through the shared `connectors/browser-automation` subroutine. The wizard the seed describes maps onto this structure almost field-for-field.
2. **All Cloudflare skills use the `dev-` prefix** (`dev-cf-domain-purchase`, `dev-cf-pages-deploy`, `dev-cf-workers-deploy`). There is no `admin-cf-*` skill. The seed's proposed `admin-cf-workers-setup` name diverges from host convention; `admin-` is used for thin operator wrappers/aliases over heavy worker skills (e.g. `admin-pbn-*`), not for the heavy CF API/CLI worker itself.
3. **The deploy skill is project-scoped, not account-scoped.** Its `deploy_action` enum is `prep | bring_up | go_live`, all per-project. Account setup is one-time and cross-project; folding a `setup` action into the deploy skill would violate the seed's own constraint that project deploy config must not own one-time account setup.
4. **Reusable libraries exist.** `scripts/libraries/env-resolver.ts` reads env-var names via `readSecret` and halts `MISSING_ENV` without printing values; `cf-rest.ts` is a redacted, retry-aware Cloudflare REST client with token-scope-relevant calls (`listWorkerScripts`, `listBuildTokens`, `dnsRecords`) usable as non-mutating probes; `halt-codes.ts` defines a typed `DeployHalt` vocabulary already including `MISSING_ENV`, `GITHUB_APP_NOT_CONNECTED`, `BUILDS_TOKEN_MISSING`. Setup should reuse these, not fork them.
5. **The account registry has no zone/hostname field.** `deploy-accounts.schema.json` (additionalProperties:false) holds `cf_account_id_env`, `cf_api_token_env`, `github_owner`, `github_provider_account_id`, `workers_dev_subdomain`, optional `build_token_uuid_env`. Zone ID, custom domains, and canonical host are project/smoke-scoped (deploy `prep` inputs), not account-scoped. The wizard must write account identity to the registry and zone/hostname into the smoke handoff/project config — two distinct persisted-state surfaces.
6. **Several seed observed-symptoms are now stale** (see Doc/Code Tensions): the registry placeholder is resolved, the live token env name differs from the quickref example, and the live registry omits `build_token_uuid_env`. The wizard must treat the registry as verify-and-repair, not assume placeholders.
7. **Secret discipline is already framework law.** `secret-env-operator-setup.md` documents env-var-name-only registry storage, Bun `.env` transport, and `redactSecretBindings`. The wizard's "check env without printing values" and "never store secrets in tracked files" requirements are extensions of an existing contract, not new policy.
8. **Skill shape + registration are enforced.** New skills need the standard `SKILL.md`/`kit`/`subroutines` shape (`.claude/guides/creating-skills.md`), a reference-index entry (drift-audited by `issues/.scripts/audit-reference-index-drift.ts`), and must pass `bun run hooks:verify` / `framework:verify`.

## Judge Synthesis

Both consultants ran independent positions, one rebuttal each, and an operator-requested deeper (round-2) rebuttal. The two positions agreed on the load-bearing shape from the start; the rebuttal rounds narrowed the single real fork — the library-sharing seam — to one timing question, and round 2 closed even that. Judged through all six planning lenses (QA, Systems, Security, Scale, Intent, DRY), every fork resolves on evidence, not authorship.

- **Forks A, B, C, D, E — settled by agreement.** Placement/name (`dev-cf-workers-setup`, `admin-` alias deferred), classifier shape (five-class `data/setup-readiness.schema.json` modeled on `operator-readiness.schema.json`), doc-anchor strategy (`data/` anchor map + optional `WebFetch` freshness probe), smoke guard (`prep` + `bring_up` only, never `go_live`), and GitHub identity handling (authenticated `gh` derivation; repo creation/first push behind operator approval) drew no disagreement across either consultant or either rebuttal. They are adopted as written.

- **The library seam — the one fork — resolved to a `_shared` transport extraction.** Claude's independent position offered "import across skills vs. promote to `_shared`" as an open choice and pointed reuse at deploy's `env-resolver.ts`. Codex sharpened two things: the genuinely-shared secret boundary is `.claude/skills/_shared/libraries/secret-env`, which the live `cf-rest.ts` already imports `redact` from directly, so setup should bind there (not to `env-resolver.ts`); and direct import of `cf-rest.ts` as-is is wrong because its methods carry deploy-only phase strings (`"validation/preflight"`, `"connectors/builds-wiring"`) and its mutating methods take `ProjectDeployConfig`. The grounding pass confirmed both claims and located the precise seam: the factory `createCfRestClient(account: ResolvedCloudflareAccount, dryRun)` is account-scoped, the read-only probes (`listBuildTokens`, `listWorkerScripts`, `dnsRecords`) take no `ProjectDeployConfig`, and the reusable unit is the `request()` closure carrying auth + `redact` + 429/`Retry-After` + capped 5xx backoff. Round 2 dismissed Codex's own "setup-owned functions that reuse the same pattern" branch as a false binary: re-implementing that closure means a second copy of security-relevant redaction/retry logic (a DRY + redaction-drift hazard), so it collapses into either the lazy import or a forbidden fork. **Resolution: extract only the account-scoped transport core into `_shared`; each skill owns thin, phase-tagged method wrappers on top.** The wrappers carry the phase strings and arg types (so setup never inherits deploy's phases or `ProjectDeployConfig`), and the dangerous transport exists exactly once.

- **Timing — extract-now, by independent agreement.** Claude leaned extract-now and flagged timing as the one place to confirm with the operator. Codex's round 2 independently closed it: deferral yields only bad interim states (a coupled import that leaks deploy phase labels into setup halts, or a setup-local copy that duplicates redaction/retry), the extraction is small (it moves only the transport core; `connectRepository`/`attachCustomDomain`/`createCanonicalRedirect` stay deploy-owned), and under the current acceptance criteria there is no doctor-only split to justify waiting. Because both consultants reached extract-now on the merits without reading each other's round-2 text, no operator escalation is warranted.

- **Acceptance stays broader than doctor-only.** Both rebuttals explicitly guard against synthesis quietly shrinking "done" to a read-only report. Doctor-first is staging *inside one issue*, not a redefinition of acceptance. The merged plan keeps safe writes, non-secret registry repair, smoke handoff generation, and the guarded smoke in scope.

- **Token-scope honesty is a first-class classifier requirement.** Non-mutating probes prove a token can read Workers/builds but cannot prove every future mutating permission without mutating. The classifier must represent that honestly — derived facts are `automated`; unprovable-without-mutation steps become `operator_approval`/`blocked_external_state` — and must never turn "not fully provable" into a success-shaped pass.

## Decision

Build a new operator-invocable **`dev-cf-workers-setup`** skill beside `dev-cf-workers-deploy`, shaped after `dev-cf-domain-purchase`, with:

1. **Placement/name** `dev-cf-workers-setup` under `.claude/skills/`; `admin-` alias deferred to a later ergonomics issue.
2. **Classifier** `data/setup-readiness.schema.json` (`additionalProperties: false`), five classes `automated` / `operator_secret` / `operator_approval` / `operator_dashboard_action` / `blocked_external_state`, each item carrying id, class, status, non-secret derived value or `null`, ask-reason, doc-anchor key, and next agent command — modeled on `operator-readiness.schema.json`, honest about token-scope unprovability.
3. **Library seam (extract-now)**: extract the account-scoped Cloudflare transport core (`request()` = auth + `redact` + retry + capped backoff + envelope parse, keyed off `ResolvedCloudflareAccount`) from `cf-rest.ts` into `.claude/skills/_shared/libraries/`; migrate `dev-cf-workers-deploy` onto it with no behavior drift; bind secret presence/redaction directly to `_shared/libraries/secret-env`. Deploy-specific methods (`connectRepository`, `attachCustomDomain`, `createCanonicalRedirect`) stay deploy-owned; setup account/zone/GitHub-App probes are setup-owned wrappers carrying setup phase strings.
4. **Persisted-state boundary**: account identity → `.spec/shared/infrastructure/deploy-accounts.yaml` (`deploy-accounts.schema.json`, non-secret fields only, verify-and-repair); zone/host/repo identity → generated smoke project config valid against `project-deploy.schema.json`.
5. **Doc anchors** in `data/` + optional `WebFetch` freshness probe; every operator ask paired with why-not-automatable, exact value/action, exact location, official doc link, next agent command.
6. **Smoke guard**: `prep` + `bring_up` only via a generated `handoff-v1`; `go_live`/cutover refused.
7. **GitHub identity** via authenticated `gh api` (owner + private-repo numeric IDs, private-repo-404 handling, App-access verification); repo creation/first push behind operator approval.
8. **Halts setup-owned** (the phase string is the ownership unit); `MISSING_ENV` / `GITHUB_APP_NOT_CONNECTED` / `BUILDS_TOKEN_MISSING` are precedents, with clearer setup classes for missing secret / approval / provider access / local tool / provider UI-API drift.
9. **Register and verify**: reference-index Skills-table row, cross-links from `dev-cf-workers-deploy` and `secret-env-operator-setup.md`, `bun run hooks:verify` / `framework:verify`.

Staging inside this one issue: (1) read-only doctor + classifier, (2) the `_shared` transport extraction + deploy migration + non-secret registry/env writes + probes, (3) smoke handoff + guarded smoke. Staging does not narrow acceptance.

## Detailed Checklist

### Workstream 1 — Skill scaffold and placement
- [ ] Create `.claude/skills/dev-cf-workers-setup/` with `SKILL.md`, `kit/quickref.md`, `scripts/.gitkeep`, `data/`, `subroutines/` per `.claude/guides/creating-skills.md`.
- [ ] Frontmatter mirrors `dev-cf-domain-purchase`: `disable-model-invocation: true`, `context: fork`, `workspace: development`, `output-type: artifact`, `allowed-tools` including `AskUserQuestion`, `WebFetch`, `Bash`.
- [ ] Define an operator-invocable entrypoint (handoff-v1 JSON) with a read-only default doctor mode and explicit write/probe modes.
- [ ] Decide whether a thin `admin-` alias is in-scope now or deferred (default: deferred).

### Workstream 2 — Automation-boundary classifier
- [ ] Author `data/setup-readiness.schema.json` (or similarly named) with per-item class ∈ {`automated`, `operator_secret`, `operator_approval`, `operator_dashboard_action`, `blocked_external_state`}, modeled on `operator-readiness.schema.json`.
- [ ] Each item records: id, class, status, derived value (non-secret) or `null`, the reason an ask is required, the doc anchor key, and the next agent command.
- [ ] Classifier must keep automatable fields out of the manual-ask path (regression-tested).

### Workstream 3 — Shared transport extraction + Cloudflare discovery probes
- [ ] Extract the account-scoped transport core (`request()` = auth + `redact` + retry + capped backoff + envelope parse, keyed off `ResolvedCloudflareAccount`) from `dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` into `.claude/skills/_shared/libraries/` as a setup-and-deploy-neutral primitive (no `ProjectDeployConfig`, no deploy phase strings).
- [ ] Migrate `dev-cf-workers-deploy` onto the shared transport core with no behavior drift; keep `connectRepository`/`attachCustomDomain`/`createCanonicalRedirect` deploy-owned as thin phase-tagged wrappers.
- [ ] Bind setup secret presence + redaction directly to `_shared/libraries/secret-env` (not deploy's `env-resolver.ts`).
- [ ] Build setup-owned, setup-phase-tagged probe wrappers over the shared core: token presence/scope (`listWorkerScripts`, `listBuildTokens`), account listing, zone listing.
- [ ] Account ID discovery via API once token context exists; manual ask + explainer before that boundary.
- [ ] Zone discovery + disposable hostname proposal; operator approval before any public hostname mutation.
- [ ] Map Cloudflare permission-name drift (e.g. Rulesets vs. Config/Transform/Origin Rules) into operator guidance.

### Workstream 4 — GitHub identity + App access
- [ ] Derive owner numeric ID and private-repo numeric ID via authenticated `gh api` (handle private-repo 404 on unauthenticated lookup).
- [ ] Verify Cloudflare GitHub App installation for the owner and access to the private smoke repo before Workers Builds setup.
- [ ] Provide all-current-and-future-repos grant guidance when the App access cannot be changed by tooling.

### Workstream 5 — Persisted state boundary
- [ ] Verify/repair non-secret fields in `.spec/shared/infrastructure/deploy-accounts.yaml` against `deploy-accounts.schema.json` (no secrets, additionalProperties:false respected).
- [ ] Generate/update local-only env template (e.g. `.env.example`-style or operator-doc snippet) without secret values; verify Bun process visibility of required env vars.
- [ ] Write zone/hostname/repo identity into generated smoke project config valid against `project-deploy.schema.json`, NOT the account registry.

### Workstream 6 — Smoke handoff + guarded smoke run
- [ ] Generate a valid `handoff-v1` + project deploy config consumable by `dev-cf-workers-deploy` for the disposable smoke.
- [ ] Provide a real-account smoke entrypoint that runs `prep` + `bring_up` only; refuse `go_live`/cutover; record evidence without exposing secrets.
- [ ] Optional smoke repo/site creation or validation gated behind operator approval.

### Workstream 7 — Doc anchors + operator explainers
- [ ] Author `data/doc-anchors.*` seeded from the report's External Documentation Anchors.
- [ ] Each operator ask is one narrow request immediately followed by: why-not-automatable, exact value/action, exact location, official doc link, and the next agent command.
- [ ] Optional WebFetch freshness probe before showing provider-UI instructions.

### Workstream 8 — Halts, tests, docs
- [ ] Reuse/extend `halt-codes.ts` typed halts; ensure each blocking case names the missing value, affected command/API, and next action, and is categorized (secret / approval / access / local tool / provider drift).
- [ ] Tests/fixtures: missing env vars, placeholder/missing registry values, private-repo lookup failure, GitHub App not connected, missing token permission, missing zone ID, permission-name drift, and the classifier no-regression case.
- [ ] Cross-link the wizard from `dev-cf-workers-deploy` (SKILL.md/quickref), `secret-env-operator-setup.md`, and add the `.claude/docs/reference-index.md` Skills-table entry; run `bun run hooks:verify` and `framework:verify`.

### Preservation constraints
- [ ] Do not regress `dev-cf-workers-deploy` behavior; the transport extraction must move the `request()` core into `_shared` with deploy methods producing byte-identical halts/evidence (same phase strings) after migration.
- [ ] Do not alter the `deploy-accounts.schema.json` shape unless a new account-scoped field is genuinely required and justified.
- [ ] Keep the shared transport core free of `ProjectDeployConfig`, deploy phase strings, setup phase strings, and smoke policy — those live in skill-owned wrappers.
- [ ] Keep the deploy invariant that the skill does not create the client repo or first push.

## Acceptance Criteria

(Carried from seed; the full list governs implementation acceptance.)

- A documented operator command/skill exists for Cloudflare Workers deploy account setup, runnable before any project deploy handoff exists.
- Setup attempts automation before every operator ask and records why each ask was necessary; each ask is immediately followed by a current-doc-grounded explainer.
- Local env vars checked without printing secret values; Bun-process visibility of those vars validated.
- Cloudflare account ID and zone candidates discovered automatically once token context allows; operator choice only when forced; disposable hostname proposed/validated with approval before any public mutation.
- Token-creation dashboard location and permission selection explained, including Rulesets-vs-Config-Rules naming drift; token permissions verified by read-only/non-mutating probes where possible.
- Cloudflare GitHub App install verified for the owner and access verified for a private smoke repo; all-current-and-future-repos grant guidance provided when chosen.
- GitHub owner and private-repo numeric IDs derived through authenticated GitHub access.
- Non-secret account registry fields written/verified; no secrets in tracked files; disposable smoke repo can be created/verified/consumed; smoke handoff/config generated for `dev-cf-workers-deploy`.
- A real-account smoke command exists, clearly guarded from accidental production cutover.
- Blocking cases produce typed halts with exact missing value, affected command/API, and next action, distinguishing secret / approval / provider access / local tool / provider UI-API drift.
- Tests/fixtures cover the listed blocking cases and the automation-boundary classifier no-regression case.
- Documentation cross-links the wizard from the Workers deploy skill and the secret-env operator setup guide.

## Done Means

A beginner with a GitHub repo and a Cloudflare account can run one operator command and have the framework derive/verify/write everything it safely can, ask only narrow doc-grounded questions for the rest, and reach a guarded disposable smoke that proves the account is deploy-ready — without any secret ever entering a tracked file.

## Grounding Anchors

- `issues/config.yaml`
- `issues/.scripts/lifecycle.ts`
- `.claude/docs/framework-overview.md`
- `.claude/docs/secret-env-operator-setup.md`
- `.claude/docs/reference-index.md`
- `.claude/guides/creating-skills.md`
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md`
- `.claude/skills/dev-cf-workers-deploy/subroutines/validation/preflight.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/env-resolver.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json`
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`
- `.claude/skills/_shared/libraries/secret-env/index.ts`
- `.claude/skills/dev-cf-domain-purchase/SKILL.md`
- `.claude/skills/dev-cf-domain-purchase/data/operator-readiness.schema.json`
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md`
- `.spec/shared/infrastructure/deploy-accounts.yaml`

## Doc/Code Tensions

- **Seed registry placeholder is stale (resolved).** The seed observed `github_provider_account_id: "REPLACE_WITH_GITHUB_OWNER_ID"`, but live `.spec/shared/infrastructure/deploy-accounts.yaml` now has `github_provider_account_id: "224952403"` (diverged). Implication: the wizard must verify-and-repair the registry, not assume an unresolved placeholder.
- **Token env-var name drift between live registry and quickref.** Live registry uses `cf_api_token_env: TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN` (matches the seed's env name), while `dev-cf-workers-deploy/kit/quickref.md` documents `TAMDOMA_CF_WORKERS_BUILDS_TOKEN` (diverged). Implication: the wizard's env-presence guidance must read names from the registry, not hardcode the quickref example; quickref drift is a candidate side-fix.
- **`build_token_uuid_env` present in quickref/seed, absent in live registry.** The quickref example and the seed both reference `TAMDOMA_CF_WORKERS_BUILD_TOKEN_UUID` / `build_token_uuid_env`, but the live registry omits it; the schema marks it optional and `env-resolver.ts` reads it from `GET /builds/tokens` when absent (confirmed). Implication: the build-token UUID is optional/derivable, so the wizard should derive-or-ask, not require a registry field.
- **Account registry has no zone field, contrary to a naive reading of the seed.** The seed lists "zone ID" among shared account state, but `deploy-accounts.schema.json` (additionalProperties:false) has no zone field; zone/custom-domain/canonical-host are `dev-cf-workers-deploy` `prep` inputs (project-scoped) (confirmed). Implication: persisted-state boundary splits account identity (registry) from zone/hostname (smoke/project config).
- **Recommended-direction name vs. host convention.** The seed recommends `admin-cf-workers-setup`, but every Cloudflare skill is `dev-cf-*` and `admin-` is reserved for thin operator wrappers (confirmed against `.claude/docs/reference-index.md`). Resolved term for this plan: the worker skill is `dev-cf-workers-setup`; an `admin-` alias is an optional later ergonomics layer.

## Addendum Log

- Imported portable seed `issues/open/deploy-setup-wizard.md` into the canonical planning brief; created issue at `P-draft` with `seed_path` recorded. Re-resolved seed grounding anchors against live surfaces and recorded divergences in `## Doc/Code Tensions`.
- Planning synthesis: judged both independent positions and both rebuttal rounds (including the operator-requested round 2). Folded the resolved forks into `## Judge Synthesis` + `## Decision`; settled the library seam as an extract-now `_shared` transport-core extraction with skill-owned phase-tagged wrappers, named `project-deploy.schema.json` as the project-side persisted-state surface, and updated Workstream 3 + preservation constraints accordingly. No unresolved fork; phase awaiting approval at `P-synth`.
