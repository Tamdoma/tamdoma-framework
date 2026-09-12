# Integration Contract

Every integration lives at `integrations/<slug>/` and declares its shape in `config.yaml`. Two fields are universal; every other block is an optional capability the integration declares only when it actually has it. `integrations/_internal/config.ts` validates each block on presence and rejects unknown root-level fields. There is no kind discriminator — consumers branch on block presence.

## Universal Fields

```yaml
integration: <slug>   # must match the directory name
status: active        # active | planned | disabled
```

Every integration also keeps a `README.md` in its folder.

## Capability Blocks

### profiles — named credential environments

Declare `profiles` when the integration has credentials. Each profile is a named env set: a required credential env name and an optional env file merged beneath the ambient environment.

```yaml
profiles:
  local:
    credentials:
      api_key_env: EXAMPLE_API_KEY
    env_file: .env
```

Declaring profiles has two effects:

- The runner enforces the credential env for every command except credential-tolerant ones: `doctor` (always) plus any module-declared `credentialTolerantCommands`. Credential-tolerant commands resolve without the profile credential and own their credential checks.
- The secret-env index collects every declared `credentials.*_env` name and every `settings.*_env` name from active and planned integrations into the root `.env.example` (`.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`).

Profile selection order: `--profile <name>` flag, then `TAMDOMA_PROFILE`, then the sole declared profile when exactly one exists, then `local`.

Secret material belongs in `profiles.credentials`. Profile resolution consumes only `credentials.api_key_env`; extra `credentials.*_env` entries (for example a bootstrap partner key) are declared for the index and read command-locally by the commands that need them. Non-secret operational env names (hosts, users, project ids) belong in `settings` as `*_env` keys (a plain string or a per-profile map); the index verifier collects them so the root `.env.example` names every env var an integration reads.

### auth — HTTP session exchange

Declare `auth` when the integration talks to an app-side agent API through runner-managed session exchange. `auth` requires `profiles` and carries the per-profile base URLs.

```yaml
auth:
  base_path: /agent
  required_scopes:
    - example.read
  base_urls:
    local: https://example.test
```

Validation cross-checks both directions: every `auth.base_urls` key must name a declared profile, and every declared profile must have a base URL.

When `auth` is declared, the runner exchanges the profile credential for a short-lived agent token at `${base_url}${base_path}${exchange_path}` before every command except credential-tolerant ones (`doctor` plus declared `credentialTolerantCommands`, which run their own exchange when they need one), using the module's `buildExchangePayload` hook. A declared `preSessionCommandPreparers` entry runs immediately before this exchange and returns the prepared command handler; use it only when a command must complete local work before the first network request. The optional `auth.exchange_path` (default `/session/exchange`; must start with `/`; relative to `base_path`) and `auth.token_field` (default `agentToken`) fields let an integration map an app whose exchange route or token response field intentionally diverges from the generic contract. The app-side expectations live in the [App API Contract](app-api-contract.md).

### commands — runner commands

Declare `commands` when `integrations/<slug>/index.ts` exposes runner commands. The declared list is the registry's import signal and a contract check, not a second source of behavior: `integrations/_internal/registry.ts` imports `index.ts` only when `commands` is declared and requires the module's command keys to exactly match the declared list. `doctor` is mandatory whenever commands are declared.

```yaml
commands:
  - doctor
  - pull
```

The module's default export owns behavior:

- `integration` — must match the slug
- `commands` — one handler per declared command
- `writeCommands` — commands that require `--agent-acknowledged-write true`
- `artifactScopedCommands` / `resolveArtifactId` — optional artifact-dir scoping under `.temp/integrations/<slug>/`
- `credentialTolerantCommands` — commands that run without the profile credential and skip the runner-managed session exchange. Admission is narrow: only a command that cannot hold the profile credential yet (for example a key bootstrap that mints it) qualifies, and each such command performs its own credential checks and, when needed, its own exchange.
- `preSessionCommandPreparers` — optional command-keyed preparers for local work that must precede runner-managed session exchange; each returns the handler that continues with the prepared values after exchange.
- `buildExchangePayload` — required exactly when `auth` is declared, forbidden otherwise

Run commands through the canonical entrypoint:

```
bun run integration <slug> <command> --flags
```

Integrations without `commands` are config-only: the registry records them with no module and the runner refuses to dispatch to them. Config-only integrations must keep `README.md` and `secret-env.md`.

### cli — pinned local CLI

Declare `cli` when Tamdoma invokes the tool through a pinned local command instead of the runner.

```yaml
cli:
  package: <npm-package>
  binary: <binary>
  pinned_version: "<version>"
  setup_doc: SETUP.md
```

The pinned version lives only in this config; consumer prose reads the pin from here (for example `npx <package>@<pinned_version>`). The owning skill or subroutine shells out to the binary directly.

### settings — validated integration settings

`settings` is the single validated bucket for integration-specific configuration, available to every integration. Anything that is not a capability block belongs here; unknown root-level fields are rejected.

```yaml
settings:
  ssh_host_env: EXAMPLE_SSH_HOST
```

Command handlers receive the bucket as `ctx.settings`.

## Live Shapes

- `lens` = profiles + auth + commands + settings — HTTP agent API
- `seo-spider` = profiles + commands + settings — SSH transport inside its own commands, via the shared primitives in `integrations/_internal/ssh.ts`
- `hyperframes` = cli + settings — config-only

## Enforcement

`integrations/verify.ts` enforces the contract by declared capability: declared commands must have `commands/<command>.ts` files, credential env names must be valid, `cli` integrations must keep their `setup_doc`, and config-only integrations must keep their required docs. The registry (`integrations/_internal/registry.ts`) enforces module shape, the declared-command cross-check, and duplicate-slug guards at load time.
