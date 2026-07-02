# Planning Brief

Seed: `issues/open/lens-mint-project-key.md`
Issue root: `issues/open/lens-mint-key/`

## User Intent Snapshot

- Requested change: Add a minimal Lens runner command that mints (ensure-on-read) the project API key using the partner API key as its credential, plus an explicitly guarded rotate path if the partner scope ceiling allows it.
- Outcome sought: `bun run integration lens mint-key` bootstraps `LENS_PROJECT_API_KEY_PROD` end to end with no manual master-password `curl` chain; the reveal-once plaintext reaches the operator's terminal exactly once and the operator pastes it into the root `.env` themselves.
- Why this matters now: Every other Lens command depends on the project key, but the framework cannot produce it; the manual bootstrap is the last hand-rolled `curl`-against-production step in the integration.
- Constraints and exclusions: Confined to the Lens integration plus the minimal generic seam the bootstrap-ordering fork requires; no partner management, no project CRUD, no partner-key rotation, no multi-project sweeps; plaintext never lands in artifacts, logs, or committed files; prod-only.
- Decision trigger: Operator instruction (2026-07-02) explicitly lifted the `lens-api-docs` non-goal "no partner-key-consuming runner command" for this one command.

## Operator-Locked Decisions (grill outcomes, 2026-07-02)

1. Dependency: `lens-api-docs` merged to main (`e1785570`) before planning positions were written; this issue plans against the live migrated `/v1` prod-only surface on main. The earlier hold-until-merge decision is satisfied and closed.
2. Partial scope ceiling: if the live check shows `keys.read` granted but `keys.manage` NOT granted, ship mint-only and drop rotate from this issue (record the ceiling finding; a future issue may add rotate). If even `keys.read` is not granted, halt the issue with the finding — not implementable from the framework side.
3. Slug: `lens-mint-key` (seed filename stays `lens-mint-project-key.md`).
4. Live partner-ceiling verification runs during the implementation phase, inside the issue worktree once it is created, as blocking Step 0: `POST /v1/auth/token` with `LENS_PARTNER_API_KEY_PROD` requesting `projects.read`, `keys.read`, `keys.manage`; inspect `grantedScopes`; touch no key routes. The result is recorded in the issue artifacts before any other implementation step runs.

## Scope

- `integrations/lens/config.yaml` — declare the new command(s); move `LENS_PARTNER_API_KEY_PROD` into `profiles.prod.credentials.partner_api_key_env` and delete `settings.documented_credential_envs`.
- `integrations/lens/commands/mint-key.ts` (and conditionally `rotate-key.ts`); `integrations/lens/shared.ts` only for genuinely shared helpers.
- `integrations/lens/index.ts` — command registration; `credentialTolerantCommands` declaration; `writeCommands` for rotate if it survives Step 0.
- `integrations/_internal/types.ts` + `integrations/_internal/registry.ts` + `integrations/_runner.ts` — the minimal `credentialTolerantCommands` seam only (the runner currently hardcodes `doctor` as the sole credential-tolerant, exchange-free command at `integrations/_runner.ts:98-106,149`).
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts` — widen the profile-credentials collector from the literal `api_key_env` key to every `credentials.*_env` key, with a pinning test.
- `integrations/tests/lens.test.ts`; `integrations/tests/runner.test.ts` for the seam; the secret-env verifier's test surface for the widened collector.
- `integrations/lens/README.md` — Credential Bootstrap section: framework-native mint path becomes primary, manual master-login chain becomes fallback.
- `integrations/docs/integration-contract.md` — credential-tolerant classification documented; `documented_credential_envs` lane retired; profile-resolution non-consumption caveat added.
- `.env.example` exact-set parity in the same slice; `.claude/docs/reference-index.md` rows whose purpose text drifts.

## Non-Goals

- No partner management commands, no project CRUD, no partner-key rotation, no multi-project key inventory.
- No broad `_internal` auth refactor.
- The command never reads or writes `.env`; the plaintext handoff to the operator is deliberately manual.
- No change to Lens production API behavior from this repo; the Lens app stays framework-unaware.
- No local profile, no local env names (prod-only operator lock inherited from `lens-api-docs`).

## Deliverables

1. `mint-key` Lens runner command: command-local partner-key exchange (`projects.read`, `keys.read`) → `GET /v1/projects/{projectId}/api-key` (ensure-on-read) → command-printed reveal-once block plus masked returned result.
2. `rotate-key` command behind the existing `--confirmed-by-user true` write guard and `writeCommands` declaration, requesting `projects.read`, `keys.read`, `keys.manage` — implemented only if Step 0 grants `keys.manage`.
3. The `credentialTolerantCommands` runner/`_internal` seam: an optional module-declared command list, registry-validated via `validateCommandArray`, controlling both `allowMissingCredentials` profile resolution and the runner-managed exchange skip.
4. Partner env declaration moved to `profiles.prod.credentials.partner_api_key_env`; `documented_credential_envs` deleted; secret-env verifier widened to collect every `credentials.*_env` key with a pinning test; `.env.example` parity; `bun run validators:verify-secret-env-index` passing.
5. Updated `integrations/lens/README.md` bootstrap section and `integrations/docs/integration-contract.md` (seam admission rule, credentials caveat, retired docs-only lane).
6. Test coverage in `integrations/tests/lens.test.ts`, `integrations/tests/runner.test.ts` (seam + seo-spider doctor regression), and the verifier's test surface.

## Inputs Reviewed

- Seed report `issues/open/lens-mint-project-key.md` (imported 2026-07-02; recorded as `seed_path` in `state.yaml`).
- Operator grill answers (two rounds, 2026-07-02), recorded under Operator-Locked Decisions.
- Both independent consultant positions plus both rebuttal addendums, including the operator-requested deeper round (`planning/claude.md`, `planning/codex.md`).
- Post-merge main surfaces: `integrations/lens/config.yaml`, `integrations/lens/README.md`, `integrations/lens/shared.ts`, `integrations/lens/index.ts`, `integrations/lens/commands/doctor.ts`, `integrations/_runner.ts`, `integrations/_internal/auth.ts`, `integrations/_internal/types.ts`, `integrations/_internal/profiles.ts`, `integrations/_internal/config.ts`, `integrations/_internal/registry.ts`, `integrations/docs/integration-contract.md`, `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts`.

## Findings

- The runner performs the profile-credential session exchange before every non-doctor command on auth-declaring integrations (`integrations/_runner.ts:143-163`); `doctor` is the only credential-tolerant classification and it is hardcoded (`command === 'doctor'`, line 98). A mint command needs both halves of that tolerance: `allowMissingCredentials` at profile resolution and no runner-managed exchange. A convention-only, no-runner-change shape is infeasible — `resolveIntegrationProfile` throws on the missing project key before any command code runs (`integrations/_internal/profiles.ts:61-65`).
- Precedent exists for command-local exchange: `integrations/lens/commands/doctor.ts:52-62` already calls `exchangeAgentSession` directly with the shared `_internal/auth` helper. The `lens-api-docs` rejection of command-local exchange was scoped to commands able to use the runner-managed exchange; a key-management command categorically cannot.
- The migrated auth config is declarative (`exchange_path: /auth/token`, `token_field: token`), so a command-local partner exchange reuses `exchangeAgentSession` unchanged — only the `apiKey` value and requested scopes differ.
- `writeCommands` is a per-command list enforced before dispatch (`integrations/_runner.ts:109`, `assertWriteGuard`). A `--rotate` flag inside one command cannot be selectively guarded — guarding the command would force `--confirmed-by-user` onto plain mint too.
- The module-list idiom already carries registry-load validation: `artifactScopedCommands` is validated against declared commands via `validateCommandArray` (`integrations/_internal/registry.ts:12-18,61`); the new classification list uses the same path so typos fail loudly instead of silently reinstating credential enforcement.
- The config parser preserves extra credential keys: `validateProfile` spreads `...credentials` before pinning `api_key_env` (`integrations/_internal/config.ts:42-46`), and `resolveIntegrationProfile` returns the full profile config (`integrations/_internal/profiles.ts:73`), so a command reads `partner_api_key_env` from the resolved profile's `credentials` with no schema change.
- The secret-env verifier collects profile credentials solely via the literal `api_key_env` key and every `settings.*_env` name (`verify-secret-env-index-shared.ts:141-176`). No active integration declares any `credentials.*_env` key besides `api_key_env`, so widening that collector has an empirically empty blast radius. Every live `settings.*_env` today is a non-secret operational name (`ssh_host_env`, `ssh_user_env`, `project_id_env`).
- The runner prints the command's returned JSON result to stdout (`integrations/_runner.ts:172`); nothing else captures it, but command results are the machine-readable surface and can be artifact-written by future tooling.
- `integrations/docs/integration-contract.md:35` states secret material belongs in `profiles.credentials` and defines `settings.documented_credential_envs` as credentials "consumed by no runner command" — once mint consumes the partner key, that lane is dishonest for it.
- The README Credential Bootstrap section (`integrations/lens/README.md:68-78`) already names the partner-key exchange as the automation-friendly alternative; scope ceiling wording is contract-derived, never live-executed — hence Step 0.

## Judge Synthesis

Both consultants independently landed on the same core shape: a narrow module-declared runner seam, command-local partner exchange reusing `exchangeAgentSession`, a separate write-guarded `rotate-key`, unguarded ensure-on-read mint with least-privilege scopes, and a command-printed reveal block with a masked returned result. Five of the six planning forks converged without judgment.

Fork 2 (partner env declaration home) ended in crossed concessions: after the deeper debate round, Claude conceded to Codex's original `profiles.prod.credentials.partner_api_key_env`, while Codex conceded to Claude's original `settings.partner_api_key_env`. Judged on the live evidence, the credentials lane wins:

- The contract's standing rule is "secret material belongs in `profiles.credentials`; non-secret operational env names belong in `settings`" (`integrations/docs/integration-contract.md:35`). Every live `settings.*_env` is a non-secret name; the settings lane would put the first secret env into it and force a boundary loosening that weakens a security-relevant invariant for every future integration.
- Codex's retreat reason — the declaration would be mechanically misleading because profile resolution consumes only `api_key_env` — is fully addressed by the conceded conditions: the contract states explicitly that extra `credentials.*_env` entries are command-local credentials the owning command checks itself, and the command genuinely reads the declaration through the resolved profile's preserved `credentials` (`integrations/_internal/profiles.ts:73`), so the reader is real and profile-scoped.
- The cost difference is one small collector widening with an empirically empty blast radius, pinned by a test — a bounded price for keeping one clean rule ("secret env names live under `credentials`") instead of two blurred lanes.

Improvements adopted from the rebuttal rounds, both sides agreeing: registry validation of the new list via `validateCommandArray`; seo-spider doctor regression coverage (the seam replaces a shared special case, not a Lens branch); rotate requesting the full `projects.read`, `keys.read`, `keys.manage` scope set; `storeAsEnvVar` in the masked result.

## Decision

1. **Runner seam**: add optional `credentialTolerantCommands?: string[]` to `IntegrationModule`; runner test becomes `command === 'doctor' || module.credentialTolerantCommands?.includes(command)` for both `allowMissingCredentials` resolution and the exchange skip. `doctor` stays universally tolerant with no per-integration declaration (seo-spider module untouched); the list is registry-validated via `validateCommandArray`. The contract documents the narrow admission rule: only commands that cannot hold the profile credential (key bootstrap) qualify, and each is responsible for its own credential checks and session behavior.
2. **Partner env home**: `profiles.prod.credentials.partner_api_key_env` in `integrations/lens/config.yaml`; `settings.documented_credential_envs` deleted in the same slice with `.env.example` exact-set parity. The secret-env verifier's profile-credentials collector widens from the literal `api_key_env` key to every `credentials.*_env` key, with a test pinning that every such value is coverage-required. The contract gains the caveat that profile resolution consumes only `api_key_env`; additional `credentials.*_env` entries are command-local credentials.
3. **Rotate delivery**: separate `rotate-key` command in `writeCommands`, dispatch-refused without `--confirmed-by-user true`, requesting `projects.read`, `keys.read`, `keys.manage`; built only if Step 0 grants `keys.manage` (Operator-Locked Decision 2).
4. **Reveal mechanics**: the command prints a clearly delimited reveal block to stdout itself, last, only when `oneTimeApiKey` is non-null, including the instruction to store the value as `LENS_PROJECT_API_KEY_PROD` in the root `.env`; the returned JSON result is masked — `{ ok, action, hasActiveKey, keyPrefix, keyLast4, minted, revealed, storeAsEnvVar }` with no plaintext field — so the machine-readable surface structurally cannot leak.
5. **Name**: `mint-key`.
6. **Mint guard**: `mint-key` is not a write command; ensure-on-read creates a key only when none exists and invalidates nothing. Mint scopes are least-privilege (`projects.read`, `keys.read`); `keys.manage` is requested only by `rotate-key`.

No fork remains open. Planning awaits operator approval to advance to implementation drafting.

## Detailed Checklist

### Workstream 0 — Live partner-ceiling verification (implementation Step 0, blocking)

- [ ] In the issue worktree, with `LENS_PARTNER_API_KEY_PROD` present, `POST /v1/auth/token` requesting `projects.read`, `keys.read`, `keys.manage`; record `grantedScopes` verbatim in the implementation artifacts. Touch no key routes.
- [ ] Branch per Operator-Locked Decision 2: all granted → full scope; `keys.read` without `keys.manage` → drop rotate deliverables and record the descope; no `keys.read` → halt the issue with the finding.

### Workstream 1 — Runner seam

- [ ] `integrations/_internal/types.ts`: optional `credentialTolerantCommands?: string[]` on `IntegrationModule`.
- [ ] `integrations/_internal/registry.ts`: validate the list against declared commands via `validateCommandArray`, mirroring `artifactScopedCommands`.
- [ ] `integrations/_runner.ts`: widen the doctor lane (profile tolerance at line 98 + exchange skip at line 149) to include declared credential-tolerant commands.
- [ ] `integrations/tests/runner.test.ts`: tolerant command runs without `LENS_PROJECT_API_KEY_PROD`; non-tolerant commands still hard-require it; Lens and seo-spider doctor behavior unchanged; registry rejects an undeclared command name in the list.

### Workstream 2 — Mint command

- [ ] `integrations/lens/commands/mint-key.ts`: resolve `partner_api_key_env` from the resolved profile's `credentials` and project id from `settings.project_id_env`, each with a specific error naming the missing var; command-local `exchangeAgentSession` with `projects.read`, `keys.read`; `GET /projects/{projectId}/api-key` via `lensRequestJson`.
- [ ] Non-null `oneTimeApiKey`: delimited reveal block printed last on stdout with the store-as-`LENS_PROJECT_API_KEY_PROD` instruction; plaintext excluded from the returned result and anything artifact-writable or logged.
- [ ] `oneTimeApiKey: null`: report `hasActiveKey`, `keyPrefix`, `keyLast4`, plaintext unrecoverability, and rotation as the remedy; do NOT rotate automatically.
- [ ] Returned result shape `{ ok, action, hasActiveKey, keyPrefix, keyLast4, minted, revealed, storeAsEnvVar }`; command is not artifact-scoped; nothing under `.temp/` is written.
- [ ] Register in `integrations/lens/index.ts` (`commands` + `credentialTolerantCommands`) and `integrations/lens/config.yaml` `commands`.

### Workstream 3 — Rotate path (conditional on Step 0)

- [ ] `integrations/lens/commands/rotate-key.ts`: declared in `writeCommands` and `credentialTolerantCommands`, dispatch-refused without `--confirmed-by-user true`; `POST /projects/{projectId}/api-key/rotate` with `projects.read`, `keys.read`, `keys.manage`; same reveal-once mechanics and masked result.

### Workstream 4 — Declaration honesty, verifier, and docs

- [ ] `integrations/lens/config.yaml`: add `profiles.prod.credentials.partner_api_key_env: LENS_PARTNER_API_KEY_PROD`; delete `settings.documented_credential_envs`; same slice.
- [ ] `verify-secret-env-index-shared.ts`: widen the profile-credentials collector to every `credentials.*_env` key; add a test pinning that every `credentials.*_env` value is coverage-required.
- [ ] `.env.example` exact-set parity; `bun run validators:verify-secret-env-index` passes with no double declaration and no lost coverage.
- [ ] `integrations/lens/README.md`: framework-native mint path primary, manual master-login chain fallback; rotate documented per Step 0 outcome.
- [ ] `integrations/docs/integration-contract.md`: credential-tolerant classification with its narrow admission rule; profile-resolution non-consumption caveat for extra `credentials.*_env` entries; `documented_credential_envs` definition retired; command-local-exchange rationale revisited honestly.
- [ ] `.claude/docs/reference-index.md`: update rows whose purpose text drifts.

### Workstream 5 — Regression and verification

- [ ] All four existing Lens commands and their tests behaviorally untouched; seo-spider doctor exercised.
- [ ] `bun run hooks:typecheck` (or repo typecheck surface), `integrations/tests/lens.test.ts`, `integrations/tests/runner.test.ts`, `integrations:verify`, `verify-secret-env-index` all pass.
- [ ] No plaintext key, master password, or partner password appears in any committed file, artifact, or log; a test fails if the command result contains the raw key.

## Acceptance Criteria

- `bun run integration lens mint-key` mints/reads the project key using only `LENS_PARTNER_API_KEY_PROD` + `LENS_PROJECT_ID_PROD`, with no dependency on an existing `LENS_PROJECT_API_KEY_PROD`.
- Reveal-once plaintext reaches stdout once via the command-printed block and never any artifact, log file, committed file, or the returned JSON result.
- Existing-key case reports `hasActiveKey`, `keyPrefix`, `keyLast4`, and plaintext unrecoverability without rotating.
- Rotation (if in scope after Step 0) only happens behind the write guard via the separate `rotate-key` command declared in `writeCommands`.
- `LENS_PARTNER_API_KEY_PROD` is declared exactly once, under `profiles.prod.credentials.partner_api_key_env`; the widened verifier collector is test-pinned; `verify-secret-env-index` passes.
- All four existing Lens commands, seo-spider doctor, and their tests are untouched in behavior; typecheck, both test files, `integrations:verify`, and `verify-secret-env-index` pass.
- README documents the framework-native mint path as primary, manual chain as fallback; the contract documents the seam's admission rule and the credentials caveat.
- The partner-ceiling live verification result is recorded in the issue artifacts before any other implementation step.

## Constraints And Exclusions

- Do not change Lens production API behavior from the framework repo; do not make the Lens app framework-aware.
- Never store or expose Lens API keys, the master password, partner passwords, or reveal-once plaintext in docs, artifacts, logs, or committed files.
- Prod-only: no local profile, no local env names (operator decision inherited from `lens-api-docs`).
- Mint/read/rotate of one project's key only; every other key-management surface is out.
- No broad `_internal` auth refactor; the generic seam is the minimal one the bootstrap-ordering fork actually requires.
- This issue supersedes, by operator instruction (2026-07-02), the `lens-api-docs` non-goal "no partner-key-consuming runner command" — for this one command only.

## Done Means

An operator with only the partner key and project id in the root `.env` runs one framework command, reads the project key once from their terminal, pastes it into `.env`, and every Lens command works — with rotation either safely guarded or honestly descoped per the live ceiling finding.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/llm-context.md`
- `issues/config.yaml`
- `issues/.scripts/lifecycle.ts`
- `integrations/_runner.ts`
- `integrations/_internal/auth.ts`
- `integrations/_internal/types.ts`
- `integrations/_internal/profiles.ts`
- `integrations/_internal/config.ts`
- `integrations/_internal/registry.ts`
- `integrations/lens/config.yaml`
- `integrations/lens/index.ts`
- `integrations/lens/shared.ts`
- `integrations/lens/commands/doctor.ts`
- `integrations/lens/README.md`
- `integrations/seo-spider/config.yaml`
- `integrations/hyperframes/config.yaml`
- `integrations/docs/integration-contract.md`
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts`

## Doc/Code Tensions

- Seed vs main at import time: the seed described the post-`lens-api-docs` surface while main still carried the pre-migration `/agent` shape; `lens-api-docs` merged mid-import (`e1785570`), resolving the divergence. Post-merge main was re-verified: `integrations/lens/config.yaml` confirmed (prod-only, `/v1`, `exchange_path`, `token_field`, `documented_credential_envs`).
- `integrations/docs/integration-contract.md:35` defines `documented_credential_envs` as consumed by no runner command; this issue deliberately breaks that condition for `LENS_PARTNER_API_KEY_PROD`. Resolved by Decision 2: the declaration moves to `profiles.prod.credentials.partner_api_key_env`, the docs-only lane entry is deleted, and the contract gains the profile-resolution non-consumption caveat.
- Runner-managed session exchange is documented as running before every non-doctor command; a key-minting command cannot satisfy that shape. Resolved by Decision 1: the hardcoded doctor lane generalizes to `credentialTolerantCommands` with a documented narrow admission rule; `doctor.ts`'s existing command-local `exchangeAgentSession` call is the live precedent.
- Seed's Sanitized Evidence asserts the partner ceiling only from contract wording; never live-executed. Resolution: blocking implementation Step 0 (Operator-Locked Decision 4).
- Synthesis-pass confirmations: `validateCommandArray` at `registry.ts:61` (confirmed), `validateProfile` credential spread at `config.ts:42-46` (confirmed), `resolveIntegrationProfile` consuming only `api_key_env` and returning the full profile config at `profiles.ts:61-73` (confirmed), contract secrets/settings boundary at `integration-contract.md:31,35` (confirmed).

## Addendum Log

- 2026-07-02: Issue imported from seed `issues/open/lens-mint-project-key.md` at slug `lens-mint-key`; planning grill round 1 (dependency, partial-ceiling policy, slug, live-check timing) answered by operator.
- 2026-07-02: `lens-api-docs` merged to main mid-import; grill round 2 settled live-check timing as implementation Step 0 inside the issue worktree; hold-until-merge decision closed as satisfied.
- 2026-07-02: Planning synthesis — both positions plus both rebuttal rounds (including the operator-requested deeper round) merged; all six forks settled; fork 2's crossed concessions judged for the profile-credentials lane on live contract evidence.
