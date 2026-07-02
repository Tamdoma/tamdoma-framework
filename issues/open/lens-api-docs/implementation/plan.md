# Implementation Plan

Status: Complete — credentialed production smoke ran 2026-07-02 (evidence in `## Review Addendum`); issue advanced to `C-ready`.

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

Implementation pass evidence (2026-07-02, worktree `issues/worktrees/lens-api-docs`):

- Step 0 gate: all seven pinned facts re-verified against live `GET /v1/schema` + `GET /v1/openapi.json` — no drift (details in `## Doc/Code Tensions`).
- `bun run hooks:typecheck` clean; `bun test integrations/tests/runner.test.ts integrations/tests/lens.test.ts` 41 pass / 0 fail (existing generic default-URL assertion `https://demo.example.com/agent/session/exchange` passes unmodified); `bun run integrations:verify` ok; `bun run validators:verify-secret-env-index -- --self-test` ok.
- Production smoke, partial: `bun run integration lens doctor --profile prod` ran against the live deployment without credentials — schema step green (`GET /v1/schema responded with apiVersion v1 (OpenAPI at /v1/openapi.json)`), env/session steps honestly reported missing `LENS_PROJECT_API_KEY_PROD`, exit code 1 as designed. This doubles as the clean-environment regression check.
- Resolved 2026-07-02: `.env.example` reconciliation — the file was read/write-denied to the implementing session, so the operator appended the six empty entries (`LENS_PROJECT_ID_LOCAL/PROD`, `LENS_PARTNER_API_KEY_LOCAL/PROD`, plus pre-existing undeclared settings-env consumers `SEO_SPIDER_SSH_HOST/USER` surfaced by the new reader lane) via a user-run shell command; worktree commit `b8b74fe5`. `bun run validators:verify-secret-env-index` now passes end to end (self-test + live).
- Resolved 2026-07-02: Credentialed production smoke — the operator minted a project key via the README bootstrap chain (master login → `GET /v1/projects` → ensure-on-read api-key) and placed `LENS_PROJECT_ID_PROD` + `LENS_PROJECT_API_KEY_PROD` into the worktree `.env` (never shown to the implementing session). All four commands ran green from the worktree against production:
  1. `doctor` — all four steps ok; session exchange succeeded with scopes `annotations.read, projects.read, annotations.resolve`.
  2. `project` — returned project `53b459e5-5990-44bd-ac5c-dbb7405946e2` ("DnD Energy", `dndenergy.com`, openCount 3) in the mapped camelCase shape.
  3. `pull` — 3 open annotations; both artifacts written under `.temp/integrations/lens/<project-id>/`; markdown grouped by page URL.
  4. `resolve` — operator chose disposable annotation `8e9d2954-00e8-4a91-88db-0807da9d7c67`; PATCH returned `{ok: true}`; a follow-up `pull` confirmed openCount dropped 3 → 2. Write guard exercised with `--confirmed-by-user true`.
  Cosmetic observation (no defect): live `target_json` payloads carry `kind`/`css_selector` keys, while the pre-existing `formatTargetSummary` looks for `selector`/`quote`, so the markdown "Target:" line falls back to "No target summary available"; the full target object is preserved intact in the JSON artifact. Recorded in `## Doc/Code Tensions`; behavior unchanged per plan scope.

### Review - Claude

- Last review date: 2026-07-02
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5, Claude Code)
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Addendum authored by: Claude
- Summary: Full contract review of the worktree branch (3 commits, 19 files) against this plan found no required fixes. Changed-file surface matches the plan scope plus the two recorded deviations (integration-contract.md sentence updates; operator-directed prod-only narrowing). Verification re-run fresh in the worktree this pass: `hooks:typecheck` clean, 42/42 tests, `integrations:verify` ok, `verify-secret-env-index` self-test + live ok. Generic `_internal` diffs inspected line-by-line — optional `exchange_path`/`token_field` preserve `/session/exchange`/`agentToken` defaults and the sole-profile default only fires when exactly one profile is declared (multi-profile integrations keep `local`). Resolve/doctor/project/pull match pinned facts 1, 4, 5, 7. Credentialed production smoke evidence above is complete and secret-free (ids only). Grounding Anchors and Doc/Code Tensions sections present and current; reference-index rows updated. Residual risks, none blocking: cosmetic `formatTargetSummary` key mismatch (candidate follow-up recorded above); partner-key scope ceiling still unverified live (explicitly deferred to `issues/open/lens-mint-project-key.md`).

#### Fix Checklist

- [x] None — no required fixes found this pass.

## Regression Checklist

- [x] Generic exchange defaults byte-identical: existing runner test asserting `https://demo.example.com/agent/session/exchange` and required `agentToken` field passes unmodified. (QA: assertion appears as unchanged context in the diff; 41/41 tests pass.)
- [x] Registry/config validation unchanged for non-Lens integrations (unknown-root-field rejection, auth-requires-profiles, base_urls cross-checks, `buildExchangePayload` requirement). (QA: pre-existing validation tests pass unmodified; `validateAuth` only adds two optional fields.)
- [x] `annotations.latest.json` / `.md` keep the existing camelCase shape and artifact paths; only `target.type` gains the `page` value. (QA: lens pull test asserts camelCase snapshot fields, `target_type: page` case, and unchanged artifact paths; `writeLensArtifacts` untouched.)
- [x] Clean-environment `doctor` still reports missing credentials without crashing, matching the new README's description. (QA: reran `bun run integration lens doctor --profile prod` credential-free — env/session steps report missing `LENS_PROJECT_API_KEY_PROD`, schema step green, exit 1 as designed.)
- [x] Write guard (`--confirmed-by-user true`, single `--id`) still gates `resolve`. (QA: `_runner.ts` and `lens/index.ts` `writeCommands: ['resolve']` untouched; `--id` requirement re-asserted in lens.test.ts.)
- [x] `describeHttpError` structured failures preserved in project/pull/resolve; doctor's local diagnostic catches not spread further. (QA: all commands route through `lensRequestJson` → `describeHttpError`; doctor's try/catch stays local.)
- [x] Secret-env verifier still passes for all non-Lens lanes; self-test passes. (QA partial: self-test passes and all coverage-expectation lanes assert; the live run intentionally failed on the global `.env.example` drift check until the operator appended the six entries on 2026-07-02 — full live run now passes, commit `b8b74fe5`.)
- [x] CSP Requirements section and `CSP-REMEDIATION.md` link byte-identical in the rewritten README. (QA: `cmp` of the `## CSP Requirements`-to-EOF slice against `git show HEAD:` — byte-identical.)
- [x] No secrets, passwords, or reveal-once plaintext values in any committed file. (QA: pattern scan of the full diff for key prefixes, bearer tokens, and long-entropy strings — only placeholder `lenspk_...` prose.)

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
- `integrations/docs/integration-contract.md` stated the exchange URL as fixed `${base_url}${base_path}/session/exchange`, that the secret-env index collects only `credentials.api_key_env`, and that settings env names "stay out of the secret index" — all three claims are made false by this issue's auth extension and verifier lanes. Resolved by minimally updating those three sentences in the same pass (documented deviation: the file was not in the plan's scope list, but leaving a framework contract doc factually wrong about surfaces this issue changes would recreate the misleading-docs problem the issue exists to fix).
- The new `settings.*_env` reader lane honestly surfaced two pre-existing undeclared consumers outside Lens: `SEO_SPIDER_SSH_HOST` and `SEO_SPIDER_SSH_USER` from `integrations/seo-spider/config.yaml`. They were added to the `integrationSettingsEnvs` coverage row; the operator's `.env.example` addition therefore needs six names, not four.
- Production smoke observation (2026-07-02): live annotation `target_json` objects carry `kind` and `css_selector` keys; the pre-existing `formatTargetSummary` in `integrations/lens/shared.ts` matches `selector` (element) and `quote` (text), so live element annotations render "No target summary available" in the markdown artifact. Not a migration defect — the summary logic predates this issue and the full target object survives in the JSON artifact — but a candidate follow-up if readable summaries matter.
- Step 0 re-verification (2026-07-02, implementation pass): all seven pinned facts confirmed against live `GET /v1/schema` and `GET /v1/openapi.json` — no drift. Additive finding: the annotations list also accepts `resolvedOn`/`resolvedFrom`/`resolvedTo`/`tzOffsetMinutes` filters beyond the pinned `status`/`url`; not used by `pull`, not a contract change. Bootstrap wording confirmed: `/v1/auth/token` narrows requested scopes to the key kind's ceiling (`annotations.read` always granted); `GET /v1/projects/{projectId}/api-key` is ensure-on-read requiring `keys.read` with plaintext revealed once in `oneTimeApiKey`; rotate requires `keys.manage`. Local dev server at `http://127.0.0.1:8787` was not running during Step 0, so the local `/v1` contract could not be live-verified — per Risk 5, the README documents that `base_urls.local` presumes a local Lens dev server serving `/v1` and that smoke verification is prod-only.

## Addendum Log

- 2026-07-02: Contract review (checked by agent: Claude; checker LLM: Claude Fable 5, claude-fable-5, Claude Code) — no findings; verification suite re-run green in the worktree; verdict merge-ready, awaiting operator approval; issue held at `C-ready`. Worktree `plan.md` copy synced byte-identical from the control root in the same pass to clear issue-folder drift.
- 2026-07-02: Credentialed production smoke completed (Claude + operator). Operator minted the project key via the documented bootstrap chain and placed both prod values in the worktree `.env`; `doctor`/`project`/`pull` green, `resolve` on operator-chosen disposable annotation `8e9d2954-00e8-4a91-88db-0807da9d7c67` confirmed by re-pull (openCount 3 → 2). One cosmetic observation recorded (live `target_json` uses `kind`/`css_selector`, so target summaries fall back — candidate follow-up issue, not a defect). Blocked status cleared; issue transitioned `I-ready` → `C-ready`.
- 2026-07-02: Scaffold created at issue import; content pending planning approval.
- 2026-07-02: Session handoff (pre-compaction save point). Current state: phase `I-ready`, Status: Blocked solely on the credentialed production smoke. Worktree `issues/worktrees/lens-api-docs` (branch `worktree-lens-api-docs`) carries three commits — `a7273a00` (full Steps 0–6 implementation, 17 files), `b8b74fe5` (operator-run `.env.example` reconciliation), `8ae415a2` (operator-directed prod-only narrowing: local profile removed, sole-declared-profile runner default, 8 files). All verification green in the worktree: typecheck, 42 tests, `integrations:verify`, `verify-secret-env-index` (self-test + live). QA reviewer pass: no defects; 9/9 regression items now ticked. Remaining to close this issue: operator puts `LENS_PROJECT_ID_PROD` + `LENS_PROJECT_API_KEY_PROD` into root `.env` (manual mint chain is documented in the README bootstrap section) and provides a disposable annotation id → run `doctor`/`project`/`pull`/`resolve` smoke → record secret-free evidence here → `transition issue lens-api-docs C-ready`. Related follow-up seeded at `issues/open/lens-mint-project-key.md` (partner-key-driven programmatic project-key minting; awaiting consult-issue import); operator intends to work that issue next and may prefer finishing this issue's smoke with a key minted by that command, or with the read-only legs only.
- 2026-07-02: Operator directive (post-implementation): Lens is prod-only — "the framework will always be attached to production." The pre-existing `local` profile was removed from `integrations/lens/config.yaml` (with `settings.project_id_env` collapsing to the plain string `LENS_PROJECT_ID_PROD` and `documented_credential_envs` to the single prod name). To keep bare commands working with one declared profile, `integrations/_internal/profiles.ts` now defaults to the sole declared profile before falling back to `local` (backward-compatible for all existing integrations; frozen by a new runner test). README, verifier coverage rows, `lens.test.ts` fixtures, and the `integration-contract.md` profile-selection sentence updated to match; Risk 5 (local profile honesty) is moot. The operator removed the three `*_LOCAL` Lens lines from `.env.example` via a user-run shell command; `bun run validators:verify-secret-env-index` passes end to end again (worktree commit `8ae415a2`). This narrows planning lock #2 to prod-only credential sets by operator instruction.
- 2026-07-02: Implementation pass (Claude) — Steps 0–6 executed in worktree `lens-api-docs` (commit `a7273a00`, 17 files); all seven pinned facts re-verified live with no drift; typecheck, 41 tests, `integrations:verify`, and verifier self-test green; QA reviewer pass returned no defects and ticked 8/9 regression items; issue held at `I-ready` (Status: Blocked) pending the operator `.env.example` slice and credentialed production smoke per Rollout Notes.
- 2026-07-02: Implementation synthesis (Claude) — both independent positions and both rebuttals judged; converged architecture adopted (single-point auth resolution, boundary mappers, project-scoped route helper, honest verifier lanes); Codex's live-pinned facts (project wrapper, `status`/`url`-only filters, generic `Ok` resolve response, `target_json`/`target_type: page`) promoted into `## Pinned Live Contract Facts`; Claude's Step-0 hard gate retained as a re-verification diff instead of a committed OpenAPI dump; partner declaration surface fixed as `settings.documented_credential_envs` with strictly-shaped readers per Codex's scoping demand.
