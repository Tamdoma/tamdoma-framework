# Seeded Issue

## User Intent Snapshot

The operator wants the Cloudflare Workers deployment lane to provision the GitHub repository programmatically — create the repo through the GitHub API and perform the first push — as an automated step inside the deploy flow, with the GitHub credential resolved from `.env` like every other deploy credential. The stated intent is "automate as much as possible"; the manual repo-creation-and-push handoff that currently blocks deployment should become an automated connector wherever the platform allows.

## Observed Symptom

The Workers deploy lane cannot create or push the GitHub repository. `dev-cf-workers-deploy` carries an explicit invariant — "the skill never creates the GitHub repository, initializes git, or performs the first push" — and its `prep` action requires `repo_owner`, `repo_name`, and `repo_id` as operator-resolved inputs. The numeric `repo_id` only exists after a repository has been created, so the operator must manually create the repo, push it, and read its id back before `prep` can run. The deploy lane otherwise resolves every Cloudflare credential from an env-var-name registry (`cf_account_id_env`, `cf_api_token_env`, `build_token_uuid_env`) backed by `.env`, but the same registry stores only GitHub *identity* (`github_owner`, `github_provider_account_id`) and has no GitHub *API credential* field. The automation-first deploy lane stops dead at the GitHub boundary and degrades into a manual operator gate.

## Expected Behavior

When a GitHub API credential is present in the environment, the deploy lane provisions the repository itself: create the repo through the GitHub REST API (under the configured owner/org), read back the numeric repository id, initialize git, and push the production branch — then feed `repo_owner` / `repo_name` / `repo_id` forward into `prep` and Workers Builds wiring with no manual operator round-trip. The GitHub token is resolved by name from `process.env` (Bun-loaded `.env`) through the same `{ secret_env }` binding and `redactSecretBindings` path the framework already uses for Cloudflare tokens, and is never written into artifacts, the registry, or logs. When no GitHub credential is configured, today's manual create-and-push path remains available as the fallback.

## Violated Intent

Framework deploy primitives should automate every step that an API can perform and reserve manual operator touchpoints only for actions a credential genuinely cannot complete headlessly (one-time OAuth consents, billable confirmations, irreversible cutovers). Excluding GitHub repository provisioning by invariant — while automating the structurally identical Cloudflare side from env-resolved credentials — leaves the lane's automation promise broken at an arbitrary boundary and forces a manual gate the platform does not actually require.

## Why This Is Systemic

The exclusion is not one workspace's deployment hiccup. It is encoded across a shared deployment-primitive contract: the `dev-cf-workers-deploy` invariant and `prep` input shape, the `dev-cf-workers-setup` five-class readiness model that classes repo create/push as operator-manual rather than `automated`, the `deploy-accounts` registry schema that carries GitHub identity but no GitHub-token env field, and the operator-facing secret-env doc that codifies "repository creation and the first push remain outside the deploy skill." Every website/landing project routed through this lane inherits the same manual gate. Closing it is a contract change to the credential surface and the automation boundary, not a per-project fix.

## Broken Systemic Contract

The deploy lane's credential contract is asymmetric. Cloudflare authority is fully indirected — the registry names env vars, values arrive from `.env` at dispatch, and connectors mutate account/Worker/Builds state automatically. The GitHub side is half-indirected: the registry names the owner and provider-account id (for the Cloudflare GitHub App's read access, surfaced by the `GITHUB_APP_NOT_CONNECTED` error code), but there is no env-var name for a GitHub API token and an explicit invariant forbids the skill from creating the repo or pushing. The required-input contract then depends on an artifact (`repo_id`) that can only come into existence through the very manual step the contract refuses to automate — a structural chicken-and-egg, not a missing convenience.

## Scope Of The Problem

- The `dev-cf-workers-deploy` no-repo-creation / no-first-push invariant and the `prep` requirement for operator-resolved `repo_owner` / `repo_name` / `repo_id`.
- The `dev-cf-workers-setup` readiness model: which automation-boundary class repository provisioning belongs to once a GitHub credential exists.
- The `deploy-accounts` registry schema and the secret-env operator doc: adding a GitHub-token env-var-name surface alongside the existing Cloudflare `*_env` fields.
- The credential-resolution path: reusing the `{ secret_env }` → `process.env` (`.env`) binding and `redactSecretBindings` redaction for the GitHub token.

Out of scope: the satellite/pitch direct-upload lanes (no git integration by design — `migrate-deploy-workers`); any single workspace's one-off repository (the local landing-pages Phase 21 push that exposed this is incidental evidence, not scope); secret transport mechanics (operator-owned across `.env`, CI, keychains).

## Recommended Direction

1. Add an optional GitHub-token env-var-name field to the `deploy-accounts` registry entry (for example `github_token_env`), resolved at dispatch from `process.env` through the existing `{ secret_env }` binding and routed through `redactSecretBindings`. Absent field preserves the current manual path.
2. Add a repository-provisioning connector (in the deploy `prep` lane or as a setup-wizard `automated` step) that, when the token resolves: creates the repo via GitHub REST under the configured owner/org, reads back the numeric `repo_id`, initializes git, and pushes the production branch — then hands `repo_owner` / `repo_name` / `repo_id` forward automatically.
3. Relax the deploy-skill invariant to "creates/pushes the repository only when a GitHub credential is configured; otherwise never," and revise `prep` so repo identity can be produced by the connector instead of required up front.
4. Reclassify repository provisioning in the setup wizard's five-class readiness model: `automated` when a GitHub credential is present, `operator_dashboard_action` otherwise.
5. Document the required GitHub token scopes (repository creation + contents push) in the secret-env operator doc, and keep secret values out of the registry, artifacts, and logs.

## Acceptance Criteria

- With a GitHub token present in `.env`, the deploy lane creates the repository, pushes the production branch, resolves `repo_id`, and proceeds through `prep` and Workers Builds wiring with no manual repo step.
- With no GitHub token configured, the existing manual create-and-push path still works end to end (no forced credential).
- The GitHub token is resolved only by env-var name and never appears in the registry, generated artifacts, deploy logs, or error bodies (redaction verified).
- The registry schema, deploy invariant/inputs, setup-wizard readiness classes, and secret-env doc are updated consistently; required token scopes are documented.
- The remaining genuinely manual boundary (Cloudflare GitHub App install/authorization) is explicitly recorded as out of automation scope, not silently assumed automatable.

## Constraints And Exclusions

- The Cloudflare GitHub App installation/authorization is a one-time browser OAuth consent that cannot run headlessly; this issue automates repo creation, first push, and id resolution — not the App grant, which stays an operator approval/dashboard action.
- Secret transport stays operator-owned (`.env`, CI secrets, keychains); the framework only reads the env var by name at dispatch and must redact it.
- Do not break the token-absent manual path; the GitHub credential is opt-in automation, not a new hard requirement.
- The satellite/pitch direct-upload lanes are excluded (no git integration by design).
- One-off remediation for the workspace that exposed the gate is excluded from this systemic issue.

## Sanitized Evidence Summary

- The Workers deploy skill declares an invariant that it never creates the GitHub repository, initializes git, or performs the first push, and its prep action requires operator-resolved repo owner/name/numeric-id inputs that cannot exist before manual repo creation.
- The shared deploy-accounts registry resolves Cloudflare credentials from env-var names but stores only GitHub identity fields and no GitHub API-token env-var name.
- The operator secret-env guide states repository creation and the first push remain outside the deploy skill, while the same lane resolves all Cloudflare authority from `.env`-backed env vars with log-time redaction — establishing the env-resolved credential pattern the GitHub side would reuse.
- The setup wizard sorts every prerequisite into five automation-boundary classes; repository provisioning currently lands on a manual class even though a credentialed GitHub API call could perform it.

## Field Findings (landing-pages Phase 21, 2026-06-15)

Concrete evidence from the deployment-prep run that exposed this gate. **The key correction: the GitHub repo usually already exists by the time deploy runs** — so "create the repository" is the *rare* case, not the common one, and the contract is mis-shaped around the wrong default.

- **Origin existed from the start.** This project's `origin` was already `https://github.com/Tamdoma/reliable-clinical-experts.git` before Phase 21 — established early by project init / `admin-fetchmerge` (which sets up `origin` on first run), long before any deploy. No repo creation was ever needed. The deploy lane's "operator must create the repo" framing did not match reality; what was actually missing was a *first push of new content* and the numeric `repo_id`.
- **The real gate was narrower than create+push.** The Astro app lives in the `landing-pages/` subfolder of the existing repo and builds via `root_directory: landing-pages` — a subfolder build of an existing repo, not a standalone repo. The operator step reduced to: commit the untracked subfolder and push the production branch. Repository *creation* was irrelevant.
- **`repo_id` is resolvable without a write credential when the repo exists — but private repos still require an authenticated read credential.** `GET /repos/{owner}/{repo}` returns `.id`, so the chicken-and-egg (`prep` requires `repo_id`, which only exists post-creation) only truly bites in the greenfield case. For the common "repo already exists" case, `repo_id` needs no write scope and no manual operator round-trip — but it is NOT credential-free in general. This project's `Tamdoma/reliable-clinical-experts` is **private** (`isPrivate: true`), so the unauthenticated public-repo shortcut does not apply: id-resolution requires an authenticated GitHub credential with read access even though the repo already exists. This *strengthens* the case for the `github_token_env` surface (Recommended Direction #1): the missing GitHub-token field is needed in the common existing-private-repo path too, not only the rare greenfield create case. The only credential-free path is a genuinely public existing repo.
- **GraphQL node id ≠ numeric REST id.** `gh repo view --json id` returns the GraphQL node id (e.g. `R_kgDOR0tbOw`), which is NOT the numeric repository id Workers Builds / `deploy.yaml repo.id` expect. The provisioning connector must read the numeric id from the REST API (`GET /repos/{owner}/{repo}` `.id`, or `gh api repos/{owner}/{repo} --jq .id`), not the GraphQL surface — a real implementation gotcha for the resolve-or-create connector.
- **Implication for Recommended Direction.** The provisioning connector should be **resolve-or-create**, defaulting to resolve: (1) if the repo exists under the configured owner, read `repo_id` via the API and skip creation entirely; (2) create only when the repo is genuinely absent (the rare greenfield path, which is the only step needing a write/repo-creation scope); (3) push the production branch. Modeling provisioning as "create then push" inverts the common case — most deploys hit an existing repo and need only id-resolution + push.
- **Registry already carries the subdomain, not just identity.** `deploy-accounts.yaml` for `tamdoma-primary` includes `workers_dev_subdomain: withered-silence-050f`, so the `workers.dev` preview URL is deterministically derivable (`<worker>.<subdomain>.workers.dev`) pre-deploy — it is not an artifact that must wait for first deploy. Only `repo.id`, `worker.zone_id`, and the Workers Builds trigger/token uuids genuinely require live API calls at bring-up.

## Grounding Anchors

- `.claude/skills/dev-cf-workers-deploy/SKILL.md`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json`
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`
- `.claude/skills/dev-cf-workers-setup/SKILL.md`
- `.claude/docs/secret-env-operator-setup.md`
- `.claude/docs/reference-index.md`
- `issues/open/migrate-deploy-workers.md`
- `issues/config.yaml`

## Doc/Code Tensions

- The user's phrase "programmatically build the repo" resolves against codebase vocabulary to "create the GitHub repository through the API and perform the first push" — distinct from `build_command` / Workers Builds, which compiles the project. Recorded so downstream planning does not conflate repository provisioning with project build.
- `secret-env-operator-setup.md` and the `dev-cf-workers-deploy` invariant both assert repository creation/first push are outside the deploy skill, while `dev-cf-workers-setup` is described as "automation-first." The doc-level contract intentionally draws the automation boundary before GitHub; this seed proposes moving that boundary, so the tension is a designed constraint to revise, not an accidental divergence.
- The `deploy-accounts` registry schema requires `github_owner` and `github_provider_account_id` but no GitHub token env field, while Cloudflare authority has a full `*_env` credential surface — the asymmetry is the systemic gap, confirmed against the live schema.
