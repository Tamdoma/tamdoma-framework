# Brief: portal-activation

## What
Run `bun run integration portal doctor` against the deployed portal at `https://portal-api.tamdoma.ai` with the two issued keys present in the framework's gitignored `.env`, record the passing output as the artifact, flip `integrations/portal/config.yaml` to `status: active`, and confirm the secret-env index and `integrations:verify` still pass with the active status.

Human prerequisite, operator-owned and completed before this leaf is dispatched: `PORTAL_CLIENT_API_KEY_PROD` and `PORTAL_PARTNER_API_KEY_PROD` are present in `.env`.

## Why
`planned` means built against fixtures. `active` is the framework's signal that the bridge round-trips for real, and the contract feeds active integrations into the secret-env index.

## Done-criteria
1. `bun run integration portal doctor` exits 0 with every step ok, including client session `kind: client` and partner session `kind: partner`; the JSON output is committed as the leaf's evidence artifact path.
2. `integrations/portal/config.yaml` has `status: active`.
3. `bun run integrations:verify`, `bun run validators:verify-secret-env-index` and `bun run test:integrations` pass.
4. One real read against the live portal succeeds through a command (`list-modules` with no expected refs), with its output recorded as a second artifact.
