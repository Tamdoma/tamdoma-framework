# Brief: portal-skeleton-doctor

## What
A new `integrations/portal/` folder per `integrations/docs/add-integration.md`: `config.yaml` (`integration: portal`, `status: planned`, one `prod` profile with `credentials.api_key_env: PORTAL_CLIENT_API_KEY_PROD` and `credentials.partner_api_key_env: PORTAL_PARTNER_API_KEY_PROD`, `auth` with `base_path: /v1`, `exchange_path: /auth/token`, `token_field: token`, `required_scopes` for the client key, `base_urls.prod: https://portal-api.tamdoma.ai`), `README.md`, `index.ts` exporting the module contract with all eight commands declared, `commands/doctor.ts`, a `shared.ts` with the exchange payload builder, a partner-key exchange helper and a key-kind assertion, and the seven other command files as typed stubs that throw a `PORTAL_COMMAND_NOT_IMPLEMENTED` error so the registry's declared-equals-exported check passes.

## Why
The app-api-contract assigns all framework-to-portal mapping to `integrations/portal/`, which does not exist. Later leaves need the config, module shape, credential helpers and doctor in place.

## Done-criteria
1. `bun run integrations:verify` passes with `portal` present.
2. `bun run integration portal doctor` with no credential env vars set reports config ok, env missing (naming both env vars), schema step result, session skipped; exit reflects `ok: false` without throwing.
3. `integrations/tests/portal.test.ts` covers: exchange payload equals `{apiKey, requestedScopes}`; the partner-key helper reads `partner_api_key_env` and exchanges at `/v1/auth/token`; the key-kind assertion throws a typed `PORTAL_KEY_KIND_MISMATCH` error naming expected and received `kind` when the exchange response `kind` differs; a stub command throws `PORTAL_COMMAND_NOT_IMPLEMENTED`.
4. `bun run validators:verify-secret-env-index` reports the two new env names for `.env.example`, and the rows are added.
5. `bun run test:integrations` passes for portal files; no `tamdoma` or `kadmeon` string appears in `integrations/portal/` payloads, config or docs beyond the base URL host.
