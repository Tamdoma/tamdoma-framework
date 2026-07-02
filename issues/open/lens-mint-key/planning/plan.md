# Planning Brief

Seed: `issues/open/lens-mint-project-key.md`
Issue root: `issues/open/lens-mint-key/`

## User Intent Snapshot

- Requested change: Add a minimal Lens runner command that mints (ensure-on-read) the project API key using the partner API key as its credential, plus an explicitly guarded rotate path if the partner scope ceiling allows it.
- Outcome sought: `bun run integration lens <mint-command>` bootstraps `LENS_PROJECT_API_KEY_PROD` end to end with no manual master-password `curl` chain; the reveal-once plaintext reaches the operator's terminal exactly once and the operator pastes it into the root `.env` themselves.
- Why this matters now: Every other Lens command depends on the project key, but the framework cannot produce it; the manual bootstrap is the last hand-rolled `curl`-against-production step in the integration.
- Constraints and exclusions: Confined to the Lens integration plus the minimal generic seam the bootstrap-ordering fork requires; no partner management, no project CRUD, no partner-key rotation, no multi-project sweeps; plaintext never lands in artifacts, logs, or committed files; prod-only.
- Decision trigger: Operator instruction (2026-07-02) explicitly lifted the `lens-api-docs` non-goal "no partner-key-consuming runner command" for this one command.

## Operator-Locked Decisions (grill outcomes, 2026-07-02)

1. Dependency: `lens-api-docs` merged to main (`e1785570`) before planning positions were written; this issue plans against the live migrated `/v1` prod-only surface on main. The earlier hold-until-merge decision is satisfied and closed.
2. Partial scope ceiling: if the live check shows `keys.read` granted but `keys.manage` NOT granted, ship mint-only and drop rotate from this issue (record the ceiling finding; a future issue may add rotate). If even `keys.read` is not granted, halt the issue with the finding — not implementable from the framework side.
3. Slug: `lens-mint-key` (seed filename stays `lens-mint-project-key.md`).
4. Live partner-ceiling verification runs during the implementation phase, inside the issue worktree once it is created, as blocking Step 0: `POST /v1/auth/token` with `LENS_PARTNER_API_KEY_PROD` requesting `projects.read`, `keys.read`, `keys.manage`; inspect `grantedScopes`; touch no key routes. The result is recorded in the issue artifacts before any other implementation step runs.

## Scope

- `integrations/lens/config.yaml` — declare the new command(s); keep the partner env declaration surface honest once it becomes runtime-consumed.
- `integrations/lens/commands/` — the new command module(s); `integrations/lens/shared.ts` only for genuinely shared helpers.
- `integrations/lens/index.ts` — command registration; `writeCommands` for the rotate path if it survives Step 0.
- `integrations/_internal/` + `integrations/_runner.ts` — only the minimal generic seam the bootstrap-ordering fork requires (the runner currently hardcodes `doctor` as the sole credential-tolerant, exchange-free command at `integrations/_runner.ts:98-106,149`).
- `integrations/tests/lens.test.ts`; `integrations/tests/runner.test.ts` only if a generic seam is touched.
- `integrations/lens/README.md` — Credential Bootstrap section: framework-native mint path becomes primary, manual master-login chain becomes fallback.
- `.env.example` + secret-env verifier lanes only if the partner variable's declaration surface moves.
- `.claude/docs/reference-index.md` rows whose purpose text drifts.

## Non-Goals

- No partner management commands, no project CRUD, no partner-key rotation, no multi-project key inventory.
- No broad `_internal` auth refactor.
- The command never reads or writes `.env`; the plaintext handoff to the operator is deliberately manual.
- No change to Lens production API behavior from this repo; the Lens app stays framework-unaware.
- No local profile, no local env names (prod-only operator lock inherited from `lens-api-docs`).

## Deliverables

1. New Lens runner command (working name `mint-key`; consult settles the final name and whether rotate is a flag or a second command) performing partner-key exchange → `GET /v1/projects/{projectId}/api-key` (ensure-on-read) → secret-safe operator-facing report.
2. Rotate path behind the existing `--confirmed-by-user true` write guard and `writeCommands` declaration — implemented only if Step 0 grants `keys.manage`.
3. The minimal runner/`_internal` seam that lets a command run credential-tolerant of the project key and self-exchange with the partner key.
4. Updated `integrations/lens/README.md` bootstrap section.
5. Honest secret-env declaration: `LENS_PARTNER_API_KEY_PROD` moves out of the docs-only `documented_credential_envs` lane in the same slice its consumption begins, with `bun run validators:verify-secret-env-index` passing (no double declaration, no lost coverage).
6. Test coverage in `integrations/tests/lens.test.ts` (and `runner.test.ts` for the generic seam).

## Inputs Reviewed

- Seed report `issues/open/lens-mint-project-key.md` (imported 2026-07-02; recorded as `seed_path` in `state.yaml`).
- Operator grill answers (two rounds, 2026-07-02), recorded under Operator-Locked Decisions.
- Post-merge main surfaces: `integrations/lens/config.yaml`, `integrations/lens/README.md`, `integrations/lens/shared.ts`, `integrations/lens/index.ts`, `integrations/lens/commands/doctor.ts`, `integrations/_runner.ts`, `integrations/_internal/auth.ts`, `integrations/_internal/types.ts`.
- `lens-api-docs` worktree artifacts pre-merge (implementation plan, `integrations/docs/integration-contract.md`, secret-env verifier readers) — now merged to main.

## Findings

- The runner performs the profile-credential session exchange before every non-doctor command on auth-declaring integrations (`integrations/_runner.ts:143-163`); `doctor` is the only credential-tolerant classification and it is hardcoded (`command === 'doctor'`, line 98). A mint command needs both halves of that tolerance: `allowMissingCredentials` at profile resolution and no runner-managed exchange.
- Precedent exists for command-local exchange: `integrations/lens/commands/doctor.ts:52-62` already calls `exchangeAgentSession` directly with the shared `_internal/auth` helper. The `lens-api-docs` rejection of command-local exchange was scoped to commands able to use the runner-managed exchange; a key-management command categorically cannot.
- The migrated auth config is declarative (`exchange_path: /auth/token`, `token_field: token`), so a command-local partner exchange reuses `exchangeAgentSession` unchanged — only the `apiKey` value and requested scopes differ.
- `writeCommands` is a per-command list enforced before dispatch (`integrations/_runner.ts:109`, `assertWriteGuard`). A `--rotate` flag inside one command cannot be selectively guarded — guarding the command would force `--confirmed-by-user` onto plain mint too. This materially favors a separate rotate command if rotate survives Step 0.
- The runner prints the command's returned JSON result to stdout (`integrations/_runner.ts:172`); nothing else captures it. The reveal-once mechanics must still keep the plaintext out of the returned result if the result shape could ever be artifact-written; consult decides between "plaintext in returned JSON" and "command prints reveal block itself, returns masked result".
- `integrations/docs/integration-contract.md:35` defines `settings.documented_credential_envs` as credentials "consumed by no runner command" — once mint consumes the partner key, keeping it there is dishonest; the verifier also collects every `settings.*_env` name and every `credentials.api_key_env`, so three candidate honest homes exist (see Decision Framing).
- The README Credential Bootstrap section (`integrations/lens/README.md:68-78`) already names the partner-key exchange as the automation-friendly alternative; scope ceiling wording is contract-derived, never live-executed — hence Step 0.

## Recommended Direction

Smallest surgical shape: one new Lens command that (a) resolves `LENS_PARTNER_API_KEY_PROD` and `LENS_PROJECT_ID_PROD` from env, (b) performs its own partner-key token exchange via the existing `exchangeAgentSession` helper requesting `projects.read`, `keys.read` (plus `keys.manage` only when rotating), (c) calls ensure-on-read (or rotate, behind the write guard), and (d) prints a secret-safe result where the reveal-once plaintext appears exactly once on stdout and nowhere else. The runner grows only the minimal classification seam that generalizes the existing doctor tolerance. Reuse `lensRequestJson`, `describeHttpError`, and the write-guard machinery.

## Decision Framing

1. Bootstrap seam shape: generalize the doctor lane into a declared module-level classification (e.g. a `credentialTolerantCommands` list on `IntegrationModule`) vs a per-command credential override in config vs a purely command-local convention with no runner change. Whatever is chosen becomes precedent for every future integration with key-management routes and must be reflected honestly in `integrations/docs/integration-contract.md`.
2. Partner env declaration home once consumed: `settings.partner_api_key_env` (auto-collected by the existing `settings.*_env` verifier reader, but contract prose says secret material belongs in `profiles.credentials`) vs keep `documented_credential_envs` with its contract definition reworded vs a new credentials-adjacent declaration. No double declaration, no lost coverage.
3. Rotate delivery shape (only if Step 0 grants `keys.manage`): separate `rotate-key` command in `writeCommands` vs `--rotate` flag (disfavored by the per-command write-guard finding above).
4. Reveal mechanics: plaintext inside the runner-printed JSON result vs command-printed reveal block plus masked returned result.
5. Final command name (`mint-key` is the working name).
6. Is ensure-on-read mint a write command? It creates a key when absent but invalidates nothing; consult decides whether it joins `writeCommands` or stays unguarded.

Settled and not re-opened: prod-only; manual `.env` handoff; supersession of the `lens-api-docs` non-goal for this one command; Step 0 timing and partial-ceiling policy (Operator-Locked Decisions).

## Detailed Checklist

### Workstream 0 — Live partner-ceiling verification (implementation Step 0, blocking)

- [ ] In the issue worktree, with `LENS_PARTNER_API_KEY_PROD` present, `POST /v1/auth/token` requesting `projects.read`, `keys.read`, `keys.manage`; record `grantedScopes` verbatim in the implementation artifacts. Touch no key routes.
- [ ] Branch per Operator-Locked Decision 2: all granted → full scope; `keys.read` without `keys.manage` → drop rotate deliverables and record the descope; no `keys.read` → halt the issue with the finding.

### Workstream 1 — Runner seam

- [ ] Implement the chosen classification seam in `integrations/_runner.ts` / `integrations/_internal/types.ts` so the mint command resolves its profile credential-tolerant and skips the runner-managed exchange.
- [ ] `integrations/tests/runner.test.ts`: seam covered — tolerant command runs without `LENS_PROJECT_API_KEY_PROD`; non-tolerant commands still hard-require it; doctor behavior unchanged.

### Workstream 2 — Mint command

- [ ] `integrations/lens/commands/<mint>.ts`: resolve partner key + project id from env with specific errors naming the missing var; command-local `exchangeAgentSession` with mint scopes; `GET /projects/{projectId}/api-key` via `lensRequestJson`.
- [ ] Non-null `oneTimeApiKey`: reveal once on stdout with the explicit instruction to store it as `LENS_PROJECT_API_KEY_PROD` in the root `.env`; plaintext excluded from anything that could be artifact-written or logged.
- [ ] `oneTimeApiKey: null`: report `hasActiveKey`, `keyPrefix`, `keyLast4`, and plaintext unrecoverability; do NOT rotate automatically.
- [ ] Command is not artifact-scoped; nothing under `.temp/` is written by it.
- [ ] Register in `integrations/lens/index.ts` and `integrations/lens/config.yaml` `commands`.

### Workstream 3 — Rotate path (conditional on Step 0)

- [ ] Rotate command/flag per consult decision, declared in `writeCommands`, dispatch-refused without `--confirmed-by-user true`.
- [ ] `POST /projects/{projectId}/api-key/rotate` with `keys.manage` in the requested scopes; same reveal-once mechanics.

### Workstream 4 — Declaration honesty and docs

- [ ] Move `LENS_PARTNER_API_KEY_PROD` out of `documented_credential_envs` to its consult-chosen consumed-surface home in the same slice; `.env.example` stays in exact-set parity; `bun run validators:verify-secret-env-index` passes.
- [ ] `integrations/lens/README.md`: framework-native mint path primary, manual master-login chain fallback.
- [ ] `integrations/docs/integration-contract.md`: reflect the chosen seam honestly, including the revisited command-local-exchange rationale.
- [ ] `.claude/docs/reference-index.md`: update rows whose purpose text drifts.

### Workstream 5 — Regression and verification

- [ ] All four existing Lens commands and their tests behaviorally untouched.
- [ ] `bun run hooks:typecheck` (or repo typecheck surface), `integrations/tests/lens.test.ts`, `integrations/tests/runner.test.ts`, `integrations:verify`, `verify-secret-env-index` all pass.
- [ ] No plaintext key, master password, or partner password appears in any committed file, artifact, or log.

## Acceptance Criteria

- `bun run integration lens <mint-command>` mints/reads the project key using only `LENS_PARTNER_API_KEY_PROD` + `LENS_PROJECT_ID_PROD`, with no dependency on an existing `LENS_PROJECT_API_KEY_PROD`.
- Reveal-once plaintext reaches stdout once and never any artifact, log file, or committed file; the JSON result masks or omits the key except for the single operator-facing reveal.
- Existing-key case reports `hasActiveKey`, `keyPrefix`, `keyLast4`, and plaintext unrecoverability without rotating.
- Rotation (if in scope after Step 0) only happens behind the write guard and an explicit rotate invocation declared in `writeCommands`.
- All four existing Lens commands and their tests are untouched in behavior; typecheck, both test files, `integrations:verify`, and `verify-secret-env-index` pass.
- README documents the framework-native mint path as primary, manual chain as fallback.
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
- `integrations/lens/config.yaml`
- `integrations/lens/index.ts`
- `integrations/lens/shared.ts`
- `integrations/lens/commands/doctor.ts`
- `integrations/lens/README.md`
- `integrations/docs/integration-contract.md` (worktree copy pre-merge, now on main)
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts` (worktree copy pre-merge, now on main)

## Doc/Code Tensions

- Seed vs main at import time: the seed described the post-`lens-api-docs` surface while main still carried the pre-migration `/agent` shape; `lens-api-docs` merged mid-import (`e1785570`), resolving the divergence. Post-merge main was re-verified: `integrations/lens/config.yaml` confirmed (prod-only, `/v1`, `exchange_path`, `token_field`, `documented_credential_envs`).
- `integrations/docs/integration-contract.md:35` defines `documented_credential_envs` as consumed by no runner command; this issue deliberately breaks that condition for `LENS_PARTNER_API_KEY_PROD`, so the declaration surface must move (Decision Framing fork 2) rather than silently contradict the contract.
- Runner-managed session exchange is documented as running before every non-doctor command; a key-minting command cannot satisfy that shape. The `lens-api-docs` consult rejection of command-local exchange was scoped to commands able to use the runner-managed lane and is explicitly revisited here, with `doctor.ts`'s existing command-local `exchangeAgentSession` call as live precedent.
- Seed's Sanitized Evidence asserts the partner ceiling only from contract wording; never live-executed. Resolution: blocking implementation Step 0 (Operator-Locked Decision 4).

## Addendum Log

- 2026-07-02: Issue imported from seed `issues/open/lens-mint-project-key.md` at slug `lens-mint-key`; planning grill round 1 (dependency, partial-ceiling policy, slug, live-check timing) answered by operator.
- 2026-07-02: `lens-api-docs` merged to main mid-import; grill round 2 settled live-check timing as implementation Step 0 inside the issue worktree; hold-until-merge decision closed as satisfied.
