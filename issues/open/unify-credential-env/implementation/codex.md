# Position

Codex's implementation position is to treat this as a small framework-invariant repair, not as a new credential subsystem. The current execution brief still contains scaffold wording, but the synthesized planning brief is specific enough to implement: reconcile the root `.env.example`, add one deterministic validator beside the existing secret-env verifier, wire exactly one new `validators:*` script into `framework:verify`, delete the redundant `.claude/.env.example`, and re-aim the operator doc. The existing verification lane already runs `validators:verify-secret-env` and the credentialed Ahrefs/index-url runner tests, so the implementation should add one sibling validator instead of introducing a separate command family (`package.json`).

The validator should own the invariant "root `.env.example` exactly equals the declared framework credential env-name set." That set should be built from five schema-aware readers, matching the planning decision: `resolveSecret("NAME", ...)` literals, literal-form browser-pack `{ secret_env: "NAME" }` bindings, deploy-account registry `*_env` fields, the framework-default ElevenLabs name, and active HTTP-runner integration `profiles.*.credentials.api_key_env` entries (`issues/open/unify-credential-env/planning/plan.md`). The implementation should not broaden into a repo-wide `*_env` search, because the live tree already has non-secret env-name fields such as `app.ssh_host_env`, `app.ssh_user_env`, and `app.project_id_env` that must remain outside the index (`integrations/seo-spider/config.yaml`, `integrations/lens/config.yaml`).

The lowest-complexity path is a single TypeScript script under `.claude/skills/_shared/libraries/secret-env/scripts/`, with focused pure reader functions and fixture roots built in a temporary directory. That matches the existing secret-env library style: `index.ts` exports narrow primitives, and `verify-secret-env.ts` is a Bun script that asserts the contract and exits loudly on failure (`.claude/skills/_shared/libraries/secret-env/index.ts`, `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env.ts`). I would add `FRAMEWORK_DEFAULT_SECRET_NAMES` to `index.ts` so the ElevenLabs default has one code-owned spelling, then import that constant from the new validator; the Markdown voice/Hyperframes docs should cite the constant name and continue to state the runtime fallback order rather than pretending Markdown can import code (`.claude/skills/dev-create-pitch/subroutines/prep/resolve-voice-engine.md`, `integrations/hyperframes/secret-env.md`).

# Recommended Direction

Implement the validator as `verify-secret-env-index.ts` next to `verify-secret-env.ts`, and add a package script such as `validators:verify-secret-env-index` immediately after `validators:verify-secret-env` in `framework:verify`. The script should read the repo root from `process.cwd()`, parse root `.env.example` as names-only `KEY=` lines, compute the declared credential-name set, and compare the sorted sets in both directions. Failures should identify the missing declared names and stale example names in one deterministic error message.

Reader shape:

- `resolveSecret` reader: parse non-test `.ts` files with `@babel/parser` and `@babel/traverse`, count only direct string-literal first arguments to imported or in-scope `resolveSecret`, and exclude `**/*.test.ts`, `**/test/**`, `**/scripts/test/**`, and the secret-env verifier fixture script. This covers the current `MONKEY_INDEXER_API_KEY` and `AHREFS_API_KEY` consumers (`.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`, `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`).
- Browser-pack reader: parse candidate pack manifests with the existing `isPackSecretEnvReference` guard and count only string-form `secret_env` values. Input-indirected `{ secret_env: { input: "..." } }` remains dynamic and should not enter the static index (`.claude/hooks/infrastructure/pack-manifest-shared.ts`, `.claude/schemas/browser-pack.schema.yaml`).
- Deploy-account reader: parse `.spec/shared/infrastructure/deploy-accounts.yaml`, validate with the existing deploy-accounts JSON schema, and collect `cf_account_id_env`, `cf_api_token_env`, optional `build_token_uuid_env`, and optional `github_token_env` from each account. There is a private `readRegistry` inside deploy-core, so the new validator should not import deploy-core just to reach it; a tiny local reader using the schema and `DeployAccountsRegistry` type is cleaner (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json`, `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`).
- ElevenLabs reader: return `FRAMEWORK_DEFAULT_SECRET_NAMES.elevenLabsApiKey` or an equivalent readonly object entry exported from the secret-env library. This keeps `TAMDOMA_ELEVENLABS_API_KEY` in one TypeScript-owned location (`.claude/skills/_shared/libraries/secret-env/index.ts`, `integrations/hyperframes/secret-env.md`).
- HTTP-runner reader: enumerate integration config folders, call `loadIntegrationConfig(repoRoot, integration)`, filter `status: active` and `kind: http-runner`, then collect each profile's `credentials.api_key_env`. The loader already validates non-empty strings, and the runner already hard-fails when the env var is absent (`integrations/_internal/config.ts`, `integrations/_internal/http-runner/profile.ts`, `integrations/_runner.ts`).

The root `.env.example` should then be rewritten to contain only the declared credential names with blank values: `MONKEY_INDEXER_API_KEY`, `AHREFS_API_KEY`, `TAMDOMA_ELEVENLABS_API_KEY`, `TAMDOMA_CF_ACCOUNT_ID`, `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`, `TAMDOMA_GITHUB_REPO_TOKEN`, `SEO_SPIDER_SSH_KEY_PATH`, `LENS_PROJECT_API_KEY_LOCAL`, and `LENS_PROJECT_API_KEY_PROD` in the current tree. It should remove stale non-credential names such as `SEO_SPIDER_SSH_HOST`, `SEO_SPIDER_SSH_USER`, `BROWSER_CORE_RUNTIME_DIR`, `GITHUB_TOKEN`, `GH_TOKEN`, and undeclared `TAMDOMA_CF_WORKERS_BUILD_TOKEN_UUID` (`.env.example`, `.spec/shared/infrastructure/deploy-accounts.yaml`, `integrations/seo-spider/config.yaml`, `integrations/lens/config.yaml`).

Delete `.claude/.env.example` after preserving nothing from it, because the live file only carries Discord placeholders and channel-name guidance, while the planning decision keeps Discord webhook routing out of the root credential index (`.claude/.env.example`, `issues/config.yaml`). Re-aim `.claude/docs/secret-env-operator-setup.md` so it says root `.env.example` is the committed names-only index, then keep the existing transport and redaction guidance. This is a doc edit, not a behavior change (`.claude/docs/secret-env-operator-setup.md`).

# Risks

The main implementation risk is over-enumeration. A broad string scan will pull in app config, public config, tests, docs, or example-only names, and the validator will start enforcing the wrong contract. Keep every reader tied to a declared runtime boundary and prove exclusions with fixtures (`.claude/hooks/infrastructure/pack-manifest-shared.ts`, `integrations/_internal/config.ts`).

The second risk is importing a runtime-heavy module into the validator. `loadIntegrationConfig` is a good import because it is a pure config loader, but `deploy-core.ts` is not a good registry import because it brings deployment behavior and its `readRegistry` is file-local. Use the deploy account schema/type instead (`integrations/_internal/config.ts`, `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`).

The third risk is the `.env*` permission difference between runners. In this Codex environment the committed examples are readable and editable; in Claude Code, `.claude/settings.json` denies `.env*` tool access. Do not commit a settings change as part of the implementation. Treat that as the runner preflight the planning decision already chose (`.claude/settings.json`, `issues/open/unify-credential-env/planning/plan.md`).

The fourth risk is documentation drift. `secret-env-operator-setup.md` is indexed and related to browser-pack docs, so deleting it would likely create link drift. Re-aim it in place and run `docs:audit-drift` through `framework:verify` (`.claude/docs/reference-index.md`, `.claude/docs/secret-env-operator-setup.md`, `package.json`).

# Simpler Alternative

A simpler but insufficient alternative is to hand-edit `.env.example` and delete `.claude/.env.example` without adding the validator. That would satisfy the visible tree for one commit, but it would not solve the root issue: new credentialed consumers could land with no enforced index update. I reject that alternative because the user explicitly asked for enforcement and `framework:verify` lockstep.

A second tempting shortcut is to create a hard-coded array of all current names. That is acceptable only for the ElevenLabs default, where the live mechanism is a Markdown-described default with no static TypeScript consumer. For registry and integration credentials, hard-coding would lose the "read live each run" decision and would immediately drift on a registry or integration config rename (`.spec/shared/infrastructure/deploy-accounts.yaml`, `integrations/_internal/config.ts`).

# Checklist

- [ ] Add `FRAMEWORK_DEFAULT_SECRET_NAMES` to `.claude/skills/_shared/libraries/secret-env/index.ts`, including `TAMDOMA_ELEVENLABS_API_KEY`.
- [ ] Add `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`.
- [ ] Implement a root `.env.example` parser that accepts names-only `KEY=` entries, ignores comments/blank lines, and rejects non-empty values with path-specific diagnostics.
- [ ] Implement the five declared-name readers: non-test `resolveSecret` literals, literal-form browser-pack `secret_env`, deploy-account registry env fields, ElevenLabs default constant, and active HTTP-runner `credentials.api_key_env`.
- [ ] Keep reader exclusions explicit: no docs/examples/tests, no dynamic `secret_env` input indirection, no integration `app.*_env`, no Discord broadcast names, no public analytics IDs, no generic tool aliases.
- [ ] Add fixture coverage for pass, declared-missing-from-example, stale-example-name, non-empty example value, uncovered known-consumer row, test fixture exclusion, browser-pack dynamic-name exclusion, inactive integration exclusion, and integration app-config exclusion.
- [ ] Wire `validators:verify-secret-env-index` into `package.json` and append it to `framework:verify` near `validators:verify-secret-env`.
- [ ] Rewrite root `.env.example` to the exact current credential-name set with empty values.
- [ ] Delete `.claude/.env.example` after confirming it contains only Discord placeholders.
- [ ] Re-aim `.claude/docs/secret-env-operator-setup.md` to point operators to root `.env.example` as the committed names-only index while preserving transport/redaction guidance.
- [ ] Verify `bun run validators:verify-secret-env-index`, `bun run validators:verify-secret-env`, `bun run docs:audit-drift`, `bun run integrations:verify`, `bun run test:ahrefs-env-runner`, `bun run test:index-urls-runner`, and `bun run framework:verify`.

## Rebuttal Addendum

Claude's implementation position improves the execution plan in three places I would adopt.

First, the validator should mirror the existing drift-audit script shape: pure diff core, IO shell,
inline self-tests, then the live-tree check in the same invocation. That shape already exists in
`issues/.scripts/audit-reference-index-drift.ts`, and it fits this issue better than a one-off script
with assertions mixed through file reads. My original "focused pure reader functions and fixture
roots" direction was compatible with that, but Claude names the local precedent more precisely
(`issues/.scripts/audit-reference-index-drift.ts`).

Second, Claude is right that the `resolveSecret` reader needs an explicit path exclusion for
`.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env.ts`, not just generic
`**/test/**` and `**/*.test.ts` filters. The fixture literal `SECRET_ENV_FIXTURE` lives in a
non-test-named script, so a glob-only exclusion would leak the self-test credential into the declared
set or force an unnecessary special case later (`.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env.ts`).

Third, I accept the integration-reader correction: use the integration registry discovery seam before
calling `loadIntegrationConfig`, matching `integrations/verify.ts`, rather than independently globbing
`integrations/*/config.yaml`. That keeps the validator's active integration universe aligned with the
framework's own integration verification path (`integrations/verify.ts`, `integrations/_internal/registry.ts`,
`integrations/_internal/config.ts`). The one caveat is that `loadRegistry` dynamically imports
integration modules, so the validator should treat it only as discovery/shape validation and should not
call integration commands or perform credential resolution. If that import boundary becomes too heavy
during implementation, the smallest safe fallback is to factor a shared slug-discovery helper from the
registry path, not to switch back to an unregistered config glob.

I would preserve two details from my independent position while adopting Claude's refinements.

The package/script naming should stay in the existing secret-env family unless synthesis deliberately
renames it: `verify-secret-env-index.ts` and `validators:verify-secret-env-index` sit naturally beside
`verify-secret-env.ts` and `validators:verify-secret-env` (`package.json`,
`.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env.ts`). Claude's
`verify-credential-index.ts` name is understandable, but it is slightly less aligned with the local
library boundary this work is extending.

Also, "green at every commit" is a useful sequencing goal, but the implementation contract should not
over-specify full-chain verification after every tiny pure addition. The important invariant is:
author the validator unwired, prove its self-tests, reconcile `.env.example`, then wire the package
script last so `framework:verify` never contains a known-failing step. Targeted checks during the
middle are enough; the full `bun run framework:verify` remains the final proof (`package.json`,
`issues/open/unify-credential-env/planning/plan.md`).

Net: Claude's rebuttal target does not change the planning decision; it strengthens the implementation
shape. The synthesized implementation plan should adopt the audit-validator architecture, explicit
self-test path exclusion, registry-based integration discovery, and wire-last ordering, while keeping
the secret-env naming convention and the narrow five-reader boundary intact.

## Addendum Log

- Placeholder file created during seed import; awaiting the implementation phase.
- 2026-06-26: Codex independent implementation position added. Recommends a thin five-reader `verify-secret-env-index.ts` validator beside the existing secret-env verifier, one `framework:verify` script entry, a shared ElevenLabs default constant, exact root `.env.example` reconciliation, deletion of `.claude/.env.example`, and in-place doc re-aiming.
- 2026-06-26: Codex rebuttal addendum added. Accepts Claude's audit-validator architecture,
  explicit `verify-secret-env.ts` fixture exclusion, registry-based integration discovery, and
  wire-last sequencing; preserves secret-env-family naming and the narrow five-reader boundary.
