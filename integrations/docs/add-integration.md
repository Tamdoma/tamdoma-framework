# Add Integration

Use this checklist when adding integration #2 or beyond.

## Files To Add

1. Create `integrations/<app>/config.yaml`.
2. Create `integrations/<app>/README.md`.
3. Create `integrations/<app>/index.ts`.
4. Create command files under `integrations/<app>/commands/`.
5. Add `<app>:*` scripts to `package.json`.

## Required Implementation Work

1. Follow the locked config schema from [README.md](README.md).
2. Export a command map from `integrations/<app>/index.ts`.
3. Declare `writeCommands` for any write-capable commands.
4. Declare `degradedCommands` for any commands that should proceed without credentials and skip runner-managed session exchange.
5. Declare `artifactScopedCommands` for any commands whose artifact output directory should be scoped by `resolveArtifactId`.
6. Provide `buildExchangePayload(...)` for the app-specific session-exchange body.
7. Optionally provide `resolveArtifactId(...)` when artifact paths depend on app-specific identifiers.

## SSH-Backed Integrations

1. Import `sshExec`, `SshExecOutcome`, `TransportError`, `SshTimeoutError`, and retry constants from `integrations/_internal/ssh.ts`. Do not define or copy a local SSH primitive.
2. Remote-command doctor steps should read the classified `SshExecOutcome` through a step-builder helper instead of branching directly on `exitCode`.
3. Route transport failures and timeouts to the integration's SSH or network troubleshooting doc. Route local setup and remote domain failures to the integration's setup doc.
4. Keep the framework retry policy as the default: 3 attempts, 250/500 ms linear backoff, and the shared retryable-signature allow-list.
5. Add primitive-layer tests when depending on retry or timeout behavior. Doctor-layer tests mock above the retry loop and cannot prove retry behavior.

## Required Verification

1. Run `bun run integrations:verify`.
2. Run `bun test integrations/tests`.
3. Run `bun run framework:verify`.
4. Confirm write commands refuse to run without `--confirmed-by-user true`.
5. Confirm all code stays under root `integrations/`, not `.claude/`.
