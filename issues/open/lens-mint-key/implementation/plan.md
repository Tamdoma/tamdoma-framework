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

Pending Step 0. Record here, before any other step: (a) the partner-ceiling `grantedScopes` verbatim and the resulting branch (full / mint-only / blocked); (b) the Step 0b api-key route schema shapes verbatim. Never record tokens or key material.

## Regression Checklist

- [ ] Step 1 tests (`integrations/tests/runner.test.ts`): extend `createIntegrationRepo` with a `credentialTolerantCommands` option; tolerant non-doctor command runs with the credential env missing (`apiKey: null`, no throw); tolerant command on an auth-declaring integration skips the runner exchange (fetch mock throws if called, mirroring `runner.test.ts:502-518`); non-tolerant command still throws `Missing required credential env var`; registry rejects `credentialTolerantCommands: ['missing']`; existing doctor and seo-spider behavior unchanged.
- [ ] Step 2 tests (`integrations/tests/lens.test.ts`): fresh mint — `JSON.stringify(result)` contains no plaintext, `revealed: true`, `console.log` spy saw the delimited block with the env-var instruction; existing key — `oneTimeApiKey: null`, `hasActiveKey: true`, no reveal output, no rotate call; missing `LENS_PARTNER_API_KEY_PROD` and missing `partner_api_key_env` declaration each produce their specific error; exchange payload requested exactly `['projects.read', 'keys.read']`; failure-path thrown-error text asserted plaintext-free.
- [ ] Step 3 tests (conditional): rotate refused without `--confirmed-by-user true`; scopes exactly `['projects.read', 'keys.read', 'keys.manage']`; same reveal/mask assertions.
- [ ] Step 4 gates: widened-collector pinning test; `bun run validators:verify-secret-env-index` passes with no double declaration and no lost coverage; `.env.example` parity.
- [ ] All four existing Lens commands behaviorally untouched — existing `lens.test.ts` suites green unmodified.
- [ ] `bun run hooks:typecheck`, `bun test integrations/tests/lens.test.ts`, `bun test integrations/tests/runner.test.ts`, `bun run integrations:verify`, `bun run validators:verify-secret-env-index` all pass.
- [ ] No plaintext key, master password, or partner password in any committed file, artifact, or log.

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
