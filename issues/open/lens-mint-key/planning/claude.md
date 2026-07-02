# Position

The issue is well-bounded and the codebase already contains almost every primitive it needs. The one genuinely new thing is a runner classification seam, and it is not optional: with `LENS_PROJECT_API_KEY_PROD` absent, `resolveIntegrationProfile` throws for every non-doctor command and the runner-managed exchange would crash on a null key, so a "convention-only, no runner change" shape is infeasible — the bootstrap fork is a two-way choice, not three-way (`integrations/_runner.ts:98-113,149-163`).

The decisive precedent is that `doctor` already IS the pattern this command needs: it is resolved credential-tolerant, skips the runner-managed exchange, and performs a command-local `exchangeAgentSession` call through the shared helper (`integrations/lens/commands/doctor.ts:52-62`). The `lens-api-docs` rejection of command-local exchange does not apply here because that rationale was scoped to commands that could use the runner-managed lane; a command whose purpose is to create the runner credential categorically cannot. Minting is therefore "doctor with a different key": generalize the hardcoded `command === 'doctor'` lane into a declared classification and everything else is plain Lens command code reusing `exchangeAgentSession`, `lensRequestJson`, and `describeHttpError` (`integrations/_internal/auth.ts:20-68`, `integrations/lens/shared.ts:136-161`).

# Recommended Direction

Resolving the six Decision Framing forks in `planning/plan.md`:

1. **Seam shape: module-declared `credentialTolerantCommands`.** Add an optional `credentialTolerantCommands?: string[]` to `IntegrationModule` and widen the runner's doctor test to `command === 'doctor' || module.credentialTolerantCommands?.includes(command)` for both the `allowMissingCredentials` profile resolution and the exchange skip (`integrations/_runner.ts:98-106,149`; `integrations/_internal/types.ts:81-88`). This mirrors the existing `writeCommands`/`artifactScopedCommands` module-list idiom exactly, is a ~4-line runner change, needs no config schema change, and is honest precedent for future key-management commands. A config-level per-command credential override is the larger seam: it buys generality nobody has asked for and forces schema churn in `IntegrationConfig`.

2. **Partner env declaration home: `settings.partner_api_key_env`.** Replace the `documented_credential_envs` entry with `settings.partner_api_key_env: LENS_PARTNER_API_KEY_PROD` in `integrations/lens/config.yaml`, and delete the now-empty `documented_credential_envs` key. The verifier already collects every `settings.*_env` name, so coverage moves lanes with zero verifier code change and no double declaration (`integrations/docs/integration-contract.md:31`). It also matches how the command will actually read the value — the same `settings`-driven env lookup `getLensProjectId` uses for `project_id_env` (`integrations/lens/shared.ts:101-122`). One honest contract-prose adjustment is required: `integration-contract.md:35` currently says secret material belongs in `profiles.credentials` and `settings.*_env` is for non-secret names; reword to say `profiles.credentials` holds the runner-exchange credential, while a command-local credential consumed outside the runner-managed exchange is declared as a `settings.*_env` key. That sentence change also retires the "consumed by no runner command" definition cleanly.

3. **Rotate delivery: a separate `rotate-key` command, never a flag.** `assertWriteGuard` is per-command (`integrations/_runner.ts:45-55`); guarding a `--rotate` flag inside the mint command would force `--confirmed-by-user true` onto plain mint too, adding friction exactly where the issue wants none. `rotate-key` goes in `writeCommands` and requests `keys.manage`. Per Operator-Locked Decision 2, this whole workstream is built only if implementation Step 0 shows `keys.manage` in `grantedScopes`.

4. **Reveal mechanics: command-printed reveal block, masked returned result.** The runner prints the returned JSON to stdout (`integrations/_runner.ts:172`), so putting the plaintext in the result would technically satisfy "stdout once" — but the returned result is the machine-readable surface, and other integrations' command results get artifact-written today; keeping the plaintext out of the returned object makes leak-by-future-tooling structurally impossible instead of policy-guarded. The command writes a clearly delimited reveal block to stdout itself (plaintext, plus the instruction to store it as `LENS_PROJECT_API_KEY_PROD` in the root `.env`), and returns `{ ok, action, hasActiveKey, keyPrefix, keyLast4, minted, revealed }` with no plaintext field at all. The command is not artifact-scoped and writes nothing under `.temp/`.

5. **Name: `mint-key`.** Verb-noun, matches the seed's working name, reads correctly for both outcomes (fresh mint and already-active report).

6. **Mint is not a write command.** Ensure-on-read creates a key only when none exists and invalidates nothing; the destructive operation is rotation, which is separately guarded. Guarding mint would put confirmation friction on the exact bootstrap step this issue exists to smooth. Mint scopes are least-privilege: `projects.read`, `keys.read` — `keys.manage` is requested only by `rotate-key`.

Execution ordering follows the plan checklist: Step 0 ceiling check (operator-locked, in-worktree, blocking) → runner seam + tests → mint command + tests → conditional rotate → declaration/docs honesty slice → regression sweep.

# Risks

- **Step 0 halts or descopes the issue.** If `grantedScopes` lacks `keys.read`, nothing here is implementable from the framework side; if it lacks only `keys.manage`, rotate is dropped (operator-locked policy). Mitigation: Step 0 is first and blocking; both branches are pre-agreed so no mid-implementation consult loop is needed.
- **Seam precedent creep.** `credentialTolerantCommands` could become a loophole for commands that should use the runner-managed exchange. Mitigation: the contract-doc update must state the classification exists solely for commands that cannot hold the profile credential (key bootstrap), and review should reject any future member that could exchange normally.
- **Secret-in-settings prose tension.** Fork 2 loosens the "secrets live in `profiles.credentials`" contract sentence. Mitigation: the reword is scoped to command-local credentials consumed outside the runner exchange; the runner-exchange credential rule stays intact.
- **Reveal-once UX failure.** If the operator's terminal scrolls the reveal away and the key was freshly minted, the plaintext is gone and the honest remedy is rotation. Mitigation: the reveal block prints last, after all status output, and names the remedy explicitly in the already-active case.
- **Verifier parity slip.** Moving the declaration lane without updating `.env.example` in the same slice fails `verify-secret-env-index` — which is the desired loud failure; the checklist pins both to one slice.

# Simpler Alternative

Put the plaintext in the returned JSON result and let the runner's existing stdout print be the single reveal (no command-printed block). This deletes the dual-output mechanics but makes the machine-readable result carry the secret, so every future consumer of command results becomes a leak surface guarded only by policy. Rejected: the structural exclusion in fork 4 costs ~10 lines and removes the entire class of risk. A second simplification — skipping the runner seam by overloading `doctor` itself with a `--mint` flag — is rejected outright: it would put a prod-mutating ensure-on-read inside the integration's diagnostic command and violate the single-purpose command shape.

# Checklist

- [ ] Step 0 (implementation, in-worktree, blocking): partner-key `POST /v1/auth/token` requesting `projects.read`, `keys.read`, `keys.manage`; record `grantedScopes` verbatim in issue artifacts; branch per operator-locked policy; no key routes touched.
- [ ] `integrations/_internal/types.ts`: add optional `credentialTolerantCommands?: string[]` to `IntegrationModule`.
- [ ] `integrations/_runner.ts`: widen the doctor lane (profile tolerance + exchange skip) to include declared credential-tolerant commands.
- [ ] `integrations/tests/runner.test.ts`: tolerant command runs without the profile credential; non-tolerant commands still require it; doctor unchanged.
- [ ] `integrations/lens/commands/mint-key.ts`: resolve `settings.partner_api_key_env` + `settings.project_id_env` from `envValues` with specific missing-var errors; command-local `exchangeAgentSession` (`projects.read`, `keys.read`); `GET /projects/{projectId}/api-key` via `lensRequestJson`; reveal block on stdout for non-null `oneTimeApiKey`; honest already-active report otherwise; masked returned result; no artifacts.
- [ ] `integrations/lens/index.ts`: register `mint-key`, add it to `credentialTolerantCommands`; conditionally register `rotate-key` in `commands` and `writeCommands`.
- [ ] `integrations/lens/config.yaml`: add command(s); replace `documented_credential_envs` with `settings.partner_api_key_env`.
- [ ] Conditional `integrations/lens/commands/rotate-key.ts`: write-guarded, `keys.manage` scope, same reveal mechanics.
- [ ] `.env.example`: partner var row stays present under its new lane; `bun run validators:verify-secret-env-index` passes.
- [ ] `integrations/lens/README.md`: framework-native mint primary, manual chain fallback; rotate documented per Step 0 outcome.
- [ ] `integrations/docs/integration-contract.md`: credential-tolerant classification documented with its narrow admission rule; `documented_credential_envs` definition retired/reworded.
- [ ] `.claude/docs/reference-index.md`: drifted purpose rows updated.
- [ ] Regression: four existing Lens commands and tests behaviorally untouched; typecheck, `lens.test.ts`, `runner.test.ts`, `integrations:verify` pass; no plaintext anywhere durable.

## Rebuttal Addendum

Pending rebuttal against Codex's independent planning position.

## Addendum Log

- 2026-07-02: Independent planning position written from `planning/plan.md` and live post-merge repo surfaces only; `codex.md` not read.
