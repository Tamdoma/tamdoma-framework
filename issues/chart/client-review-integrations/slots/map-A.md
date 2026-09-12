# Map A: client-review-integrations

## 1. Report 1, lens-closure-verification: already delivered

Live `integrations/lens/closure-proof.ts`: `authorizeClosure` (:431-483) refuses a resolve unless the latest-round entry carries `edit_evidence` and `verifyEditEvidence` (:380-416) holds against the observed deliverable bytes (present literals found, absent literals gone, unreadable path refuses). `resolve.ts:93` recomputes the annotation fingerprint from the snapshot and refuses on mismatch. `verify-closures.ts:69-84` partitions resolved annotations into substantiated / unsubstantiated / unverifiable / without supplied proof. Served-surface per-annotation check exists (`reportServedSurface`, resolve.ts:104, verify-closures.ts:87). Commits `262c9f09e`, `569d37deb`, `5d099d593` named `lens-closure-verification`. Every acceptance criterion is met. Disposition: drop.

Side observation, not this chart: `integrations/tests/lens-closure-proof.test.ts:857` fails today because its handoff fixture still carries `handoff.subroutines`, which the hook now rejects (`handoff-subroutines-removed`). That is fixture drift from the in-flight skill-lane-rebuild leaf `blueprint-phase-split`, which removed that field.

## 2. Report 2, portal-app-integration: greenfield, and the portal is inspectable

`integrations/portal/` does not exist. The portal repo is local at `~/Work/infra/tamdoma/portal` with `workers/api/src/openapi.json` (OpenAPI 3.1, version 0.2.0) and `workers/api/src/scopes.ts`. Facts the leaf needs, read from that source:

- Exchange: `POST /v1/auth/token`, body `{apiKey, requestedScopes[], ttlSec?}`, response `{token, kind, partnerId, clientId, grantedScopes, expiresAt}`. Same divergence as Lens: `exchange_path: /auth/token`, `token_field: token`. `requestedScopes` must be non-empty; the response grants only what the key kind's ceiling allows and throws `SCOPE_EMPTY` if nothing is grantable.
- Scope ceilings (`scopes.ts:40-80`): a CLIENT key can hold `reports.write`, `updates.write`, `resources.write`, `reports/updates/resources.read`, `info-requests.read`, `vault.read`. It cannot hold `info-requests.write` or `catalog.read`. A PARTNER key holds `info-requests.write`, `catalog.read`, `vault.read`, `clients.read` but no `reports/updates/resources.write`.
- Endpoints: `POST /v1/reports` (`ReportEnvelope`, `$schema: report-v1`, typed blocks heading/paragraph/bullet-list/table/metric-grid/chart/changelog-entry), `POST /v1/updates` (`UpdateInput`, kind enum progress/milestone/change/issue/notice), `POST /v1/resources` (`LinkResourceInput` only, `kind: link`; no file kind in the API), `POST /v1/info-requests` (template or inline field schema), `GET /v1/info-requests/{id}` (`InfoRequestDetail` with responses and upload refs), `GET /v1/clients/{clientId}/vault` and `POST .../vault/{credentialId}/reveal`, `GET /v1/modules` (external_ref opaque). `GET /v1/schema` is unauthenticated.
- Framework side: `_runner.ts:57-59` enforces `--agent-acknowledged-write true` for `writeCommands`; the seed's `--confirmed-by-user` flag does not exist. `verify.ts` requires README, `commands/<name>.ts` per declared command, import boundary. `status` enum is active/planned/disabled (`config.ts:146`). Registry demands module commands equal declared commands exactly.

## 3. Material forks

- F1 Lens report: drop (delivered).
- F2 Credential model. The seeded command set spans two key kinds. Options: (a) two profiles or two credential envs, client key for pushes and vault, partner key for `create-info-request` and `list-modules`, with each command declaring which credential it exchanges; (b) drop `create-info-request` and `list-modules` from this issue and ship a client-key-only bridge; (c) ask the portal to widen the client ceiling, which the report forbids (no portal changes). The runner exchanges one profile credential per command today (`_internal/auth.ts`), so (a) needs a per-command credential selection mechanism or two profiles selected by `--profile`.
- F3 `push-resource` file kind: the API has no file resource input. Ship link only; file kind is out of scope until the portal exposes it.
- F4 `status` at land: `planned` until doctor round-trips against the deployed portal, then `active`. The base URL for the deployed worker must come from the operator (`docs/deploy.md` in the portal repo names the hosting).
- F5 `pull-client-credentials` needs `clientId`; the exchange response carries it for a client key, so the command reads it from the session and never takes a flag.
- F6 Grouping: one issue. Leaves split by checkable outcome: skeleton + doctor + verify green; push commands; pull commands and list-modules.

## 4. Practitioner questions

- Which key kind does a framework project hold? The report says per-client key. That alone cannot create info requests or list modules.
- Does `status: planned` keep the integration out of the secret-env index? Contract says the index collects env names from active integrations, so the `.env.example` row lands with the flip.
- Are report blocks validated locally before POST, or does the leaf rely on the portal's 400 envelope? Local validation duplicates the portal schema; the portal already rejects with `code`. Recommend relying on the envelope and surfacing `code`.

## 5. Pitfalls

- Product-name leakage: slug `portal`, env names `PORTAL_*`, no `tamdoma`/`kadmeon` in payloads.
- `buildExchangePayload` required with `auth`; `credentialTolerantCommands` only `doctor`.
- `list-modules` WARN on unmatched external_ref, exit 0.
- Tests under `integrations/tests/portal*.test.ts`, run by `test:integrations`, outside hook-test-consolidation.

## 6. Proposed split

Lens: drop, record in Out Of Scope. Portal: one issue `portal-integration-bridge`, three leaves:
- `portal-skeleton-doctor`: config, README, index.ts, doctor, exchange payload, integrations:verify green, secret-env row.
- `portal-push-commands`: push-report, push-update, push-resource (link), write guard, error envelope, fixtures. Blocked by skeleton.
- `portal-pull-and-catalog`: pull-request-responses, pull-client-credentials, list-modules (and create-info-request if F2 picks two credentials). Blocked by skeleton.
