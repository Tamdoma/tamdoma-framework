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
│   └── learnings/                   corrections and patch artifacts
├── integrations/                    external app bridges such as Lens
└── <workspace>/                     real workspace artifacts only
```

## Ownership Model

- `/.claude/` is framework software.
- `/.claude/workspaces/<name>/` is the framework-owned package for one workspace.
- `/.spec/` is mutable root-owned project state and is gitignored in this repo.
- `/.spec/workspaces/<name>/` is the canonical home for workspace runtime state.
- `/.spec/workspaces/<name>/orchestrator/invariants/` is the workspace runtime declaration directory for operator-authored `INV-N.md` invariants.
- `/.spec/shared/business/` is the canonical shared business root.
- `/.spec/shared/deliverables/` is the canonical shared deliverable root.
- `<workspace>/` is for real artifact files only.

## Deliverable Placement

Default with an active workspace:
- deliverables live under `/.spec/workspaces/<name>/deliverables/<category>/<type>/<project>/`
- logs live under `/.spec/workspaces/<name>/logs/<category>/<skill>/`

Shared exception:
- only explicitly promoted outputs go to `/.spec/shared/deliverables/<category>/<name>/`

No-workspace fallback:
- root-scoped category paths (for example `/.spec/<category>/deliverables/...`) remain valid only when no workspace is active.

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

## Services Vs Integrations

Use this distinction:
- service: the framework starts and manages the process locally
- integration: the framework talks to an external app API it does not host

Examples:
- browser automation is a global skill installed at `~/.claude/skills/browser-core/` and `~/.codex/skills/browser-core/` (dev home: `/.claude/browser-core/`)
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
- `last_task_artifact` — Path to last artifact produced
- `notices` — Rate limiting for hook notices

Gate types include `spawn_gate`, `checkpoint_gate`, `pending_halt`, `parallel_override`, and `pending_log_read`.

## Integration Auto-Discovery

External integrations live under `integrations/` at the repo root. The `loadRegistry()` function in `integrations/_internal/registry.ts` auto-discovers integrations by:

1. Scanning `integrations/` for directories (excluding `_internal`, `docs`, `tests`)
2. Checking each directory for a `config.yaml` file
3. Loading and validating the module shape (must export `integration`, `commands`, `writeCommands`, `buildExchangePayload`)
4. Building a registry keyed by directory slug

This means adding a new integration requires only creating a directory with `config.yaml` and the required module exports — no manual registration.

### Integration Kinds

Each integration root declares a mandatory `kind` in `config.yaml`.

- `http-runner` integrations expose an app-side agent API, `index.ts`, and runner commands.
- `cli-shellout` integrations expose a pinned local CLI contract and do not require `index.ts` or command files.

The current contracts are documented under `integrations/docs/http-runner.md` and `integrations/docs/cli-shellout.md`.

## Skill Discovery

Discovery uses **direct invocation** and a **catalog-only registry** (`skill-registry.ts`). The registry scans the `/.claude/skills/` filesystem, reads `SKILL.md` YAML frontmatter, and exposes skill contracts. It does not perform semantic matching or suggestion scoring. See [Semantic Routing](semantic-routing.md) for the full model.

## Verification

Main verification entry points:
- `bun run framework:verify`
- `bun run browser-core:install-verify`

The browser lane is separate because live browser automation readiness is not covered by the default framework verification pass.

Scripts wired into `bun run framework:verify` must not source canonical data from `issues/`. Verification fixtures live under `.claude/` or under tracked `.spec/` fixture paths; `issues/` is the working surface of the `consult-issue` / `implement-issue` / `check-issue` / `merge-issue` skill lifecycle and is licensed to mutate or delete its own folders.

## Next Steps

- [Concepts](concepts.md)
- [System Diagrams](system-diagrams.md)
- [Validation](validation.md)
