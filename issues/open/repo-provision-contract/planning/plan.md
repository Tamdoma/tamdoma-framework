# Planning Brief

Issue root: `issues/open/repo-provision-contract/`
Imported seed: `issues/repo-provision-contract.md`

## User Intent Snapshot

- **Requested change:** Make the Cloudflare Workers deploy lane provision the GitHub repository itself — resolve an existing repo's numeric id, or create the repo when it is genuinely absent, then push the production branch — using a GitHub API credential resolved by env-var name from `.env`, exactly the way the lane already resolves Cloudflare credentials. Keep today's manual path working when no GitHub credential is configured.
- **Outcome sought:** A credentialed deploy run flows from "I have a built site" to "Worker + Workers Builds wired" with no manual operator round-trip to create a repo or copy a numeric `repo_id` out of GitHub by hand.
- **Why this matters now:** The lane automates the entire Cloudflare side from `.env`-named credentials, but stops dead at the GitHub boundary because an explicit invariant forbids repo creation/push and `prep` requires an operator-resolved numeric `repo_id` that, for private repos, cannot even be *read* without an authenticated GitHub credential the registry has no field for. Phase 21 of landing-pages hit this gate.
- **Constraints and exclusions:** GitHub token is opt-in automation, never a new hard requirement. Secret transport stays operator-owned; the framework only reads the env var by name at dispatch and must redact the resolved value. The Cloudflare GitHub App install/authorization stays a one-time operator dashboard consent and is explicitly out of automation scope. Satellite/pitch direct-upload lanes are excluded. One-off remediation of the workspace that exposed this is excluded.
- **Decision trigger:** Planning is approved once both consultants agree on (a) where the resolve-or-create connector lives relative to `prep`/`bring_up`/setup-wizard, and (b) whether `repo_id` stays a `prep` input or becomes connector-produced and schema-optional.

## How The System Actually Works (grounded)

```
            registry env-var NAMES                .env -> process.env
  deploy-accounts.yaml ──────────────► env-resolver.ts (readSecret) ──► live tokens
   cf_account_id_env                         registerSecret() ──► redact() scrubs logs
   cf_api_token_env                                 │
   build_token_uuid_env                             ▼
   github_owner            ┌──────── prep ─────────┐   ┌──────── bring_up ────────┐
   github_provider_acct_id │ NO network, NO env    │   │ resolveAccount(env) +     │
   (NO github_token_env)   │ copies repo_owner/    │   │ Cloudflare REST:          │
                           │ name/id from handoff  │   │ connectRepository(config) │
                           │ into deploy.yaml +    │   │ createBuildTrigger ...    │
                           │ wrangler.jsonc        │   │ uses config.repo.{owner,  │
                           └───────────────────────┘   │ name,id}                  │
                                     ▲                  └───────────────────────────┘
                                     │
                  repo_id must already exist HERE (required input)
                  └── chicken-and-egg: only exists after repo creation/read
```

Key grounded facts (see `## Grounding Anchors`, confirmations in `## Doc/Code Tensions`):

1. **`prep` is declarative and network-free.** `runPrep` (`deploy-core.ts:225`) only copies `repo_owner`/`repo_name`/`repo_id` from the handoff into `projectConfigFromPrep` (`deploy-core.ts:94`), writes `deploy.yaml` + preview-safe `wrangler.jsonc`, and performs **zero** env resolution and **zero** API calls. The invariant "Dry run writes shaped evidence and performs zero external mutation" describes prep's character.
2. **`bring_up` is where credentials and the GitHub touchpoint already live.** `runBringUp` (`deploy-core.ts:257`) calls `resolveAccount(registry, config)` (env resolution) and `client.connectRepository(config)`. That connector wires the **Cloudflare GitHub App** connection (`provider_type: github`, `provider_account_id`, `provider_account_name`) — it does **not** create a GitHub repo. `cf-rest.ts` is a Cloudflare-only REST client; there is **no GitHub REST client anywhere in the lane**.
3. **Credential resolution is `env-resolver.ts` + `_shared/libraries/secret-env`, NOT the `{ secret_env }` browser-pack binding.** `readSecret(envVar)` reads `process.env[envVar]`, calls `registerSecret(value)`, and `redact()`/`redactRecord()` scrub registered secrets from any captured output. This is the exact, already-proven reuse target for a GitHub token. (The seed's wording "`{ secret_env }` binding and `redactSecretBindings`" names the *browser-pack canonical-op* mechanism, which the deploy lane does not use — see `## Doc/Code Tensions`.)
4. **Registry schema forbids extra fields.** `deploy-accounts.schema.json` is `additionalProperties: false` with `cf_account_id_env`, `cf_api_token_env`, optional `build_token_uuid_env`, plus `github_owner` / `github_provider_account_id` / `workers_dev_subdomain` — and **no GitHub token env field**. Adding `github_token_env` is a schema change, not just a doc change.
5. **`repo.id` is a required string in `project-deploy.schema.json`** (`repo.required: [owner, name, id]`), baked into `deploy.yaml` at prep time and consumed at bring_up. Deferring it past prep means a schema change to make `repo.id` optional/nullable.
6. **Setup wizard already owns the boundary model.** `dev-cf-workers-setup` emits the five-class readiness report (`automated`, `operator_secret`, `operator_approval`, `operator_dashboard_action`, `blocked_external_state`), checks GitHub/Cloudflare prerequisites, repairs non-secret registry fields, and **generates `prep` + `bring_up` smoke handoffs** (`prep/smoke-handoff`).

## Scope

In scope (the systemic credential + automation-boundary contract):

- `deploy-accounts.schema.json`: add an optional `github_token_env` field (env-var **name**, never a value).
- The credential-resolution path: resolve `github_token_env` through the existing `readSecret` + `registerSecret`/`redact` path in/around `env-resolver.ts`.
- A **resolve-or-create GitHub provisioning connector** (new GitHub REST library + connector subroutine, mirroring the `cf-rest.ts` + `connectors/*` shape): default-resolve the numeric id via REST, create only when the repo is genuinely absent, and push the production branch when content is unpushed.
- The `dev-cf-workers-deploy` invariant text and the `prep` input/`repo.id` contract, revised to let repo identity be connector-produced when a GitHub credential is configured.
- The `dev-cf-workers-setup` five-class readiness model: reclassify repository provisioning to `automated` when a GitHub credential is present, `operator_dashboard_action` otherwise.
- `secret-env-operator-setup.md`: document `github_token_env`, the required token scopes (repo read for id-resolution; repo creation + contents push for the greenfield path), and keep secret values out of registry/artifacts/logs.

Out of scope:

- Satellite/pitch direct-upload lanes (`migrate-deploy-workers`, `dev-cf-pages-deploy`) — no git integration by design.
- The Cloudflare GitHub App install/authorization OAuth consent — stays an operator dashboard action.
- Secret transport mechanics (`.env`, CI secrets, keychains) — operator-owned.
- One-off remediation of the landing-pages workspace that exposed the gate.
- Any change to the Cloudflare credential surface, Workers Builds wiring, or go-live durability model beyond what the GitHub provisioning step requires.

## Non-Goals

- Do not make the GitHub credential mandatory. Token-absent runs must keep the manual create-and-push path working end to end.
- Do not automate the Cloudflare GitHub App grant.
- Do not add a GitHub token *value* anywhere — only an env-var name in the registry.
- Do not broaden the connector into general GitHub repo management (settings, collaborators, branch protection). It resolves id, optionally creates, and pushes the production branch — nothing more.

## Deliverables

1. Registry schema + sample registry: optional `github_token_env`.
2. GitHub REST library (`scripts/libraries/github-rest.ts` or equivalent) exposing resolve-or-create + numeric-id read, built on the same env-resolved-token + `redact` discipline as `cf-rest.ts`.
3. A provisioning connector subroutine (`connectors/repo-provision` or equivalent) that resolves-or-creates and pushes, then feeds `repo_owner`/`repo_name`/`repo_id` forward.
4. Revised `dev-cf-workers-deploy` invariant + input contract (and `repo.id` schema posture per the decided fork).
5. Reclassified setup-wizard readiness entry for repository provisioning, plus any setup wiring that emits the resolved repo identity into generated handoffs.
6. Updated `secret-env-operator-setup.md` (env-var name, token scopes, redaction guarantee).
7. New halt codes for GitHub provisioning failures (mirroring the `halt-codes.ts` + `deploy-error.schema.json` pattern), and redaction tests proving the token never leaks.

## Inputs Reviewed

- Imported seed: `issues/repo-provision-contract.md` (incl. Field Findings, landing-pages Phase 21, 2026-06-15).
- Live deploy lane: `SKILL.md`, `deploy-core.ts`, `env-resolver.ts`, `cf-rest.ts`, `deploy-accounts.schema.json`, `project-deploy.schema.json`, `halt-codes.ts`.
- `_shared/libraries/secret-env/index.ts` (the real env-resolution + redaction primitive).
- `dev-cf-workers-setup/SKILL.md` (five-class readiness model).
- `secret-env-operator-setup.md` (operator credential doc).

## Findings

- **The default case is "repo already exists," not "create."** Field findings: `origin` is established at project init by `admin-fetchmerge`; the common gate is "push new content + resolve numeric id," not "create repo." The connector must be **resolve-first**; create is the rare greenfield branch.
- **Private repos need an authenticated read even when the repo exists.** `Tamdoma/reliable-clinical-experts` is `isPrivate: true`; `GET /repos/{owner}/{repo}` requires auth. So `github_token_env` is needed on the *common* path (id-resolution of an existing private repo), strengthening Recommended Direction #1 — the field is not only for greenfield create.
- **Numeric REST id ≠ GraphQL node id.** `gh repo view --json id` returns the GraphQL node id (`R_kgDO...`); Workers Builds / `deploy.yaml repo.id` need the REST numeric `.id` (`GET /repos/{owner}/{repo}` `.id`). The connector must read the REST surface.
- **No GitHub REST primitive exists in the lane.** `cf-rest.ts` is Cloudflare-only; `connectRepository` only wires the Cloudflare GitHub App. A GitHub REST client is a genuinely absent primitive — justifying a new, conventions-matching library rather than reuse.
- **`repo_id` is produced upstream of where it is consumed.** prep bakes `repo.id` into `deploy.yaml`; bring_up reads it. The provisioning step's output must reach prep (so the config is valid) OR `repo.id` must become connector-resolvable later (schema change). This is the central placement fork.

## Decision Framing

### Fork A — Where does the resolve-or-create connector run?

Options, all grounded in host patterns:

- **A1. Setup-wizard `automated` step (primary), feeding the generated `prep` handoff.** `dev-cf-workers-setup` already checks GitHub prerequisites, owns the five-class model, and generates prep/bring_up handoffs. It resolves-or-creates, pushes, and writes `repo_owner`/`repo_name`/`repo_id` into the handoff it emits. Keeps `prep` network-free and the invariant character intact. Risk: production (non-smoke) prep handoffs may be authored outside the wizard, so coverage depends on routing production provisioning through the same library.
- **A2. New pre-`prep` resolve step inside the deploy lane.** A connector runs before `projectConfigFromPrep`, producing `repo_id`. Most direct, but injects env resolution + GitHub network calls into `prep`, contradicting prep's "zero external mutation" invariant and dry-run guarantee — a parallel-path smell unless carefully gated.
- **A3. Defer to `bring_up`.** bring_up already resolves env + talks to a repo connector. Resolve-or-create there, just before `connectRepository`. Natural credential locality, but requires `repo.id` to be optional at prep (schema change) and to be filled at bring_up.

The connector logic itself should live in a **shared library** so whichever entry point(s) win can call one implementation (DRY), regardless of A1/A2/A3.

### Fork B — Does `repo_id` stay a `prep` input or become connector-produced + schema-optional?

- **B1. Keep `repo.id` required; the connector produces it upstream of prep** (pairs naturally with A1). Smallest schema change (registry only). prep contract unchanged.
- **B2. Make `repo.id` optional/nullable in `project-deploy.schema.json` and resolve it at bring_up** (pairs with A3). Larger schema/contract change; lets a credentialed run carry an unresolved repo through prep.

Forks A and B are coupled: A1↔B1 is the lowest-net-complexity pairing that preserves prep's character; A3↔B2 centralizes all credentialed/network work in bring_up at the cost of a schema relaxation. A2 is viable but fights the strongest existing invariant.

Settled by the seed (not re-opened): registry gains `github_token_env`; resolution reuses `readSecret`+`redact`; connector is resolve-or-create default-resolve; token-absent manual path preserved; Cloudflare GitHub App grant stays manual.

## Detailed Checklist

### Workstream 1 — Credential surface

- [ ] Add optional `github_token_env` (string, env-var name) to `deploy-accounts.schema.json`; keep `additionalProperties: false`.
- [ ] Update the sample/live `deploy-accounts.yaml` and `contracts.ts` `DeployAccountsRegistry` type to carry optional `github_token_env`.
- [ ] Resolve `github_token_env` via `readSecret` so the value is registered for `redact()`; absent field → manual path (no resolution, no halt).
- [ ] Decide MISSING_ENV behavior: field present but env unset is a hard `MISSING_ENV` halt (matches Cloudflare fields); field absent is the silent manual fallback.

### Workstream 2 — GitHub provisioning connector

- [ ] New `github-rest.ts` library mirroring `cf-rest.ts` (explicit token, redaction, dry-run, retry-with-context, typed halts).
- [ ] `resolveRepoId(owner, name)` → `GET /repos/{owner}/{repo}` `.id` (numeric, string-cast for `repo.id`).
- [ ] `createRepo(owner, name, visibility)` → only when resolve returns 404; read back numeric id.
- [ ] Local git init/commit/push of the production branch when content is unpushed (Bash via the existing spawn discipline), token-authenticated for private remotes.
- [ ] Connector subroutine `connectors/repo-provision` wiring resolve-or-create-or-push into the chosen entry point (Fork A).
- [ ] New halt codes (e.g. `GITHUB_TOKEN_MISSING`, `GITHUB_REPO_RESOLVE_FAILED`, `GITHUB_REPO_CREATE_FAILED`, `GITHUB_PUSH_FAILED`) in `halt-codes.ts` + `deploy-error.schema.json`.

### Workstream 3 — Invariant + input/schema contract (resolves Forks A/B)

- [ ] Revise the `dev-cf-workers-deploy` invariant to: "creates/pushes the repository only when a GitHub credential is configured; otherwise never."
- [ ] Adjust `prep` inputs / `repo.id` schema per the decided B-fork (input-produced-upstream vs optional-and-bring_up-resolved).
- [ ] Update `SKILL.md` subroutine table + frontmatter inputs to match.

### Workstream 4 — Setup-wizard readiness

- [ ] Reclassify repository provisioning: `automated` when `github_token_env` resolves, else `operator_dashboard_action`.
- [ ] If A1: wire the setup wizard's smoke-handoff generation to resolve-or-create and emit `repo_owner`/`repo_name`/`repo_id` into the handoff.
- [ ] Validate the readiness artifact still conforms to `data/setup-readiness.schema.json` (add the new class usage if needed).

### Workstream 5 — Docs + secret hygiene

- [ ] `secret-env-operator-setup.md`: document `github_token_env`, required token scopes (read for id-resolution; create + contents:write for greenfield/push), and the redaction guarantee.
- [ ] Record the Cloudflare GitHub App grant as the remaining explicit manual boundary (not silently assumed automatable).
- [ ] Correct any doc wording that implies the deploy lane uses the `{ secret_env }` browser-pack binding (it uses `env-resolver`/`secret-env`).

### Workstream 6 — Verification & regression

- [ ] Token present + existing private repo: resolves numeric id with no create, no manual step.
- [ ] Token present + absent repo: creates, reads numeric id, pushes production branch.
- [ ] Token absent: manual create-and-push path still works end to end; no forced credential, no halt from the new field.
- [ ] Redaction test: token never appears in stdout/stderr/REST error bodies/artifacts/logs (extend the existing redaction tests).
- [ ] GraphQL-vs-REST id regression: connector never emits a `R_kgDO...` node id into `repo.id`.
- [ ] `bun run hooks:typecheck` / `hooks:verify` pass; deploy-core tests updated for the new path.

## Acceptance Criteria

- With a GitHub token in `.env`, the lane resolves (or creates) the repo, pushes the production branch, resolves the numeric `repo_id`, and proceeds through prep/Workers-Builds wiring with no manual repo step.
- With no GitHub token configured, the existing manual create-and-push path still works end to end (no forced credential).
- The GitHub token is resolved only by env-var name and never appears in the registry, generated artifacts, deploy logs, or error bodies (redaction verified).
- Registry schema, deploy invariant/inputs, setup-wizard readiness classes, and the secret-env doc are updated consistently; required token scopes are documented.
- The Cloudflare GitHub App install/authorization is explicitly recorded as out of automation scope.
- Resolve-or-create defaults to resolve; an existing (incl. private) repo needs only an authenticated id-read, not creation; the connector reads the REST numeric id, never the GraphQL node id.

## Done Means

A credentialed deploy lane provisions its GitHub repository (resolve-first, create-when-absent, push production branch) from an `.env`-named, redacted token with no manual round-trip, while the token-absent manual path is untouched — and the registry schema, deploy invariant, setup readiness model, and operator secret-env doc all describe the same moved automation boundary.

## Grounding Anchors

- `.claude/skills/dev-cf-workers-deploy/SKILL.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/run-prep.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/env-resolver.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json`
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`
- `.claude/skills/dev-cf-workers-setup/SKILL.md`
- `.claude/skills/_shared/libraries/secret-env/index.ts`
- `.claude/docs/secret-env-operator-setup.md`
- `.claude/docs/reference-index.md`
- `issues/config.yaml`

## Doc/Code Tensions

- **Seed names the wrong credential primitive.** The seed asserts the GitHub token would reuse "the same `{ secret_env }` binding and `redactSecretBindings` path the framework already uses for Cloudflare tokens." Live surfaces diverge: the Cloudflare tokens are resolved by `env-resolver.ts` → `readSecret()` → `registerSecret()`/`redact()` in `_shared/libraries/secret-env/index.ts`. The `{ secret_env }`/`redactSecretBindings` mechanism is the **browser-pack canonical-op** surface (`secret-env-operator-setup.md`, `pack-manifest-shared.ts`), gated by `SECRET_FIELD_ALLOWLIST`, and is **not** used by the deploy lane. Resolved term for downstream planning: the GitHub token reuses `env-resolver`/`secret-env` (`readSecret`+`redact`), not `{ secret_env }`. (diverged)
- **Deploy invariant + `prep` inputs confirmed against live code.** "The skill never creates the GitHub repository, initializes git, or performs the first push" (`SKILL.md:182`) and the `prep` variant requiring operator-resolved `repo_owner`/`repo_name`/`repo_id` (`SKILL.md:36-44`) match `deploy-core.ts`. (confirmed)
- **Registry asymmetry confirmed.** `deploy-accounts.schema.json` carries `github_owner` + `github_provider_account_id` but no GitHub token env field, with `additionalProperties: false`. (confirmed)
- **`connectRepository` is Cloudflare-side, not GitHub-side.** It wires the Cloudflare GitHub App connection (`provider_type: github`), not a GitHub repo create/read; `cf-rest.ts` has no GitHub REST surface. Recorded so planning does not mistake the existing connector for a GitHub provisioning primitive. (confirmed)
- **"programmatically build the repo" ≠ project build.** Resolved to "create/resolve the GitHub repository via API + first push," distinct from `build_command`/Workers Builds. (confirmed)

## Addendum Log

- 2026-06-15: Imported from `issues/repo-provision-contract.md` into the canonical planning brief; re-resolved all seed grounding anchors against live code (recorded one divergence on the credential primitive). Wrote Claude's independent planning position. Issue at `P-draft` pending Codex's independent position and one rebuttal round each.
