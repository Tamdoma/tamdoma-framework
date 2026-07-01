# Planning Brief

Issue root: `issues/open/improve-integrations/`

## User Intent Snapshot

- **Requested change**: Simplify and elegantize the framework integrations layer (`integrations/`) so that internal Tamdoma tools (like Lens) and external tools (like Screaming Frog, Hyperframes) become part of the framework in the easiest and most elegant way possible.
- **Outcome sought**: Adding a new tool integration requires the minimum number of files and decisions, no dead-code stubs, no hand-maintained duplication outside `integrations/<slug>/`, and the declared contract matches what the tool actually is.
- **Why this matters now**: The three live integrations already show the contract cracking — seo-spider is an SSH tool wearing a fake HTTP-runner costume, cli-shellout integrations are registered as fake commandless HTTP modules, and adding any integration silently requires edits outside its own folder. Additionally, the operator will restructure the entire Lens app (`D:\Code\Tamdoma\tamdoma-lens`) *after* this issue lands: master admin plus white-label partner accounts, removal of Nexus functionality, and a full API where everything possible in the UI is possible via API. That restructure will consume this issue's integration docs as its reference for "how to be integratable", so the framework-side contract must be clean first.
- **Constraints and exclusions**: Operator-locked during the planning grill pass — one integration shape with optional parts (no kind taxonomy); only `doctor` mandatory for command-bearing integrations; one canonical invocation entrypoint with the per-command package.json aliases deleted atomically (no shims); one atomic issue migrating the contract plus all three live integrations plus docs plus consumer prose; `degradedCommands` deleted in favor of always-credential-tolerant `doctor`; one validated settings bucket for all integrations with unknown root fields rejected; Hyperframes version pinned only in its `config.yaml` with consumer prose reading the pin from there; `app-api-contract.md` rewritten as the app-agnostic canonical expectation; the lens integration migrates shape-only and keeps calling today's Lens API byte-identically; partner multi-account mapping deferred (kept `profiles` mechanism is already shape-compatible with per-partner keys).
- **Decision trigger**: Operator approval of the synthesized planning brief after both consultant rounds.

## Scope

- The integration contract itself: config schema (single shape, optional blocks), required module shape, required command set (`doctor` only when commands exist), config validation, registry discovery (no fabricated modules), runner dispatch (auth step only when declared), and the verifier taught to enforce the new shape.
- All three live integrations (`lens`, `seo-spider`, `hyperframes`) migrated to the new contract in this same issue.
- The invocation surface: one canonical package.json entrypoint (e.g. `bun run integration <slug> <command>`); the eight hand-maintained per-command aliases deleted with no compatibility shims.
- Consumer skill prose that hardcodes the old surface: `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` (`bun run seo-spider:pull`), `.claude/skills/dev-create-pitch/subroutines/media/render-clip.md` (`npx hyperframes@0.7.17` — rewritten to read `pinned_version` from `integrations/hyperframes/config.yaml`), plus `integrations/lens/README.md` command listings.
- The integration docs: `http-runner.md` + `cli-shellout.md` collapse into one integration-contract doc; `add-integration.md` becomes the single checklist; `integrations/docs/README.md` updated; `app-api-contract.md` rewritten as the app-agnostic canonical statement of what Tamdoma expects from any integratable app (auth/session exchange, least-privilege scopes, machine-readable errors, one-item writes, credential-tolerant discovery/health endpoint, app stays framework-unaware).
- Framework doc sections describing the layer: `.claude/docs/architecture.md` (Services Vs Integrations, Integration Auto-Discovery, Integration Kinds), `.claude/docs/framework-overview.md` (Integrations, Integration Kinds), and the `.claude/docs/reference-index.md` Integration Docs rows.
- Secret-env index compatibility: `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts` reads active HTTP-runner integrations and `integrations/docs/http-runner.md`; it must keep passing against the reshaped layer.

## Non-Goals

- Changing the Lens app itself — the operator owns that restructure in `D:\Code\Tamdoma\tamdoma-lens`, sequenced after this issue; it will implement against the rewritten `app-api-contract.md`.
- Re-pointing the lens integration at the restructured Lens API — explicit follow-up issue once the new API exists; this issue keeps every lens HTTP call byte-identical to today's API.
- Partner-to-profile mapping for white-label accounts — deferred to that follow-up issue; the kept `profiles` mechanism (named profiles × per-profile credential env vars) is already shape-compatible with per-partner keys, so nothing is designed for it now.
- Lens CSP remediation (`integrations/lens/CSP-REMEDIATION.md`) — separate track.
- Adding a fourth integration; acceptance is proven by dry-run, not by new scope.
- Compatibility shims for the deleted package.json aliases.

## Deliverables

- Reshaped integration internals: `integrations/_internal/{types,config,registry}.ts`, `integrations/_runner.ts`, `integrations/verify.ts` — single shape, optional commands module, opt-in auth block, universal validated settings bucket, unknown-root-field rejection, no fabricated registry modules, `degradedCommands` removed, doctor-tolerant credential rule.
- One canonical invocation entrypoint in `package.json`; the eight per-command aliases removed.
- Migrated `integrations/lens/`, `integrations/seo-spider/`, `integrations/hyperframes/` folders with zero stub exports, zero placeholder scopes, zero fake URLs.
- Consolidated docs: one integration-contract doc replacing `http-runner.md` + `cli-shellout.md`; rewritten `add-integration.md`; rewritten `app-api-contract.md` (app-agnostic canonical expectation for the Lens restructure and any future app); updated `integrations/docs/README.md`.
- Corrected framework docs: `.claude/docs/architecture.md`, `.claude/docs/framework-overview.md`, `.claude/docs/reference-index.md` integration rows.
- Updated consumer prose: `whole-skill-crawl.md`, `render-clip.md`, `integrations/lens/README.md`.
- Green `bun run integrations:verify`, `bun test integrations/tests`, and the secret-env index verifier.

## Inputs Reviewed

- `integrations/_internal/{registry,config,types,errors,ssh}.ts`
- `integrations/_internal/http-runner/{profile,session}.ts`
- `integrations/_runner.ts`, `integrations/verify.ts`
- `integrations/docs/{README,add-integration,http-runner,cli-shellout,app-api-contract}.md`
- `integrations/lens/{config.yaml,index.ts,README.md}`
- `integrations/seo-spider/{config.yaml,index.ts,shared.ts}`
- `integrations/hyperframes/config.yaml`
- `package.json` (integration script aliases)
- `.claude/docs/architecture.md`, `.claude/docs/framework-overview.md`, `.claude/docs/reference-index.md`
- Consumer surfaces: `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md`, `.claude/skills/dev-create-pitch/subroutines/media/render-clip.md`, `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`
- Operator's planned Lens-restructure consult prompt (white-label partner accounts, Nexus removal, full UI-parity API, settings dashboards, API docs refresh) — supplied during the grill pass.

## Findings

1. **seo-spider is shoehorned into `http-runner`.** Its config declares `base_url: ssh://vps-host`, a placeholder scope `none`, and `agent_api.base_path: /agent` that is never called. All four commands are listed in `degradedCommands`, which makes the runner skip credential enforcement and session exchange entirely (`integrations/_runner.ts:98-158`). `buildSeoSpiderExchangePayload` returns `{}` and `resolveSeoSpiderArtifactId` returns a constant while `artifactScopedCommands` is empty (`integrations/seo-spider/shared.ts:317-323`, `integrations/seo-spider/index.ts:17-20`). The real transport is SSH via `integrations/_internal/ssh.ts`. The two-kind taxonomy (`http-runner` | `cli-shellout`) has no shape for "remote CLI over SSH", so the contract is satisfied with dead code.
2. **cli-shellout integrations are registered as fake HTTP modules.** `loadRegistry` inserts `{ commands: {}, writeCommands: [], buildExchangePayload: () => ({}) }` for every cli-shellout so discovery can "see" it (`integrations/_internal/registry.ts:95-101`). `IntegrationModule` is not a discriminated union; a doc-only integration pretends to be a command module.
3. **The four-command canon is unconditional.** `integrations/verify.ts:49-54` requires `doctor`, `project`, `pull`, `resolve` files and module commands for every http-runner regardless of whether the tool has a meaningful "project" or "resolve" concept.
4. **Adding an integration requires edits outside its folder.** `package.json` carries hand-added aliases per command (`lens:doctor` … `seo-spider:resolve`), contradicting `.claude/docs/architecture.md`'s claim that "adding a new integration requires only creating a directory with config.yaml and the required module exports — no manual registration".
5. **Version pin duplication.** Hyperframes pins `pinned_version: "0.7.17"` in `integrations/hyperframes/config.yaml`, and `dev-create-pitch/subroutines/media/render-clip.md` independently hardcodes `npx hyperframes@0.7.17`. Two sources of truth for one pin.
6. **cli-shellout config has no extension bucket.** Hyperframes carries root-level `default_fallback_voice` and `render_env_mode` that the validator neither validates nor preserves in the typed config (`integrations/_internal/config.ts:101-121` returns only `base + cli`). http-runner gets an `app:` bucket; cli-shellout gets nothing.
7. **`degradedCommands` conflates two meanings**: "runs without credentials" and "skips session exchange". For seo-spider it is abused as "this integration has no HTTP auth at all".
8. **Doc surface is wide**: five files under `integrations/docs/` plus integration sections in two framework docs describe the same contracts.
9. **The Lens restructure dependency arrow points framework → app.** The operator's Lens plan requires Lens to expose a full UI-parity API while staying framework-unaware; the framework's `app-api-contract.md` is the document that restructure will implement against, which elevates its rewrite from doc hygiene to a first-class cross-repo deliverable.

## Decision Framing

All planning forks were resolved with the operator during the grill pass; none remain open.

1. **Kind taxonomy** → *One shape with optional parts.* Single integration contract: `config.yaml` always; commands module optional; HTTP session exchange becomes an integration-declared auth block instead of runner-hardcoded behavior; no `kind` discriminator, no stub modules. Lens = commands + auth block; seo-spider = commands only (SSH inside its own commands); hyperframes = config-only.
2. **Command canon** → *Only `doctor` required* for command-bearing integrations; all other commands are declared by the integration; the verifier checks declared commands exist rather than enforcing a fixed canon.
3. **Invocation surface** → *One canonical entrypoint* (single package.json script such as `bun run integration <slug> <command>`); the eight per-command aliases are deleted.
4. **Migration scope** → *One atomic issue*: contract, internals, all three integration folders, docs, and consumer prose together.
5. **CLI version pin** → *Config only*: `integrations/hyperframes/config.yaml` holds the pin; render-clip prose instructs the executing agent to read it from there.
6. **`degradedCommands`** → *Deleted.* Contract rule instead: `doctor` always runs credential-tolerant (reports missing env vars as findings); every other command on an auth-declaring integration requires credentials; no-auth integrations need no flags at all.
7. **Settings bucket** → *One validated opaque bucket for all integrations*; hyperframes' loose root fields migrate into it; unknown root-level config fields become validation errors.
8. **Lens contract role** → *`app-api-contract.md` rewritten as the app-agnostic canonical expectation* (auth exchange, least-privilege scopes, machine-readable errors, one-item writes, credential-tolerant discovery endpoint, app never framework-aware). The lens integration migrates shape-only against today's API; re-pointing at the restructured Lens is a named follow-up issue.
9. **Acceptance bar** → *Dry-run + zero-stub + green* (see Acceptance Criteria).
10. **Rollout** → *Atomic cut, no shims*; consumer surfaces updated in the same change.
11. **Docs** → *Collapse to match the shape*: kind-named docs merge into one contract doc; framework doc sections and reference-index rows rewritten.
12. **Partner multi-account** → *Deferred*; kept `profiles` mechanism is already shape-compatible with per-partner keys; the mapping is decided in the lens follow-up issue.

## Detailed Checklist

- (To be authored at synthesis from the locked decisions above; the consultant rounds feed this.)

## Acceptance Criteria

- The rewritten `add-integration.md` checklist, walked for a hypothetical new tool, touches only `integrations/<slug>/` — no package.json edit, no doc edit, no registry edit.
- No live integration carries stub exports, placeholder scopes, fake URLs, or dead config fields; `integrations/verify.ts` is taught to enforce the new shape (declared commands must have files, `doctor` required whenever commands exist, unknown config root fields rejected).
- `bun run integrations:verify` and `bun test integrations/tests` pass; the secret-env index verifier (`verify-secret-env-index.ts`) passes against the reshaped layer.
- Every lens HTTP request remains byte-identical to the current Lens agent API.
- `app-api-contract.md` reads as an app-agnostic contract an external app team could implement without knowledge of this framework.
- Consumer prose contains no reference to deleted aliases or a hardcoded Hyperframes version.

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
- `integrations/_runner.ts`
- `integrations/verify.ts`
- `integrations/docs/README.md`
- `integrations/docs/add-integration.md`
- `integrations/docs/http-runner.md`
- `integrations/docs/cli-shellout.md`
- `integrations/lens/config.yaml`
- `integrations/lens/index.ts`
- `integrations/lens/README.md`
- `integrations/seo-spider/config.yaml`
- `integrations/seo-spider/index.ts`
- `integrations/seo-spider/shared.ts`
- `integrations/hyperframes/config.yaml`
- `package.json`
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md`
- `.claude/skills/dev-create-pitch/subroutines/media/render-clip.md`

## Doc/Code Tensions

- `.claude/docs/architecture.md` ("Integration Auto-Discovery") claims "no manual registration", but every runner command is also hand-aliased in `package.json`, and consumer skills hardcode those aliases. **Diverged.**
- `.claude/docs/framework-overview.md` ("Integrations") states "Integrations are not services — they talk to external APIs the framework does not host", but seo-spider shells into a framework-managed VPS and hyperframes is a pinned local CLI. The definition describes only the http-runner kind. **Diverged.**
- `integrations/docs/http-runner.md` and `cli-shellout.md` match the live validator and verifier behavior. **Confirmed.**
- `.claude/docs/architecture.md` lists the required module exports as if universal, but cli-shellout integrations export nothing — the registry fabricates the module. **Diverged (doc describes http-runner only).**

## Addendum Log

- 2026-07-01: Issue created from operator request to simplify the integrations layer; planning grill pass requested before consultant positions.
- 2026-07-01: Grill round 1 — operator locked taxonomy (one shape, optional parts), command canon (doctor only), invocation surface (single entrypoint), migration scope (one atomic issue).
- 2026-07-01: Grill round 2 — operator locked CLI pin single-sourcing to config, deletion of degradedCommands, universal validated settings bucket, and disclosed the upcoming Lens app restructure at D:\Code\Tamdoma\tamdoma-lens.
- 2026-07-01: Grill round 3 — operator locked app-api-contract.md rewrite as canonical app-agnostic expectation, dry-run + zero-stub + green acceptance bar, atomic alias cut without shims, and doc collapse to match the single shape.
- 2026-07-01: Grill round 4 — operator deferred partner multi-account mapping to the lens follow-up issue; profiles mechanism recorded as sufficient. Grill terminated with no remaining material fuzz.
