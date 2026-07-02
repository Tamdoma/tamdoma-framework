# Implementation Plan

## Inherited Intent Snapshot

- Requested change: Migrate the framework-side Lens integration (README, config, auth exchange, four runner commands, tests, env contract) from the retired `/agent/*` surface to the deployed `/v1` API at `https://tamdoma-lens-api-production.withered-silence-050f.workers.dev`, with a full docs rewrite.
- Execution outcome sought: `bun run integration lens doctor|project|pull|resolve` works against production Lens, and the README alone teaches an operator or agent the live discovery chain, token exchange, credential bootstrap, and command usage.
- Why this implementation matters now: Every framework-owned Lens surface still encodes the dead `/agent/*` contract; the commands are broken against production and the docs actively mislead.
- Constraints and exclusions: No Lens production API changes from this repo; no secrets or reveal-once values in docs or committed artifacts; Lens stays framework-unaware; `/agent/*` appears only in the historical mapping table; `integrations/docs/app-api-contract.md` untouched; no partner-key-consuming runner command; no `pull` widening to pages/export.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Concretely: two optional config fields resolved at one point, boundary mappers instead of retyping, deletion of the dead pagination loop, and readers on the verifier's own documented extension seam.
- Execution trigger: Implementation synthesis approved by the operator (`I-ready`).

## Implementation Scope

- `integrations/_internal/types.ts`, `integrations/_internal/config.ts`, `integrations/_internal/auth.ts` — optional `auth.exchange_path` / `auth.token_field` with generic defaults, resolved inside `exchangeAgentSession`.
- `integrations/lens/config.yaml` — prod base URL, `base_path: /v1`, exchange fields, live scopes, partner-var declaration key.
- `integrations/lens/shared.ts` — exchange payload, project-scoped route helper, raw response types + boundary mappers (snake_case → existing camelCase artifact types, `target_json` parsing, `target_type` union widened with `page`).
- `integrations/lens/commands/doctor.ts`, `project.ts`, `pull.ts`, `resolve.ts` — `/v1` project-scoped route migration; pagination removal; PATCH resolve.
- `integrations/tests/runner.test.ts`, `integrations/tests/lens.test.ts` — generic-default freeze plus full Lens re-fixture.
- `integrations/lens/README.md` — full rewrite in the planning-decided ordering; CSP sections preserved verbatim.
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`, `verify-secret-env-index-shared.ts`, `verify-secret-env-index-self-test.ts`, `.env.example` — two new honest reader lanes + coverage rows + self-test + example reconciliation.
- `.claude/docs/reference-index.md` — drifted row purpose text.

## Pinned Live Contract Facts

Facts pinned from live `GET /v1/schema` / `GET /v1/openapi.json` during the consultation rounds (both consultants fetched independently; Codex's rebuttal-time check pinned the last three). Step 0 re-verifies all of them before any code lands and records drift in `## Doc/Code Tensions`.

1. Discovery: `GET /v1/schema` (response carries an `openapi` field pointing at the spec); OpenAPI at `GET /v1/openapi.json`.
2. Exchange: `POST /v1/auth/token` with `{ apiKey, requestedScopes?, ttlSec? }`, returning `{ token, expiresAt, kind, grantedScopes, ... }`. The `token`/`agentToken` divergence is integration-owned mapping per the OpenAPI's own info text.
3. Scopes: `ApiScope` includes `projects.read`, `annotations.read`, `annotations.resolve` (plus write/delete/pages/export/key-management scopes); `GET /v1/projects/{projectId}` requires `projects.read`; annotation list requires `annotations.read`; `PATCH /v1/projects/{projectId}/annotations/{annotationId}` requires `annotations.resolve`.
4. Project read returns a wrapped `{ project: {...} }` object with snake_case fields (`primary_host`, `open_count`, ...).
5. Annotations list returns bounded `{ annotations: [...] }` — no `pageInfo`, no cursor; it supports `status` and `url` query filters but not the old `limit` param.
6. Annotation fields are snake_case (`page_url`, `page_title`, `target_type`, `target_json`, `created_at`, `updated_at`, `resolved_at`); `target_json` is a JSON-encoded string; `target_type` allows `element`, `text`, and `page`.
7. Resolve PATCH returns the generic `Ok` schema, not the old `{ ok, annotationId, status, alreadyResolved? }` payload.

## Non-Goals

- No Lens app changes; no changes to `integrations/docs/app-api-contract.md` (divergence note lives in the Lens README only).
- No partner-key-consuming runner command; `LENS_PARTNER_API_KEY_*` stays docs-defined and runtime-unused.
- No `pull` widening: `/pages` and `/export?format=md` are documented as direct API surface only.
- No artifact-format migration: `annotations.latest.json` / `annotations.latest.md` keep the existing camelCase internal shape; the only observable field-value change is that `target.type` may now carry `page`, documented in the README mapping table.
- No committed live-API dump: pinned contract facts live in this plan and the review addendum, not as a stored OpenAPI snapshot file.
- No generic parser/exchange-override hook; no verifier broadening beyond the two declared Lens env lanes; no fallback runtime path for `/agent`.

## Deliverables

- Declarative auth extension in `_internal` with generic defaults proven byte-identical by tests.
- Migrated Lens config, shared module (mappers + route helper), and four commands working against production `/v1`.
- Fully re-fixtured `lens.test.ts` and extended `runner.test.ts`.
- Rewritten Lens README per planning Decision 6 ordering, CSP preserved verbatim.
- Two honest secret-env verifier reader lanes (integration settings envs; documented credential envs) with coverage rows and self-test entries; reconciled `.env.example`.
- Updated reference-index rows; recorded production smoke evidence (secret-free) in `## Review Addendum`.

## Risks

1. **Pinned-fact drift (highest, gates all code).** The seven pinned facts trace to consultation-time fetches; production may have moved. Mitigation: Step 0 re-fetches `/v1/schema` + `/v1/openapi.json`, diffs against `## Pinned Live Contract Facts`, and records any drift in `## Doc/Code Tensions` before the affected step runs.
2. **Artifact contract drift.** Retyping instead of boundary-mapping would change `annotations.latest.json` field names for downstream consumers; unparsed `target_json` or a rejected `target_type: page` would crash `pull` on valid production data. Mitigation: mappers into the existing camelCase types; union widened deliberately; pull test markdown assertions double as artifact regression.
3. **Generic-path regression.** `exchangeAgentSession` serves the runner and doctor's diagnostic exchange; wrong defaults break every future auth integration. Mitigation: the existing runner test asserting `https://demo.example.com/agent/session/exchange` must pass unmodified; new tests cover configured and rejected field values.
4. **Verifier coupling.** The new readers change a framework-wide validator; a wrong reader breaks every secret-env check. Mitigation: readers parse only their declared shapes (`settings.*_env` string/per-profile-map; `settings.documented_credential_envs` string array — no broad settings sweep); self-test coverage first, live run second; exact-set equality keeps failures loud. `.env.example` and reader changes land in the same slice or the verifier fails intentionally.
5. **Local profile honesty.** `base_urls.local: http://127.0.0.1:8787` presumes a local Lens serving `/v1`; if it still serves `/agent`, fixing prod silently breaks local. Mitigation: verify the local dev server contract or document the requirement (and prod-only smoke) in the README; no compatibility fallback.
6. **Prod smoke is a real production write.** `resolve` mutates live data and requires real credentials plus an operator-provided disposable annotation id. Mitigation: write guard mandatory; annotation id recorded (secret-free) in `## Review Addendum`; without operator-provided credentials the smoke criterion is honestly reported as unmet, not simulated.

## Ordered Execution Structure

Each step is commit-sized and independently verifiable.

- **Step 0 — Live re-verification gate (blocks all code).**
  - Fetch live `GET /v1/schema` and `GET /v1/openapi.json`; diff every route, request field, response field, filter param, and scope name against `## Pinned Live Contract Facts`.
  - Record confirmations/drift in `## Doc/Code Tensions`; if a pinned fact drifted, update the affected step before executing it.
  - Confirm whether `/v1/auth/token` grants key-management scopes to a partner API key (bootstrap wording only).
  - Check the local Lens dev server contract for `base_urls.local` (Risk 5).
- **Step 1 — Generic auth extension.**
  - `integrations/_internal/types.ts`: add `exchange_path?: string; token_field?: string` to `IntegrationAuthConfig`.
  - `integrations/_internal/config.ts` `validateAuth`: validate both when present (non-empty strings via `ensureString`; leading-slash check on `exchange_path`); absent fields stay absent.
  - `integrations/_internal/auth.ts`: resolve `exchangePath = config.auth?.exchange_path ?? '/session/exchange'` and `tokenField = config.auth?.token_field ?? 'agentToken'` inside `exchangeAgentSession` (single resolution point covering both call sites — runner and doctor); fetch `${baseUrl}${basePath}${exchangePath}`; require a non-empty string at `data[tokenField]`; error messages name the configured path and field. Return value keeps the `agentToken` property name; `payload` and tolerant `grantedScopes` handling unchanged.
  - `integrations/tests/runner.test.ts`: existing default-URL assertion passes unmodified; add cases for configured `exchange_path`/`token_field` and for validation rejections (empty string, missing leading slash).
- **Step 2 — Lens config + shared module.**
  - `integrations/lens/config.yaml`: `base_urls.prod: https://tamdoma-lens-api-production.withered-silence-050f.workers.dev`, `base_path: /v1`, `exchange_path: /auth/token`, `token_field: token`, `required_scopes: [projects.read, annotations.read, annotations.resolve]`; `base_urls.local` per Step 0's finding; add `settings.documented_credential_envs: [LENS_PARTNER_API_KEY_LOCAL, LENS_PARTNER_API_KEY_PROD]`.
  - `integrations/lens/shared.ts`: `buildLensExchangePayload` → `{ apiKey, requestedScopes, ttlSec: 900 }` (drop `projectId` from the payload; `getLensProjectId` and `resolveLensArtifactId` stay for routes and artifact scoping); add a project route helper building `` `/projects/${encodeURIComponent(projectId)}` ``; define raw snake_case response interfaces beside `parseLensProject` / `parseLensAnnotation` mappers into the existing camelCase `LensProject`/`LensAnnotation` types; parse `target_json` once in the mapper with boundary-grade strictness; widen the target type union to `element | text | page`. `buildLensMarkdown` / `writeLensArtifacts` untouched.
- **Step 3 — Commands + Lens tests.**
  - `project.ts`: `GET /projects/{projectId}` via the route helper; unwrap the pinned `{ project }` wrapper through `parseLensProject`.
  - `pull.ts`: single `GET /projects/{projectId}/annotations` with `status`/`url` query params (drop `limit`); delete the cursor loop and `pageInfo` type entirely; map each annotation through `parseLensAnnotation`; artifacts still land at `.temp/integrations/lens/<project-id>/annotations.latest.{json,md}`.
  - `resolve.ts`: `PATCH /projects/{projectId}/annotations/{annotationId}` with `{"status":"resolved"}`; response typed as the generic `Ok` shape (drop `annotationId`/`status`/`alreadyResolved` expectations; report the id from the command input); `--confirmed-by-user true` + single `--id` write guard untouched.
  - `doctor.ts`: probe `/schema` under `/v1` credential-tolerantly; report the `openapi` field; replace the hardcoded `'GET /agent/schema responded successfully.'` detail string; keep its existing diagnostic catch pattern local — project/pull/resolve keep failing with structured HTTP context through `describeHttpError`.
  - `integrations/tests/lens.test.ts`: re-fixture the context, exchange-URL assertion (`/v1/auth/token`), single bounded annotations response (pagination test deleted), snake_case fixtures through the mappers, PATCH-resolve assertion, `target_type: page` case.
- **Step 4 — README rewrite.**
  - `integrations/lens/README.md` in the Decision 6 ordering: Commands → Required Env Vars (both credential sets, `lenspp_` vs `lenspk_`) → How agents reach Lens (base URL, discovery chain, token exchange example naming `token`, bearer rule, scopes) → Credential bootstrap (reveal-once semantics explicit) → Old `/agent/*` → `/v1` mapping table (documenting `target.type: page` in the field mapping) → Divergence note (`session/exchange`/`agentToken` vs `/v1/auth/token`/`token`, integration-owned) → Artifacts → Write guard → CSP Requirements section and `CSP-REMEDIATION.md` link preserved verbatim.
  - `/pages` and `/export?format=md` documented as direct API surface with a bearer token.
  - Every route/field/scope statement traces to a Step-0-verified pinned fact.
- **Step 5 — Env contract.**
  - `verify-secret-env-index-shared.ts` + `verify-secret-env-index.ts`: extend `DeclaredNameSources`/`CoverageExpectation` and `collectDeclaredNames` with two readers — (a) integration settings env names: collect values of `settings` keys ending `_env` from active integration configs, handling both shapes `getLensProjectId` accepts (plain string and per-profile map); (b) documented credential envs: collect only the `settings.documented_credential_envs` string array. No broader settings sweep.
  - Add one `LIVE_COVERAGE_EXPECTATIONS` row per lane (`LENS_PROJECT_ID_LOCAL/PROD`; `LENS_PARTNER_API_KEY_LOCAL/PROD`) per the in-file maintenance note.
  - `verify-secret-env-index-self-test.ts`: entries covering both readers, both value shapes, and rejection of malformed declarations.
  - `.env.example`: add `LENS_PROJECT_ID_LOCAL/PROD` and `LENS_PARTNER_API_KEY_LOCAL/PROD` with partner-vs-project comments — same slice as the readers; `bun run validators:verify-secret-env-index` passes.
- **Step 6 — Reference index, verification, smoke.**
  - `.claude/docs/reference-index.md`: update the Lens README row; sweep `integrations/_internal/auth.ts` (mention configurable exchange path/field) and `integrations/lens/*` rows for drift.
  - Run `bun run hooks:typecheck`, `bun test integrations/tests/runner.test.ts integrations/tests/lens.test.ts`, `bun run integrations:verify`, `bun run validators:verify-secret-env-index`.
  - Operator-gated production smoke: `doctor`, `project`, `pull`, then `resolve` against the operator-provided disposable annotation; outcomes recorded secret-free (annotation id noted) in `## Review Addendum`.

## Review Addendum

Pending.

## Regression Checklist

- [ ] Generic exchange defaults byte-identical: existing runner test asserting `https://demo.example.com/agent/session/exchange` and required `agentToken` field passes unmodified.
- [ ] Registry/config validation unchanged for non-Lens integrations (unknown-root-field rejection, auth-requires-profiles, base_urls cross-checks, `buildExchangePayload` requirement).
- [ ] `annotations.latest.json` / `.md` keep the existing camelCase shape and artifact paths; only `target.type` gains the `page` value.
- [ ] Clean-environment `doctor` still reports missing credentials without crashing, matching the new README's description.
- [ ] Write guard (`--confirmed-by-user true`, single `--id`) still gates `resolve`.
- [ ] `describeHttpError` structured failures preserved in project/pull/resolve; doctor's local diagnostic catches not spread further.
- [ ] Secret-env verifier still passes for all non-Lens lanes; self-test passes.
- [ ] CSP Requirements section and `CSP-REMEDIATION.md` link byte-identical in the rewritten README.
- [ ] No secrets, passwords, or reveal-once plaintext values in any committed file.

## Rollout Notes

- Steps land in order; Step 0 findings can amend later steps but nothing ships code before Step 0 is recorded.
- Steps 1–3 leave the repo green at each commit (typecheck + both test files).
- Step 5's `.env.example` and reader changes are one atomic slice — splitting them intentionally fails the verifier.
- The production smoke needs operator-provided credentials and a disposable annotation id; if unavailable, record the smoke as honestly unmet in `## Review Addendum` and keep the issue out of `C-ready` rather than simulating evidence.
- Fallback (requires explicit operator sign-off, recorded here before shipping): partner vars stay README-prose-only and the `documented_credential_envs` lane is dropped — a narrowing of operator lock #2.

## Done Means

All four `bun run integration lens` commands work against production Lens, the README teaches the live `/v1` contract end-to-end with `/agent/*` only in the mapping table, both credential sets pass the secret-env verifier through honest reader lanes, and every verification command plus the recorded prod smoke is green.

## Grounding Anchors

- `integrations/_runner.ts`
- `integrations/_internal/auth.ts`
- `integrations/_internal/config.ts`
- `integrations/_internal/types.ts`
- `integrations/lens/config.yaml`
- `integrations/lens/shared.ts`
- `integrations/lens/commands/doctor.ts`
- `integrations/lens/commands/project.ts`
- `integrations/lens/commands/pull.ts`
- `integrations/lens/commands/resolve.ts`
- `integrations/tests/lens.test.ts`
- `integrations/tests/runner.test.ts`
- `integrations/docs/integration-contract.md`
- `integrations/docs/app-api-contract.md`
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts`
- `.env.example` (read during the Codex passes; read-denied to the Claude session)
- Live `GET /v1/schema` and `GET /v1/openapi.json` (fetched by Codex during position and rebuttal passes)

## Doc/Code Tensions

- `resolve.ts` expects `{ ok, annotationId, status, alreadyResolved? }`; live resolve PATCH returns the generic `Ok` schema (pinned fact 7) — resolved by retyping the resolve response in Step 3.
- `pull.ts` sends a `limit=200` query param and runs a `pageInfo.nextCursor` loop; the live list is bounded, supports only `status`/`url` filters, and has no cursor (pinned facts 5) — resolved by the single-request rewrite in Step 3.
- Runner types accept `target_type: text | element` with an object `target`; live allows `page` and delivers `target_json` as a JSON-encoded string (pinned fact 6) — resolved by the mapper + union widening in Step 2.
- `doctor.ts` types the schema probe `{ apiVersion: string }` and hardcodes a `/agent` detail string; live `/v1/schema` carries an `openapi` field (pinned fact 1) — resolved in Step 3.
- All remaining `/agent`-era tensions inherited from `planning/plan.md` `## Doc/Code Tensions` stand as recorded there; Step 0 re-verification appends confirmations or drift here before code lands.

## Addendum Log

- 2026-07-02: Scaffold created at issue import; content pending planning approval.
- 2026-07-02: Implementation synthesis (Claude) — both independent positions and both rebuttals judged; converged architecture adopted (single-point auth resolution, boundary mappers, project-scoped route helper, honest verifier lanes); Codex's live-pinned facts (project wrapper, `status`/`url`-only filters, generic `Ok` resolve response, `target_json`/`target_type: page`) promoted into `## Pinned Live Contract Facts`; Claude's Step-0 hard gate retained as a re-verification diff instead of a committed OpenAPI dump; partner declaration surface fixed as `settings.documented_credential_envs` with strictly-shaped readers per Codex's scoping demand.
