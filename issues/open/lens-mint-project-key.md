# Seeded Issue

## User Intent Snapshot

Add a minimal, surgical way to mint (and when explicitly confirmed, rotate) a Lens project API key programmatically from inside the Lens integration, using the partner API key as the credential. Today the framework can only consume an existing project key; obtaining one requires a human to log in with the master password and run manual `curl` steps. The operator wants that bootstrap step doable through `bun run integration lens ...` with the smallest possible change confined to the Lens integration.

## Observed Symptom

The `lens-api-docs` issue migrated the Lens integration to the live `/v1` API and documented the credential bootstrap chain, but deliberately locked a non-goal: "no partner-key-consuming runner command; `LENS_PARTNER_API_KEY_*` stays docs-defined and runtime-unused." The operator has now explicitly lifted that lock for one narrow purpose: the integration must be able to mint the project API key itself.

Concretely, to get `LENS_PROJECT_API_KEY_PROD` today an operator must, by hand:

1. `POST /v1/auth/login` with the master password (or a partner password).
2. `GET /v1/projects` to find the project id.
3. `GET /v1/projects/{projectId}/api-key` to trigger ensure-on-read minting and copy the reveal-once `oneTimeApiKey`.

The Lens API already supports the fully programmatic alternative — exchange a partner API key (`lenspp_...`) at `POST /v1/auth/token` requesting `projects.read`, `keys.read` (and `keys.manage` for rotation), then call the same project api-key routes with the bearer token — but no framework command exercises it.

## Expected Behavior

1. A new Lens runner command (working name `mint-key`; consult decides the final name) performs: partner-key exchange at `POST /v1/auth/token` with the key scopes → `GET /v1/projects/{projectId}/api-key` (ensure-on-read) → reports the result to the operator's terminal.
2. When the response carries a non-null `oneTimeApiKey`, the command surfaces it once, to stdout only, with an explicit instruction to store it as `LENS_PROJECT_API_KEY_PROD` in the root `.env`. The handoff is deliberately manual: the command reveals the key to the operator, and the operator pastes it into the project's `.env` themselves — the command never reads or writes `.env`. The plaintext never lands in artifacts under `.temp/`, in log files, or in any committed file.
3. When the project already has an active key (`oneTimeApiKey: null`), the command honestly reports that the plaintext is unrecoverable and does NOT rotate automatically.
4. Rotation is a separate, explicitly confirmed path (e.g. `--rotate` with the existing `--confirmed-by-user true` write guard, or a decision the consult phase makes): `POST /v1/projects/{projectId}/api-key/rotate` invalidates the old key, so it must be treated as a destructive write command in `writeCommands`.
5. The command consumes `LENS_PARTNER_API_KEY_PROD` (the currently docs-defined, runtime-unused variable) and `LENS_PROJECT_ID_PROD`. The Lens integration is prod-only (single `prod` profile) per the recorded operator decision in `lens-api-docs`.
6. The Lens README's Credential Bootstrap section is updated so the framework-native command is the primary documented path and the manual master-login `curl` chain becomes the fallback.
7. The secret-env verifier stays honest: if `LENS_PARTNER_API_KEY_PROD` moves from the `documented_credential_envs` declaration lane to an actually-consumed surface, its declaration surface moves with it in the same slice so `bun run validators:verify-secret-env-index` still passes with no double-declaration and no lost coverage.

## Violated Intent

The integration layer exists so operators drive external apps through `bun run integration <slug> <command>` instead of hand-rolled `curl` against production. The Lens key bootstrap currently violates that: the framework documents the chain but cannot execute the one step that produces the credential every other Lens command depends on.

## Why This Is Systemic

The runner's auth architecture assumes exactly one credential per profile (`profiles.<name>.credentials.api_key_env`) and performs the session exchange with that credential before every non-doctor command. A key-minting command inverts this: it must run precisely when the project credential does not exist yet, and it needs a different credential (the partner key) for its exchange. This creates a genuine bootstrap-ordering fork the consult phase must resolve deliberately rather than by accident:

- If `mint-key` is a normal non-doctor command, the runner will demand `LENS_PROJECT_API_KEY_PROD` and attempt a project-key exchange before the command body runs — a chicken-and-egg failure.
- The `lens-api-docs` implementation consult previously rejected command-local exchange "because it bypasses the runner-owned auth invariant" — that rejection was scoped to commands that could use the runner-managed exchange. A key-management command categorically cannot. The consult must decide the smallest honest seam: a doctor-style credential-tolerant command classification, a per-command credential override, or a deliberate command-local exchange with the rejection rationale explicitly revisited.

Whatever seam is chosen becomes precedent for every future integration whose app exposes key-management routes.

## Broken Systemic Contract

Command-bearing integrations must be operable end to end from the framework: if a command's credential can be produced by the app's own API using a credential the operator already holds, the integration should provide that step rather than pointing at manual `curl` against production. At the same time, reveal-once secrets must never enter artifacts, logs, or committed files, and destructive credential operations must sit behind the existing write guard.

## Scope Of The Problem

Confined to the Lens integration and the minimal shared seams it genuinely needs:

- `integrations/lens/config.yaml` — declare the new command; move/keep the partner env declaration honest.
- `integrations/lens/commands/` — the new command module; `integrations/lens/shared.ts` only if a helper is genuinely shared.
- `integrations/lens/index.ts` — command registration and `writeCommands` for the rotate path.
- `integrations/_internal/` — only if the bootstrap-ordering fork demands a minimal generic seam (e.g. credential-tolerant command classification); no broad auth refactor.
- `integrations/tests/lens.test.ts` (and `runner.test.ts` only if a generic seam is touched).
- `integrations/lens/README.md` — bootstrap section update.
- `.env.example` + secret-env verifier lanes only if the partner variable's declaration surface moves.
- `.claude/docs/reference-index.md` rows whose purpose text drifts.

## Recommended Direction

Smallest surgical shape: one new Lens command that (a) resolves `LENS_PARTNER_API_KEY_PROD` and `LENS_PROJECT_ID_PROD` from env, (b) performs its own partner-key token exchange requesting `projects.read`, `keys.read` (plus `keys.manage` only when rotating), (c) calls ensure-on-read or rotate, and (d) prints a secret-safe result where the reveal-once plaintext appears exactly once on stdout and nowhere else. Reuse the existing `/v1` route helper, `describeHttpError`, and write-guard machinery. Do not build partner management, project creation, partner-key rotation, or any multi-project key inventory.

First planning step must live-verify (Step-0 style) that a partner-key exchange at `POST /v1/auth/token` is actually granted `keys.read`/`keys.manage` — the `lens-api-docs` Step 0 confirmed this only from contract wording ("requested scopes are narrowed to the key kind's ceiling"), never by executing a partner-key exchange. If the partner ceiling excludes key management, this issue is not implementable from the framework side and must halt with that finding.

## Acceptance Criteria

- `bun run integration lens <mint-command>` mints/reads the project key using only `LENS_PARTNER_API_KEY_PROD` + `LENS_PROJECT_ID_PROD`, with no dependency on an existing `LENS_PROJECT_API_KEY_PROD`.
- Reveal-once plaintext reaches stdout once and never any artifact, log file, or committed file; the command's JSON result shape masks or omits the key except for the single operator-facing reveal (consult decides the exact output mechanics).
- Existing-key case reports `hasActiveKey`, `keyPrefix`, `keyLast4`, and the unrecoverability of the plaintext without rotating.
- Rotation only happens behind the write guard and an explicit rotate flag; it is declared in `writeCommands`.
- All four existing Lens commands and their tests are untouched in behavior; typecheck, both test files, `integrations:verify`, and `verify-secret-env-index` pass.
- README documents the framework-native mint path as primary, manual chain as fallback.
- The partner-ceiling live verification result is recorded in the issue artifacts before implementation.

## Constraints And Exclusions

- Do not change Lens production API behavior from the framework repo.
- Do not store or expose Lens API keys in docs, artifacts, logs, or committed files; never hardcode the master password, partner passwords, or reveal-once plaintext values.
- Do not make the Lens app framework-aware.
- Prod-only: no local profile, no local env names (operator decision recorded in `lens-api-docs`).
- No partner management commands, no project CRUD, no partner-key rotation, no multi-project sweeps — mint/read/rotate of one project's key only.
- No broad `_internal` auth refactor; any generic seam must be the minimal one the bootstrap-ordering fork actually requires.
- This issue explicitly supersedes, by operator instruction (2026-07-02), the `lens-api-docs` non-goal "no partner-key-consuming runner command" — for this one command only.

## Sanitized Evidence Summary

Live `GET /v1/openapi.json` (fetched 2026-07-02 during `lens-api-docs` Step 0) confirms: `POST /v1/auth/token` accepts `{apiKey, requestedScopes?, ttlSec?}` and narrows scopes to the key kind's ceiling; `GET /v1/projects/{projectId}/api-key` requires `keys.read` and is ensure-on-read with the `ApiKeyReveal` shape (`hasActiveKey`, `keyPrefix`, `keyLast4`, `createdAt`, `oneTimeApiKey` nullable, "present only on the call that minted or rotated it, never retrievable again"); `POST /v1/projects/{projectId}/api-key/rotate` requires `keys.manage`. The `ApiScope` enum includes `keys.read` and `keys.manage`. Whether a partner key's ceiling includes them has not been live-executed. The runner (`integrations/_runner.ts`) performs the profile-credential session exchange before every non-doctor command on auth-declaring integrations, which is the bootstrap-ordering conflict described above.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/framework-overview.md`
- `issues/config.yaml`
- `issues/.scripts/lifecycle.ts`
- `integrations/docs/integration-contract.md`
- `integrations/docs/app-api-contract.md`
- `integrations/lens/README.md`
- `integrations/lens/config.yaml`
- `integrations/lens/shared.ts`
- `integrations/lens/index.ts`
- `integrations/lens/commands/doctor.ts`
- `integrations/lens/commands/resolve.ts`
- `integrations/_runner.ts`
- `integrations/_internal/auth.ts`
- `integrations/_internal/profiles.ts`
- `integrations/_internal/types.ts`
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`
- `.env.example`
- Live `GET /v1/schema` and `GET /v1/openapi.json` at `https://tamdoma-lens-api-production.withered-silence-050f.workers.dev`

## Doc/Code Tensions

- `integrations/lens/README.md` (post-`lens-api-docs`) documents the credential bootstrap as manual API calls only; this issue makes a framework command the primary path.
- `lens-api-docs` `implementation/plan.md` records the non-goal "no partner-key-consuming runner command" and `settings.documented_credential_envs` as the partner variable's declaration surface; both are deliberately superseded/moved by this issue per operator instruction, and the supersession must be recorded rather than silently contradicted.
- `integrations/docs/integration-contract.md` describes runner-managed session exchange with the single profile credential before every non-doctor command; a key-minting command cannot satisfy that shape, and whatever seam planning chooses must be reflected there honestly.
- The `lens-api-docs` consult rejected command-local exchange as bypassing the runner-owned auth invariant; that rationale was scoped to commands able to use the runner-managed exchange and must be explicitly revisited, not silently overridden.
