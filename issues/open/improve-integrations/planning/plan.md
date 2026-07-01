# Planning Brief

Issue root: `issues/open/improve-integrations/`
Status: Synthesized — awaiting operator approval to advance to implementation planning.

## User Intent Snapshot

- **Requested change**: Simplify and elegantize the framework integrations layer (`integrations/`) so that internal Tamdoma tools (like Lens) and external tools (like Screaming Frog, Hyperframes) become part of the framework in the easiest and most elegant way possible.
- **Outcome sought**: Adding a new tool integration requires the minimum number of files and decisions, no dead-code stubs, no hand-maintained duplication outside `integrations/<slug>/`, and the declared contract matches what the tool actually is.
- **Why this matters now**: The three live integrations already show the contract cracking — seo-spider is an SSH tool wearing a fake HTTP-runner costume, cli-shellout integrations are registered as fake commandless HTTP modules, and adding any integration silently requires edits outside its own folder. Additionally, the operator will restructure the entire Lens app (`D:\Code\Tamdoma\tamdoma-lens`) *after* this issue lands: master admin plus white-label partner accounts, removal of Nexus functionality, and a full API where everything possible in the UI is possible via API. That restructure will consume this issue's integration docs as its reference for "how to be integratable", so the framework-side contract must be clean first.
- **Constraints and exclusions**: Operator-locked during the planning grill pass — one integration shape with optional parts (no kind taxonomy); only `doctor` mandatory for command-bearing integrations; one canonical invocation entrypoint with the per-command package.json aliases deleted atomically (no shims); one atomic issue migrating the contract plus all three live integrations plus docs plus consumer prose; `degradedCommands` deleted in favor of always-credential-tolerant `doctor`; one validated settings bucket for all integrations with unknown root fields rejected; Hyperframes version pinned only in its `config.yaml` with consumer prose reading the pin from there; `app-api-contract.md` rewritten as the app-agnostic canonical expectation; the lens integration migrates shape-only and keeps calling today's Lens API byte-identically; partner multi-account mapping deferred (kept `profiles` mechanism is already shape-compatible with per-partner keys).
- **Decision trigger**: Operator approval of this synthesized planning brief (both consultant rounds, including an operator-requested deeper-debate round, are complete).

## Scope

- The integration contract itself: config schema (single shape, optional capability blocks), required module shape, required command set (`doctor` only when commands exist), config validation, registry discovery (no fabricated modules), runner dispatch (session exchange only when declared), and the verifier taught to enforce the new shape.
- All three live integrations (`lens`, `seo-spider`, `hyperframes`) migrated to the new contract in this same issue.
- The invocation surface: one canonical package.json entrypoint (`"integration": "bun integrations/_runner.ts"`, invoked as `bun run integration <slug> <command>` — Bun forwards trailing args without a `--` separator); the eight hand-maintained per-command aliases deleted with no compatibility shims.
- Every consumer surface that hardcodes the old aliases or the Hyperframes pin. The full starting inventory is in the Detailed Checklist; the acceptance instrument is a repo-wide scan, not the list (see Judge Synthesis).
- The integration docs: `http-runner.md` + `cli-shellout.md` collapse into one integration-contract doc; `add-integration.md` becomes the single checklist; `integrations/docs/README.md` updated; `app-api-contract.md` rewritten as the app-agnostic canonical statement of what Tamdoma expects from any integratable app (auth/session exchange, least-privilege scopes, machine-readable errors, one-item writes, credential-tolerant discovery/health endpoint, app stays framework-unaware).
- Framework doc sections describing the layer: `.claude/docs/architecture.md` (Services Vs Integrations, Integration Auto-Discovery, Integration Kinds), `.claude/docs/framework-overview.md` (Integrations, Integration Kinds), and the `.claude/docs/reference-index.md` Integration Docs rows.
- Secret-env index compatibility: `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts` currently filters on `kind === "http-runner"` and its self-test fixtures construct `kind`-typed configs; both migrate in the same atomic patch as the config contract.

## Non-Goals

- Changing the Lens app itself — the operator owns that restructure in `D:\Code\Tamdoma\tamdoma-lens`, sequenced after this issue; it will implement against the rewritten `app-api-contract.md`.
- Re-pointing the lens integration at the restructured Lens API — explicit follow-up issue once the new API exists; this issue keeps every lens HTTP call byte-identical to today's API.
- Partner-to-profile mapping for white-label accounts — deferred to that follow-up issue; the kept `profiles` mechanism (named profiles × per-profile credential env vars) is already shape-compatible with per-partner keys, so nothing is designed for it now.
- Lens CSP remediation (`integrations/lens/CSP-REMEDIATION.md`) — separate track. The file's `lens:doctor` alias token still gets the mechanical update as part of this issue's alias cut; the CSP work itself stays out.
- Adding a fourth integration; acceptance is proven by dry-run, not by new scope.
- Compatibility shims for the deleted package.json aliases.
- New transport taxonomy, plugin registries, or a parallel integration loader — the existing `config.ts` / `registry.ts` / `_runner.ts` / `verify.ts` boundaries are reshaped in place.

## Deliverables

- Reshaped integration internals: `integrations/_internal/{types,config,registry}.ts`, `integrations/_runner.ts`, `integrations/verify.ts` — single shape with optional `profiles`, `auth`, `commands`, `cli`, `settings` blocks; no fabricated registry modules; `degradedCommands` removed; doctor-tolerant credential rule; unknown-root-field rejection.
- One canonical invocation entrypoint in `package.json`; the eight per-command aliases removed; the unused `hyperframes` dependency entry removed (with `bun.lock` regenerated).
- Migrated `integrations/lens/`, `integrations/seo-spider/`, `integrations/hyperframes/` folders with zero stub exports, zero placeholder scopes, zero fake URLs.
- Consolidated docs: one integration-contract doc replacing `http-runner.md` + `cli-shellout.md`; rewritten `add-integration.md`; rewritten `app-api-contract.md` (app-agnostic canonical expectation for the Lens restructure and any future app); updated `integrations/docs/README.md`.
- Corrected framework docs: `.claude/docs/architecture.md`, `.claude/docs/framework-overview.md`, `.claude/docs/reference-index.md` integration rows.
- Updated consumer prose across the full inventory (see Detailed Checklist) with zero stale alias or pin tokens repo-wide.
- Green `bun run integrations:verify`, `bun test integrations/tests`, and `bun run validators:verify-secret-env-index`.

## Inputs Reviewed

- `integrations/_internal/{registry,config,types,errors,ssh}.ts`
- `integrations/_internal/http-runner/{profile,session}.ts`
- `integrations/_runner.ts`, `integrations/verify.ts`
- `integrations/docs/{README,add-integration,http-runner,cli-shellout,app-api-contract}.md`
- `integrations/lens/{config.yaml,index.ts,README.md}`
- `integrations/seo-spider/{config.yaml,index.ts,shared.ts}`
- `integrations/hyperframes/config.yaml`
- `integrations/tests/{lens,seo-spider,seo-spider-subroutines,hyperframes,runner}.test.ts`
- `package.json` (integration script aliases plus the `hyperframes` dependency entry)
- `.claude/docs/architecture.md`, `.claude/docs/framework-overview.md`, `.claude/docs/reference-index.md`
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`
- Repo-wide alias/pin scans performed during the consultant rounds (three passes, each finding more consumer files than the last — see Judge Synthesis).
- Both consultant files: `planning/claude.md`, `planning/codex.md` (independent positions, rebuttals, and operator-requested deeper-debate rounds).
- Operator's planned Lens-restructure consult prompt (white-label partner accounts, Nexus removal, full UI-parity API, settings dashboards, API docs refresh) — supplied during the grill pass.

## Findings

1. **seo-spider is shoehorned into `http-runner`.** Its config declares `base_url: ssh://vps-host`, a placeholder scope `none`, and `agent_api.base_path: /agent` that is never called. All four commands are listed in `degradedCommands`, which makes the runner skip credential enforcement and session exchange entirely (`integrations/_runner.ts:98-158`). `buildSeoSpiderExchangePayload` returns `{}` and `resolveSeoSpiderArtifactId` returns a constant while `artifactScopedCommands` is empty (`integrations/seo-spider/shared.ts:317-323`, `integrations/seo-spider/index.ts:17-20`). The real transport is SSH via `integrations/_internal/ssh.ts`. The two-kind taxonomy (`http-runner` | `cli-shellout`) has no shape for "remote CLI over SSH", so the contract is satisfied with dead code.
2. **cli-shellout integrations are registered as fake HTTP modules.** `loadRegistry` inserts `{ commands: {}, writeCommands: [], buildExchangePayload: () => ({}) }` for every cli-shellout so discovery can "see" it (`integrations/_internal/registry.ts:95-101`). `IntegrationModule` is not a discriminated union; a doc-only integration pretends to be a command module.
3. **The four-command canon is unconditional.** `integrations/verify.ts:49-54` requires `doctor`, `project`, `pull`, `resolve` files and module commands for every http-runner regardless of whether the tool has a meaningful "project" or "resolve" concept.
4. **Adding an integration requires edits outside its folder.** `package.json` carries hand-added aliases per command (`lens:doctor` … `seo-spider:resolve`), contradicting `.claude/docs/architecture.md`'s claim that "adding a new integration requires only creating a directory with config.yaml and the required module exports — no manual registration".
5. **There are three Hyperframes version pins, not two.** `integrations/hyperframes/config.yaml` declares `pinned_version: "0.7.17"`; consumer prose hardcodes `npx hyperframes@0.7.17`; and `package.json` carries `"hyperframes": "0.7.17"` as a dependency that nothing in the repo imports — the only executable consumer is the `npx` prose, which resolves from the registry. The locked "pin only in config.yaml" decision is unsatisfiable while the dependency entry exists.
6. **cli-shellout config has no extension bucket.** Hyperframes carries root-level `default_fallback_voice` and `render_env_mode` that the validator neither validates nor preserves in the typed config (`integrations/_internal/config.ts:101-121` returns only `base + cli`). Repo-wide scan confirms both fields have zero consumers outside the config itself — they are currently dead data.
7. **`degradedCommands` conflates two meanings**: "runs without credentials" and "skips session exchange". For seo-spider it is abused as "this integration has no HTTP auth at all" — yet seo-spider is not a no-credential tool: `shared.ts:424` throws on missing `SEO_SPIDER_SSH_KEY_PATH`, and that env name reaches the root `.env.example` secret index through `profiles.local.credentials.api_key_env` today. Its `SEO_SPIDER_SSH_HOST`/`SEO_SPIDER_SSH_USER` are operational (non-secret) env names declared through the `app` block (`ssh_host_env`/`ssh_user_env`), not credentials.
8. **The secret-env coupling is structural.** `collectActiveHttpRunnerCredentialNamesFromConfigs` filters active configs on `kind === "http-runner"` before collecting `profiles[].credentials.api_key_env`, and its self-test fixtures construct `IntegrationConfig` values with `kind` fields that stop typechecking after the migration (`.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`).
9. **Doc surface is wide and the verifier pins it by filename**: five files under `integrations/docs/` plus integration sections in two framework docs describe the same contracts, and `integrations/verify.ts:31-32` hard-requires `http-runner.md` and `cli-shellout.md` to exist — so the doc collapse and the verifier update are one indivisible edit.
10. **The consumer surface is far wider than any hand list.** Three successive consultant scans produced three different, each-larger inventories. The final scan finds stale alias or pin tokens in: SEO skill prose (4 files), pitch skill prose (2 files), two workspace blueprints, seo-spider's README plus four docs, hyperframes' README and SETUP.md, lens README and CSP-REMEDIATION.md, `integrations/tests/seo-spider-subroutines.test.ts` (asserts the literal strings `bun run seo-spider:doctor` / `bun run seo-spider:pull --url <target>`), `package.json`, and `bun.lock`.
11. **The Lens restructure dependency arrow points framework → app.** The operator's Lens plan requires Lens to expose a full UI-parity API while staying framework-unaware; the framework's `app-api-contract.md` is the document that restructure will implement against, which elevates its rewrite from doc hygiene to a first-class cross-repo deliverable.

## Judge Synthesis

Both consultants endorse the operator-locked direction and converge on the same structural mechanics: reshape `validateIntegrationConfig`, `loadRegistry`, `runIntegrationCli`, and `integrations/verify.ts` in place rather than building a parallel loader; keep the issue atomic; treat `integrations/tests/lens.test.ts` as a byte-identical preservation contract; keep SSH primitives shared in `integrations/_internal/ssh.ts` and Screaming Frog specifics inside `integrations/seo-spider/`; reject the keep-`kind`-add-`ssh-runner` alternative as preserving the root cause. Codex's framing sentence is adopted verbatim: **commands are a declared capability, not the identity of an integration.**

Four real forks emerged across the rounds; all four closed on evidence, none by authorship:

1. **Credential rule** (Claude's correction, Codex conceded): Codex's independent position bound credential enforcement and secret-env collection to the auth/session capability, which would strip enforcement and index coverage from seo-spider — a credential-bearing tool with no HTTP session. Resolution: bind credential enforcement and secret-env collection to `profiles.credentials` ("has credentials"); bind session exchange to `auth` ("has an HTTP session to exchange"). Codex's precision survives too: only `SEO_SPIDER_SSH_KEY_PATH` is a secret credential; `SEO_SPIDER_SSH_HOST`/`SEO_SPIDER_SSH_USER` are operational env names that migrate into `settings` and stay out of the secret index.
2. **Third Hyperframes pin** (Claude's finding, Codex accepted, named as a decision): the `package.json` dependency entry is deleted by default — nothing imports it and `npx` resolves explicitly — with `bun.lock` regenerating in the same edit. The fallback (keep a local install, parity-assert its version against `cli.pinned_version` in the verifier) applies only if the operator elects it at approval.
3. **Consumer-prose inventory** (both undercounted; Codex's method won): each hand list proved incomplete, so the acceptance instrument is a repo-wide, hidden-inclusive stale-token scan excluding only issue artifacts and dependency/vendor folders. The checklist's inventory is the starting list, not the criterion.
4. **Internals folder rename** (Codex's softening, Claude accepted with one observation): the rename is not a standalone acceptance gate. But the folder empties naturally — `profile.ts` is promoted to a capability-neutral home because profiles become universal, leaving `session.ts` the sole occupant of a kind-named directory — so the rename folds into the profile-promotion edit as incidental import-path mechanics, behavior preserved.

One nuance resolved without a fork: the two zero-consumer Hyperframes settings fields migrate into the validated `settings` bucket (the conservative no-behavior-change reading of the grill lock), explicitly marked as zero-consumer so the operator may elect deletion at approval; silent deletion is not the default.

## Decision

The twelve operator-locked decisions stand unchanged. The consultant rounds add these refinements, all agreed by both consultants:

1. **Capability vocabulary** — the single shape's optional blocks are `profiles`, `auth`, `commands` (module), `cli`, `settings`, with `integration` + `status` universal:
   - `profiles` (universal, optional): named environment sets with `credentials` and optional `env_file`, byte-compatible with today's mechanism. Declaring `profiles.credentials` means the runner enforces credential presence for every command except `doctor`, and the secret-env index collects the declared env names from any active integration — no kind filter.
   - `auth` (optional): the HTTP session-exchange capability — per-profile `base_url`, `base_path`, `required_scopes`, and the module's `buildExchangePayload` hook. Session exchange runs only for auth-declaring integrations and never for `doctor`.
   - `commands` (optional): a module exists only when the integration declares commands; `doctor` required whenever it does; the registry value becomes a real union and stops fabricating modules.
   - Resulting shapes: **lens** = profiles + auth + commands; **seo-spider** = profiles + commands (SSH inside its own commands); **hyperframes** = cli + settings, config-only.
2. **Secret vs operational env boundary** — secret-material env names live in `profiles[].credentials` and feed the secret-env index; non-secret operational env names (seo-spider's SSH host/user) migrate into `settings` and stay out of the index.
3. **Entrypoint form locked** — `"integration": "bun integrations/_runner.ts"`, invoked as `bun run integration <slug> <command> --flags` (no `--` separator; Bun forwards trailing args).
4. **Hyperframes dependency entry deleted** — default decision; `bun.lock` regenerates in the same edit; verifier parity-assertion is the named fallback only if the operator wants a local install.
5. **Acceptance instrument for stale tokens** — repo-wide hidden-inclusive scan (zero matches for old alias tokens in both `script-name` and `bun run` forms; zero `hyperframes@` or `"hyperframes": "<version>"` outside `integrations/hyperframes/config.yaml`), excluding `issues/**` and dependency/vendor folders, run as part of verification.
6. **Internals layout** — `profile.ts` promoted to a capability-neutral profiles home; `session.ts` moves under an auth/session capability name as incidental import-path cleanup in the same edit; no standalone acceptance gate on directory shape.
7. **Zero-consumer settings fields** — `default_fallback_voice` and `render_env_mode` migrate into `settings` marked as zero-consumer; the operator may elect deletion at approval.

No open forks remain. The phase awaits operator approval.

## Detailed Checklist

### Workstream 1 — Contract and types (`integrations/_internal/types.ts`)

- [ ] One `IntegrationConfig` with universal `integration` + `status` and optional `profiles`, `auth`, `cli`, `settings` blocks; `IntegrationKind` and the `kind` field deleted.
- [ ] Registry value becomes a union that admits command-less integrations; `degradedCommands` removed from `IntegrationModule`.
- [ ] `IntegrationContext` carries HTTP-auth fields (`basePath`, `requiredScopes`, `apiKey`, `agentToken`, `grantedScopes`) only for auth-declaring integrations; no fake-filled fields for others.

### Workstream 2 — Config validation (`integrations/_internal/config.ts`)

- [ ] Validate each optional block only when present; reject unknown root-level fields; validate `settings` as the single opaque-but-schema-checked bucket for all integrations.
- [ ] Migrate hyperframes' `default_fallback_voice` / `render_env_mode` into `settings` (marked zero-consumer; operator may elect deletion at approval).
- [ ] Migrate seo-spider's `app`-block operational envs (`ssh_host_env`, `ssh_user_env`) into `settings`; keep `SEO_SPIDER_SSH_KEY_PATH` under `profiles[].credentials`.
- [ ] Preserve profile env-file merge semantics byte-identically.
- [ ] Config tests updated for missing/invalid capability fields and unknown root fields.

### Workstream 3 — Registry (`integrations/_internal/registry.ts`)

- [ ] Discover every `integrations/<slug>/config.yaml`; import `index.ts` only when the config declares commands; no fabricated modules.
- [ ] Require `doctor` in command-bearing modules; keep duplicate-slug and slug-match guards.

### Workstream 4 — Runner and entrypoint (`integrations/_runner.ts`, `package.json`)

- [ ] Add `"integration": "bun integrations/_runner.ts"`; delete all eight `lens:*` / `seo-spider:*` aliases in the same commit; no shims.
- [ ] Credential enforcement: required for non-`doctor` commands on `profiles.credentials`-declaring integrations; `doctor` always tolerant, reporting missing env names as findings.
- [ ] Session exchange only for `auth`-declaring integrations and never for `doctor`.
- [ ] Write guard (`--confirmed-by-user true` for declared `writeCommands`) and artifact-dir scoping preserved byte-identically.
- [ ] Delete the `"hyperframes": "0.7.17"` dependency entry; regenerate `bun.lock` in the same edit (fallback if operator elects local install: verifier parity-assertion against `cli.pinned_version`).

### Workstream 5 — Internals layout

- [ ] Promote `integrations/_internal/http-runner/profile.ts` to a capability-neutral profiles module; move `session.ts` under an auth/session capability name; update importers and the reference-index row. Incidental mechanics of the profile promotion — not an acceptance gate.

### Workstream 6 — Live integrations

- [ ] `integrations/lens/`: declares profiles + auth + commands; every HTTP request byte-identical (preservation contract: `integrations/tests/lens.test.ts` — commands, paths, payloads, write-guard behavior unchanged).
- [ ] `integrations/seo-spider/`: declares profiles (SSH key env) + commands; fake `agent_api`, `ssh://` base URL, placeholder `none` scope, empty exchange payload, constant artifact id, and all-degraded flags deleted; SSH logic stays in its folder using `integrations/_internal/ssh.ts`.
- [ ] `integrations/hyperframes/`: config-only with `cli` + `settings`; pin lives only in `config.yaml`; required docs (`README.md`, `SETUP.md`, `secret-env.md`) retained.

### Workstream 7 — Secret-env index (`.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`)

- [ ] Collection reads `profiles[].credentials.api_key_env` from all active integrations (kind filter deleted); typed self-test fixtures migrated in the same patch as the config contract.
- [ ] `bun run validators:verify-secret-env-index` green with `SEO_SPIDER_SSH_KEY_PATH` still covered; `SEO_SPIDER_SSH_HOST`/`SEO_SPIDER_SSH_USER` stay out of the secret index.

### Workstream 8 — Verifier (`integrations/verify.ts`)

- [ ] Enforce by declared capability: declared commands have files and exports, `doctor` present whenever commands exist, `profiles.credentials`-declaring integrations get credential-name validation, config-only integrations keep required docs, unknown root fields rejected.
- [ ] Required-doc list updated to the collapsed contract doc in the same edit that collapses the docs (the verifier currently hard-requires `http-runner.md` and `cli-shellout.md` by filename).
- [ ] Import-boundary and placement guards (`integrations/README.md` absence, `.claude/integrations` absence) preserved.

### Workstream 9 — Docs

- [ ] `http-runner.md` + `cli-shellout.md` → one capability-based integration-contract doc.
- [ ] `add-integration.md` rewritten so a new tool touches only `integrations/<slug>/`.
- [ ] `app-api-contract.md` rewritten app-agnostic: auth/session exchange, least-privilege scopes, machine-readable errors, one-item writes, credential-tolerant discovery/health endpoint, app never framework-aware.
- [ ] `integrations/docs/README.md` updated.
- [ ] `.claude/docs/architecture.md` (Services Vs Integrations, Integration Auto-Discovery, Integration Kinds), `.claude/docs/framework-overview.md` (Integrations definition — currently contradicted by the SSH and local-CLI tools — and Integration Kinds), `.claude/docs/reference-index.md` integration rows (including the secret-env verifier row's `http-runner.md` link and the `_internal/http-runner/` row) rewritten in capability vocabulary.

### Workstream 10 — Consumer prose (starting inventory; the scan is the criterion)

- [ ] `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md`
- [ ] `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-setup.md`
- [ ] `.claude/skills/test-audit-technical-seo/SKILL.md`
- [ ] `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md`
- [ ] `.claude/skills/dev-create-pitch/subroutines/media/render-clip.md` (read pin from `integrations/hyperframes/config.yaml`)
- [ ] `.claude/skills/dev-create-pitch/kit/quickref.md` (same pin rule)
- [ ] `.claude/workspaces/seo/blueprints/technical-seo-audit.md`
- [ ] `.claude/workspaces/website/blueprints/technical-seo-fix.md`
- [ ] `integrations/lens/README.md`
- [ ] `integrations/lens/CSP-REMEDIATION.md` (mechanical alias-token update only; CSP work stays a non-goal)
- [ ] `integrations/seo-spider/README.md`
- [ ] `integrations/seo-spider/docs/vps-setup.md`, `test-guide.md`, `ssh-troubleshooting.md`, `spider-config.md`
- [ ] `integrations/hyperframes/README.md`, `SETUP.md`
- [ ] `integrations/tests/seo-spider-subroutines.test.ts` (asserts literal old-alias strings inside skill prose; assertions updated to the canonical entrypoint)
- [ ] `bun.lock` (clears as a consequence of the dependency deletion; verify no `hyperframes` entry remains)

### Workstream 11 — Acceptance verification

- [ ] Repo-wide hidden-inclusive scan (excluding `issues/**` and dependency/vendor folders): zero old-alias tokens (`lens:doctor|lens:project|lens:pull|lens:resolve|seo-spider:doctor|seo-spider:project|seo-spider:pull|seo-spider:resolve`), zero `hyperframes@` tokens, and zero `"hyperframes": "<version>"` dependency-form tokens outside `integrations/hyperframes/config.yaml`.
- [ ] `bun run integrations:verify` green.
- [ ] `bun test integrations/tests` green.
- [ ] `bun run validators:verify-secret-env-index` green.
- [ ] `add-integration.md` dry-run for a hypothetical new tool touches only `integrations/<slug>/`.

## Acceptance Criteria

- The rewritten `add-integration.md` checklist, walked for a hypothetical new tool, touches only `integrations/<slug>/` — no package.json edit, no doc edit, no registry edit.
- No live integration carries stub exports, placeholder scopes, fake URLs, or dead config fields; `integrations/verify.ts` enforces the new shape (declared commands must have files, `doctor` required whenever commands exist, unknown config root fields rejected, credential-name validation for profiles-declaring integrations).
- Credential enforcement follows `profiles.credentials` (all non-`doctor` commands); session exchange follows `auth` (never for `doctor`); `SEO_SPIDER_SSH_KEY_PATH` remains covered by the secret-env index while host/user env names stay out of it.
- The repo-wide stale-token scan (Workstream 11 definition) returns zero matches — this scan, not the file inventory, is the acceptance instrument.
- `bun run integrations:verify`, `bun test integrations/tests`, and `bun run validators:verify-secret-env-index` pass.
- Every lens HTTP request remains byte-identical to the current Lens agent API (`integrations/tests/lens.test.ts` preserved as the contract).
- `app-api-contract.md` reads as an app-agnostic contract an external app team could implement without knowledge of this framework.
- The Hyperframes pin exists in exactly one place: `integrations/hyperframes/config.yaml`.

## Done Means

The integration contract matches what each live tool actually is, adding a new tool is a one-folder change proven by dry-run, the Lens restructure has a clean canonical contract document to implement against, and all verification passes.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/architecture.md`
- `integrations/_internal/registry.ts`
- `integrations/_internal/config.ts`
- `integrations/_internal/types.ts`
- `integrations/_internal/http-runner/profile.ts`
- `integrations/_internal/http-runner/session.ts`
- `integrations/_internal/ssh.ts`
- `integrations/_runner.ts`
- `integrations/verify.ts`
- `integrations/docs/README.md`
- `integrations/docs/add-integration.md`
- `integrations/docs/http-runner.md`
- `integrations/docs/cli-shellout.md`
- `integrations/docs/app-api-contract.md`
- `integrations/lens/config.yaml`
- `integrations/lens/index.ts`
- `integrations/lens/README.md`
- `integrations/seo-spider/config.yaml`
- `integrations/seo-spider/index.ts`
- `integrations/seo-spider/shared.ts`
- `integrations/hyperframes/config.yaml`
- `integrations/tests/lens.test.ts`
- `integrations/tests/seo-spider-subroutines.test.ts`
- `package.json`
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md`
- `.claude/skills/dev-create-pitch/subroutines/media/render-clip.md`

## Doc/Code Tensions

- `.claude/docs/architecture.md` ("Integration Auto-Discovery") claims "no manual registration", but every runner command is also hand-aliased in `package.json`, and consumer skills hardcode those aliases. **Diverged.**
- `.claude/docs/framework-overview.md` ("Integrations") states "Integrations are not services — they talk to external APIs the framework does not host", but seo-spider shells into a framework-managed VPS and hyperframes is a pinned local CLI. The definition describes only the http-runner kind. **Diverged.**
- `integrations/docs/http-runner.md` and `cli-shellout.md` match the live validator and verifier behavior. **Confirmed.**
- `.claude/docs/architecture.md` lists the required module exports as if universal, but cli-shellout integrations export nothing — the registry fabricates the module. **Diverged (doc describes http-runner only).**
- The locked "pin only in config.yaml" decision is contradicted by the live `package.json` `"hyperframes": "0.7.17"` dependency entry (confirmed at synthesis against `package.json:82`). Resolved by the deletion decision above. **Diverged → resolved in plan.**

## Addendum Log

- 2026-07-01: Issue created from operator request to simplify the integrations layer; planning grill pass requested before consultant positions.
- 2026-07-01: Grill round 1 — operator locked taxonomy (one shape, optional parts), command canon (doctor only), invocation surface (single entrypoint), migration scope (one atomic issue).
- 2026-07-01: Grill round 2 — operator locked CLI pin single-sourcing to config, deletion of degradedCommands, universal validated settings bucket, and disclosed the upcoming Lens app restructure at D:\Code\Tamdoma\tamdoma-lens.
- 2026-07-01: Grill round 3 — operator locked app-api-contract.md rewrite as canonical app-agnostic expectation, dry-run + zero-stub + green acceptance bar, atomic alias cut without shims, and doc collapse to match the single shape.
- 2026-07-01: Grill round 4 — operator deferred partner multi-account mapping to the lens follow-up issue; profiles mechanism recorded as sufficient. Grill terminated with no remaining material fuzz.
- 2026-07-01: Both consultants wrote independent positions and rebuttals, plus an operator-requested deeper-debate round; four forks closed (credentials/auth split, third pin, scan-as-acceptance, folder rename folded into profile promotion).
- 2026-07-01: Planning synthesis — brief rewritten as the decision contract with the full execution checklist; no open forks; awaiting operator approval to advance to implementation planning.
