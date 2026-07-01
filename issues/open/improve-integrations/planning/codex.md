# Position

Codex supports the planning brief's single-contract direction. The current layer is not suffering from too few integration kinds; it is suffering from a taxonomy that forces real tools to lie about themselves. The live type model makes `kind` the top-level discriminator and then pushes every runtime-capable integration through the HTTP runner shape, including mandatory `profiles`, `agent_api`, session exchange hooks, and an `IntegrationContext` typed around HTTP auth fields (`integrations/_internal/types.ts`). That shape fits Lens, but seo-spider only uses the HTTP wrapper as a way to reach its SSH commands, and Hyperframes is commandless in the registry despite being a real integration (`integrations/seo-spider/config.yaml`, `integrations/seo-spider/index.ts`, `integrations/hyperframes/config.yaml`, `integrations/_internal/registry.ts`).

The best planning decision is therefore to make `config.yaml` the universal integration root, model optional capabilities directly, and remove any requirement for commandless or non-HTTP tools to fabricate HTTP contracts. Existing primitives can be reshaped rather than replaced: `validateIntegrationConfig`, `loadRegistry`, `runIntegrationCli`, and `integrations/verify.ts` already form the contract boundary, discovery path, invocation path, and enforcement path, so the implementation should migrate those exact files instead of introducing a parallel integration loader or a second runner (`integrations/_internal/config.ts`, `integrations/_internal/registry.ts`, `integrations/_runner.ts`, `integrations/verify.ts`).

The issue should stay atomic. Splitting internals, docs, package scripts, and live integration migrations across separate changes would leave the repository in a state where the docs say one contract, the verifier enforces another, and consumer prose calls deleted aliases. The current package scripts and consumer docs prove that the invocation surface is duplicated outside each integration folder, so the single-entrypoint cut must land with the contract migration and prose updates (`package.json`, `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md`, `.claude/skills/dev-create-pitch/subroutines/media/render-clip.md`, `integrations/lens/README.md`).

# Recommended Direction

Rewrite the contract around one typed integration config with optional `auth`, `commands`, `cli`, and `settings` sections. `integration` and `status` stay universal. `profiles` should remain the named-environment mechanism for integrations that need credentials or endpoint selection, because it already supports the future Lens partner-key shape without designing partner mapping now (`integrations/lens/config.yaml`, `integrations/_internal/http-runner/profile.ts`). Unknown root fields should become validation errors after Hyperframes' loose root settings move into the shared validated settings bucket (`integrations/hyperframes/config.yaml`, `integrations/_internal/config.ts`).

Make commands a declared capability, not the identity of an integration. A command-bearing integration should export only the commands it actually supports, with `doctor` required whenever commands exist; config-only integrations should remain discoverable without an `index.ts`; and no registry entry should invent an empty module just to satisfy consumers (`integrations/_internal/registry.ts`, `integrations/verify.ts`). This preserves the existing discovery primitive while removing the fake commandless module for Hyperframes.

Delete `degradedCommands` and replace it with a contract rule: `doctor` is always credential-tolerant, while other commands require credentials only when the integration declares an auth/session capability. The current flag collapses "missing credentials allowed" and "skip session exchange", which is exactly why seo-spider has to mark every command degraded to avoid an irrelevant HTTP session exchange (`integrations/_runner.ts`, `integrations/seo-spider/index.ts`, `integrations/_internal/http-runner/session.ts`).

Keep Lens behavior byte-identical while changing its framework shape. The current Lens tests pin the request surfaces for schema/session/project/annotations/resolve, so the implementation should treat those tests as preservation contracts and add shape tests around the new config/module boundary rather than rewriting Lens command behavior (`integrations/tests/lens.test.ts`, `integrations/lens/index.ts`).

Keep seo-spider's SSH implementation inside the seo-spider integration. The repo already has shared SSH primitives and seo-spider-specific crawl, manifest, and remote-check logic; the plan should not introduce a generic `ssh-runner` kind or move Screaming Frog details into framework internals (`integrations/_internal/ssh.ts`, `integrations/seo-spider/shared.ts`, `integrations/tests/seo-spider.test.ts`).

Replace the package aliases with one canonical script, for example `bun run integration -- <slug> <command>` or `bun run integration <slug> <command>` depending on the package manager invocation that is most ergonomic in Bun. The implementation should then update every consumer reference in the same patch and add a regression that stale `lens:*` / `seo-spider:*` aliases are absent from `package.json` (`package.json`, `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md`, `integrations/lens/README.md`).

Collapse `http-runner.md` and `cli-shellout.md` into one integration contract doc, then update framework docs and the reference index to stop advertising kind-based integration vocabulary. The configured docs currently describe integrations as external APIs and require `kind`, while live tools include a pinned local CLI and an SSH-backed remote CLI; the rewritten docs should use capability vocabulary instead (`.claude/docs/framework-overview.md`, `.claude/docs/architecture.md`, `.claude/docs/reference-index.md`, `integrations/docs/README.md`).

# Risks

The largest risk is accidentally widening the issue into a new integration platform. The implementation plan should explicitly forbid new transport taxonomy, new plugin registries, and compatibility shims; the existing registry/config/runner/verifier boundaries are enough if reshaped carefully (`integrations/_internal/config.ts`, `integrations/_internal/registry.ts`, `integrations/_runner.ts`, `integrations/verify.ts`).

The second risk is weakening verification while making the shape more flexible. Optional capabilities must still be strict: declared commands need files and exports, command-bearing integrations need `doctor`, auth-declaring integrations need profile credential validation, config-only integrations need their required docs, and unknown root config fields must fail validation (`integrations/verify.ts`, `integrations/tests/runner.test.ts`, `integrations/tests/hyperframes.test.ts`).

The third risk is breaking secret-env coverage. The secret-env verifier currently collects credentials only from active `http-runner` configs, so the migration must update that reader to follow the new auth/profile capability rather than the removed `kind` value (`.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`).

The fourth risk is stale consumer instructions. The deleted aliases and hardcoded Hyperframes version appear outside `integrations/`, so implementation acceptance needs direct scans for old alias names and `hyperframes@0.7.17` outside `integrations/hyperframes/config.yaml` (`package.json`, `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md`, `.claude/skills/dev-create-pitch/subroutines/media/render-clip.md`).

# Simpler Alternative

The only simpler viable alternative would be a narrow cleanup that keeps `kind`, adds an `ssh-runner` kind, moves Hyperframes settings under `cli`, and adds one canonical package script. Codex does not recommend that path because it preserves the core problem: every new transport would require another kind, another doc branch, another verifier branch, and more "what kind am I?" decisions before the integration's real capability is even described (`integrations/docs/add-integration.md`, `integrations/docs/http-runner.md`, `integrations/docs/cli-shellout.md`).

The planning brief's single-shape approach is slightly larger now but lower complexity after the cut. It removes the fake module path, avoids a new SSH taxonomy, and makes future Lens API restructuring read from an app-agnostic contract instead of a Lens-shaped HTTP-runner document (`integrations/_internal/registry.ts`, `integrations/docs/app-api-contract.md`).

# Checklist

- Contract and types:
  - Replace `IntegrationKind` as the root organizing concept with a single integration config type plus optional capability sections in `integrations/_internal/types.ts`.
  - Keep `integration` and `status` universal.
  - Model `profiles`/credentials/auth/session only for integrations that declare auth.
  - Add a validated `settings` bucket available to all integrations.
  - Reject unknown root fields after migrating existing loose fields.
- Config validation:
  - Rewrite `validateIntegrationConfig` around the new single shape in `integrations/_internal/config.ts`.
  - Move Hyperframes `default_fallback_voice` and `render_env_mode` into the shared settings bucket.
  - Preserve profile env-file merging behavior for auth-capable integrations.
  - Update config tests for missing/invalid capability fields and unknown root fields.
- Registry and modules:
  - Update `loadRegistry` so config-only integrations are discoverable without fabricated command modules.
  - Validate command modules only when commands are declared.
  - Require `doctor` for command-bearing integrations.
  - Delete `degradedCommands` from module validation and live modules.
- Runner:
  - Add one canonical package script that dispatches to `integrations/_runner.ts`.
  - Let the runner dispatch declared commands for command-bearing integrations.
  - Run auth/session exchange only when the integration declares that capability and the command is not `doctor`.
  - Keep write guard behavior for declared write commands.
  - Keep artifact directory behavior for declared artifact-scoped commands.
- Live integrations:
  - Migrate Lens to the new shape without changing its HTTP request paths, payloads, or command outputs.
  - Migrate seo-spider to commands-only plus settings/profile data without fake `agent_api`, placeholder scope, fake SSH base URL semantics, or all-command degradation.
  - Migrate Hyperframes to config-only plus CLI/settings data, with the version pin only in `integrations/hyperframes/config.yaml`.
- Verification and tests:
  - Update `integrations/verify.ts` to enforce declared capabilities rather than fixed kinds.
  - Update `integrations/tests/runner.test.ts`, `integrations/tests/lens.test.ts`, `integrations/tests/seo-spider.test.ts`, and `integrations/tests/hyperframes.test.ts`.
  - Update secret-env index verification to collect active auth credential names from the new shape.
  - Add scans or assertions that deleted package aliases and hardcoded Hyperframes version prose are gone.
  - Run `bun run integrations:verify`, `bun test integrations/tests`, and `bun run validators:verify-secret-env-index`.
- Docs and consumer prose:
  - Collapse `http-runner.md` and `cli-shellout.md` into one capability-based integration contract doc.
  - Rewrite `add-integration.md` so a new integration can be added by touching only `integrations/<slug>/`.
  - Rewrite `app-api-contract.md` as the app-agnostic contract Lens and future apps implement.
  - Update `integrations/docs/README.md`, `.claude/docs/architecture.md`, `.claude/docs/framework-overview.md`, and `.claude/docs/reference-index.md`.
  - Update `whole-skill-crawl.md`, `render-clip.md`, and `integrations/lens/README.md`.

## Rebuttal Addendum

Codex agrees with Claude's independent position and would fold most of its sharpenings into synthesis. The most important correction is Claude's split between credentials and HTTP session exchange: seo-spider is not a no-credential integration, because its active profile declares `SEO_SPIDER_SSH_KEY_PATH`, and its command code also requires `SEO_SPIDER_SSH_HOST`, `SEO_SPIDER_SSH_USER`, and `SEO_SPIDER_SSH_KEY_PATH` before SSH work can proceed (`integrations/seo-spider/config.yaml`, `integrations/seo-spider/shared.ts`). The synthesized plan should therefore avoid saying "no-auth integrations need no flags" as if seo-spider has no credential contract. Better wording: `profiles` or an equivalent credentials block remains the universal credential declaration, while `auth` means the narrower HTTP session-exchange capability (`integrations/_internal/types.ts`, `integrations/_internal/http-runner/session.ts`).

Claude's consumer-inventory expansion is also correct and should become part of the implementation checklist. The old aliases and pinned Hyperframes invocation appear beyond the brief's named three files, including seo-spider docs, SEO skill setup and validation prose, SEO blueprint prose, Lens README prose, Hyperframes docs, and tests that assert the old commands (`package.json`, `.claude/skills/test-audit-technical-seo/SKILL.md`, `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-setup.md`, `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md`, `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md`, `.claude/skills/dev-create-pitch/subroutines/media/render-clip.md`, `.claude/skills/dev-create-pitch/kit/quickref.md`, `integrations/seo-spider/README.md`, `integrations/hyperframes/README.md`, `integrations/hyperframes/SETUP.md`, `integrations/tests/seo-spider-subroutines.test.ts`). The acceptance bar should be repo-wide scans for stale alias tokens and stale `hyperframes@` pins, not a hand-maintained file list.

Codex also accepts Claude's `package.json` pin finding with one planning nuance. The live dependency list includes `"hyperframes": "0.7.17"` while the config also declares `cli.pinned_version: "0.7.17"`, so the locked "config only" pin rule is not satisfied unless the dependency is deleted or the plan explicitly chooses a parity assertion instead (`package.json`, `integrations/hyperframes/config.yaml`). Deletion fits the locked direction better because the actual consumer prose uses `npx hyperframes@...`, but the synthesis should name this as an implementation decision rather than let the duplicate source of truth survive accidentally.

The main place Codex would soften Claude's recommendation is the internal folder rename. Removing kind vocabulary from docs and public contract surfaces is required, but renaming `integrations/_internal/http-runner/` is only worth doing if it reduces real ambiguity in the implementation, because it touches import paths without changing behavior (`integrations/_internal/http-runner/profile.ts`, `integrations/_internal/http-runner/session.ts`, `integrations/_runner.ts`). A narrowly scoped compromise is better: promote credential/profile resolution into capability-neutral code if profiles become universal, keep the session-exchange helper capability-named if it moves, and do not make directory churn a standalone acceptance gate.

Finally, Claude is right that secret-env coverage must follow credential declarations, not HTTP-kind declarations. The current verifier function filters active configs by `kind !== "http-runner"` before collecting `profiles[].credentials.api_key_env`, and its self-test fixtures construct `IntegrationConfig` values with `kind` fields (`.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`). If seo-spider loses `kind: http-runner` before that reader changes, its SSH key can fall out of the credential index. Synthesis should require the verifier and its fixtures to migrate in the same atomic patch as the config contract.

Operator-requested deeper debate closes most remaining disagreement. Claude's response to Codex's rebuttal is correct that the expanded consumer list should be treated as a starting inventory only, not as acceptance truth. A hidden-inclusive repo scan still finds old alias or pin tokens in package scripts, Lens docs, seo-spider docs, SEO skill prose, SEO blueprints, Hyperframes docs, `integrations/tests/seo-spider-subroutines.test.ts`, `integrations/lens/CSP-REMEDIATION.md`, and `bun.lock` (`package.json`, `.claude/skills/test-audit-technical-seo/SKILL.md`, `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-setup.md`, `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md`, `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md`, `.claude/workspaces/seo/blueprints/technical-seo-audit.md`, `.claude/workspaces/website/blueprints/technical-seo-fix.md`, `integrations/seo-spider/README.md`, `integrations/seo-spider/docs/vps-setup.md`, `integrations/seo-spider/docs/test-guide.md`, `integrations/seo-spider/docs/ssh-troubleshooting.md`, `integrations/seo-spider/docs/spider-config.md`, `integrations/hyperframes/README.md`, `integrations/hyperframes/SETUP.md`, `integrations/lens/README.md`, `integrations/lens/CSP-REMEDIATION.md`, `integrations/tests/seo-spider-subroutines.test.ts`, `bun.lock`). The synthesis should therefore require a hidden-inclusive stale-token scan that excludes only issue artifacts and dependency/vendor folders; `CSP-REMEDIATION.md` gets the mechanical alias update without pulling CSP remediation into scope, and `bun.lock` changes only as a consequence of deleting the package dependency and refreshing the lockfile.

Codex also accepts Claude's narrowed internals-layout compromise. The plan should not make directory renaming a user-facing acceptance gate, but once `profile.ts` becomes capability-neutral and the reference index is already rewritten, leaving a one-file `integrations/_internal/http-runner/` directory for session exchange preserves deleted kind vocabulary for no real benefit (`integrations/_internal/http-runner/profile.ts`, `integrations/_internal/http-runner/session.ts`, `.claude/docs/reference-index.md`). The lowest-churn implementation is to promote profile resolution to a neutral profiles helper and place session exchange under an auth/session capability name as incidental import-path cleanup, while preserving runtime behavior.

One precision should survive synthesis: seo-spider has one secret credential declaration today, not three. `SEO_SPIDER_SSH_KEY_PATH` lives under `profiles.local.credentials.api_key_env` and belongs in the secret-env index; `SEO_SPIDER_SSH_HOST` and `SEO_SPIDER_SSH_USER` are operational env names declared through the current `app` block and used by `sshParamsFromContext`, so they should migrate with non-secret seo-spider settings and stay out of the secret credential index (`integrations/seo-spider/config.yaml`, `integrations/seo-spider/shared.ts`, `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`). This keeps the new credential boundary crisp instead of turning every env-shaped setting into a secret.

The only remaining nuance is Hyperframes' dead settings. The scan confirms `default_fallback_voice` and `render_env_mode` have no live consumers outside the config (`integrations/hyperframes/config.yaml`). Codex would not block synthesis on a fresh operator choice because the planning grill already locked "migrate loose root fields into a validated settings bucket"; preserving them inside `settings` is the conservative no-behavior-change migration. The synthesized plan can explicitly mark them as zero-consumer settings and allow deletion only if the operator chooses that during approval, but the default should remain migration rather than silent deletion.

## Addendum Log

- 2026-07-01: Scaffold created at issue creation.
- 2026-07-01: Codex wrote independent planning position from `planning/plan.md` and configured grounding surfaces, without reading `planning/claude.md`.
- 2026-07-01: Codex wrote rebuttal addendum against Claude's independent planning position.
- 2026-07-01: Codex wrote an operator-requested deeper-debate response to Claude's rebuttal addendum.
