# Position

The brief is sound and the operator-locked decisions leave exactly two real design questions: how the generic runner-managed exchange accommodates Lens's divergent token contract (Fork A), and how wide `pull` gets (Fork B). Everything else is disciplined execution against a live contract that must be re-fetched before anything ships.

The central constraint is that `integrations/_internal/auth.ts` is generic infrastructure, not Lens code: it constructs `${baseUrl}${basePath}/session/exchange` and hard-fails without a non-empty `agentToken` (`integrations/_internal/auth.ts`). The integration contract already solves the "app-specific request shape" half of this problem declaratively-plus-hook: config declares `auth`, and the module supplies `buildExchangePayload` (`integrations/docs/integration-contract.md`). Lens needs the symmetric other half: an app-specific exchange route and response field. The framework should extend the existing seam, not invent a new one.

On the docs side, the README rewrite is well-specified by the brief; the only judgment call is ordering. The README should lead with the working commands and env contract (what operators actually run), then the API surface for agents, then bootstrap, then the historical mapping — because the integration folder is "the source of truth for operators using `bun run integration lens ...`" (`issues/open/lens-api-docs.md`), and the current README already follows a commands-first shape (`integrations/lens/README.md`).

# Recommended Direction

**Fork A — declarative auth extension, no new hook.** Add two optional fields to the `auth` block, validated in `integrations/_internal/config.ts`:

```yaml
auth:
  base_path: /v1
  exchange_path: /auth/token   # default: /session/exchange
  token_field: token           # default: agentToken
```

`exchangeAgentSession` reads both with generic defaults, so every future contract-conforming integration writes nothing new and the generic `session/exchange`/`agentToken` path is byte-identical when the fields are absent (`integrations/_internal/auth.ts`). Reasons over a module hook: (1) the divergence is two strings, not logic — a `parseExchangeResponse` hook would be code where data suffices, violating KISS; (2) config-block presence-validation is the established pattern for capability shape (`integrations/docs/integration-contract.md`); (3) a full exchange-override hook (option 3 in the brief) forks the auth path per integration and invites drift — the runner would no longer own the exchange invariant. Keep `grantedScopes` handling tolerant as it already is (missing array → empty), since the live `/v1/auth/token` response's scope-field name must be confirmed against the OpenAPI document in Workstream 1 before assuming it.

**Fork B — annotations-only `pull`, document the rest.** `pull`'s artifact contract is an annotations snapshot (`annotations.latest.json`/`.md`, grouped by page URL) and `shared.ts` is built around `LensAnnotation` (`integrations/lens/shared.ts`). Widening `pull` to pages/export changes the artifact contract and scope requests for no stated operator need — YAGNI. The README's route map should list `GET /v1/projects/{projectId}/pages` and `GET /v1/projects/{projectId}/export?format=md` as available API surface an agent can call directly with a bearer token, satisfying the seed's "custom pull artifact needs" row (`issues/open/lens-api-docs.md`) without new runtime.

**Scopes:** config `required_scopes` becomes `[annotations.read, annotations.write]` — `annotations.write` is required because the runner exchanges once per command dispatch including `resolve` (`integrations/docs/integration-contract.md`). Do not carry `annotations.resolve` anywhere.

**Partner env var and the secret-env index:** `LENS_PARTNER_API_KEY_*` has no declaring profile (runtime-unused by operator lock), and the index verifier collects credential names from profile-declaring active integrations plus other declared consumer surfaces (`.claude/docs/reference-index.md`, secret-env row). Implementation must read `verify-secret-env-index.ts` first and use whichever existing declaration surface fits (e.g. framework-defaults/literals lane) rather than adding a fake profile or a verifier exemption. If no existing lane fits, that is a genuine blocker to surface, not to hack around.

**Doctor semantics:** keep `doctor` credential-tolerant exactly as the contract requires — probe `GET /v1/schema` without credentials, report the `openapi` field value, and keep the env/session steps reporting missing credentials as findings (`integrations/docs/integration-contract.md`).

# Risks

1. **Live-contract drift (highest).** All route/field/scope claims trace to a prior evidence pass. If the live OpenAPI document disagrees (e.g. scope-field name in the token response, export format params), docs and code written first would be wrong. Mitigation: Workstream 1 is a hard gate; snapshot the OpenAPI document into the implementation record before writing code.
2. **Generic-path regression.** Touching `exchangeAgentSession` risks breaking future/other auth integrations. Mitigation: defaults preserve current behavior exactly; `integrations/verify.ts` plus typecheck must pass; the acceptance criterion "no behavioral change to the default path" is testable by asserting the constructed URL and required field with defaults.
3. **Prod smoke of `resolve` is a real production write.** Mitigation: operator supplies a disposable annotation (locked); the existing write guard (`--confirmed-by-user true`, single `--id`) stays mandatory (`integrations/lens/README.md`); record the annotation id in the review addendum.
4. **Secret-env index failure** on the undeclared partner variable, per above — could stall Workstream 4.
5. **Local profile honesty.** `base_urls.local: http://127.0.0.1:8787` (`integrations/lens/config.yaml`) presumes a local Lens dev server speaking `/v1`. If local Lens still speaks `/agent`, the local profile breaks the moment prod is fixed. Implementation must verify the local server's contract or document the local profile's requirement (current Lens dev build).
6. **Reveal-once wording.** Bootstrap docs must be precise that `oneTimePassword`/`oneTimeApiKey` cannot be re-read, or operators will lock themselves out and file bugs against the docs.

# Simpler Alternative

Docs-only with an honest "commands are not migrated and do not work against production" note — the original seed's minimal reading. It satisfies every documentation acceptance criterion at a fraction of the cost and risk, and it was my recommendation pre-grill. The operator explicitly rejected it (grill round 1, locked: full runtime migration), so it stands only as the fallback if implementation hits a wall (e.g. the live contract diverges badly from the seed): ship the docs workstreams, mark the runtime workstream blocked in `plan.md` per the blocked-work rule, and never let the README overclaim in the interim.

# Checklist

- [ ] Gate: fetch and snapshot live `/v1/schema` + `/v1/openapi.json`; pin scope catalog and token-response field names before any code or doc text is finalized.
- [ ] `integrations/_internal/config.ts`: validate optional `auth.exchange_path` / `auth.token_field` (non-empty strings, leading-slash path); reject elsewhere per existing unknown-field discipline.
- [ ] `integrations/_internal/auth.ts`: use the two fields with generic defaults; error messages name the configured path/field for debuggability.
- [ ] `integrations/lens/config.yaml`: prod base URL, `base_path: /v1`, `exchange_path: /auth/token`, `token_field: token`, scopes `[annotations.read, annotations.write]`; verify local base URL contract.
- [ ] `integrations/lens/shared.ts`: `buildLensExchangePayload` → `{ apiKey, requestedScopes, ttlSec }` (drop `projectId` from payload; project id still resolves the artifact dir and routes).
- [ ] Commands: doctor → `/v1/schema` (+ report `openapi`); project → `/v1/projects/{projectId}`; pull → `/v1/projects/{projectId}/annotations`; resolve → `PATCH /v1/projects/{projectId}/annotations/{annotationId}` `{"status":"resolved"}`; write guard untouched.
- [ ] README rewrite ordered: Commands → Required Env Vars (both credential sets, `lenspp_` vs `lenspk_`) → How agents reach Lens (base URL, discovery chain, token exchange, bearer rule, scopes) → Credential bootstrap (reveal-once semantics, canonical login-mint path, partner-key alternative as live-confirmed) → Old→new mapping table → Divergence note → Artifacts → Write guard → CSP sections preserved verbatim.
- [ ] `.env.example` reconciliation + `verify-secret-env-index.ts` pass (read the verifier before choosing the partner-var declaration surface).
- [ ] `.claude/docs/reference-index.md`: update Lens README row; sweep `integrations/_internal/auth.ts` row ("runner-managed agent session exchange" stays accurate but should mention configurable exchange path/field if adopted).
- [ ] Prod smoke: doctor, project, pull, resolve (operator-provided annotation); outcomes recorded, no secrets.
- [ ] Regressions: clean-env doctor behavior matches README; pull artifact paths unchanged; typecheck + `integrations/verify.ts` pass; generic exchange defaults proven unchanged.

## Rebuttal Addendum

Written against Codex's independent position after independently re-fetching the live production OpenAPI document during this rebuttal pass (`https://tamdoma-lens-api-production.withered-silence-050f.workers.dev/v1/openapi.json`).

**Conceded — scopes.** Codex is right and my position is wrong on the scope catalog. I claimed `required_scopes: [annotations.read, annotations.write]` and "do not carry `annotations.resolve` anywhere" from seed evidence. The live OpenAPI's `ApiScope` enum contains `annotations.resolve` (alongside `annotations.write` and `annotations.delete`), `PATCH /v1/projects/{projectId}/annotations/{annotationId}` states "Requires `annotations.resolve`", and `GET /v1/projects/{projectId}` states "Requires `projects.read`" — all re-confirmed live this pass (`https://tamdoma-lens-api-production.withered-silence-050f.workers.dev/v1/openapi.json`). Synthesis should adopt Codex's `[projects.read, annotations.read, annotations.resolve]` and must also repair `plan.md` itself: Expected Behavior items 8 and 10, Workstream 2's scope bullet, and the acceptance criterion "`annotations.resolve` appears nowhere as a current scope" all encode the disproven seed claim. This is precisely the live-contract-drift risk I ranked highest; the correction landed in planning instead of implementation, which is the gate working.

**Conceded — response-shape findings my checklist missed.** Codex read surfaces I did not (command files, tests, `.env.example`): live `Project`/`Annotation` fields are snake_case (`page_url`, `target_json`, `created_at`) against camelCase runner types, confirmed in the live schema components this pass, and the live annotations list returns `{annotations: [...]}` with no `pageInfo`, so `pull.ts`'s cursor loop is dead code against production (`https://tamdoma-lens-api-production.withered-silence-050f.workers.dev/v1/openapi.json`). Both belong in the synthesized checklist, as does Codex's item to freeze the new behavior in `integrations/tests/lens.test.ts` and `integrations/tests/runner.test.ts`, which my checklist omitted.

**Converged — Fork A and Fork B.** Both positions independently chose declarative optional `auth.exchange_path` + `auth.token_field` with generic defaults and `buildExchangePayload` retained, and both chose annotations-only `pull` with `/pages` and `/export` documented as direct API surface. Neither fork needs escalation. One semantics detail must be pinned in synthesis: I wrote `exchange_path` as relative to `base_path` (`/auth/token` under `/v1`); Codex wrote it as a full path (`/v1/auth/token`) with the default expressed as `${base_path}/session/exchange`. I now prefer Codex's full-path semantics — it removes join ambiguity and covers a future app whose exchange route lives outside its command prefix — provided config validation still requires a leading slash and the default remains computed from `base_path` so existing configs change nothing (`integrations/_internal/config.ts`). Codex keeping the internal context property `agentToken` while only the upstream response field is configurable is also right; renaming runner internals would widen the diff for zero contract value.

**Pushback — partner vars must not be quietly dropped from `.env.example`.** Codex's direction 7 keeps `LENS_PARTNER_API_KEY_*` out of `.env.example` "unless a declared credential consumer is added" because the secret-env verifier treats extra keys as drift (`.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`). The verifier constraint is real, but the resolution quietly narrows operator lock #2 — "Root `.env` documentation defines both credential sets" is Expected Behavior item 7 in the brief — into README-prose-only. That is an operator decision, not a consultant call. Synthesis should order it: first check whether the verifier already has a lane for declared-but-profile-less names (my position's framework-defaults/literals suggestion); only if no lane exists does the choice collapse to README-prose-only versus adding a declaration surface, and that residual fork goes to the operator as a named open question rather than being settled by verifier convenience.

**Minor.** Codex's `.env.example` read supersedes my planning-time permission denial: the file lists only `LENS_PROJECT_API_KEY_LOCAL/PROD`, so `LENS_PROJECT_ID_*` additions are confirmed needed, not seed-conjectured. My Workstream-4 "re-verify at implementation time" hedge can be retired at synthesis.

## Addendum Log

- 2026-07-02: Independent planning position written by the issue-creating consultant immediately after the three-round planning grill, at the operator's explicit request in the same invocation. Codex's independent position should be written from the sharpened `plan.md` alone; the grill answers are fully integrated there, so no information asymmetry remains beyond authorship timing.
- 2026-07-02: Rebuttal addendum written against Codex's independent position; live OpenAPI re-fetched during the pass, scope claim conceded, Forks A/B recorded as converged, partner-var/.env.example verifier tension flagged for synthesis.
