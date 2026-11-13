# Secret Env Operator Setup

This guide is for operators, not pack authors. It explains how to make
the env var named by a framework credential field present at framework
invocation time without putting secret values into framework files.

## Scope

The framework owns no secret store. Credential-bearing framework files
store env var names only. The root `.env.example` is the committed
credential-name index; it lists required framework credential env vars
with blank values. Browser packs use `{ secret_env: "NAME" }`;
Cloudflare Workers deploy accounts use fields such as `cf_api_token_env`,
`build_token_uuid_env`, and `github_token_env`.

Issue 09 shipped the binding shape, validator guardrails, and log-time
redaction support. Secret transport into the process environment is
operator-owned across local development, CI, and hosted deployments.
Copy names from the root `.env.example` into the local, CI, or hosted
secret transport you use; never commit populated values.

## How Resolution Works

Issue 09 validates `{ secret_env }` and keeps live use behind the
secret-field allowlist. It also routes logged bindings through
`redactSecretBindings` so the binding shape is observable without
printing the secret value.

When the canonical-op follow-on activates the first live secret field,
`invoke/browser-pack` will resolve the named value from
`process.env["NAME"]` at op-dispatch time only. Missing or empty env
vars will raise `missing_secret_env` with `{ pack_id, op_index, op,
field }` context, and resolved values must never be cached, persisted,
or written into artifacts.

Agent-executed Bun scripts may also read secrets from `process.env` when
the skill owns an explicit executable credential boundary. Bun loads a
project-root `.env` automatically for those invocations, so local API
leaves such as the Ahrefs backlink-audit runner use `.env` as the
transport into `process.env` and still redact the resolved value before
logging or writing artifacts.

## Cloudflare Workers Deploy Accounts

`dev-cf-workers-deploy` reads account labels from
`.spec/shared/infrastructure/deploy-accounts.yaml`. The registry stores
env var names only: `cf_account_id_env`, `cf_api_token_env`, and
optionally `build_token_uuid_env` and `github_token_env`. The resolved
Cloudflare API token must be user-scoped for Workers Builds, because
Cloudflare's Builds API does not accept account-scoped tokens for that
surface. The resolved GitHub token is used only by the deploy-owned repo
provisioning primitive to read the REST numeric repository id, create a
repository when the explicit greenfield policy is used, and push the
configured production branch.

The one-time account setup is operator-owned:

- Install the Cloudflare GitHub App for the GitHub owner that will hold
  generated site repositories.
- Create or choose the Workers Builds API token and expose it through the
  env var named by `cf_api_token_env`. The same token is passed to local
  `wrangler deploy` during go-live, so it also needs permission to edit
  the Worker route/custom-domain state for the target zone.
- Create or choose the Worker build token UUID and expose it through the
  env var named by `build_token_uuid_env`, or let the skill read it from
  `GET /builds/tokens` during preflight.
- Optionally create or choose a GitHub token and expose it through the
  env var named by `github_token_env`. Read access is enough for
  resolve-only repo id lookup. Repository creation needs repo creation
  permission for the target owner. Git transport prefers the checkout's
  configured `origin` when it identifies the target repository and
  authenticates, so `review_deploy` and `go_live` never require this
  token; it is the transport override used when `origin` is absent,
  points elsewhere, or cannot authenticate, and then it needs write
  access to the target repository.
- Record the GitHub owner id as `github_provider_account_id`. The
  Cloudflare GitHub App grant remains a one-time dashboard action even
  when `github_token_env` automates repository provisioning.

When several account labels share the same human login, rotate the
user-scoped Workers Builds token deliberately: one rotation can affect
every label using that env var name.

`dev-cf-workers-setup` is the operator-facing setup wizard for this
registry. Its doctor action reads the registry env-var names, writes a
local-only env template with blank values, proves which names are visible
to the Bun process, checks Cloudflare/GitHub prerequisites, and generates
disposable smoke handoffs only after explicit hostname approval.
`provision_handoff` is separate from smoke: when `github_token_env` is
configured it resolves the repository by default, creates only when the
handoff explicitly sets `repo_create_policy: create-then-read-id`, pushes
the production branch without force, and writes a production prep handoff
carrying the numeric `repo_id`. When `github_token_env` is absent, the
manual path continues to use an operator-supplied `repo_id`.

## Satellite Network Registrar Tokens

The labeled satellite-network config's
`infrastructure.cf_hosting_pool[].api_token_env` carries one env var name
per hosting account in the `CF_<acct8>_API_TOKEN` convention, where
`<acct8>` identifies the account. The early domain check and the purchase
command read these names for the per-account Cloudflare Registrar tokens.

The documented Bun launch lines load env files in this order:
`<framework>/.env`, then `.env`, then `.env.local`. A name set in a later
file wins over the same name in an earlier file, and a missing file is
skipped, so a local `.env.local` overrides shared values without being
committed.

The token needs a Registrar read against
`/accounts/<id>/registrar/domain-check`. The purchase command's token
contract (Registrar Edit, Account Read, Billing Read, Zone Edit, and DNS
Edit scopes) already covers that read, so one token serves both lanes on
the same account.

## Local Development

- `direnv` (macOS, Linux, WSL): keep project-local shell setup in
  `.envrc`, load secrets from a local-only source, and let `direnv`
  populate the shell environment before framework commands run.
  Docs: <https://direnv.net/>
- `1Password CLI`: use `op run --env-file=.env -- <command>` or another
  `op run` pattern so 1Password renders secrets into process env for the
  one command you are launching. Docs:
  <https://developer.1password.com/docs/cli/>
- POSIX shell `export`: acceptable for short-lived local sessions when
  you understand the shell-history risk. Prefer `read -s` or wrapper
  scripts over typing long-lived secrets directly into a terminal.
- Windows PowerShell: use session-scoped assignments such as
  `$env:SITE_PASSWORD = "..."` before invocation. Avoid `setx` for
  framework secrets because it persists values beyond the session.
- OS keychains: macOS Keychain, Windows Credential Manager, and
  libsecret / gnome-keyring work well when paired with a wrapper script
  that reads the secret and exports it into env immediately before
  starting the framework.

## Continuous Integration

- GitHub Actions: store the value in the `secrets` context and inject it
  through `env:` on the job or step that launches the framework. Docs:
  <https://docs.github.com/actions/security-guides/using-secrets-in-github-actions>
- GitLab CI: use protected or masked CI/CD variables and surface them as
  env vars in the job that invokes the framework. Docs:
  <https://docs.gitlab.com/ci/variables/>
- Generic CI rule: the framework expects a plain env var by invocation
  time. Keep masking enabled in the CI platform and avoid echoing secret
  values in wrapper scripts or debug output.

Pair CI masking with the framework's own `redactSecretBindings`
behavior. The platform should hide values in job logs, and the
framework should log only the redacted binding shape, never the
resolved secret.

## Hosted and Managed Environments

- Google Cloud Secret Manager: retrieve a value with
  `gcloud secrets versions access` or an API-backed startup helper, then
  export the target env var before the framework starts. Docs:
  <https://cloud.google.com/secret-manager/docs/access-secret-version>
- AWS Secrets Manager: use
  `aws secretsmanager get-secret-value --secret-id ...` in an entrypoint,
  sidecar, or init step, then export the target env var for the process
  that launches the framework. Docs:
  <https://docs.aws.amazon.com/cli/latest/reference/secretsmanager/get-secret-value.html>
- AWS Systems Manager Parameter Store: use
  `aws ssm get-parameter --with-decryption --name ...`, then export the
  result into the target env var before startup. Docs:
  <https://docs.aws.amazon.com/en_us/cli/latest/reference/ssm/get-parameter.html>
- HashiCorp Vault Agent: render a short-lived env file or wrapper input
  from Vault Agent templates, source it, and launch the framework only
  after the env var is present. Docs:
  <https://developer.hashicorp.com/vault/docs/agent-and-proxy/agent>
- Kubernetes: inject values with `env[].valueFrom.secretKeyRef` or
  `envFrom.secretRef` so the container already has the target env var at
  process start. Docs:
  <https://kubernetes.io/docs/concepts/configuration/secret/>

The common pattern is render into env first, then invoke the framework.
No framework patching is required for these backends because the
framework only reads env at dispatch time.

## Anti-Patterns

- Committing `.env` files or other secret-bearing files with real values.
- Invoking credentialed Bun leaves through `node`, shell `curl`, or
  another path that bypasses Bun's project `.env` loading.
- Pasting secrets into shell history, CI command lines, or chat logs.
- Using `setx` to persist framework secrets on Windows when a session
  variable is enough.
- Embedding secret values inline in pack manifests, blueprints, recipes,
  overrides, or operator-facing docs.
- Expanding `SECRET_FIELD_ALLOWLIST` without a separate canonical-op
  issue that adds a real credentialed consumer.
- Committing a token-authenticated Git remote URL. The provisioner builds
  the authenticated URL in memory and redacts spawned git output.

## Verifying Logs Stay Clean

The framework should log the binding shape, not the resolved secret.
`redactSecretBindings` turns `{ secret_env: "SITE_PASSWORD" }` into a
redacted form before NDJSON emitters write op arguments.

The canonical-op follow-on also adds `secret_refs: ["NAME"]` to the
logging surface so operators can audit which env vars were consumed
without exposing values. If a log shows the secret value itself,
something outside the intended binding and redaction path is leaking it.

## Related

- [Browser Pack Authoring](browser-pack-authoring.md)
- [Browser Pack Invocation](../skills/_shared/subroutines/invoke/browser-pack.md)
- [`.claude/schemas/browser-pack.schema.yaml`](../schemas/browser-pack.schema.yaml)
- [`.claude/hooks/infrastructure/pack-manifest-shared.ts`](../hooks/infrastructure/pack-manifest-shared.ts)
