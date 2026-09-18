# Architecture

High-level folder structure and ownership model for the Tamdoma framework.

## Core Layout

```text
PROJECT ROOT
├── .claude/                         framework software
│   ├── workflow/                    orchestrator runbooks and scripts
│   ├── hooks/                       validation and enforcement
│   ├── skills/                      skill definitions
│   ├── services/                    framework-managed local services
│   ├── schemas/                     schema definitions
│   └── workspaces/<name>/           framework-owned workspace packages
├── .spec/                           root-owned mutable runtime state
│   ├── orchestrator/                root activation sentinel
│   ├── workspaces/<name>/           workspace runtime state
│   ├── shared/business/             shared business truth
│   ├── shared/deliverables/         shared promoted deliverables
│   └── patches/                     durable framework patch archive
├── integrations/                    external app bridges such as Lens
└── <workspace>/                     real workspace artifacts only
```

## Ownership Model

- `/.claude/` is framework software.
- `/.claude/workspaces/<name>/` is the framework-owned package for one workspace.
- `/.spec/` is mutable root-owned project state and is gitignored in this repo.
- `/.spec/patches/<lowercase-name>.patch` is the root-owned archive for framework patch artifacts; bootstrap patches may use `/.spec/user/` before this lane exists.
- `/.spec/workspaces/<name>/` is the canonical home for workspace runtime state.
- `/.spec/workspaces/<name>/orchestrator/invariants/` is the workspace runtime declaration directory for operator-authored `INV-N.md` invariants.
- `/.spec/shared/business/` is the canonical shared business root.
- `/.spec/shared/deliverables/` is the canonical shared deliverable root.
- `<workspace>/` is for real artifact files only.

### Protected Root Artifacts

- `package.json`
- `bun.lock`
- `tsconfig.hooks.json`
- `tsconfig.skills.json`
- `tsconfig.tests.json`

These five root files are resolved inside the merge stage of `admin-factory-update` before its merge
commit. `package.json` is co-owned: identity fields (`name`, `version`,
`description`, `private`) and leaves absent from both upstream trees remain
consumer-owned, while other upstream-present leaves remain framework-owned.
The Bun lockfile is regenerated from the resolved manifest with lifecycle
scripts disabled. The three tsconfigs are provenance-resolved by original Git
blob bytes: a local-only change, including comments or formatting, survives;
an upstream-only change advances; divergent changes halt. Unlisted root paths
remain upstream-preferred during a framework merge.

Transition: `admin-pre-update-check`, `admin-fetchmerge`, `admin-schema-sync` and `admin-apply-framework-update` are retired as skills; `admin-schema-sync`/`admin-apply-framework-update` SKILL.md and `admin-fetchmerge/scripts/run-root-artifact-merge.ts` remain as forwards to `admin-factory-update` for one release, removed after known consumers update once.

## Deliverable Placement

Default with an active workspace:
- deliverables live under `/.spec/workspaces/<name>/deliverables/<category>/<type>/<project>/`
- logs live under `/.spec/workspaces/<name>/logs/<category>/<skill>/`

Shared exception:
- only explicitly promoted outputs go to `/.spec/shared/deliverables/<category>/<name>/`

Root-scoped category paths (for example `/.spec/<category>/deliverables/...`) remain valid alongside an active workspace for every category.

## Orchestrator Runbooks

Canonical workflow behavior lives under `/.claude/workflow/orchestrator/`, especially:
- `startup.md`
- `invoke-contract.md`
- `handoff-schema.md`
- `verification.md`
- `workspace-activation.md`
- `state-and-modes.md`

## Handoff Placement

The handoff location depends on runtime scope:
- no active workspace: `/.spec/orchestrator/handoffs/[id].json`
- active workspace: `/.spec/workspaces/<name>/orchestrator/handoffs/[id].json`

## Hooks

Hooks under `/.claude/hooks/` enforce:
- allowed write surfaces
- handoff validity
- phase progression
- pending-log discipline
- QA gating

Skill output trees (`deliverables/`, `logs/`, `qa/`, `browser-automation/` under `.spec/`) accept only the listed read-only commands and trusted `.claude/` runners through Bash; all other writes go through Write or a Skill.

## Services Vs Integrations

Use this distinction:
- service: the framework starts and manages the process locally
- integration: the framework bridges to an external tool it does not own — an app API, a remote machine, or a pinned local CLI — through one declared contract under `integrations/<slug>/`

Examples:
- browser automation is a checkout adapter at `/.claude/browser-core/`
- Lens is an integration in `integrations/lens/`

Browser packs sit above the browser-core skill as a zero-runtime contract layer. A pack is a named, reusable browser workflow stored under `.claude/browser-packs/<pack-id>/` as a flat `pack.yaml` manifest plus a `pack.md` prose doc. Blueprints reference packs by id via a phase's `browser_packs:` field; the `invoke/browser-pack` shared subroutine resolves the id, validates caller inputs, and expands the flat ops list into sequential `connectors/browser-automation` calls. Packs add no new runtime process. See [Browser Packs](browser-packs.md) and [Browser Pack Authoring](browser-pack-authoring.md).

## Default Browser Path

Agent-driven browser work routes through
`connectors/browser-automation` by default, with `browser_packs:` used only to
deduplicate a registered recipe that already matches the intended workflow.
Policy details, carve-outs, documented-exception rules, and verifier scope live
in [Default Browser Path](browser-default.md).

## Hook State

Hook enforcement state is persisted in `.hook-state.json` files. The framework resolves two paths depending on workspace context:

- **Root:** `/.spec/orchestrator/.hook-state.json`
- **Workspace:** `/.spec/workspaces/<name>/orchestrator/.hook-state.json`

Key fields:
- `pending_log_reads` — Map of log paths the orchestrator must read before spawning more work
- `checkpoint_gate` — Post-phase user approval gate (blueprint, phase, status, timestamps)
- `notices` — Rate limiting for hook notices

Gate types include `checkpoint_gate`, `pending_halt`, `parallel_override`, and `pending_log_read`.

## Integration Auto-Discovery

External integrations live under `integrations/` at the repo root. The `loadRegistry()` function in `integrations/_internal/registry.ts` auto-discovers integrations by:

1. Scanning `integrations/` for directories (excluding `_internal`, `docs`, `tests`)
2. Checking each directory for a `config.yaml` file
3. Validating the config's declared capability blocks and, when the config declares `commands`, importing `index.ts` and cross-checking the module's command keys against the declared list
4. Building a registry of `{ config, module }` entries keyed by directory slug (config-only integrations carry no module)

Adding a new integration requires only creating `integrations/<slug>/` with a `config.yaml` (plus `index.ts` when it declares commands) — no manual registration and no package.json edit. Commands run through the one canonical entrypoint: `bun run integration <slug> <command>`.

### Integration Capability Blocks

There is no kind taxonomy. Every integration declares the universal `integration` and `status` fields plus only the optional capability blocks it actually has:

- `profiles` — named credential environments; the credential env is enforced for every command except the always-tolerant `doctor`
- `auth` — HTTP session exchange against an app-side agent API, with per-profile base URLs (requires `profiles`)
- `commands` — runner commands exposed through `index.ts`; `doctor` is mandatory whenever commands are declared
- `cli` — a pinned local CLI contract
- `settings` — the single validated bucket for integration-specific configuration

The contract is documented under `integrations/docs/integration-contract.md`.

## Skill Discovery

Discovery uses **direct invocation** and a **catalog-only registry** (`skill-registry.ts`). The registry scans the `/.claude/skills/` filesystem, reads `SKILL.md` YAML frontmatter, and exposes skill contracts. Each registry `path` value is a repo-relative path to the skill's `SKILL.md` file. It does not perform semantic matching or suggestion scoring. See [Semantic Routing](semantic-routing.md) for the full model.

## Verification

Main verification entry point:
- `bun run framework:verify`

Live browser automation readiness is checked via the connector's `--self-check` op and is not covered by the default framework verification pass.

Scripts wired into `bun run framework:verify` must not source canonical data from `issues/` or the consumer's live `.spec/`. Static verification fixtures live under `.claude/`; mutable hook-test state is seeded into the fresh temporary `.spec/` root installed for each `hooks:selftest` command. Production hook processes retain the consumer's live `.spec/` as their default. `issues/` is the working surface of the `consult-issue` / `implement-issue` / `check-issue` / `merge-issue` skill lifecycle and is licensed to mutate or delete its own folders.

## Next Steps

- [Concepts](concepts.md)
- [System Diagrams](system-diagrams.md)
- [Validation](validation.md)
