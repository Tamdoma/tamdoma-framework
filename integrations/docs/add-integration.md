# Add Integration

Adding or changing an integration touches only `integrations/<slug>/` — no package.json edit, no doc edit, no registry edit. Discovery, the canonical entrypoint (`bun run integration <slug> <command>`), verification, and the secret-env index all read `integrations/<slug>/config.yaml`.

## Checklist

1. Create `integrations/<slug>/config.yaml` with the universal fields (`integration: <slug>`, `status`) and only the capability blocks the tool actually has — see the [Integration Contract](integration-contract.md).
2. Create `README.md` in the folder.
3. If the tool has credentials, declare `profiles` with one `credentials.api_key_env` per profile. Keep non-secret operational env names (hosts, users) in `settings`, not in credentials.
4. If the tool exposes commands, declare `commands` (must include `doctor`) and create `index.ts` plus `commands/<command>.ts` per declared command. `doctor` must run credential-tolerant and report missing env names as findings.
5. If the tool talks to an app agent API, declare `auth` (requires `profiles`) and export `buildExchangePayload` from `index.ts`.
6. If the tool is a pinned local CLI, declare `cli` and create `SETUP.md`. The version pin lives only in this config.
7. Config-only integrations (no `commands`) also need `secret-env.md`.
8. Put everything else the integration needs in `settings`.
9. Run `bun run integrations:verify` and `bun test integrations/tests`. If you declared a new credential env name, `bun run validators:verify-secret-env-index` reports the row to add to the root `.env.example`.

## SSH-Backed Integrations

1. Import SSH primitives from `integrations/_internal/ssh.ts`; do not copy a local SSH implementation.
2. Route transport failures and timeouts to the integration's troubleshooting doc.
3. Add primitive-layer tests when depending on retry or timeout behavior.
