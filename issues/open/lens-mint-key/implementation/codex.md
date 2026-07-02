# Position

Codex recommends a narrow implementation path that follows the synthesized planning decision exactly: do the live partner-ceiling check first, then implement the smallest runner seam that lets Lens bootstrap its project key without requiring that same project key up front. The current `implementation/plan.md` is still scaffold-level, so implementation synthesis should expand it from `planning/plan.md` before execution begins.

The most important execution constraint is ordering. Step 0 must run in the issue worktree before code edits because the result decides whether `rotate-key` exists at all: request `projects.read`, `keys.read`, and `keys.manage` through `POST /v1/auth/token`, record `grantedScopes`, and touch no key routes. This comes directly from the planning decision and should stay a hard implementation gate rather than becoming a late QA item.

The code change should be shaped around the runner's two current hardcoded doctor exceptions. Today `runIntegrationCli` passes `allowMissingCredentials: isDoctor` into profile resolution and skips runner-managed exchange only when `!isDoctor`; `mint-key` needs both exceptions because the command exists specifically to create the missing project credential. `integrations/_runner.ts`

The seam should be named `credentialTolerantCommands`, live on `IntegrationModule`, and be validated with the same registry helper pattern as `artifactScopedCommands`. `validateCommandArray` already enforces that module-declared command-list values are string arrays whose entries exist in the module command map, so the new list should reuse that primitive instead of adding parallel validation. `integrations/_internal/types.ts`, `integrations/_internal/registry.ts`

Lens should declare the partner API key under `profiles.prod.credentials.partner_api_key_env`, not `settings`, because the standing integration contract says secret material belongs in `profiles.credentials` while `settings.*_env` is for operational env names. The config parser already preserves extra credential keys and `resolveIntegrationProfile` returns the full profile config, so the command can read `ctx.config.profiles[ctx.profile].credentials.partner_api_key_env` or the resolved profile config if the implementation exposes it without a schema migration. `integrations/docs/integration-contract.md`, `integrations/_internal/config.ts`, `integrations/_internal/profiles.ts`

The command implementation should be command-local, not a broad auth refactor. Lens already has command-local exchange precedent in `doctor.ts`, and the generic `exchangeAgentSession` already supports Lens's `/auth/token` and `token` response field through config. `mint-key` and optional `rotate-key` should pass the partner key into `exchangeAgentSession` with their own requested scopes, then call the key routes with the returned bearer token. `integrations/lens/commands/doctor.ts`, `integrations/_internal/auth.ts`, `integrations/lens/config.yaml`

# Recommended Direction

1. Keep implementation Step 0 outside normal code edits. Record the live partner-ceiling result in the issue artifacts. If `keys.read` is absent, stop. If `keys.read` exists but `keys.manage` is absent, implement mint-only and remove rotate from the implementation contract. If all requested scopes are granted, implement both commands.

2. Add the runner seam in one pass:
   - `IntegrationModule.credentialTolerantCommands?: string[]`.
   - `registry.ts` validates it via `validateCommandArray`.
   - `_runner.ts` computes one predicate such as `command === 'doctor' || module.credentialTolerantCommands?.includes(command) === true`, then uses it for both `allowMissingCredentials` and runner-managed exchange skip.
   - `doctor` remains universally tolerant so seo-spider does not need module churn. `integrations/_runner.ts`, `integrations/seo-spider/index.ts`

3. Implement Lens key commands in Lens-local files:
   - `commands/mint-key.ts`: read `LENS_PARTNER_API_KEY_PROD` through `profiles.prod.credentials.partner_api_key_env`, read `LENS_PROJECT_ID_PROD` through existing `getLensProjectId`, exchange with `projects.read` and `keys.read`, then call `GET /v1/projects/{projectId}/api-key`.
   - `commands/rotate-key.ts`, only if Step 0 permits it: same credential lookup, exchange with `projects.read`, `keys.read`, and `keys.manage`, then call `POST /v1/projects/{projectId}/api-key/rotate`.
   - Register `mint-key` and conditional `rotate-key` in `config.yaml`, `index.ts`, and `credentialTolerantCommands`; register only `rotate-key` in `writeCommands`. `integrations/lens/index.ts`, `integrations/lens/shared.ts`

4. Keep reveal handling deliberately split:
   - The command prints the one-time plaintext reveal block itself, after the API call and before returning.
   - The returned JSON never contains the raw key and should contain only masked operational fields such as `ok`, `action`, `hasActiveKey`, `keyPrefix`, `keyLast4`, `minted`, `revealed`, and `storeAsEnvVar`.
   - Existing-key response must explain that plaintext is unrecoverable and rotation is the remedy, without rotating. `integrations/_runner.ts`, `integrations/lens/README.md`

5. Update declaration and verifier honesty in the same slice:
   - Move `LENS_PARTNER_API_KEY_PROD` from `settings.documented_credential_envs` to `profiles.prod.credentials.partner_api_key_env`.
   - Widen `collectActiveIntegrationProfileCredentialNamesFromConfigs` from literal `api_key_env` to all `credentials.*_env` string values.
   - Pin this in `verify-secret-env-index-self-test.ts`.
   - Update `.env.example` text so the partner key is no longer described as runtime-unused once `mint-key` consumes it. `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts`, `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-self-test.ts`, `.env.example`

6. Update docs only where the implementation changes the contract:
   - Lens README makes `bun run integration lens mint-key` the primary bootstrap path and keeps the manual master or partner login chain as fallback.
   - Integration contract documents `credentialTolerantCommands`, the narrow admission rule, the extra `credentials.*_env` command-local caveat, and the removal of `documented_credential_envs` as a live Lens lane. `integrations/lens/README.md`, `integrations/docs/integration-contract.md`

# Risks

- The biggest risk is accidentally letting `mint-key` go through runner-managed exchange. That would still require `LENS_PROJECT_API_KEY_PROD` and would fail before the command can bootstrap anything. The same predicate must control both profile credential tolerance and exchange skipping. `integrations/_runner.ts`
- The second risk is leaking the reveal-once key through the normal returned JSON, because the runner prints every command result as JSON. A test should fail if the raw `oneTimeApiKey` appears anywhere in the result object. `integrations/_runner.ts`, `integrations/tests/lens.test.ts`
- The verifier change broadens a shared collector. Keep the implementation literal and typed: collect only credential object entries whose key ends with `_env` and whose value is a non-empty string, then pin it with the existing self-test harness. `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts`
- `rotate-key` must be all-or-nothing with Step 0. Shipping a command that always fails on the partner ceiling would add a misleading operational surface. `issues/open/lens-mint-key/planning/plan.md`
- The current `implementation/plan.md` still says execution trigger is pending. Implementation synthesis should replace that scaffold before `implement-issue` runs, otherwise the execution contract will be thinner than the planning decision.

# Simpler Alternative

If Step 0 returns `keys.read` without `keys.manage`, the simpler implementation is the preferred one: ship only `mint-key`, omit `rotate-key`, avoid `writeCommands` changes for Lens beyond the existing `resolve`, and document rotation as out of scope until the partner ceiling changes. The runner seam, partner credential declaration, verifier widening, README update, and tests still remain necessary because mint still needs to run without `LENS_PROJECT_API_KEY_PROD`.

# Checklist

- [ ] Run Step 0 in the issue worktree and record `grantedScopes` before code edits.
- [ ] Decide rotate inclusion from Step 0 and keep the file/config/register/test surface consistent with that decision.
- [ ] Add `credentialTolerantCommands` to `IntegrationModule`, registry validation, and the runner tolerance predicate.
- [ ] Add runner tests proving declared tolerant commands run without the profile API key, non-tolerant commands still fail, unknown tolerant command names fail registry load, and seo-spider doctor remains credential-tolerant.
- [ ] Add Lens `mint-key` with partner-key env lookup, command-local exchange, `GET /api-key`, reveal block, and masked result.
- [ ] Add Lens `rotate-key` only if permitted, behind `writeCommands` and `--confirmed-by-user true`.
- [ ] Move partner env declaration to `profiles.prod.credentials.partner_api_key_env`; delete Lens `settings.documented_credential_envs`.
- [ ] Widen and self-test the secret-env profile credential collector.
- [ ] Update `.env.example`, Lens README, and integration contract in the same slice.
- [ ] Add Lens tests for mint fresh key, existing key, no raw plaintext in result, and rotate guard if rotate ships.
- [ ] Run `bun run hooks:typecheck`, `bun test integrations/tests/lens.test.ts`, `bun test integrations/tests/runner.test.ts`, `bun run integrations:verify`, and `bun run validators:verify-secret-env-index`.

## Rebuttal Addendum

Claude's implementation position is broadly compatible with the planning synthesis and should mostly be adopted as execution detail. The useful additions are concrete: `IntegrationContext` exposes the partner declaration through `ctx.config.profiles[ctx.profile].credentials.partner_api_key_env`, not through a carried `ResolvedProfile`; the runner will always print the masked returned JSON after any command-local reveal block; and shared Lens helpers should wait until `rotate-key` actually survives Step 0. Those points sharpen the execution plan without changing the approved shape. `integrations/_internal/types.ts`, `integrations/_runner.ts`, `integrations/lens/shared.ts`

I agree that implementation synthesis should spell out the reveal ordering precisely. The planning decision's "printed last" language is only true inside the command body: `mint-key` can print the plaintext reveal block as its final side effect before returning, but the runner's existing `console.log(JSON.stringify(result, null, 2))` will still follow with the masked result. That is acceptable because the runner prints every command result and the result object must structurally exclude plaintext. No runner output change should be added for this issue. `integrations/_runner.ts`

I also agree with Claude's correction on profile access. The implementation should not add `profileConfig` to `IntegrationContext`; it should read the already-validated config at `ctx.config.profiles[ctx.profile].credentials.partner_api_key_env`, then resolve that env name through `ctx.envValues`. The config parser preserves extra credential keys, profile resolution already returns the selected profile name, and context already carries the full integration config, so adding a context field would be parallel state. `integrations/_internal/config.ts`, `integrations/_internal/profiles.ts`, `integrations/_internal/types.ts`

I do not think the Step 0 contract should be expanded into a second mandatory live schema probe. The operator-locked Step 0 is specifically a partner-ceiling check: request `projects.read`, `keys.read`, and `keys.manage`, record `grantedScopes`, and touch no key routes. Fetching `/v1/schema` or `/v1/openapi.json` is read-only, but it does not decide the ceiling branch and would turn a clean authorization gate into an API-shape discovery gate. The Lens README already documents the key routes and `oneTimeApiKey` reveal shape; if implementation wants extra confidence, it can inspect the OpenAPI as non-gating prep after the scope ceiling is known, not as part of the blocking Step 0. `issues/open/lens-mint-key/planning/plan.md`, `integrations/lens/README.md`, `integrations/lens/commands/doctor.ts`

I would also narrow Claude's verifier cleanup. Moving Lens off `settings.documented_credential_envs` is required, and the live grep shows Lens is the only current config declarer. But deleting `collectActiveIntegrationDocumentedCredentialEnvNamesFromConfigs` and its exported source category is a shared verifier API change, not necessary for the Lens bootstrap fix. The smallest safe implementation is to remove the Lens declaration, update the live coverage expectation so `LENS_PARTNER_API_KEY_PROD` is covered by `integrationProfileCredentials`, widen the profile collector to all `credentials.*_env` values, and update contract prose so `documented_credential_envs` is not the Lens lane anymore. Full global removal of that collector should only happen if implementation synthesis explicitly chooses to retire the lane across the framework. `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`, `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts`, `integrations/docs/integration-contract.md`

Claude's plaintext-leak warning is worth carrying forward: success parsing should never wrap a success body containing `oneTimeApiKey` into an error message, and tests should assert both the returned JSON and relevant failure-path messages exclude the raw reveal. The current `lensRequestJson` only includes response bodies for non-OK responses, so the implementation should preserve that boundary rather than adding broad catch/wrap behavior around successful key responses. `integrations/lens/shared.ts`, `integrations/tests/lens.test.ts`

## Addendum Log

- 2026-07-02: Codex wrote the independent implementation position from `implementation/plan.md`, inherited `planning/plan.md`, and live codebase grounding without reading Claude's implementation position.
- 2026-07-02: Codex wrote the implementation rebuttal addendum against Claude's independent implementation position only; Claude's rebuttal addendum was not read.
