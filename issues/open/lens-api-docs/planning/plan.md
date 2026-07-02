# Planning Brief

Seed: `issues/open/lens-api-docs.md`
Issue root: `issues/open/lens-api-docs/`

## User Intent Snapshot

- Requested change: Rewrite the framework-side Lens integration documentation to the actually deployed Lens `/v1` API contract AND migrate the Lens runner integration (config, auth exchange, command routes) off the retired `/agent/*` surface so the docs describe working commands.
- Outcome sought: A framework operator or agent can discover the live Lens API (schema, OpenAPI, token exchange, bearer usage, credential bootstrap chain) from framework docs alone, and `bun run integration lens doctor|project|pull|resolve` works against deployed production Lens.
- Why this matters now: The deployed Lens API moved to versioned `/v1` routes with public schema discovery; every framework-owned Lens doc and the entire runner path still target the dead `/agent/*` contract, so the commands are broken against production and future work can silently reintroduce retired routes.
- Constraints and exclusions: No Lens production API changes from this repo; no secrets or reveal-once values in docs; Lens stays framework-unaware; `/agent/*` must not be presented as current; the generic `integrations/docs/app-api-contract.md` stays untouched (divergence is recorded in the Lens README only); no partner-key-consuming runner command in this issue.
- Decision trigger: Met. Both consultant positions, both rebuttal addendums, and an operator-requested deeper-debate round are complete; all forks are resolved in `## Decision` below. Planning awaits operator approval to advance to implementation planning.

## Observed Symptom

Framework-owned Lens docs, config, and command code all point at the retired agent surface:

- `integrations/lens/README.md` documents `GET /agent/schema`, `POST /agent/session/exchange`, `GET /agent/project`, `GET /agent/annotations`, `POST /agent/annotations/:id/resolve` as the current "Agent API Surface".
- `integrations/lens/config.yaml` sets `auth.base_path: /agent`, `base_urls.prod: https://lens.example.com`, and a `required_scopes` list that does not match the live command needs.
- `integrations/_internal/auth.ts` posts to `${baseUrl}${basePath}/session/exchange` and hard-requires `agentToken`; `integrations/lens/shared.ts` sends `projectId`/`projectApiKey`; the four command files call `/project`, `/annotations`, `/annotations/:id/resolve` relative to `/agent`.
- Deployed Lens exposes `GET /v1/schema` (discovery), `GET /v1/openapi.json` (OpenAPI), `POST /v1/auth/token` (key exchange expecting `apiKey` and returning `token`), and project-scoped `/v1/projects/{projectId}/...` routes at `https://tamdoma-lens-api-production.withered-silence-050f.workers.dev`.

## Expected Behavior

Documentation:

1. The Lens README teaches the production base URL and discovery chain: `GET /v1/schema` → read `openapi` field → `GET /v1/openapi.json`.
2. Token exchange documented: `POST /v1/auth/token` with `{ "apiKey": "lenspk_...", "requestedScopes": [...], "ttlSec": 900 }` returning `token`, used as `Authorization: Bearer <token>`.
3. Credential bootstrap chain documented: master login (`POST /v1/auth/login`, identifier `master`) → partner credential issue/reset (`POST /v1/partners/{partnerId}/credentials`, reveal-once `oneTimePassword`) → partner login (identifier = partner id) → partner API key (`GET /v1/partner/api-key`, `POST /v1/partner/api-key/rotate`) → project API key (`GET /v1/projects/{projectId}/api-key`, `POST /v1/projects/{projectId}/api-key/rotate`), with `oneTimeApiKey` revealed only on mint/rotate. The canonical project-key mint path is a master or partner principal (password login session) with key scopes; the partner API key is the automation-friendly partner-level alternative, subject to live confirmation that key scopes are grantable through `/v1/auth/token`.
4. Partner API keys (`lenspp_...`) vs project API keys (`lenspk_...`) documented as distinct, non-interchangeable credentials with different scope ceilings.
5. Old `/agent/*` → current `/v1` route mapping table present.
6. Divergence note in the Lens README only: the generic app API contract names this concept `session/exchange`/`agentToken` while Lens exposes `/v1/auth/token`/`token`; the integration layer owns the translation via the declarative `auth.exchange_path`/`auth.token_field` fields.
7. Root `.env` documentation defines both credential sets: `LENS_PARTNER_API_KEY_PROD/LOCAL` (partner-level bootstrap/automation credential, runtime-unused) and `LENS_PROJECT_ID_PROD/LOCAL` + `LENS_PROJECT_API_KEY_PROD/LOCAL` (consumed by the runner commands), with each set declared through an honest secret-env verifier lane (see Decision, Env contract).

Runtime:

8. `integrations/lens/config.yaml` targets the production base URL and `/v1` surface with the live scope set `[projects.read, annotations.read, annotations.resolve]` (per the live OpenAPI; re-verified at implementation time).
9. The runner-managed exchange reaches `POST /v1/auth/token` with the `apiKey` payload shape and consumes the `token` response field for Lens via optional declarative `auth.exchange_path` and `auth.token_field` config fields whose defaults preserve the generic `session/exchange`/`agentToken` contract byte-for-byte.
10. `doctor` probes `/v1/schema`; `project` reads `/v1/projects/{projectId}` (requires `projects.read`); `pull` reads `/v1/projects/{projectId}/annotations` (requires `annotations.read`); `resolve` issues `PATCH /v1/projects/{projectId}/annotations/{annotationId}` with `{"status":"resolved"}` (requires `annotations.resolve`) under the existing `--confirmed-by-user true` + `--id` write guard.
11. Runner types and the markdown artifact builder consume the live snake_case response fields (`primary_host`, `open_count`, `page_url`, `page_title`, `target_type`, `target_json`, `created_at`, `updated_at`, `resolved_at`) — mapped at the response boundary or retyped deliberately — and `pull` drops the dead `pageInfo.nextCursor` pagination loop because the live annotations list returns a bounded `{annotations: [...]}`.
12. All four commands verified against production Lens with real credentials, including `resolve` against an operator-provided test annotation.

## Scope

- `integrations/lens/README.md` — full rewrite (primary docs surface).
- `integrations/lens/config.yaml` — base URL, base path, scopes, new `exchange_path`/`token_field` auth fields.
- `integrations/lens/shared.ts` — exchange payload, request helper, response types/mapping for snake_case fields.
- `integrations/lens/commands/doctor.ts`, `project.ts`, `pull.ts`, `resolve.ts` — route migration to `/v1`; pagination removal in `pull.ts`.
- `integrations/_internal/auth.ts` + `integrations/_internal/config.ts` — optional `auth.exchange_path`/`auth.token_field` with generic defaults; validation per existing config discipline.
- `integrations/tests/lens.test.ts` and `integrations/tests/runner.test.ts` — freeze the declarative auth mapping, migrated routes, and unchanged generic defaults.
- `.env.example` + `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts` (and shared reader module) — new honest verifier lanes so both Lens credential sets are declared (see Decision, Env contract).
- `.claude/docs/reference-index.md` rows whose purpose text drifts (at minimum the `integrations/lens/README.md` row; sweep `integrations/_internal/auth.ts` and `integrations/lens/*` rows).

## Non-Goals

- No Lens app changes; Lens stays framework-unaware.
- No changes to `integrations/docs/app-api-contract.md`; it remains the canonical shape apps should implement, and the Lens divergence is recorded in the Lens README only (operator-locked).
- No partner-key-consuming runner command (no `lens keys` or similar); the partner API key is docs-defined for operators, runtime-unused (operator-locked).
- No secrets, passwords, or reveal-once values anywhere in docs or committed artifacts.
- No widening of `pull` to pages or export; `/v1/projects/{projectId}/pages` and `/v1/projects/{projectId}/export?format=md` are documented as direct API surface only.
- No changes to the artifact format (`annotations.latest.json` / `annotations.latest.md`) beyond what route migration and the snake_case field mapping strictly require.

## Deliverables

- Rewritten `integrations/lens/README.md` per Expected Behavior items 1–7, retaining the CSP Requirements section and `CSP-REMEDIATION.md` link.
- Migrated Lens runtime per Expected Behavior items 8–11, including the declarative auth extension in `_internal`.
- Updated tests freezing the new auth mapping, the migrated routes, and the unchanged generic defaults.
- Root `.env` documentation covering both Lens credential sets, passing `verify-secret-env-index` through honest new reader lanes.
- Updated reference-index row purpose text where drifted.
- Production smoke evidence for all four commands, including `resolve` (operator supplies a disposable test annotation).
- Live re-verification record: every documented route, field name, and scope cross-checked against live `GET /v1/schema` and `GET /v1/openapi.json` before docs are finalized.

## Inputs Reviewed

- Seed report `issues/open/lens-api-docs.md` (imported; recorded as `seed_path` in `state.yaml`).
- Live framework surfaces listed under `## Grounding Anchors`.
- Operator grill answers (three rounds, 2026-07-02) — locked decisions recorded under Findings.
- Both consultant positions, both rebuttal addendums, and the operator-requested deeper-debate round (`planning/claude.md`, `planning/codex.md`).
- Live `GET /v1/schema` and `GET /v1/openapi.json`, fetched independently by both consultants during the debate rounds.

## Findings

- `integrations/lens/README.md:29-35` presents `/agent/*` as the current agent API surface.
- `integrations/lens/config.yaml` declares `auth.base_path: /agent`, `base_urls.prod: https://lens.example.com`, `required_scopes: [annotations.read, annotations.resolve]`.
- `integrations/_internal/auth.ts:40-53` posts to `${baseUrl}${basePath}/session/exchange` and hard-requires `agentToken` in the response; `grantedScopes` handling is already tolerant (missing array → empty). This is the seam the declarative extension modifies.
- `integrations/lens/shared.ts:62-69` builds an exchange payload of `projectId`, `projectApiKey`, `requestedScopes`, `ttlSec`; deployed Lens expects `apiKey`, optional `requestedScopes`, optional `ttlSec`.
- `integrations/docs/integration-contract.md` states runner-managed session exchange fires before every command except `doctor` when `auth` is declared, and that `buildExchangePayload` is the existing per-integration hook precedent — the seam the decision extends.
- `integrations/docs/app-api-contract.md` mandates `session/exchange` + `agentToken` for consumable apps; it stays untouched per the operator lock. The live Lens OpenAPI info text itself documents the intentional divergence.
- Live OpenAPI (fetched by both consultants): the `ApiScope` enum includes `annotations.resolve`; `PATCH /v1/projects/{projectId}/annotations/{annotationId}` requires `annotations.resolve`; `GET /v1/projects/{projectId}` requires `projects.read`; the token response is `{token, expiresAt, kind, grantedScopes, ...}`; project/annotation response fields are snake_case; the annotations list is a bounded `{annotations: [...]}` with no `pageInfo`.
- `.env.example` currently lists only `LENS_PROJECT_API_KEY_LOCAL` and `LENS_PROJECT_API_KEY_PROD` for Lens; project-id vars and partner-key vars are absent (confirmed by Codex's read; supersedes the earlier permission-denied hedge).
- The secret-env verifier (`.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts` + `verify-secret-env-index-shared.ts`) enforces exact set equality between `.env.example` keys and the union of five declared-name lanes; `extraInExample` fails the same as `missingFromExample`. The only integration lane collects `profiles.*.credentials.api_key_env` — nothing collects `settings.project_id_env`. The verifier documents its own extension seam in-file: "new credential-resolution mechanism => add a reader + a coverage row". Two existing lanes (`deployAccounts`, `frameworkDefaultSecrets`) are declaration registries, not code consumers.

Operator-locked decisions (grill, 2026-07-02):

1. Full runtime migration is in scope for this issue — docs must describe working commands.
2. Both credential sets documented: `LENS_PARTNER_API_KEY_*` (partner, `lenspp_...`) and `LENS_PROJECT_ID_*` + `LENS_PROJECT_API_KEY_*` (project, `lenspk_...`).
3. Divergence note lives in the Lens README only; `app-api-contract.md` untouched.
4. Implementation re-verifies every documented route/field/scope against live `/v1/schema` and `/v1/openapi.json` before docs ship.
5. Verification is a full production smoke of all four commands, including `resolve` against an operator-provided test annotation.
6. The partner API key is a docs-defined bootstrap/automation credential; runner commands keep consuming only the project pair.

## Judge Synthesis

Both consultants independently chose the same architecture, so synthesis tuned details rather than choosing between designs. Judged outcomes:

- **Fork A (adapter mechanism) — converged, adopted.** Declarative optional `auth.exchange_path` and `auth.token_field`, validated in `integrations/_internal/config.ts`, read by `exchangeAgentSession` with generic defaults. Semantics settled in the deeper-debate round: `exchange_path` is **relative to `auth.base_path`** — request URL `${baseUrl}${basePath}${exchangePath}`, default `/session/exchange` — because the live exchange code already composes that shape (smallest diff) and Lens config avoids repeating `/v1`. `token_field` defaults to `agentToken`. `buildExchangePayload` stays the request-body hook; the internal `ctx.agentToken` property keeps its name. Rejected alternatives: a `parseExchangeResponse` module hook (code where two strings of data suffice), a full exchange override (forks the runner-owned auth invariant), and command-local exchange (bypasses the "auth before every non-doctor command" contract).
- **Fork B (pull width) — converged, adopted.** `pull` stays annotations-only, preserving the artifact contract at `.temp/integrations/lens/<project-id>/annotations.latest.{json,md}`. `/pages` and `/export?format=md` are documented in the README as direct API surface an agent can call with a bearer token. Widening the runtime was YAGNI with no operator-locked need.
- **Scopes — Codex right, Claude's original claim disproven and conceded.** The seed-era claim that `annotations.resolve` was retired is false against the live OpenAPI. Config requests `[projects.read, annotations.read, annotations.resolve]`. This brief's earlier contrary lines (resolve via `annotations.write`; "`annotations.resolve` appears nowhere") are repaired throughout this rewrite.
- **Response shapes — Codex's findings adopted.** Snake_case field mapping at the response boundary (or deliberate retyping) and removal of the dead cursor-pagination loop are first-class checklist items, frozen by tests.
- **Env contract — converged on mechanism; scope decided in favor of the operator lock.** Both consultants ended on the same rule: no fake profile, no `resolveSecret` literal stuffing, no `frameworkDefaultSecrets` appeasement; the verifier's own in-file seam ("add a reader + a coverage row") is the honest path. Decision: this issue **adds the honest verifier lanes** rather than narrowing lock #2 to README prose. Rationale: `LENS_PROJECT_ID_*` are real runtime inputs (via `settings.project_id_env`) that must enter `.env.example` and cannot today — a settings-env reader is needed regardless; once that seam is exercised, declaring the partner bootstrap pair through an explicit declaration surface is marginal work that fully honors "root `.env` documentation defines both credential sets". README-prose-only remains the recorded fallback if implementation finds the declaration surface disproportionate — taking it requires explicit operator sign-off as a narrowing of lock #2.
- **Docs-only fallback — agreed by both sides.** It is a blocked-work escape hatch under the blocked-work rule, never a competing plan.

## Decision

1. **Adapter mechanism:** optional `auth.exchange_path` (relative to `base_path`, default `/session/exchange`) and `auth.token_field` (default `agentToken`) in the integration config schema; Lens declares `exchange_path: /auth/token`, `token_field: token` under `base_path: /v1`. Generic defaults preserve the existing contract byte-for-byte; tests prove it.
2. **Pull width:** annotations-only; pages/export documented as direct API surface.
3. **Scopes:** `required_scopes: [projects.read, annotations.read, annotations.resolve]`, re-verified against the live OpenAPI at implementation time.
4. **Response contract:** map or retype snake_case fields at the boundary; delete the dead pagination loop.
5. **Env contract:** add a secret-env verifier reader for integration `settings.*_env` names (declares `LENS_PROJECT_ID_*`) plus an explicit declaration surface and reader for docs-defined bootstrap credentials (declares `LENS_PARTNER_API_KEY_*`), each with its coverage row; then reconcile `.env.example` with both credential sets and partner-vs-project comments. Fallback (requires operator sign-off): partner vars stay README-prose-only.
6. **README shape:** operator-first ordering — Commands → Required Env Vars → How agents reach Lens (base URL, discovery chain, token exchange, bearer rule, scopes) → Credential bootstrap (reveal-once semantics) → Old→new mapping table → Divergence note → Artifacts → Write guard → CSP sections preserved verbatim.

## Detailed Checklist

- [ ] Workstream 1 — Live contract verification (gates everything else)
  - [ ] Fetch live `GET /v1/schema` and `GET /v1/openapi.json`; snapshot the OpenAPI document as implementation reference.
  - [ ] Cross-check every route, request field, response field, and scope name the docs and code will use; pin the scope catalog (expected per current OpenAPI: `projects.read`, `annotations.read`, `annotations.resolve`, `annotations.write`, `annotations.delete`, `pages.read`, `export.read`, key-management and partner scopes).
  - [ ] Confirm whether `/v1/auth/token` grants key-management scopes to a partner API key (affects bootstrap wording only).
- [ ] Workstream 2 — Declarative auth extension (generic infrastructure)
  - [ ] `integrations/_internal/config.ts`: validate optional `auth.exchange_path` / `auth.token_field` (non-empty strings, leading-slash path) per existing unknown-field discipline.
  - [ ] `integrations/_internal/auth.ts`: compose `${baseUrl}${basePath}${exchangePath}` with default `/session/exchange`; read the configured token field with default `agentToken`; error messages name the configured path/field.
  - [ ] Keep `buildExchangePayload` as the request-body hook and `ctx.agentToken` as the internal property name.
  - [ ] Tests in `integrations/tests/runner.test.ts` prove generic behavior is unchanged when the new fields are absent (constructed URL and required field asserted with defaults).
- [ ] Workstream 3 — Lens runtime migration
  - [ ] `integrations/lens/config.yaml`: prod base URL → `https://tamdoma-lens-api-production.withered-silence-050f.workers.dev`, `base_path: /v1`, `exchange_path: /auth/token`, `token_field: token`, `required_scopes: [projects.read, annotations.read, annotations.resolve]`; local base URL re-checked against the local Lens dev server's actual contract (document the requirement if local still speaks `/agent`).
  - [ ] `integrations/lens/shared.ts`: exchange payload → `{ apiKey, requestedScopes, ttlSec }` (drop `projectId` from the payload; project id still resolves artifact dir and routes); response types mapped or retyped for snake_case fields (`primary_host`, `open_count`, `page_url`, `page_title`, `target_type`, `target_json`, `created_at`, `updated_at`, `resolved_at`) before artifact writers consume them.
  - [ ] `commands/doctor.ts`: probe `/v1/schema` credential-tolerantly; report the `openapi` field; keep clean-environment behavior (env + session steps report missing credentials without crashing).
  - [ ] `commands/project.ts`: `GET /v1/projects/{projectId}`.
  - [ ] `commands/pull.ts`: `GET /v1/projects/{projectId}/annotations`; remove the `pageInfo.nextCursor` pagination loop (live list is bounded); artifacts still land at `.temp/integrations/lens/<project-id>/annotations.latest.{json,md}`.
  - [ ] `commands/resolve.ts`: `PATCH /v1/projects/{projectId}/annotations/{annotationId}` with `{"status":"resolved"}`; write guard (`--confirmed-by-user true`, single `--id`) preserved.
  - [ ] `integrations/tests/lens.test.ts` freezes the migrated routes, payload shape, and response mapping.
  - [ ] `bun run hooks:typecheck` passes; `bun run integrations:verify` passes.
- [ ] Workstream 4 — Documentation rewrite
  - [ ] Rewrite `integrations/lens/README.md` per Expected Behavior 1–7 in the Decision's ordering; `/pages` and `/export` documented as direct API surface; command list carries the verified-against-production statement.
  - [ ] Preserve CSP Requirements section and `CSP-REMEDIATION.md` link unchanged.
  - [ ] No secrets, passwords, or reveal-once plaintext values in any doc; reveal-once wording explicit that `oneTimePassword`/`oneTimeApiKey` cannot be re-read.
- [ ] Workstream 5 — Env contract
  - [ ] Add a verifier reader collecting integration `settings.*_env` names (covers `LENS_PROJECT_ID_LOCAL/PROD`) plus its `LIVE_COVERAGE_EXPECTATIONS` row, per the verifier's in-file maintenance note.
  - [ ] Add an explicit declaration surface + reader + coverage row for docs-defined bootstrap credentials (covers `LENS_PARTNER_API_KEY_LOCAL/PROD`); no fake profiles, no `resolveSecret` literals, no `frameworkDefaultSecrets` stuffing. If this proves disproportionate, stop and get operator sign-off for the README-prose-only fallback before shipping.
  - [ ] Reconcile `.env.example`: add `LENS_PROJECT_ID_*` and `LENS_PARTNER_API_KEY_*` with partner-vs-project comments; `bun run validators:verify-secret-env-index` passes.
- [ ] Workstream 6 — Reference index and verification
  - [ ] Update the `integrations/lens/README.md` row purpose text in `.claude/docs/reference-index.md`; sweep rows for `integrations/_internal/auth.ts` (mention configurable exchange path/field) and `integrations/lens/*` for drift.
  - [ ] Production smoke: `doctor`, `project`, `pull` with real prod credentials; `resolve` against the operator-provided test annotation; record outcomes (no secrets, annotation id noted) in the implementation review addendum.
  - [ ] Regression: clean-environment `doctor` behavior still matches the README's description; pull artifact paths unchanged; generic exchange defaults proven unchanged; `bun test integrations/tests/runner.test.ts integrations/tests/lens.test.ts` passes.

## Acceptance Criteria

- README explains the production base URL and the exact discovery chain (`GET /v1/schema` → `GET /v1/openapi.json`).
- Concrete `POST /v1/auth/token` example with `apiKey`, `requestedScopes`, `ttlSec`, naming the returned `token`; bearer rule stated.
- Old `/agent/*` → `/v1` mapping table present.
- Credential bootstrap chain documented end-to-end with reveal-once semantics.
- Env docs define both credential sets, distinguish `lenspp_...` from `lenspk_...`, and never present them as interchangeable; `verify-secret-env-index` passes with both sets declared through honest reader lanes (or the operator has explicitly approved the README-prose-only fallback for partner vars).
- Divergence from the generic app API contract described in the Lens README only, without making Lens framework-aware.
- Config and docs carry the live scope set `[projects.read, annotations.read, annotations.resolve]`; resolve is documented and implemented as `PATCH` requiring `annotations.resolve`; every scope name matches the live OpenAPI fetched during implementation.
- Runner types/artifacts consume the live snake_case response fields correctly; `pull` has no dead pagination loop.
- All four runner commands work against production Lens, proven by the full prod smoke including `resolve`.
- The generic exchange contract still works for non-Lens integrations: with `exchange_path`/`token_field` absent, the constructed URL and required response field are byte-identical to today, proven by tests.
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
- `integrations/lens/commands/pull.ts`
- `integrations/_internal/auth.ts`
- `integrations/_internal/config.ts`
- `integrations/docs/app-api-contract.md`
- `integrations/docs/integration-contract.md`
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts`
- `.env.example` (read during the Codex pass; read-denied to the Claude session)

## Doc/Code Tensions

- `integrations/lens/README.md` teaches `/agent/*` as current; deployed Lens serves `/v1/schema` + `/v1/openapi.json`. Confirmed stale against the live discovery endpoints.
- `integrations/lens/config.yaml` `auth.base_path: /agent` and `base_urls.prod: https://lens.example.com` diverge from the deployed base URL and `/v1` surface. Confirmed in the live config file.
- `integrations/_internal/auth.ts` requires `agentToken` and posts to `/session/exchange`; Lens returns `token` from `/v1/auth/token`. Confirmed in live code — resolved by the declarative auth extension in `## Decision`.
- `integrations/lens/shared.ts` exchange payload (`projectId`, `projectApiKey`) diverges from the Lens token-exchange payload (`apiKey`). Confirmed in live code.
- `integrations/docs/app-api-contract.md` mandates `agentToken` for consumable apps; deployed Lens diverges by design (the live OpenAPI info text documents the divergence). Per operator lock the generic doc stays untouched and the Lens README records the adapter mapping.
- The seed's claim that `annotations.resolve` was retired is disproven: the live OpenAPI scope catalog includes `annotations.resolve` and `PATCH .../annotations/{annotationId}` requires it. This brief's earlier contrary expected-behavior and acceptance lines were repaired during planning synthesis.
- Live `GET /v1/openapi.json` shows project and annotation response fields are snake_case while the current runner types and markdown builder expect camelCase — resolved by the boundary-mapping decision.
- Live annotations list returns bounded `{annotations: [...]}` with no `pageInfo`; `integrations/lens/commands/pull.ts`'s cursor loop is dead code against production — resolved by the pagination-removal decision.
- `.env.example` lists only `LENS_PROJECT_API_KEY_LOCAL/PROD` for Lens; project id vars and partner key vars are absent, and the secret-env verifier's exact-set-equality rule blocks adding either without a new reader lane — resolved by the env-contract decision.

## Addendum Log

- 2026-07-02: Issue imported from seed `issues/open/lens-api-docs.md` via consult-issue portable seed import; planning brief seeded, state `P-draft`.
- 2026-07-02: Grill round 1 — operator locked full runtime migration, both env credential sets, README-only divergence note, and live re-verification.
- 2026-07-02: Grill round 2 — operator locked full prod smoke including resolve and asked for grounding on partner-key necessity.
- 2026-07-02: Grill round 3 — operator locked partner key as docs-defined bootstrap credential, runtime-unused.
- 2026-07-02: Both independent positions, both rebuttal addendums, and an operator-requested deeper-debate round completed; state `P-synth`.
- 2026-07-02: Planning synthesis (Claude) — Fork A resolved as relative `auth.exchange_path` + `auth.token_field` with generic defaults; Fork B resolved annotations-only; scopes corrected to the live `[projects.read, annotations.read, annotations.resolve]`; snake_case/no-pagination migration items and test-freeze items adopted from Codex; env contract resolved by adding honest verifier reader lanes for both credential sets, with README-prose-only recorded as an operator-sign-off fallback.
