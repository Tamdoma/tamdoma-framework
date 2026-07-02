# Implementation Brief

## Inherited Intent Snapshot

- Requested change: Framework-native Lens project-key mint (and guarded rotate, ceiling permitting) via a new runner command consuming `LENS_PARTNER_API_KEY_PROD` + `LENS_PROJECT_ID_PROD`.
- Execution outcome sought: One command bootstraps the project key with reveal-once plaintext on stdout only; manual `.env` paste by the operator; rotation write-guarded or honestly descoped.
- Why this implementation matters now: The project-key bootstrap is the last manual `curl`-against-production step in the Lens integration.
- Constraints and exclusions: Lens integration plus the minimal generic runner seam only; no plaintext in artifacts, logs, or committed files; prod-only; no partner management or project CRUD.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Awaiting operator approval of this synthesized execution brief (`I-synth` → `I-ready`).

## Implementation Scope

- `integrations/_internal/types.ts`, `integrations/_internal/registry.ts`, `integrations/_runner.ts` — the `credentialTolerantCommands` seam only.
- `integrations/lens/commands/mint-key.ts` (new); `integrations/lens/commands/rotate-key.ts` (new, conditional on Step 0); `integrations/lens/shared.ts` only when rotate ships and helpers gain a second consumer.
- `integrations/lens/index.ts`, `integrations/lens/config.yaml` — registration, `credentialTolerantCommands`, conditional `writeCommands` addition, credentials-lane declaration move.
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts`, `verify-secret-env-index.ts`, `verify-secret-env-index-self-test.ts` — collector widening plus full `documented_credential_envs` lane retirement.
- `integrations/tests/runner.test.ts`, `integrations/tests/lens.test.ts` — seam, mint, conditional rotate, plaintext-exclusion tests.
- `.env.example`, `integrations/lens/README.md`, `integrations/docs/integration-contract.md`, `.claude/docs/reference-index.md` — declaration parity and doc honesty.

## Non-Goals

- No partner management, project CRUD, partner-key rotation, or multi-project key inventory.
- No broad `_internal` auth refactor; no runner output changes (the runner's result JSON dump at `integrations/_runner.ts:172` stays as is).
- No `ResolvedProfile` or `profileConfig` field added to `IntegrationContext`; the existing `ctx.config.profiles[ctx.profile]` path is the partner-env reader.
- No speculative `shared.ts` helpers before rotate exists; if Step 0 descopes rotate, `mint-key.ts` ships self-contained.
- The command never reads or writes `.env`; plaintext handoff is deliberately manual.
- No change to Lens production API behavior; prod-only, no local profile.

## Deliverables

1. `credentialTolerantCommands` seam: optional module list, registry-validated via `validateCommandArray`, one runner predicate driving both `allowMissingCredentials` and the exchange skip.
2. `mint-key`: command-local partner exchange (`projects.read`, `keys.read`) → `GET /v1/projects/{projectId}/api-key` → command-printed reveal-once block + masked result `{ ok, action, hasActiveKey, keyPrefix, keyLast4, minted, revealed, storeAsEnvVar }`.
3. `rotate-key` (only if Step 0 grants `keys.manage`): `POST .../api-key/rotate` behind `writeCommands` + `--confirmed-by-user true`, scopes `projects.read`, `keys.read`, `keys.manage`.
4. Partner env declared once under `profiles.prod.credentials.partner_api_key_env`; `documented_credential_envs` lane fully retired (config entry, collector, caller wiring, self-test fixtures, contract definition); profile-credentials collector widened to every `credentials.*_env` key with a pinning test.
5. Updated `.env.example` (parity + stale "consumed by no runner command"-style description fixed), Lens README (mint primary, manual chain fallback), integration contract (admission rule, non-consumption caveat, retired lane), reference-index drift rows.
6. Test coverage in `runner.test.ts`, `lens.test.ts`, and the verifier self-test.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

1. **Step 0 halts or descopes the issue** — by design (Operator-Locked Decision 2). Run Step 0 before writing any code; record the finding immediately in `## Review Addendum`.
2. **Plaintext leak through an error path.** `lensRequestJson` embeds only non-OK response bodies in errors (`integrations/lens/shared.ts:156-158`), which never carry a minted key; never wrap a parsed success body into an error string. Failure-path tests assert thrown-error text is plaintext-free, in addition to the result-object test.
3. **Mint accidentally routed through runner-managed exchange** would re-require `LENS_PROJECT_API_KEY_PROD` and defeat the bootstrap; one predicate must drive both tolerance halves (`integrations/_runner.ts:106,149`).
4. **Unknown key-route response schema.** The `oneTimeApiKey` field names are seed/README assertions, never live-verified. Mitigated by the mandatory Step 0b schema capture before the parser is written.
5. **Lane-retirement blast radius.** The deletion inventory is enumerated in Step 4; `verify-secret-env-index`, its self-test, and `.env.example` parity gate the slice. Repo-wide grep re-run before deleting.
6. **Seam loosens credential enforcement for future commands.** Registry validation catches typos; the contract's narrow admission rule is the documented guard. Accepted residual risk from planning.
7. **Reveal block is followed by the runner's JSON dump** — operators may scroll past it. Mitigation: loud delimiter framing plus `storeAsEnvVar` restating the destination without the value.

## Ordered Execution Structure

One commit-sized slice per step, in the issue worktree.

**Step 0 — blocking partner-ceiling gate (Operator-Locked Decision 4).** With `LENS_PARTNER_API_KEY_PROD` present, `POST /v1/auth/token` requesting `projects.read`, `keys.read`, `keys.manage`; record `grantedScopes` verbatim in `## Review Addendum`. Touch no key routes; never record the token or any key material. Branch per Operator-Locked Decision 2: all granted → Steps 1–5 with rotate; `keys.read` without `keys.manage` → drop Step 3 and record the descope; no `keys.read` → set `Status: Blocked` / `Blocked by: partner ceiling below keys.read` / `Unblocks when: Lens grants keys.read to partner exchanges` and stop.

**Step 0b — non-gating schema capture (mandatory before Step 2).** In the same worktree session, `GET /v1/schema` (the deployed OpenAPI document doctor already fetches, `integrations/lens/commands/doctor.ts:25-29`) and record the api-key route request/response shapes verbatim in `## Review Addendum`. Read-only, no key routes, does not influence the Step 0 ceiling branch. Step 2's boundary parser is written against this recorded shape, not the seed's assumption.

**Step 1 — runner seam.** `integrations/_internal/types.ts`: `credentialTolerantCommands?: string[]` on `IntegrationModule` beside `artifactScopedCommands` (`types.ts:87`). `integrations/_internal/registry.ts`: `validateCommandArray(slug, 'credentialTolerantCommands', moduleRecord.credentialTolerantCommands, moduleRecord.commands)` beside the existing call (`registry.ts:61`). `integrations/_runner.ts`: one derived flag — `const isCredentialTolerant = command === 'doctor' || (module.credentialTolerantCommands?.includes(command) ?? false)` — consumed at profile resolution (`_runner.ts:106`) and the exchange skip (`_runner.ts:149`). The `apiKey!` assertion at `_runner.ts:153` stays sound: non-tolerant commands throw at profile resolution when the key is missing (`profiles.ts:63-65`). `doctor` stays universally tolerant; seo-spider module untouched (`integrations/seo-spider/index.ts:8-16`).

**Step 2 — mint command.** `integrations/lens/commands/mint-key.ts`, self-contained:

1. Partner env name from `ctx.config.profiles[ctx.profile].credentials.partner_api_key_env` (same object `resolveIntegrationProfile` returns, `profiles.ts:51,73`), value from `ctx.envValues`; project id via `getLensProjectId` (`shared.ts:115-122`). Each missing var/declaration throws a specific error naming it, matching the `shared.ts:119` idiom.
2. Command-local `exchangeAgentSession` with the partner key and scopes `['projects.read', 'keys.read']`, reusing `buildLensExchangePayload` per the doctor precedent (`doctor.ts:52-62`); `ctx.baseUrl`/`ctx.basePath` are already populated before the exchange skip (`_runner.ts:143-147`).
3. `GET` `lensProjectRoute(projectId, '/api-key')` via `lensRequestJson` with the local token, parsed per the Step 0b recorded shape.
4. Non-null `oneTimeApiKey`: delimited reveal block via `console.log` as the command's final side effect, including the store-as-`LENS_PROJECT_API_KEY_PROD`-in-root-`.env` instruction. This is "printed last" within the command's own output; the runner's masked JSON dump follows it (`_runner.ts:172`) — intended, no runner change. Null: no block; report `hasActiveKey`, `keyPrefix`, `keyLast4`, plaintext unrecoverability, rotation as the remedy; never rotate automatically.
5. Return exactly `{ ok, action: 'mint-key', hasActiveKey, keyPrefix, keyLast4, minted, revealed, storeAsEnvVar: 'LENS_PROJECT_API_KEY_PROD' }`. Plaintext is a local flowing only into the `console.log` call — never the result object, any thrown error message, or anything artifact-writable. Not artifact-scoped; nothing under `.temp/`.

Register in `integrations/lens/index.ts` (`commands` + `credentialTolerantCommands: ['mint-key']`) and append to `config.yaml` `commands` (registry enforces declared/exported parity, `registry.ts:53-59`).

**Step 3 — rotate (only if Step 0 grants `keys.manage`).** `integrations/lens/commands/rotate-key.ts`: `POST` `lensProjectRoute(projectId, '/api-key/rotate')`, scopes `['projects.read', 'keys.read', 'keys.manage']`, declared in both `writeCommands` and `credentialTolerantCommands`, dispatch-refused without `--confirmed-by-user true` (`_runner.ts:109,45-55`). Extract the now-genuinely-shared partner-exchange and reveal/mask helpers from `mint-key.ts` into `shared.ts` at this point only.

**Step 4 — declaration move, lane retirement, verifier, docs (one slice).**

- `integrations/lens/config.yaml`: add `profiles.prod.credentials.partner_api_key_env: LENS_PARTNER_API_KEY_PROD`; delete `settings.documented_credential_envs` (`config.yaml:28-29`).
- Widen `collectActiveIntegrationProfileCredentialNamesFromConfigs` from the single `api_key_env` read to every `credentials` entry whose key ends `_env`, validating each value as a non-empty string per the settings-collector idiom (`verify-secret-env-index-shared.ts:141-150,152-157`).
- Retire the lane fully (planning Decision 2 / Workstream 4), with this enumerated inventory: delete `collectActiveIntegrationDocumentedCredentialEnvNamesFromConfigs` (`verify-secret-env-index-shared.ts:178-193`); in `verify-secret-env-index.ts` remove its import (line 12), re-export (line 26), the `integrationDocumentedCredentialEnvs` source (line 118), and move `LENS_PARTNER_API_KEY_PROD` from the `integrationDocumentedCredentialEnvs` coverage row (line 45) into `integrationProfileCredentials` (line 43); delete the lane's self-test fixtures (`verify-secret-env-index-self-test.ts:126,136-146`) and add the widened-collector pinning test (a config declaring `partner_api_key_env` has that name coverage-required); update the `lens.test.ts` config fixture (`lens.test.ts:62`) to the credentials lane. Re-run the repo-wide grep first to confirm Lens remains the sole declarer.
- `.env.example`: exact-set parity; fix any stale description of `LENS_PARTNER_API_KEY_PROD` as consumed by no runner command (current wording unverified — read was denied during consult; verify at execution).
- `integrations/lens/README.md`: framework-native mint primary, manual master-login chain fallback, rotate documented per the Step 0 outcome.
- `integrations/docs/integration-contract.md`: credential-tolerant classification with the narrow admission rule (only commands that cannot hold the profile credential qualify; each does its own credential checks); the caveat that profile resolution consumes only `api_key_env` and extra `credentials.*_env` entries are command-local; retire the `documented_credential_envs` definition (lines 31, 35); revisit the command-local-exchange rationale honestly.
- `.claude/docs/reference-index.md`: rows whose purpose text drifts only.

**Step 5 — regression.** Full battery per `## Regression Checklist`.

## Review Addendum

- [x] Step 0 ceiling probe (2026-07-02, operator-run against prod with `LENS_PARTNER_API_KEY_PROD` from the worktree `.env`; probe printed scopes only): `POST /v1/auth/token` requesting `projects.read`, `keys.read`, `keys.manage` returned `grantedScopes: ["annotations.read", "projects.read", "keys.read", "keys.manage"]` (response keys: `token`, `expiresAt`, `kind`, `partnerId`, `projectId`, `grantedScopes`; no token or key material recorded). All three requested scopes granted — **branch: full scope, Steps 1–5 including Step 3 rotate**. Note: the partner key was not present in the root `.env`; the operator added it to the worktree `.env` (git-ignored). Root `.env` parity is an operator follow-up outside this implementation.
- [x] Step 0b schema capture (2026-07-02, `GET /v1/schema` → apiVersion `v1`, OpenAPI at `/v1/openapi.json`, unauthenticated):
  - `POST /v1/auth/token` request: `{ apiKey: string (required, max 500), requestedScopes?: ApiScope[], ttlSec?: integer >= 1 }`. Response 200: `{ token: string, expiresAt: integer, kind: 'master'|'partner'|'project', partnerId: string|null, projectId: string|null, grantedScopes: ApiScope[] }` (all of `token`, `expiresAt`, `kind`, `grantedScopes` required). Route description verbatim: "Requested scopes are narrowed to the key kind's ceiling; `annotations.read` is always granted." — over-asking does not error; the ceiling reads from `grantedScopes`, exactly as Step 0 assumes.
  - `GET /v1/projects/{projectId}/api-key` (tag `project-keys`): requires `keys.read` + tenancy access; ensure-on-read ("a project with no active key gets one minted, with its plaintext revealed once in `oneTimeApiKey`"). Response 200: `ApiKeyReveal`. Errors: 401/403/404 as `Error`.
  - `POST /v1/projects/{projectId}/api-key/rotate` (tag `project-keys`): requires `keys.manage` + tenancy access. Response 200: `ApiKeyReveal`; 409 `PROJECT_API_KEY_ROTATE_CONFLICT` (concurrent rotation; reload and retry) as `Error`; plus 401/403/404.
  - `ApiKeyReveal` (Step 2 parser contract): `{ hasActiveKey: boolean, keyPrefix: string, keyLast4: string, createdAt: integer, oneTimeApiKey: string|null }` — all five required; `oneTimeApiKey` "present only on the call that minted or rotated it. Never retrievable again."
  - `Error`: `{ error: { code: string, message: string, requestId?: string } }`.
  - `ApiScope` enum includes `keys.read` and `keys.manage`; scope names in the plan are valid.
  - Non-gating observations: `/v1/auth/token` carries `security: []` (unauthenticated route, key in body); a parallel `partner-self` surface (`/v1/partner/api-key[/rotate]`) exists and stays out of scope.

### Review - Claude

- Last review date: 2026-07-03
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check of the repair slice (`6dc00c4c`) verified clean: the stale `.env.example` partner-key description is fixed (confirmed via tracked-content grep), the new `parseLensApiKeyReveal` boundary parser embeds only expected-type names and the route in error text (no body, no plaintext), and the battery was independently re-run green (typecheck; 57/57 tests including the new dispatch-level rotate refusal and two malformed-success plaintext-free tests; `integrations:verify`; secret-env verifier). No open findings.

#### Fix Checklist

- [x] Fix the stale `.env.example:13` partner-key description ("operator bootstrap/automation credential, runtime-unused") to say the partner set is consumed command-locally by `mint-key` and `rotate-key` (Deliverable 5; verified by Codex QA on 2026-07-03)
  - [x] Re-run `bun run validators:verify-secret-env-index` after the edit to confirm name parity still holds

Non-blocking observations (no fix required): rotate's write guard now has a Lens-level dispatch regression in `integrations/tests/lens.test.ts`; `rotate-key` prints no reveal when `oneTimeApiKey` is null, a branch the recorded schema makes unreachable on a 200 (the result JSON still reports `minted: false`); root `.env` partner-key parity remains the operator follow-up already recorded in the Step 0 entry.

### QA Review - Codex

- Last review date: 2026-07-03
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Issue state: C-fix
- Merge readiness: ready for C-ready after worktree finalization and control-root transition
- Findings: none blocking. Step 0/0b evidence is recorded; the recorded `keys.manage` grant supports shipping `rotate-key`; key-route success bodies are parsed through `parseLensApiKeyReveal`; malformed success tests assert plaintext-free error text; `.env.example` no longer says `LENS_PARTNER_API_KEY_PROD` is runtime-unused; `rotate-key` remains write-guarded with Lens-level coverage.
- Verification: `bun test integrations/tests/lens.test.ts` (17 pass); `bun test integrations/tests/runner.test.ts` (40 pass); `bun run validators:verify-secret-env-index` (ok); `bun run integrations:verify` (ok); `bun run hooks:typecheck` (ok); stale runtime-unused grep matches only historical review notes in this plan; committed env assignment scan found no Lens key values.

## Regression Checklist

- [x] Step 1 tests (`integrations/tests/runner.test.ts`): extend `createIntegrationRepo` with a `credentialTolerantCommands` option; tolerant non-doctor command runs with the credential env missing (`apiKey: null`, no throw); tolerant command on an auth-declaring integration skips the runner exchange (fetch mock throws if called, mirroring `runner.test.ts:502-518`); non-tolerant command still throws `Missing required credential env var`; registry rejects `credentialTolerantCommands: ['missing']`; existing doctor and seo-spider behavior unchanged.
- [x] Step 2 tests (`integrations/tests/lens.test.ts`): fresh mint — `JSON.stringify(result)` contains no plaintext, `revealed: true`, `console.log` spy saw the delimited block with the env-var instruction; existing key — `oneTimeApiKey: null`, `hasActiveKey: true`, no reveal output, no rotate call; missing `LENS_PARTNER_API_KEY_PROD` and missing `partner_api_key_env` declaration each produce their specific error; exchange payload requested exactly `['projects.read', 'keys.read']`; failure-path and malformed-success thrown-error text asserted plaintext-free.
- [x] Step 3 tests (conditional): rotate refused without `--confirmed-by-user true`; scopes exactly `['projects.read', 'keys.read', 'keys.manage']`; same reveal/mask assertions; malformed-success thrown-error text asserted plaintext-free.
- [x] Step 4 gates: widened-collector pinning test; `bun run validators:verify-secret-env-index` passes with no double declaration and no lost coverage; `.env.example` parity.
- [x] All four existing Lens commands behaviorally untouched — existing `lens.test.ts` suites green unmodified.
- [x] `bun run hooks:typecheck`, `bun test integrations/tests/lens.test.ts`, `bun test integrations/tests/runner.test.ts`, `bun run integrations:verify`, `bun run validators:verify-secret-env-index` all pass.
- [x] No plaintext key, master password, or partner password in any committed file, artifact, or log.

## Rollout Notes

- Step 0/0b run against production with real credentials; both are read-only and touch no key routes. Everything after is offline until the operator runs `mint-key` themselves.
- If Step 0 descopes rotate, ship mint-only and leave rotate to a future issue per Operator-Locked Decision 2 — do not stub a failing command.
- The first real `mint-key` run against prod is the operator's manual bootstrap, not part of implementation verification; tests use mocks.

## Done Means

An operator with only the partner key and project id in the root `.env` runs one framework command, reads the project key once from their terminal, pastes it into `.env`, and every Lens command works — with rotation either safely guarded or honestly descoped per the live ceiling finding.

## Grounding Anchors

- `integrations/_runner.ts`
- `integrations/_internal/types.ts`
- `integrations/_internal/registry.ts`
- `integrations/_internal/profiles.ts`
- `integrations/_internal/auth.ts`
- `integrations/_internal/config.ts`
- `integrations/lens/index.ts`
- `integrations/lens/config.yaml`
- `integrations/lens/shared.ts`
- `integrations/lens/commands/doctor.ts`
- `integrations/lens/README.md`
- `integrations/seo-spider/index.ts`
- `integrations/tests/runner.test.ts`
- `integrations/tests/lens.test.ts`
- `integrations/docs/integration-contract.md`
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts`
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-self-test.ts`

## Doc/Code Tensions

- Planning Decision 4 says the reveal block is "printed last"; the runner prints the returned JSON result after every command (`integrations/_runner.ts:172`). Resolved: "last" means last within the command's own output; the trailing masked JSON is intended and no runner change ships.
- Planning Workstream 2 says the command reads `partner_api_key_env` "from the resolved profile's `credentials`"; `IntegrationContext` carries no `ResolvedProfile` (`integrations/_internal/types.ts:46-62`). Resolved: `ctx.config.profiles[ctx.profile].credentials.partner_api_key_env` reaches the identical object (`profiles.ts:51,73`); no context widening.
- The api-key route response shape (`oneTimeApiKey` and metadata fields) exists only in the seed and README, never live-verified from this repo. Resolved by mandatory non-gating Step 0b schema capture before the parser is written.
- Codex's rebuttal proposed keeping `collectActiveIntegrationDocumentedCredentialEnvNamesFromConfigs` as a framework lane; planning Decision 2 and Workstream 4 retire the `documented_credential_envs` definition itself, and the caller's coverage row (`verify-secret-env-index.ts:45`) would otherwise expect a source with no live members. Resolved: full lane retirement with the enumerated Step 4 inventory.
- `.env.example` could not be read during the consult passes (access denied); its `LENS_PARTNER_API_KEY_PROD` description is verified and corrected at execution, not assumed.

## Addendum Log

- 2026-07-02: Scaffold created at issue import; awaiting planning approval.
- 2026-07-02: Implementation synthesis — both independent positions plus both rebuttal addendums merged; shared skeleton adopted unchanged; fork on Step 0 schema capture resolved as non-gating mandatory Step 0b (Codex's gate purity + Claude's before-parser timing); fork on lane-collector deletion resolved for full retirement per planning Decision 2/Workstream 4 with an enumerated deletion inventory.
- 2026-07-02: Execution start — worktree `issues/worktrees/lens-mint-key` created; Step 0b schema shapes captured live and recorded in `## Review Addendum`; Step 0 ceiling probe blocked on operator-held `LENS_PARTNER_API_KEY_PROD` (implementation session cannot read root `.env`), probe script prepared for operator execution.
- 2026-07-03: check-issue review by Claude (Claude Fable 5) — implementation at `096c6692` verified against the brief on all code, test, verifier, and docs surfaces; battery independently re-run green (typecheck, 54/54 tests, `integrations:verify`, secret-env verifier); one finding: stale `.env.example:13` "runtime-unused" partner-key description (Deliverable 5), fix requires `.env*` write permission; phase `C-ready` → `C-fix`; control-root and worktree `plan.md` copies synced.
- 2026-07-03: QA review by Codex (GPT-5 Codex) — reviewed the repaired C-fix slice, marked Claude's stale `.env.example` checklist fixed, confirmed parser and write-guard repair coverage, and reran the verification battery green.
- 2026-07-03: Re-check by Claude (Claude Fable 5) — repair commit `6dc00c4c` verified: stale description fixed, `parseLensApiKeyReveal` error text plaintext-free by construction, battery independently re-run green (typecheck, 57/57 tests, `integrations:verify`, secret-env verifier); verdict merge-ready, awaiting operator approval; phase held at `C-ready`; control-root and worktree `plan.md` copies synced.
