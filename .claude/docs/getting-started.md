# Getting Started with Tamdoma Framework

A practical setup guide for the workspace-based framework model.

## Prerequisites

- Claude Code
- Git
- Bun 1.3.4+
- Node.js 18+ (for browser automation)

## Install

```bash
git clone https://github.com/Tamdoma/tamdoma-framework.git
cd tamdoma-framework
bun install
```

A fresh clone starts with `origin` pointing at the canonical framework repo. Repair that immediately after installing by running `/admin-factory-update` once inside Claude Code (first command below): it renames the framework remote to the pull-only `tamdomasource` and asks for your project repo URL (skippable), so project work can never be pushed to the framework repo.

## Start Claude Code

```bash
claude
```

Repair remotes, then initialize the framework:

```text
/admin-factory-update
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

The framework separates root control-plane state from workspace runtime state.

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
└── patches/                        durable framework patch archive
```

Important:
- `/.spec/` is mutable runtime state
- `/.spec/` is consumer-owned: the framework repo tracks nothing under it, and framework updates never write into or delete from it
- you may commit `/.spec/` to your own project repo if you want it versioned
- workspace runtime state belongs under `/.spec/workspaces/<name>/`

Real artifact code still lives in the workspace folder itself, for example `website/src/`.

## Verification

Main verification path:

```bash
bun run framework:verify
```

Browser readiness is checked via the connector's `--self-check` op (see
[connectors/browser-automation](../skills/_shared/subroutines/connectors/browser-automation.md)
for the invocation).

`framework:verify` does not cover live browser automation readiness.

## Updating The Framework

Update the framework with:

```text
/admin-factory-update
```

It fetch/merges the latest framework from the pull-only `tamdomasource` remote, repairs remotes when needed, scans the exact merge delta, and reconciles workspace runtime state when contracts changed.

Before updating, you can check the pre-update risk verdict without writes:

```text
/admin-factory-update --check
```

After updating, reinstall dependencies:

```bash
bun install
```

Your `/.spec/` runtime state is consumer-owned; framework updates never write into it. Updating with raw git instead of `/admin-factory-update` skips the remote repair and the `.spec/` conflict protection — prefer the command.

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
