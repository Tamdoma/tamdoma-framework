# Position

Codex recommends treating this as a full Lens integration contract migration, with the runtime and README moving together and the generic app API contract staying unchanged. The current framework integration is not just stale prose: `integrations/lens/config.yaml` points production at `https://lens.example.com`, sets `auth.base_path: /agent`, and requests the old route family, while `integrations/_runner.ts` and `integrations/_internal/auth.ts` still perform runner-managed exchange at `${baseUrl}${basePath}/session/exchange` and store the resulting bearer value on `ctx.agentToken`. `integrations/lens/config.yaml`; `integrations/_runner.ts`; `integrations/_internal/auth.ts`

Fork A should be resolved with narrow declarative auth config extensions rather than a Lens-only full exchange override or command-local token exchange. The existing integration contract already makes `auth` the runner-managed HTTP session capability and already gives each auth integration one module hook, `buildExchangePayload`, for request-body differences; extending `auth` with optional exchange path and token response field settings keeps that same ownership model while preserving the default `session/exchange` plus `agentToken` behavior for future generic integrations. `integrations/docs/integration-contract.md`; `integrations/docs/app-api-contract.md`; `integrations/_internal/config.ts`; `integrations/_internal/types.ts`

The concrete shape I would synthesize is:

- Keep `auth.base_path` as the command route prefix and set Lens to `/v1`.
- Add optional `auth.exchange_path`, defaulting to `${base_path}/session/exchange`, with Lens declaring `/v1/auth/token`.
- Add optional `auth.token_field`, defaulting to `agentToken`, with Lens declaring `token`.
- Keep `grantedScopes` as the response field unless live verification disproves it; the production OpenAPI currently names `grantedScopes`.
- Keep the internal context property as `agentToken` for now; it represents the bearer token inside the runner even when the upstream response field is called `token`.

That is the smallest mechanism that explains the Lens divergence without making command handlers know how session exchange works. It also avoids making the Lens README the only place where the divergence exists; the live runner config would carry the machine-readable mapping, and the README would explain it in operator language.

Fork B should stay annotations-only for `pull`. The current command and artifact contract are annotation snapshots under `.temp/integrations/lens/<project-id>/annotations.latest.{json,md}`, and adding `/pages` rollups or `/export?format=md` would add new scopes, new response contracts, and new artifact semantics that the user did not lock as a runtime requirement. `integrations/lens/shared.ts`; `integrations/lens/commands/pull.ts`; `integrations/lens/README.md`

The live OpenAPI check changes one planning assumption: production still documents `annotations.resolve` as the required scope for `PATCH /v1/projects/{projectId}/annotations/{annotationId}`, while the current planning brief expects resolve to use `annotations.write`. The implementation plan should follow the live OpenAPI unless Lens changes before implementation, and it should request all scopes needed by the migrated commands, including `projects.read` for `GET /v1/projects/{projectId}`. `https://tamdoma-lens-api-production.withered-silence-050f.workers.dev/v1/openapi.json`; `integrations/lens/config.yaml`

# Recommended Direction

1. Implement the auth divergence as validated optional fields on `auth`, not as a command-local exchange and not as a broad per-integration exchange override.
2. Migrate Lens config to the production `/v1` base URL and live scopes: at minimum `projects.read`, `annotations.read`, and `annotations.resolve` unless the implementation-time OpenAPI re-check says otherwise.
3. Change `buildLensExchangePayload` to send `{ apiKey, requestedScopes, ttlSec }`; do not include `projectId` in the token exchange payload because live `/v1/auth/token` does not require it.
4. Route commands through project-scoped `/v1` paths: schema at `/schema`, project at `/projects/{projectId}`, annotations at `/projects/{projectId}/annotations`, resolve as `PATCH /projects/{projectId}/annotations/{annotationId}` with `{ status: "resolved" }`.
5. Keep `pull` annotations-only, but document `/pages` and `/export` as available API surfaces rather than runner behavior.
6. Update tests in `integrations/tests/lens.test.ts` and `integrations/tests/runner.test.ts` so they freeze the new declarative auth mapping and the migrated Lens routes.
7. Update `.env.example` with `LENS_PROJECT_ID_LOCAL` and `LENS_PROJECT_ID_PROD`; do not add runtime-unused partner key vars there unless a declared credential consumer is added, because the secret-env verifier treats extra `.env.example` keys as drift. `.env.example`; `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`

# Risks

- Live OpenAPI field names are snake_case for project and annotation payloads, while the existing Lens TypeScript types and markdown builder expect camelCase fields. Implementation must either map responses at the boundary or update artifact generation deliberately; otherwise the route migration can appear to work while writing broken artifacts. `integrations/lens/shared.ts`; `https://tamdoma-lens-api-production.withered-silence-050f.workers.dev/v1/openapi.json`
- The current pull command expects cursor pagination with `pageInfo.nextCursor`, but live `/v1/projects/{projectId}/annotations` documents a bounded list without `pageInfo`. Preserving the old pagination loop would be a false compatibility layer against the retired API shape. `integrations/lens/commands/pull.ts`; `https://tamdoma-lens-api-production.withered-silence-050f.workers.dev/v1/openapi.json`
- The planning brief currently says `annotations.resolve` is absent and resolve should use `annotations.write`; the live OpenAPI contradicts that. The implementation plan should keep this as a live-verification gate, not as an assumed truth. `https://tamdoma-lens-api-production.withered-silence-050f.workers.dev/v1/openapi.json`
- Adding partner API key names to `.env.example` without making them declared integration credentials will fail the secret-env index guard, because active integration profile credential names are the source of truth for integration secrets in that verifier. `.env.example`; `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts`
- A full exchange override would be flexible but would duplicate runner-owned auth behavior and make future integrations harder to reason about; a command-local exchange would be worse because it would bypass the runner's existing "auth for every non-doctor command" invariant. `integrations/_runner.ts`; `integrations/docs/integration-contract.md`

# Simpler Alternative

The simplest acceptable plan is to add only `auth.exchange_path` and `auth.token_field`, migrate the four Lens routes, keep `pull` annotations-only, and update the README plus tests around exactly those surfaces. Defer pages/export runtime support and partner-key-consuming commands to a separate issue.

Dropping the `auth` block and exchanging inside Lens commands is simpler in one file but more complex for the system: it would make Lens special in the runner contract, duplicate credential-to-token behavior, and remove the declarative signal that non-doctor commands require a runner-managed HTTP session.

# Checklist

- [ ] Synthesis should choose declarative auth config extensions for Fork A.
  - [ ] Add `auth.exchange_path?: string` with generic default `${base_path}/session/exchange`.
  - [ ] Add `auth.token_field?: string` with generic default `agentToken`.
  - [ ] Keep `buildExchangePayload` as the request-body hook.
  - [ ] Add runner/config tests proving generic auth behavior remains unchanged when the new fields are absent.
- [ ] Synthesis should choose annotations-only `pull` for Fork B.
  - [ ] Preserve `.temp/integrations/lens/<project-id>/annotations.latest.json`.
  - [ ] Preserve `.temp/integrations/lens/<project-id>/annotations.latest.md`.
  - [ ] Document `/pages` and `/export` without adding runtime behavior in this issue.
- [ ] Implementation planning must account for live `/v1` response shape.
  - [ ] Map or type the snake_case `Project` fields before existing artifact writers consume them.
  - [ ] Map or type `Annotation` fields including `page_url`, `page_title`, `target_type`, `target_json`, `created_at`, `updated_at`, and `resolved_at`.
  - [ ] Remove old cursor pagination assumptions unless live re-verification finds pagination fields.
- [ ] Implementation planning must align scopes to live OpenAPI.
  - [ ] Request `projects.read` for project reads.
  - [ ] Request `annotations.read` for annotation pulls.
  - [ ] Request `annotations.resolve` for resolve unless the implementation-time OpenAPI re-check changes.
- [ ] Documentation work must remain operator-facing and secret-safe.
  - [ ] Rewrite the Lens README around `/v1/schema`, `/v1/openapi.json`, `/v1/auth/token`, project-scoped routes, bearer auth, old-to-new mapping, and credential bootstrap.
  - [ ] Preserve the existing CSP section and `CSP-REMEDIATION.md` link.
  - [ ] Keep the Lens-vs-generic divergence note in the Lens README only.
  - [ ] Do not commit secret values or reveal-once sample values.
- [ ] Env docs must satisfy the verifier.
  - [ ] Add missing project id names to `.env.example`.
  - [ ] Keep partner key names in README prose unless implementation adds a declared credential consumer that makes them verifier-visible.
- [ ] Verification must include local tests and production smoke.
  - [ ] Run `bun test integrations/tests/runner.test.ts integrations/tests/lens.test.ts`.
  - [ ] Run `bun run integrations:verify`.
  - [ ] Run `bun run validators:verify-secret-env-index`.
  - [ ] Run production `doctor`, `project`, `pull`, and `resolve` with operator-provided credentials and a disposable annotation.

## Rebuttal Addendum

Claude and Codex agree on the core shape: keep this as a full runtime-plus-docs migration, preserve the generic app API contract, solve the Lens exchange divergence in the existing `auth` lane, and keep `pull` annotations-only. That agreement is important because it means synthesis does not need to choose between fundamentally different architectures. It needs to tune the declarative auth fields, the live scope set, and the env documentation boundary.

I would accept Claude's relative `exchange_path` variant over my original full-path sketch, provided the plan defines it precisely as a path appended to `auth.base_path`. The current exchange code already composes `${baseUrl}${basePath}/session/exchange`, so `base_path: /v1` plus `exchange_path: /auth/token` is the smaller config shape than repeating `/v1` inside `exchange_path`. The default should be `exchange_path: /session/exchange`, and the generic request URL should become `${baseUrl}${basePath}${exchangePath}`. That preserves the existing default behavior while avoiding duplicated version prefixes in Lens config. `integrations/_internal/auth.ts`; `integrations/_internal/config.ts`; `integrations/docs/integration-contract.md`

I disagree with Claude's scope recommendation. Claude says config should become `[annotations.read, annotations.write]` and that `annotations.resolve` should not appear anywhere. The live production OpenAPI currently says the opposite for the write command: `PATCH /v1/projects/{projectId}/annotations/{annotationId}` requires `annotations.resolve`, while `annotations.write` exists in the scope enum but is not the documented requirement for resolving an annotation. The migrated config should request the union actually needed by the four runner commands, at least `projects.read`, `annotations.read`, and `annotations.resolve`, with implementation-time OpenAPI verification allowed to update that if Lens changes before execution. `https://tamdoma-lens-api-production.withered-silence-050f.workers.dev/v1/openapi.json`; `integrations/lens/config.yaml`

I also want synthesis to be stricter than Claude on the partner-key env boundary. Claude correctly identifies the secret-env verifier as the risk, but the suggested "use whichever existing declaration surface fits" can turn into an accidental fake consumer. The verifier's declared integration-secret source is active profile credentials, and a runtime-unused partner API key is not consumed by the runner under the operator lock. The safe synthesized rule is: document `LENS_PARTNER_API_KEY_*` in the Lens README as an operator bootstrap credential, but do not add it to `.env.example` unless implementation adds an explicit real declaration/consumer surface for documentation-only secrets. Adding it through `frameworkDefaultSecrets`, `resolveSecret` literals, or a fake profile just to appease the index would make the verifier less honest. `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts`; `.env.example`; `integrations/docs/integration-contract.md`

Claude's README ordering is a good improvement. Lead with commands and required env, then explain discovery, token exchange, bootstrap, mapping, divergence, artifacts, write guard, and preserved CSP content. That matches the current README's operator-first shape while making the new `/v1` contract discoverable from the same file. `integrations/lens/README.md`

Claude's docs-only fallback should remain a blocked-work escape hatch, not a competing synthesized plan. The operator explicitly locked full runtime migration during the grill, so synthesis should not reopen docs-only as a normal simpler alternative. If implementation hits a live-contract wall, the active plan can mark runtime work blocked under the issue blocked-work rule; until then, the issue should continue to plan for working `doctor`, `project`, `pull`, and `resolve` commands. `issues/open/lens-api-docs/planning/plan.md`

Deeper-debate response, written only because the operator explicitly asked for a rebuttal of the rebuttal: Claude's second addendum usefully settles the last auth semantics wobble. I agree the synthesized `exchange_path` should be relative to `auth.base_path`, using `${baseUrl}${basePath}${exchangePath}` with default `/session/exchange`. That matches the live generic exchange shape, avoids repeating `/v1` in Lens config, and keeps the broader "exchange outside command prefix" concern hypothetical. Fork A is now converged: relative `exchange_path`, configurable `token_field`, retained `buildExchangePayload`, and unchanged internal `ctx.agentToken`. `integrations/_internal/auth.ts`; `integrations/_internal/config.ts`

There is also no remaining scope disagreement. Claude's rebuttal re-fetched the live OpenAPI and conceded the seed-era `annotations.write` claim. Synthesis should repair the phase brief wherever it still says `annotations.resolve` is absent or that resolve uses `annotations.write`; live production currently requires `projects.read` for project reads, `annotations.read` for annotation pulls, and `annotations.resolve` for the resolve PATCH. `https://tamdoma-lens-api-production.withered-silence-050f.workers.dev/v1/openapi.json`; `issues/open/lens-api-docs/planning/plan.md`

Claude's verifier point changes my env recommendation, but not by making fake consumers acceptable. The live verifier enforces exact equality between `.env.example` keys and declared secret-name sources, and today its integration reader only collects active profile credential env names; it does not collect Lens `settings.project_id_env`, even though those project id env vars are real runtime inputs. It also includes an explicit maintenance note that a new credential-resolution mechanism should add a reader plus coverage row. Therefore synthesis should not simply keep `LENS_PROJECT_ID_*` in `.env.example` as I previously suggested unless it also adds an honest verifier reader for integration settings env names. `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`; `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts`; `integrations/lens/config.yaml`

That same evidence narrows the partner-key decision. The operator locked root env documentation for both the runtime project pair and the runtime-unused partner bootstrap pair, but the current verifier has no lane for documentation-only integration credentials. The best synthesized path is to add a real declaration surface and verifier reader if `.env.example` is the chosen root env documentation surface for `LENS_PARTNER_API_KEY_*`; a fake Lens profile, a stray `resolveSecret` literal, or stuffing the values into unrelated framework defaults would still be wrong. If synthesis judges a new declaration lane outside this issue's scope, then it must call out the narrowed behavior explicitly: partner keys remain README-documented only, and the user must approve that as a deviation from the stronger "root `.env` documentation defines both credential sets" wording. `.env.example`; `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`; `issues/open/lens-api-docs/planning/plan.md`

So the final synthesis input from Codex is now: adopt Claude's relative `exchange_path`; adopt the live scope set; keep `pull` annotations-only; add response-shape and no-pagination migration items; and resolve the env contract by either adding an honest verifier declaration lane for integration setting env names plus documented partner bootstrap env names, or escalating that residual `.env.example` versus README-only distinction as the one remaining operator choice. No other fork needs another debate round.

## Addendum Log

- 2026-07-02: Codex independent planning position written from `planning/plan.md`, configured grounding docs, integration source, tests, `.env.example`, and live credential-tolerant Lens `/v1` discovery endpoints without reading `planning/claude.md`.
- 2026-07-02: Codex rebuttal addendum written against Claude's independent planning position only; Claude's rebuttal addendum was not read.
- 2026-07-02: Codex deeper-debate response written against Claude's rebuttal addendum after the operator explicitly requested a rebuttal of the rebuttal; issue state left at `P-synth`.
