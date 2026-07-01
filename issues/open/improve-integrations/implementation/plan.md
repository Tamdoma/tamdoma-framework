# Implementation Brief

Issue root: `issues/open/improve-integrations/`
Status: Approved — execution-ready (`I-ready`).

## Inherited Intent Snapshot

- **Requested change**: Migrate the integrations layer to one integration shape with optional capability blocks (`profiles`, `auth`, `commands`, `cli`, `settings`; universal `integration` + `status`; no kind taxonomy), one canonical invocation entrypoint, and all three live integrations plus docs plus consumer prose in one atomic change.
- **Execution outcome sought**: Adding a new tool touches only `integrations/<slug>/`; no live integration carries stubs, fake URLs, or dead config; the declared contract matches what each tool actually is; the rewritten `app-api-contract.md` stands as the canonical app-agnostic contract for the upcoming Lens restructure.
- **Why this implementation matters now**: The operator's Lens app restructure (`D:\Code\Tamdoma\tamdoma-lens`) is sequenced immediately after this issue and will implement against the rewritten contract docs, so the framework-side contract must land clean first.
- **Constraints and exclusions**: All twelve operator locks and seven planning refinements from `planning/plan.md` bind verbatim — notably: no shims for the deleted aliases; `degradedCommands` deleted in favor of the doctor-tolerance rule; lens HTTP behavior byte-identical (`integrations/tests/lens.test.ts` is the preservation contract); Hyperframes pin only in its `config.yaml`; zero-consumer settings fields carried and marked, not silently deleted; partner multi-account mapping and the Lens restructure itself are out of scope.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths — reshape `types/config/registry/_runner/verify` in place; no parallel loader, no compatibility layer.
- **Execution trigger**: Operator approval of this synthesized execution brief (`I-synth → I-ready`).

## Implementation Scope

- `integrations/_internal/{types,config,registry}.ts`, `integrations/_runner.ts`, `integrations/verify.ts` reshaped in place to the single-shape contract.
- `integrations/_internal/http-runner/{profile,session}.ts` promoted to flat `integrations/_internal/profiles.ts` and `integrations/_internal/auth.ts`; the `http-runner/` directory removed (incidental import-path mechanics, behavior preserved).
- All three live integrations migrated: lens = `profiles + auth + commands + settings`; seo-spider = `profiles + commands + settings`; hyperframes = `cli + settings`, config-only.
- `package.json`: `"integration": "bun integrations/_runner.ts"` added; the eight `lens:*` / `seo-spider:*` aliases deleted; the `"hyperframes": "0.7.17"` dependency deleted; `bun.lock` regenerated.
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts` migrated off the `kind` filter to `profiles.credentials` presence, with fixtures and source-key renames.
- Docs collapsed and rewritten (`integrations/docs/`), framework docs corrected (`.claude/docs/architecture.md`, `framework-overview.md`, `reference-index.md`), and the full consumer-prose inventory swept (planning Workstream 10), with the hidden-inclusive stale-token scan as the acceptance instrument.

## Non-Goals

Inherited unchanged from `planning/plan.md`: no Lens app changes, no re-pointing lens at a future API, no partner-to-profile mapping, no CSP remediation work (mechanical alias-token update only), no fourth integration, no alias shims, no new transport taxonomy or parallel loader.

## Deliverables

The planning brief's Deliverables section binds as written. The execution-level additions this synthesis fixes:

1. **One `IntegrationConfig` interface, discriminated by block presence, not by tag.** `integration` + `status` universal; `profiles`, `auth`, `commands`, `cli`, `settings` each optional; consumers branch on presence (`config.auth ? … : …`). No new "capabilities" tag — a replacement discriminator would recreate the taxonomy this issue deletes (`integrations/_internal/types.ts`).
2. **`auth` owns per-profile base URLs.** A profile is only a named env set (`credentials.api_key_env`, optional `env_file`). `auth` carries `base_path`, `required_scopes`, and a `base_urls` map keyed by profile name, with two-way cross-checks: every `auth.base_urls` key names a declared profile, and every declared profile has a base URL when `auth` is present. When `auth` is absent, profiles carry no HTTP surface — this is what deletes seo-spider's fake `ssh://vps-host` (`integrations/seo-spider/config.yaml`, `integrations/_internal/config.ts`).
3. **`commands` in config is a declared string array — the registry's import signal and a contract check, not a second source of behavior.** Config declares the command names that cause `index.ts` to be imported; the module remains the behavior owner for handlers, `writeCommands`, and artifact scoping. The registry cross-checks that `module.commands` keys exactly equal the declared list; `integrations/verify.ts` checks `commands/<command>.ts` files without loading modules. `doctor` is required whenever `commands` is declared.
4. **Registry entries are `{ config, module: IntegrationModule | null }`.** The fabricated `{ commands: {}, writeCommands: [], buildExchangePayload: () => ({}) }` insert is deleted (`integrations/_internal/registry.ts:89-101`); config-only integrations get `module: null`; the runner's "does not expose runner commands" error keys off `module === null`. Carrying the config in the entry removes today's double-loading in `integrations/_runner.ts` and the secret-env indexer (`.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts:225-229`).
5. **`degradedCommands` is replaced by two hardcoded rules** — the runner asks two separate questions: does this integration have credentials, and does this command need an HTTP session. Rule one: if `config.profiles` declares credentials, every command except `doctor` requires the credential env; `doctor` always resolves credential-tolerant and reports missing names as findings. Rule two: session exchange runs only when `config.auth` is present, never for `doctor` (`integrations/_runner.ts`).
6. **`app` blocks and root strays migrate into `settings`; `IntegrationContext.appConfig` renames to `settings`.** seo-spider's SSH host/user env names and Screaming Frog operational fields, lens's `project_id_env` map, and hyperframes' two zero-consumer root strays (carried, marked zero-consumer) all land in the validated `settings` bucket; unknown root fields rejected.
7. **Secret-env indexer**: filter becomes `status === 'active' && config.profiles` present; `DeclaredNameSources.httpRunnerIntegrationCredentials` and the `LIVE_COVERAGE_EXPECTATIONS` source name rename to `integrationProfileCredentials`; the three expected names stay verbatim (`SEO_SPIDER_SSH_KEY_PATH`, `LENS_PROJECT_API_KEY_LOCAL`, `LENS_PROJECT_API_KEY_PROD`) as the coverage tripwire.

## Risks

1. **Lens byte-identity through type ripple** (highest). Reshaping config-typed inputs touches lens `shared.ts` even though no lens behavior may change. Mitigation: `integrations/tests/lens.test.ts` runs untouched — any lens test edit beyond config-fixture shape is a red flag in review.
2. **seo-spider failure-mode shift.** Under the credential rule, `project`/`pull`/`resolve` fail at profile resolution (`Missing required credential env var: …`) instead of inside `sshParamsFromContext` (`Missing required seo-spider env var: …`, `integrations/seo-spider/shared.ts:424`). This is an improvement, but `integrations/tests/seo-spider.test.ts` message-text and degraded-behavior assertions must migrate deliberately; silently loosening them would hide the regression class those tests exist to catch.
3. **Half-migrated type surface.** Validation accepting the new shape while runner paths or tests still assume `kind`/`agent_api`/`degradedCommands`. Mitigation: types-first ordering, no adapters for the old shape, stage checkpoints below.
4. **Coverage-assertion false confidence.** A dropped `credentials` block surfaces only via `LIVE_COVERAGE_EXPECTATIONS` — keep the three names verbatim so the tripwire stays armed.
5. **`bun.lock` churn.** `bun install` may refresh unrelated ranged deps. Mitigation: inspect the lock diff; only the `hyperframes` removal should appear.
6. **Doc-drift gate ordering.** Deleting `http-runner.md`/`cli-shellout.md` before updating `reference-index.md` rows fails `docs:audit-drift`; stages 4 and 6 must both land before `framework:verify` runs. Acceptable inside one atomic change, but stage checkpoints must not be misread as independently green.
7. **Scan definition drift.** The stale-token scan must be hidden-inclusive and exclude exactly `issues/**` and dependency/vendor folders per planning Workstream 11; a narrower scan could pass while `bun.lock` or a hidden config still carries `hyperframes@`.

## Ordered Execution Structure

Execute in the issue worktree, merging as one atomic change. Each stage has a named checkpoint; per Risk 6, checkpoints prove stage-local health, not repo-wide green.

1. **Core contract** — `integrations/_internal/types.ts` (single interface, optional blocks, `IntegrationKind`/`kind`/`degradedCommands` deleted, registry entry type `{ config, module | null }`, `appConfig` → `settings`); `integrations/_internal/config.ts` (per-block validation on presence, unknown-root rejection, `settings` bucket, `auth.base_urls` ↔ `profiles` cross-checks, env-file merge semantics byte-identical); `http-runner/{profile,session}.ts` promoted to `_internal/profiles.ts` + `_internal/auth.ts` with the directory removed and importers updated; `integrations/_internal/registry.ts` (commands-declared import gate, exact-match cross-check, `doctor` required, no fabricated modules, duplicate-slug guard preserved); `integrations/_runner.ts` (two-questions rule, write guard and artifact scoping byte-identical). Checkpoint: `bun test integrations/tests/runner.test.ts` green with fixtures migrated to the new YAML shape.
2. **Live integrations** — three `config.yaml` rewrites (lens: profiles + auth + commands + settings; seo-spider: profiles + commands + settings; hyperframes: cli + settings with zero-consumer fields carried and marked); lens/seo-spider `index.ts` drop `degradedCommands`; seo-spider deletes `buildSeoSpiderExchangePayload`/`resolveSeoSpiderArtifactId` stubs, fake `agent_api`, `ssh://` base URL, and placeholder `none` scope, and reads SSH envs from `settings`; lens reads `project_id_env` from `settings`; `integrations/tests/seo-spider.test.ts` assertions migrated deliberately per Risk 2. Checkpoint: `bun test integrations/tests` green, lens HTTP assertions untouched.
3. **Secret-env indexer** — filter on `profiles` presence, source-key renames, fixtures migrated, three coverage names verbatim. Sequenced here, not in the closing pass, so the known compile break from stage 1 closes early and every later stage can run a clean typecheck. Checkpoint: `bun run validators:verify-secret-env-index`.
4. **Verifier + docs** — `integrations/verify.ts` capability enforcement and required-doc list updated in the same edit that collapses `http-runner.md` + `cli-shellout.md` into one integration-contract doc; rewrite `add-integration.md` (one-folder walk), `app-api-contract.md` (app-agnostic canonical expectation), `integrations/docs/README.md`; preserve import-boundary and placement guards. Checkpoint: `bun run integrations:verify`.
5. **Entrypoint cut** — add `"integration"`, delete the eight aliases, delete `"hyperframes": "0.7.17"`, run `bun install` to regenerate `bun.lock`, inspect the lock diff per Risk 5. Checkpoint: `bun run integration lens doctor` and `bun run integration seo-spider doctor` execute (doctor-tolerant, no credentials needed).
6. **Consumer sweep** — the planning Workstream 10 inventory plus framework docs (`.claude/docs/architecture.md`, `.claude/docs/framework-overview.md`, `.claude/docs/reference-index.md` rows including the secret-env verifier row's doc link and the `_internal/http-runner/` row), plus `integrations/tests/seo-spider-subroutines.test.ts` literal-string assertions updated to the canonical entrypoint.
7. **Acceptance** — the explicit issue-specific checks, then the umbrella: repo-wide hidden-inclusive stale-token scan per planning Workstream 11; `bun test integrations/tests`; `bun run integrations:verify`; `bun run validators:verify-secret-env-index`; the `add-integration.md` dry-run proving a one-folder walk; then full `bun run framework:verify` as the closing gate. The umbrella covers `docs:audit-drift` (stale reference-index rows) and every other framework validator, but it does not include `bun test integrations/tests` (`package.json:54`), so the explicit checks are named proof, not redundancy.

## Review Addendum

None yet.

## Regression Checklist

- [x] Lens HTTP requests byte-identical: `integrations/tests/lens.test.ts` passes without edits beyond config-fixture shape. (QA: full diff reviewed — only the `createContext` fixture changed, `appConfig`→`settings` rename plus new config shape; all HTTP assertions untouched; suite green.)
- [x] Write guard (`--confirmed-by-user true` for declared `writeCommands`) and artifact-dir scoping behavior byte-identical (`integrations/_runner.ts`). (QA: `assertWriteGuard` and `resolveArtifactDir` bodies unchanged in the runner diff; covered by runner.test.ts guardrail tests.)
- [x] Profile env-file merge semantics byte-identical (merge order preserved from the old `http-runner/profile.ts`). (QA: diffed old `http-runner/profile.ts` against `_internal/profiles.ts` — the `{ ...parseEnvFile, ...normalizeEnv(ambientEnv) }` merge block is untouched; only the kind-guard→profiles-presence guard and the `baseUrl` field removal changed.)
- [x] `doctor` runs credential-tolerant for all three command-bearing paths and reports missing env names as findings. (QA: live `bun run integration lens doctor` and `seo-spider doctor` both executed credential-tolerant reporting missing env names as findings; runner.test.ts covers the tolerant doctor path and the config-only rejection path.)
- [x] seo-spider SSH execution behavior unchanged in `integrations/seo-spider/shared.ts`; only the missing-credential failure point and message shift, and only with deliberately migrated assertions. (QA: shared.ts diff is mechanical `appConfig`→`settings` renames plus stub deletion; seo-spider.test.ts module-shape test migrated with an explicit migration comment, not loosened.)
- [x] Secret-env coverage tripwire: `SEO_SPIDER_SSH_KEY_PATH`, `LENS_PROJECT_API_KEY_LOCAL`, `LENS_PROJECT_API_KEY_PROD` verbatim in `LIVE_COVERAGE_EXPECTATIONS`; SSH host/user env names stay out of the index. (QA: all three names verbatim at verify-secret-env-index.ts:60 under `integrationProfileCredentials`; zero `SEO_SPIDER_SSH_HOST`/`SEO_SPIDER_SSH_USER` hits in the indexer sources; verifier green.)
- [x] Duplicate-slug and slug-match guards preserved in `integrations/_internal/registry.ts`. (QA: config-side slug-match and duplicate-slug guard present at registry.ts:100-107; the old module-side duplicate check is subsumed by the module.integration-must-match-slug check plus the config-side guard.)
- [x] Hyperframes required docs (`README.md`, `SETUP.md`, `secret-env.md`) retained; pin readable only from `integrations/hyperframes/config.yaml`. (QA: verify.ts enforces README always, SETUP.md via `cli.setup_doc`, secret-env.md for module-less integrations — `integrations:verify` green; repo-wide grep finds zero `hyperframes@`/dependency-form pins; quickref/render-clip/README/SETUP prose all read the pin from config.yaml.)
- [x] `bun.lock` diff contains only the `hyperframes` removal. (QA: zero added or modified lines in the lock diff; every removal is the hyperframes transitive closure, guaranteed consistent by `bun install` regeneration from the single dependency deletion.)
- [x] Verifier's import-boundary assertion and placement guards (`integrations/README.md` absence, `.claude/integrations` absence) preserved. (QA: `assertImportBoundary`, the `integrations/README.md` guard, and the `.claude/integrations` guard all present unchanged in the new verify.ts.)

## Rollout Notes

- One atomic merge; no intermediate state ships. Stage checkpoints exist for the implementer's sanity, not as shippable waypoints (Risk 6).
- Do not pre-shape any surface for the future Lens restructure: this issue rewrites the contract document Lens will implement against, but lens integration behavior in this repo stays byte-identical until the separate Lens issue exists.
- The seo-spider failure-mode shift (Risk 2) is an accepted, flagged behavior change — earlier failure, clearer message — and must appear in the merge description so reviewers do not read the test-assertion migration as loosening.
- Zero-consumer settings fields (`default_fallback_voice`, `render_env_mode`) are carried and marked; the operator may elect deletion at approval of this brief.

## Done Means

The single-shape contract is live with all three integrations migrated and stub-free, `bun run integration <slug> <command>` is the only invocation surface, the stale-token scan returns zero matches, the explicit issue checks and full `bun run framework:verify` are green, and the `add-integration.md` dry-run proves a one-folder change.

## Grounding Anchors

- `integrations/_internal/types.ts`
- `integrations/_internal/config.ts`
- `integrations/_internal/registry.ts`
- `integrations/_internal/http-runner/profile.ts`
- `integrations/_internal/http-runner/session.ts`
- `integrations/_internal/ssh.ts`
- `integrations/_runner.ts`
- `integrations/verify.ts`
- `integrations/lens/config.yaml`
- `integrations/lens/index.ts`
- `integrations/seo-spider/config.yaml`
- `integrations/seo-spider/index.ts`
- `integrations/seo-spider/shared.ts`
- `integrations/hyperframes/config.yaml`
- `integrations/tests/lens.test.ts`
- `integrations/tests/seo-spider.test.ts`
- `integrations/tests/seo-spider-subroutines.test.ts`
- `integrations/tests/runner.test.ts`
- `package.json`
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`
- `.claude/docs/reference-index.md`
- `.claude/docs/architecture.md`
- `.claude/docs/framework-overview.md`

## Doc/Code Tensions

- Both consultants cited `framework:verify` as containing `docs:audit-drift`, `integrations:verify`, and `validators:verify-secret-env-index` — confirmed live at synthesis (`package.json:54`). The chain does **not** contain `bun test integrations/tests`, which is why stage 7 names the integration test suite explicitly alongside the umbrella.
- Registry module fabrication for cli-shellout confirmed at `integrations/_internal/registry.ts:89-101` (consultants cited 89-104/95-101; content matches).
- Secret-env indexer `kind !== "http-runner"` filter and registry-then-reload double-loading confirmed at `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts:217,225-229`.
- The eight package.json aliases (`package.json:59-66`) and the `"hyperframes": "0.7.17"` dependency (`package.json:82`) confirmed still live at synthesis.
- Planning-phase tensions (architecture.md auto-discovery claim, framework-overview.md integrations definition) inherit unchanged from `planning/plan.md`; this issue resolves them.

## Addendum Log

- 2026-07-01: Scaffold created at issue creation.
- 2026-07-01: Implementation synthesis — brief rewritten from both independent implementation positions plus both rebuttal addendums (`implementation/claude.md`, `implementation/codex.md`); all four forks closed on evidence (closing gate = explicit checks + `framework:verify` umbrella; declared `commands` array as import signal and contract check; seo-spider assertion migration owned; secret-env indexer sequenced to stage 3).
- 2026-07-01: Operator approved the implementation synthesis; issue transitioned `I-synth → I-ready`. Zero-consumer hyperframes settings fields remain carried and marked (operator did not elect deletion).
- 2026-07-02: Implementation executed in the issue worktree. Two review-material notes: (1) the stale-token scan found a tracked root `package-lock.json` (stale npm lock, 267 packages incl. `zod` and `hyperframes`) that no inventory listed; it was regenerated via `npm install --package-lock-only` so it now mirrors the current `package.json` (57 packages, hyperframes gone) — regeneration chosen over deletion to stay minimal. (2) `bun run framework:verify` has one pre-existing failure, `bun .claude/hooks/tests/test-library-injection.ts` ("dev-build-astro legacy injection remains byte-equivalent"), which fails identically on the pre-migration main checkout and touches no surface this issue changed; all other 67 hooks:selftest components and all 37 remaining framework:verify components pass individually. The seo-spider failure-mode shift (Risk 2) must appear in the merge description.
