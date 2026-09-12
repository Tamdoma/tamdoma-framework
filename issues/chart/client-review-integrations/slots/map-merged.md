# Merged map: client-review-integrations

## F1 Lens closure report (both)
(both) Every acceptance criterion is live: `authorizeClosure` requires `edit_evidence` and runs `verifyEditEvidence` against deliverable bytes (`closure-proof.ts:431-483`, `:380-416`); `resolve.ts:93` recomputes the fingerprint; `verify-closures.ts:69-84` partitions substantiated/unsubstantiated/unverifiable/without-proof; per-annotation served-surface report exists. Commits `262c9f09e`, `569d37deb`, `5d099d593`. Disposition: drop.
(A) Side observation: `lens-closure-proof.test.ts:857` fails today on `handoff-subroutines-removed`, fixture drift from the in-flight skill-lane-rebuild leaf `blueprint-phase-split`. Not this chart.

## F2 Portal is greenfield (both)
(both) No `integrations/portal/`. Contract pair and Lens reference shape confirmed. Write guard is `--agent-acknowledged-write true` (`_runner.ts:57-59`), the seed's flag name is wrong. `auth.base_urls` placement per contract. `status` enum active/planned/disabled.
(A) The portal repo is local at `~/Work/infra/tamdoma/portal` with `workers/api/src/openapi.json` (3.1, v0.2.0) and `scopes.ts`. B's Q2 and Q3 are answered from source: exchange is `POST /v1/auth/token`, body `{apiKey, requestedScopes[], ttlSec?}`, response field `token` plus `kind`, `clientId`, `partnerId`, `grantedScopes`. Same divergence as Lens. Scope names are real: `reports.write`, `updates.write`, `resources.write`, `info-requests.read/write`, `vault.read`, `catalog.read`.

## F3 Credential model (A, material)
(A) `scopes.ts:40-80`: a CLIENT key ceiling includes reports/updates/resources write, info-requests.read, vault.read, and excludes `info-requests.write` and `catalog.read`. A PARTNER key ceiling includes `info-requests.write`, `catalog.read`, `vault.read` and excludes the three write scopes. The seeded eight commands cannot run under one key kind. The runner exchanges one profile credential per command (`_internal/auth.ts:20-56`). Options: two credentials with per-command selection; drop `create-info-request` and `list-modules`; widen the portal ceiling (forbidden by the report).
(B) Not inspected; B's F6 assumed one client key per profile suffices.

## F4 push-resource file kind (A)
(A) `POST /v1/resources` accepts only `LinkResourceInput` (`kind: link`). No file kind in the API. Ship link only.

## F5 status at land (both)
(both) `planned` until doctor round-trips against the deployed portal, then `active`. (A) The deployed base URL must come from the operator.

## F6 pull-client-credentials client id (A)
(A) Vault routes need `clientId` in the path; the token exchange response carries `clientId` for a client key, so the command reads the session and takes no flag.

## F7 Local payload validation (A)
(A) Rely on the portal's error envelope and surface `code`; do not duplicate the report block schema locally.

## F8 Doc example `/agent` vs live `/v1` (B)
(B) Leave the doc alone; base path is app-chosen and absorbed by config.

## F9 Grouping (both)
(both) Lens drops; portal is one issue. (B) two leaves: skeleton+doctor, then all commands. (A) three leaves: skeleton+doctor, push commands, pull+catalog commands; the last two parallel behind the skeleton. Tests in `integrations/tests/`, outside hook-test-consolidation (both).

## Pitfalls (both)
Product-name leakage; `buildExchangePayload` required; `credentialTolerantCommands` only doctor; list-modules WARN exit 0; env names only, `.env.example` row via secret-env index.
