# Brief: portal-pull-and-catalog

## What
Real bodies for four commands in `integrations/portal/commands/`. Client key: `pull-request-responses` (`GET /v1/info-requests/{requestId}`, returns the request plus structured responses and upload references) and `pull-client-credentials` (`GET /v1/clients/{clientId}/vault`, then `POST .../vault/{credentialId}/reveal` per requested credential, `clientId` taken from the client-key session). Partner key, exchanged inside the command: `create-info-request` (`POST /v1/info-requests` from a JSON input file, write command) and `list-modules` (`GET /v1/modules`, reporting unmatched `external_ref` values as WARN findings with exit 0).

## Why
No framework path exists to ask a client for structured data, read what they answered or deposited in the vault, or correlate blueprints to purchasable catalog modules.

## Done-criteria
1. Fixtures with mocked fetch assert each command calls its endpoint with the right bearer token, and that the two partner-key commands exchange `partner_api_key_env` and assert `kind: partner` while the two client-key commands assert `kind: client`.
2. `pull-client-credentials` never takes a client-id argument; a fixture asserts the path uses the session's `clientId` and that a session with `clientId: null` fails typed before any vault request.
3. `create-info-request` refuses without `--agent-acknowledged-write true`; a fixture proves it.
4. `list-modules --expected-refs <path>` reports every expected ref missing from the catalog as a WARN finding in the command output and exits 0; without the argument it lists modules only.
5. A portal error envelope surfaces as `PortalApiError` with its `code` for each command.
6. `bun run test:integrations` and `bun run integrations:verify` pass; README documents the four commands, scopes and which key each uses.
