# Getting Started with Tamdoma Framework

A practical setup guide for the current workspace-based framework model.

## Prerequisites

- Claude Code
- Git
- Bun 1.3.4+
- Node.js 18+ if you want browser automation
## Install

```bash
git clone https://github.com/Tamdoma/tamdoma-framework.git
cd tamdoma-framework
bun install
```

## Start Claude Code

```bash
claude
```

Then initialize the framework:

```text
/admin-project-init
```

Use the staged blueprint flow when you want a guided multi-phase project:

```text
/admin-project-init
/admin-activate-workspace website
/admin-select-blueprint local-business-website
```

`/admin-launch-workspace` remains available as a deprecated alias for `/admin-activate-workspace`.

## Where Your Work Lives

The framework now separates root control-plane state from workspace runtime state.

```text
.spec/
├── config.md
├── orchestrator/
│   └── state.md                  root activation sentinel
├── workspaces/
│   └── website/
│       ├── orchestrator/         handoffs + hook state for that workspace
│       ├── deliverables/         runtime outputs for that workspace
│       └── logs/                 skill execution logs
├── shared/
│   ├── business/                 shared business truth
│   └── deliverables/             shared promoted deliverables
└── learnings/
```

Important:
- `/.spec/` is mutable runtime state
- `/.spec/` is gitignored in this repo
- workspace runtime state belongs under `/.spec/workspaces/<name>/`

Real artifact code still lives in the workspace folder itself, for example `website/src/`.

## Verification

Main verification path:

```bash
bun run framework:verify
```

Browser companion lane:

```bash
bun run browser-core:install-verify
```

`framework:verify` does not cover live browser automation readiness.

## Updating The Framework

Before updating, check whether you have local framework edits:

```text
/admin-pre-update-check
```

Then update the framework as needed and reinstall dependencies:

```bash
bun install
```

Your `/.spec/` runtime state remains local and gitignored.

## Common Commands

| Command | Purpose |
|---------|---------|
| `/admin-project-init` | Initialize root framework state |
| `/admin-activate-workspace` | Create or reuse workspace runtime state |
| `/admin-select-blueprint` | Select a blueprint inside the active workspace |
| `/admin-project-status` | Show current state |

## Next Steps

- [Commands](commands.md)
- [Concepts](concepts.md)
