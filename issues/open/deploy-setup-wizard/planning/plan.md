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
- `.claude/skills/dev-cf-workers-deploy/` (SKILL.md, kit/quickref.md, validation/preflight, scripts/libraries/{env-resolver,cf-rest,halt-codes}.ts, data/deploy-accounts.schema.json).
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

## Decision Framing

- **Fork A — Skill placement and name.** Options: (1) new `dev-cf-workers-setup` skill; (2) seed's `admin-cf-workers-setup`; (3) new `setup` action on `dev-cf-workers-deploy`. Recommended: **(1)**, optionally with a thin `admin-` alias later if operator-command ergonomics demand it. Grounds: host convention (`dev-cf-*`), the project/account scope split, and the seed's no-setup-in-project-config constraint.
- **Fork B — Automation-boundary classifier shape.** Options: (1) extend/copy the `operator-readiness.schema.json` pattern into a Workers-setup-specific schema with the five seed classes; (2) invent a fresh unrelated shape. Recommended: **(1)** — reuse the proven readiness/account/missing/manual-actions shape, retargeted to Workers items and the five classes, kept in the new skill's `data/`.
- **Fork C — Doc-anchor strategy.** Options: (1) maintain a doc-anchor map in `data/` (seeded from the report's External Documentation Anchors) plus an optional WebFetch freshness probe before showing provider-UI instructions; (2) hardcode dashboard prose inline; (3) always live-fetch. Recommended: **(1)** — deterministic anchors with an optional freshness check, avoiding stale hardcoded prose without making every run network-dependent.
- **Fork D — Smoke entrypoint guard.** Options: (1) smoke = `prep` + `bring_up` only (workers.dev liveness), never `go_live`; (2) allow go_live behind confirmation. Recommended: **(1)** — go-live needs `confirm_cutover` and mutates public DNS, which the seed excludes from setup.
- **Fork E — GitHub identity + repo handling.** Use authenticated `gh` for owner-id and private-repo-id derivation and GitHub App access verification; keep smoke repo creation/first push behind operator approval (mirrors deploy invariant). No fork expected; confirm with peer.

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

### Workstream 3 — Cloudflare discovery + non-mutating probes
- [ ] Reuse `cf-rest.ts`/`env-resolver.ts` for token presence + scope probes (`listWorkerScripts`, `listBuildTokens`) and zone listing; add zone-list if not already exposed.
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
- [ ] Write zone/hostname/repo identity into the smoke handoff/project config, NOT the account registry.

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
- [ ] Do not regress `dev-cf-workers-deploy` behavior or its libraries' contracts.
- [ ] Do not alter the `deploy-accounts.schema.json` shape unless a new account-scoped field is genuinely required and justified.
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
