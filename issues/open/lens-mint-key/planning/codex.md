# Position

Codex recommends implementing this as a narrow Lens bootstrap addition, not as a broader integration-auth redesign. The issue is real because the runner currently resolves the configured profile credential before dispatch and only lets `doctor` proceed without it; every other auth-declaring command then receives a runner-managed session exchange before its handler runs. A project-key mint command cannot use that path because the project key is the missing output, not the input. `integrations/_runner.ts`; `integrations/_internal/profiles.ts`; `integrations/docs/integration-contract.md`

The planning brief's Step 0 live ceiling check is the right blocker and should stay in implementation, not planning. It verifies whether the partner API key can receive `keys.read` and `keys.manage` through the existing Lens `/v1/auth/token` exchange without touching key routes, then either keeps rotate, descopes rotate, or halts when mint is impossible. `integrations/lens/config.yaml`; `integrations/lens/README.md`; `integrations/lens/shared.ts`

My strongest recommendation is to add one module-level runner classification for commands that manage their own profile credential and session behavior. Name it around the profile credential rather than generic auth, for example `profileCredentialOptionalCommands`, and make it control both current `allowMissingCredentials` behavior and the "skip runner-managed exchange" branch. This replaces the hardcoded `command === 'doctor'` rule with a declared integration-module contract while preserving `doctor` as the existing precedent. `integrations/_runner.ts`; `integrations/_internal/types.ts`; `integrations/lens/commands/doctor.ts`; `integrations/seo-spider/index.ts`

The Lens module should declare `doctor`, `mint-key`, and conditionally `rotate-key` in that classification. The mint and rotate handlers then perform command-local partner exchange by reusing `exchangeAgentSession` and `buildLensExchangePayload`, changing only the API key value and requested scopes. This keeps the app-specific Lens `/v1/auth/token` translation in the current helper path instead of duplicating fetch/auth payload logic. `integrations/_internal/auth.ts`; `integrations/lens/shared.ts`; `integrations/lens/commands/doctor.ts`

# Recommended Direction

Implement two commands if the Step 0 ceiling allows it:

- `mint-key`: unguarded, non-artifact-scoped, profile-credential optional, requests `projects.read` and `keys.read`, calls `GET /v1/projects/{projectId}/api-key`, and never writes `.env`.
- `rotate-key`: added only when Step 0 grants `keys.manage`, profile-credential optional, declared in `writeCommands`, requests `projects.read`, `keys.read`, and `keys.manage`, and calls `POST /v1/projects/{projectId}/api-key/rotate`.

Do not use a `--rotate` flag on `mint-key`. The runner write guard is per command, so a flag would either leave rotate under-guarded or force `--confirmed-by-user true` onto ordinary mint. A separate command fits the existing `writeCommands` enforcement exactly. `integrations/_runner.ts`; `integrations/lens/index.ts`; `integrations/tests/runner.test.ts`

Move `LENS_PARTNER_API_KEY_PROD` out of `settings.documented_credential_envs` and into a consumed credential declaration under the prod profile, for example `profiles.prod.credentials.partner_api_key_env`. Then update the secret-env reader to collect all `profiles.*.credentials.*_env` names, not only `api_key_env`. This matches the contract statement that secret material belongs in `profiles.credentials` and avoids pretending a consumed partner key is still documentation-only. `integrations/docs/integration-contract.md`; `integrations/lens/config.yaml`; `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts`

Use command-printed reveal mechanics: the command writes one explicit reveal block to stdout only when `oneTimeApiKey` is non-null, then returns a masked JSON result for the runner's normal `console.log(JSON.stringify(result, null, 2))`. The returned result should include non-secret state such as `hasActiveKey`, `keyPrefix`, `keyLast4`, `plaintextReturned`, and `storeAsEnvVar`, but never the plaintext key. `integrations/_runner.ts`; `integrations/lens/shared.ts`; `integrations/lens/README.md`

Treat ensure-on-read mint as not requiring the write guard. It may create the first key, but it does not invalidate an existing key and is the explicit bootstrap command the operator asked for. Rotation is the destructive path and should remain behind `--confirmed-by-user true`. `integrations/_runner.ts`; `integrations/lens/README.md`

# Risks

- The new runner classification can become vague if it is named as broad auth bypass. Keep the name tied to the profile credential and document that commands in the list are responsible for their own credential checks and any command-local session exchange. `integrations/_runner.ts`; `integrations/docs/integration-contract.md`
- Adding another secret env reader path can create `.env.example` drift if the verifier still only collects `credentials.api_key_env`. Update the shared verifier and add a focused coverage assertion for `partner_api_key_env`. `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts`
- Printing plaintext inside a command while the runner also prints JSON is safe only if the returned JSON is masked. Tests should fail if the command result contains the raw key. `integrations/_runner.ts`; `integrations/tests/lens.test.ts`
- The live partner key may lack `keys.manage`; the plan should explicitly descope rotate in that branch instead of leaving dead config declarations or skipped tests behind. `issues/open/lens-mint-key/planning/plan.md`
- If the partner key lacks `keys.read`, implementation should halt before any code changes that assume the command can work end to end. `issues/open/lens-mint-key/planning/plan.md`

# Simpler Alternative

The simpler but weaker alternative is to leave the runner hardcoded around `doctor` and add a one-off `if (integration === 'lens' && command === 'mint-key')` bypass. I do not recommend it. It would solve the immediate bootstrap but would encode a second hidden special case in the runner and would not teach the integration contract how future key-management commands should declare the same shape. `integrations/_runner.ts`; `integrations/docs/integration-contract.md`

A second alternative is to keep `LENS_PARTNER_API_KEY_PROD` under `settings.documented_credential_envs` and merely reword the docs. I also do not recommend that. The current contract says that lane is for credentials consumed by no runner command; after this issue, the partner key becomes a consumed command credential. `integrations/docs/integration-contract.md`; `integrations/lens/config.yaml`

# Checklist

- [ ] Step 0 live ceiling check: exchange `LENS_PARTNER_API_KEY_PROD` at `/v1/auth/token` with `projects.read`, `keys.read`, and `keys.manage`; record `grantedScopes`; touch no key routes before the branch decision. `integrations/lens/config.yaml`; `integrations/lens/README.md`
- [ ] Runner seam: add `profileCredentialOptionalCommands` or an equivalent module-level list to `IntegrationModule`; validate entries against declared commands; use it for both missing profile credential tolerance and runner-managed exchange skipping. `integrations/_internal/types.ts`; `integrations/_internal/registry.ts`; `integrations/_runner.ts`
- [ ] Preserve existing behavior: `doctor` still runs credential-tolerant for Lens and seo-spider, non-listed commands still require their configured profile credential, and auth-declaring non-listed commands still exchange before dispatch. `integrations/tests/runner.test.ts`; `integrations/lens/commands/doctor.ts`; `integrations/seo-spider/index.ts`
- [ ] Credential declaration: move the partner key env name into `profiles.prod.credentials.partner_api_key_env`; update the integration contract and secret-env verifier so consumed credential envs are indexed from profile credentials. `integrations/lens/config.yaml`; `integrations/docs/integration-contract.md`; `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts`
- [ ] Mint command: add `integrations/lens/commands/mint-key.ts`; resolve project id and partner key env names from config; perform command-local partner exchange; call ensure-on-read; reveal plaintext exactly once only when the API returns `oneTimeApiKey`. `integrations/lens/shared.ts`; `integrations/lens/index.ts`
- [ ] Existing-key branch: return non-secret state only and tell the operator plaintext is unrecoverable; do not rotate automatically. `integrations/lens/README.md`
- [ ] Rotate command: only if Step 0 grants `keys.manage`, add `rotate-key`, put it in `writeCommands`, require `--confirmed-by-user true`, and reuse the same reveal/masked-result behavior. `integrations/lens/index.ts`; `integrations/_runner.ts`
- [ ] README: make the framework-native command the primary bootstrap path and keep the master-password/manual chain as fallback context. `integrations/lens/README.md`
- [ ] Tests: cover missing project key tolerance for the listed command, continued failure for ordinary commands, command-local partner exchange payload/scopes, no raw plaintext in returned JSON, existing-key no-rotate behavior, and rotate write-guard behavior when in scope. `integrations/tests/lens.test.ts`; `integrations/tests/runner.test.ts`
- [ ] Verification: run the Lens tests, runner tests, `bun run integrations:verify`, `bun run validators:verify-secret-env-index`, and the repo typecheck surface named by the implementation plan. `package.json`; `integrations/verify.ts`

## Rebuttal Addendum

Pending rebuttal against Claude's independent planning position.

## Addendum Log

- 2026-07-02: Scaffold created at issue import.
- 2026-07-02: Codex independent planning position written from `planning/plan.md` and live repo context only; Claude's consultant file was not read.
