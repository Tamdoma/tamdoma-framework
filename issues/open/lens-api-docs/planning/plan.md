# Planning Brief

Seed: `issues/open/lens-api-docs.md`
Issue root: `issues/open/lens-api-docs/`

## User Intent Snapshot

- Requested change: Rewrite the framework-side Lens integration documentation to the actually deployed Lens `/v1` API contract AND migrate the Lens runner integration (config, auth exchange, command routes) off the retired `/agent/*` surface so the docs describe working commands.
- Outcome sought: A framework operator or agent can discover the live Lens API (schema, OpenAPI, token exchange, bearer usage, credential bootstrap chain) from framework docs alone, and `bun run integration lens doctor|project|pull|resolve` works against deployed production Lens.
- Why this matters now: The deployed Lens API moved to versioned `/v1` routes with public schema discovery; every framework-owned Lens doc and the entire runner path still target the dead `/agent/*` contract, so the commands are broken against production and future work can silently reintroduce retired routes.
- Constraints and exclusions: No Lens production API changes from this repo; no secrets or reveal-once values in docs; Lens stays framework-unaware; `/agent/*` must not be presented as current; the generic `integrations/docs/app-api-contract.md` stays untouched (divergence is recorded in the Lens README only); no partner-key-consuming runner command in this issue.
- Decision trigger: Planning is decided when the adapter mechanism for the Lens-vs-generic exchange divergence is settled through both consultant positions and one rebuttal round; all operator-facing forks are already locked (see Operator-locked decisions under Findings).

## Observed Symptom

Framework-owned Lens docs, config, and command code all point at the retired agent surface:

- `integrations/lens/README.md` documents `GET /agent/schema`, `POST /agent/session/exchange`, `GET /agent/project`, `GET /agent/annotations`, `POST /agent/annotations/:id/resolve` as the current "Agent API Surface".
- `integrations/lens/config.yaml` sets `auth.base_path: /agent`, `base_urls.prod: https://lens.example.com`, and a `required_scopes` list containing `annotations.resolve`, a scope that no longer exists in the Lens scope catalog.
- `integrations/_internal/auth.ts` posts to `${baseUrl}${basePath}/session/exchange` and hard-requires `agentToken`; `integrations/lens/shared.ts` sends `projectId`/`projectApiKey`; the four command files call `/project`, `/annotations`, `/annotations/:id/resolve` relative to `/agent`.
- Deployed Lens exposes `GET /v1/schema` (discovery), `GET /v1/openapi.json` (OpenAPI), `POST /v1/auth/token` (key exchange expecting `apiKey` and returning `token`), and project-scoped `/v1/projects/{projectId}/...` routes at `https://tamdoma-lens-api-production.withered-silence-050f.workers.dev`.

## Expected Behavior

Documentation:

1. The Lens README teaches the production base URL and discovery chain: `GET /v1/schema` → read `openapi` field → `GET /v1/openapi.json`.
2. Token exchange documented: `POST /v1/auth/token` with `{ "apiKey": "lenspk_...", "requestedScopes": [...], "ttlSec": 900 }` returning `token`, used as `Authorization: Bearer <token>`.
3. Credential bootstrap chain documented: master login (`POST /v1/auth/login`, identifier `master`) → partner credential issue/reset (`POST /v1/partners/{partnerId}/credentials`, reveal-once `oneTimePassword`) → partner login (identifier = partner id) → partner API key (`GET /v1/partner/api-key`, `POST /v1/partner/api-key/rotate`) → project API key (`GET /v1/projects/{projectId}/api-key`, `POST /v1/projects/{projectId}/api-key/rotate`), with `oneTimeApiKey` revealed only on mint/rotate. The canonical project-key mint path is a master or partner principal (password login session) with key scopes; the partner API key is the automation-friendly partner-level alternative, subject to live confirmation that key scopes are grantable through `/v1/auth/token`.
4. Partner API keys (`lenspp_...`) vs project API keys (`lenspk_...`) documented as distinct, non-interchangeable credentials with different scope ceilings.
5. Old `/agent/*` → current `/v1` route mapping table present.
6. Divergence note in the Lens README only: the generic app API contract names this concept `session/exchange`/`agentToken` while Lens exposes `/v1/auth/token`/`token`; the integration layer owns the translation.
7. Root `.env` documentation defines both credential sets: `LENS_PARTNER_API_KEY_PROD/LOCAL` (partner-level bootstrap/automation credential, runtime-unused) and `LENS_PROJECT_ID_PROD/LOCAL` + `LENS_PROJECT_API_KEY_PROD/LOCAL` (consumed by the runner commands).

Runtime:

8. `integrations/lens/config.yaml` targets the production base URL and `/v1` surface with current scope names (`annotations.read`, `annotations.write`).
9. The runner-managed exchange reaches `POST /v1/auth/token` with the `apiKey` payload shape and consumes the `token` response field for Lens, without breaking the generic `session/exchange`/`agentToken` contract for future integrations (adapter mechanism is the remaining consultant fork).
10. `doctor` probes `/v1/schema`; `project` reads `/v1/projects/{projectId}`; `pull` reads `/v1/projects/{projectId}/annotations`; `resolve` issues `PATCH /v1/projects/{projectId}/annotations/{annotationId}` with `{"status":"resolved"}` under the existing `--confirmed-by-user true` + `--id` write guard.
11. All four commands verified against production Lens with real credentials, including `resolve` against an operator-provided test annotation.

## Scope

- `integrations/lens/README.md` — full rewrite (primary docs surface).
- `integrations/lens/config.yaml` — base URL, base path, scopes, any new auth fields.
- `integrations/lens/shared.ts` — exchange payload, request helper, route shapes as needed.
- `integrations/lens/commands/doctor.ts`, `project.ts`, `pull.ts`, `resolve.ts` — route migration to `/v1`.
- `integrations/_internal/auth.ts` (and its config validation in `integrations/_internal/config.ts` if auth gains declarative fields) — only as far as the settled adapter mechanism requires; the generic default contract for other integrations must keep working.
- Root `.env` documentation of the two Lens credential sets (`.env.example` inventory re-verified at implementation time; the file was read-denied during planning).
- `.claude/docs/reference-index.md` rows whose purpose text drifts (at minimum the `integrations/lens/README.md` row, currently "Lens review widget integration guide including CSP requirements").

## Non-Goals

- No Lens app changes; Lens stays framework-unaware.
- No changes to `integrations/docs/app-api-contract.md`; it remains the canonical shape apps should implement, and the Lens divergence is recorded in the Lens README only (operator-locked).
- No partner-key-consuming runner command (no `lens keys` or similar); the partner API key is docs-defined for operators, runtime-unused (operator-locked).
- No secrets, passwords, or reveal-once values anywhere in docs or committed artifacts.
- No changes to the artifact format (`annotations.latest.json` / `annotations.latest.md`) beyond what route migration strictly requires.

## Deliverables

- Rewritten `integrations/lens/README.md` per Expected Behavior items 1–7, retaining the CSP Requirements section and `CSP-REMEDIATION.md` link.
- Migrated Lens runtime per Expected Behavior items 8–10.
- Root `.env` documentation covering both Lens credential sets.
- Updated reference-index row purpose text where drifted.
- Production smoke evidence for all four commands, including `resolve` (operator supplies a disposable test annotation).
- Live re-verification record: every documented route, field name, and scope cross-checked against live `GET /v1/schema` and `GET /v1/openapi.json` before docs are finalized.

## Inputs Reviewed

- Seed report `issues/open/lens-api-docs.md` (imported; recorded as `seed_path` in `state.yaml`).
- Live framework surfaces listed under `## Grounding Anchors`.
- Operator grill answers (three rounds, 2026-07-02) — locked decisions recorded under Findings.

## Findings

- `integrations/lens/README.md:29-35` presents `/agent/*` as the current agent API surface.
- `integrations/lens/config.yaml` declares `auth.base_path: /agent`, `base_urls.prod: https://lens.example.com`, `required_scopes: [annotations.read, annotations.resolve]`.
- `integrations/_internal/auth.ts:40-53` posts to `${baseUrl}${basePath}/session/exchange` and hard-requires `agentToken` in the response — the generic framework shape, incompatible with Lens `/v1/auth/token` returning `token`.
- `integrations/lens/shared.ts:62-69` builds an exchange payload of `projectId`, `projectApiKey`, `requestedScopes`, `ttlSec`; deployed Lens expects `apiKey`, optional `requestedScopes`, optional `ttlSec`.
- `integrations/docs/integration-contract.md` states runner-managed session exchange fires before every command except `doctor` when `auth` is declared, and that `buildExchangePayload` is the existing per-integration hook precedent — the natural extension seam for the adapter fork.
- `integrations/docs/app-api-contract.md` mandates `session/exchange` + `agentToken` for consumable apps; it stays untouched per the operator lock.
- The secret-env index (`.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts` per reference-index row) collects credential env names from profile-declaring active integrations into `.env.example`; a runtime-unused `LENS_PARTNER_API_KEY_*` has no declaring profile, so implementation must confirm how an undeclared-but-documented variable passes that verifier.
- `.env.example` is read-denied in this session; the seed's claim that it lists `LENS_PROJECT_API_KEY_LOCAL/PROD` but no project-id or partner-key vars is carried as seed evidence, to be re-verified during implementation.

Operator-locked decisions (grill, 2026-07-02):

1. Full runtime migration is in scope for this issue — docs must describe working commands.
2. Both credential sets documented: `LENS_PARTNER_API_KEY_*` (partner, `lenspp_...`) and `LENS_PROJECT_ID_*` + `LENS_PROJECT_API_KEY_*` (project, `lenspk_...`).
3. Divergence note lives in the Lens README only; `app-api-contract.md` untouched.
4. Implementation re-verifies every documented route/field/scope against live `/v1/schema` and `/v1/openapi.json` before docs ship.
5. Verification is a full production smoke of all four commands, including `resolve` against an operator-provided test annotation.
6. The partner API key is a docs-defined bootstrap/automation credential; runner commands keep consuming only the project pair.

## Decision Framing

- Fork A (open, consultants): Adapter mechanism for the exchange divergence. Known option space: (1) declarative auth config extensions (e.g. optional `auth.exchange_path` and `auth.token_field` with generic defaults preserving `session/exchange`/`agentToken`); (2) a per-integration module hook alongside `buildExchangePayload` (e.g. `parseExchangeResponse` or a full exchange override); (3) Lens drops the `auth` block and owns token exchange inside its commands. Each must preserve the generic contract for future integrations and satisfy `integrations/_internal/config.ts` validation.
- Fork B (open, consultants): Whether `pull` should also surface `/v1/projects/{projectId}/pages` and/or `/v1/projects/{projectId}/export?format=md`, or stay annotations-only. The seed maps "custom pull artifact needs" to all three; the lowest-complexity reading is annotations-only with the others documented.
- All other forks are operator-locked (see Findings) and are not re-opened.

## Detailed Checklist

- [ ] Workstream 1 — Live contract verification (gates everything else)
  - [ ] Fetch live `GET /v1/schema` and `GET /v1/openapi.json`; snapshot the OpenAPI document as implementation reference.
  - [ ] Cross-check every route, request field, response field, and scope name the docs and code will use; pin the current scope catalog (expected: `annotations.read`, `annotations.write`, `pages.read`, `export.read`, key-management scopes).
  - [ ] Confirm whether `/v1/auth/token` grants key-management scopes to a partner API key (affects bootstrap wording only).
- [ ] Workstream 2 — Runtime migration
  - [ ] Resolve Fork A (adapter mechanism) in planning synthesis; implement accordingly in `integrations/_internal/auth.ts` / `integrations/_internal/config.ts` without breaking the generic default.
  - [ ] `integrations/lens/config.yaml`: prod base URL → `https://tamdoma-lens-api-production.withered-silence-050f.workers.dev`, base path → `/v1`, scopes → current names (`annotations.read`, `annotations.write`); local base URL re-checked against local Lens dev server.
  - [ ] `integrations/lens/shared.ts`: exchange payload → `{ apiKey, requestedScopes, ttlSec }`; request helper route joining verified against `/v1` shapes.
  - [ ] `commands/doctor.ts`: probe `/v1/schema` credential-tolerantly; report the `openapi` field; keep clean-environment behavior (env + session steps report missing credentials without crashing).
  - [ ] `commands/project.ts`: `GET /v1/projects/{projectId}`.
  - [ ] `commands/pull.ts`: `GET /v1/projects/{projectId}/annotations`; resolve Fork B for pages/export.
  - [ ] `commands/resolve.ts`: `PATCH /v1/projects/{projectId}/annotations/{annotationId}` with `{"status":"resolved"}`; write guard (`--confirmed-by-user true`, single `--id`) preserved.
  - [ ] `bun run hooks:typecheck` passes; `integrations/verify.ts` contract checks pass.
- [ ] Workstream 3 — Documentation rewrite
  - [ ] Rewrite `integrations/lens/README.md` per Expected Behavior 1–7: discovery chain, token exchange example, bearer rule, current scope names only, old→new mapping table, credential bootstrap section with reveal-once semantics, partner-vs-project key distinction, divergence note, command list with verified-against-production statement, env-var documentation.
  - [ ] Preserve CSP Requirements section and `CSP-REMEDIATION.md` link unchanged.
  - [ ] No secrets, passwords, or reveal-once plaintext values in any doc.
- [ ] Workstream 4 — Env contract
  - [ ] Re-read `.env.example` (planning read was permission-denied); reconcile: add `LENS_PROJECT_ID_*` if missing, add `LENS_PARTNER_API_KEY_*` with clear partner-vs-project comments.
  - [ ] Confirm `verify-secret-env-index.ts` passes with a documented-but-profile-undeclared partner variable; if it cannot, surface the declaration mechanism as an implementation decision rather than silently forcing one.
- [ ] Workstream 5 — Reference index and verification
  - [ ] Update the `integrations/lens/README.md` row purpose text in `.claude/docs/reference-index.md`; sweep rows for `integrations/_internal/auth.ts` and `integrations/lens/*` for drift.
  - [ ] Production smoke: `doctor`, `project`, `pull` with real prod credentials; `resolve` against the operator-provided test annotation; record outcomes (no secrets) in the implementation review addendum.
  - [ ] Regression: clean-environment `doctor` behavior still matches the README's description; pull artifacts still land at `.temp/integrations/lens/<project-id>/annotations.latest.{json,md}`.

## Acceptance Criteria

- README explains the production base URL and the exact discovery chain (`GET /v1/schema` → `GET /v1/openapi.json`).
- Concrete `POST /v1/auth/token` example with `apiKey`, `requestedScopes`, `ttlSec`, naming the returned `token`; bearer rule stated.
- Old `/agent/*` → `/v1` mapping table present.
- Credential bootstrap chain documented end-to-end with reveal-once semantics.
- Env docs define both credential sets, distinguish `lenspp_...` from `lenspk_...`, and never present them as interchangeable.
- Divergence from the generic app API contract described in the Lens README only, without making Lens framework-aware.
- `annotations.resolve` appears nowhere as a current scope; resolve is documented and implemented as `PATCH` + `annotations.write`.
- All four runner commands work against production Lens, proven by the full prod smoke including `resolve`.
- The generic exchange contract still works for non-Lens integrations (no behavioral change to the default `session/exchange`/`agentToken` path).
- Touched reference-index and integration-doc pointers remain accurate.
- Every documented route/field/scope matches the live OpenAPI document fetched during implementation.

## Done Means

An operator reading `integrations/lens/README.md` can reach the live Lens OpenAPI docs, bootstrap credentials from master to project key, and run all four `bun run integration lens` commands successfully against production — with `/agent/*` appearing only in the historical mapping table.

## Grounding Anchors

- `.claude/docs/reference-index.md` (partial: integrations rows via targeted search; full 505-line index not read end-to-end)
- `issues/config.yaml`
- `issues/.scripts/lifecycle.ts`
- `integrations/lens/README.md`
- `integrations/lens/config.yaml`
- `integrations/lens/shared.ts`
- `integrations/_internal/auth.ts`
- `integrations/docs/app-api-contract.md`
- `integrations/docs/integration-contract.md`

## Doc/Code Tensions

- `integrations/lens/README.md` teaches `/agent/*` as current; deployed Lens serves `/v1/schema` + `/v1/openapi.json`. Confirmed stale against the seed's live-contract evidence.
- `integrations/lens/config.yaml` `auth.base_path: /agent` and `base_urls.prod: https://lens.example.com` diverge from the deployed base URL and `/v1` surface. Confirmed in the live config file.
- `integrations/lens/config.yaml` `required_scopes` carries `annotations.resolve`, absent from the current Lens scope catalog per seed evidence; resolve is `PATCH` + `annotations.write`.
- `integrations/_internal/auth.ts` requires `agentToken` and posts to `/session/exchange`; Lens returns `token` from `/v1/auth/token`. Confirmed in live code — the root of Fork A.
- `integrations/lens/shared.ts` exchange payload (`projectId`, `projectApiKey`) diverges from the Lens token-exchange payload (`apiKey`). Confirmed in live code.
- `integrations/docs/app-api-contract.md` mandates `agentToken` for consumable apps; deployed Lens diverges by design. Per operator lock the generic doc stays untouched and the Lens README records the adapter mapping.
- `.env.example` could not be read this session (permission-denied); the seed's variable inventory claim is unverified and flagged for implementation-time re-check.
- Live `GET /v1/schema` now confirms the public discovery document advertises `openapi: /v1/openapi.json`.
- Live `GET /v1/openapi.json` confirms `/v1/auth/token` returns `token` and `grantedScopes`, matching the Lens-vs-generic exchange divergence but preserving the granted-scope field name.
- Live `GET /v1/openapi.json` diverges from the current planning expectation that `annotations.resolve` is absent: the OpenAPI scope catalog includes `annotations.resolve`, and `PATCH /v1/projects/{projectId}/annotations/{annotationId}` requires it.
- Live `GET /v1/openapi.json` shows project and annotation response fields are snake_case (`primary_host`, `open_count`, `page_url`, `target_json`, `created_at`) while the current runner types and markdown builder expect camelCase fields.
- `.env.example` was readable during the Codex planning-position pass and currently lists only `LENS_PROJECT_API_KEY_LOCAL` and `LENS_PROJECT_API_KEY_PROD` for Lens; project id vars and partner key vars are absent.

## Addendum Log

- 2026-07-02: Issue imported from seed `issues/open/lens-api-docs.md` via consult-issue portable seed import; planning brief seeded, state `P-draft`.
- 2026-07-02: Grill round 1 — operator locked full runtime migration, both env credential sets, README-only divergence note, and live re-verification.
- 2026-07-02: Grill round 2 — operator locked full prod smoke including resolve and asked for grounding on partner-key necessity.
- 2026-07-02: Grill round 3 — operator locked partner key as docs-defined bootstrap credential, runtime-unused.
