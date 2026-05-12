# Add Integration

Use this checklist when adding or changing a framework integration under `integrations/<slug>/`.

## HTTP Runner

1. Create `integrations/<slug>/config.yaml` with `kind: http-runner`.
2. Create `README.md`, `index.ts`, and `commands/{doctor,project,pull,resolve}.ts`.
3. Export `integration`, `commands`, `writeCommands`, and `buildExchangePayload` from `index.ts`.
4. Add `degradedCommands`, `artifactScopedCommands`, or `resolveArtifactId` only when the command contract needs them.
5. Keep app-specific config under `app:`.
6. Run `bun run integrations:verify` and `bun test integrations/tests`.

See [HTTP Runner Contract](http-runner.md).

## CLI Shellout

1. Create `integrations/<slug>/config.yaml` with `kind: cli-shellout`.
2. Fill `cli.package`, `cli.binary`, `cli.pinned_version`, and `cli.setup_doc: SETUP.md`.
3. Create `README.md`, `SETUP.md`, and `secret-env.md`.
4. Do not add `index.ts` or `commands/` unless the integration becomes an HTTP runner in a later issue.
5. Run `bun run integrations:verify` and `bun test integrations/tests`.

See [CLI Shellout Contract](cli-shellout.md).

## SSH-Backed HTTP Runners

1. Import SSH primitives from `integrations/_internal/ssh.ts`; do not copy a local SSH implementation.
2. Route transport failures and timeouts to the integration's troubleshooting doc.
3. Add primitive-layer tests when depending on retry or timeout behavior.
