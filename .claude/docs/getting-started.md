# Getting Started with Tamdoma Framework

A practical setup guide for the workspace-based framework model.

## Prerequisites

- Claude Code
- Git
- Bun 1.3.4+
- Node.js 18+ (for browser automation)

## Install

```bash
git clone --single-branch --branch release https://github.com/Tamdoma/tamdoma-framework.git
cd tamdoma-framework
git remote remove origin
git branch -m main
bun install
```

`release` is the published framework. The framework repo's `main` is its development tree, so never clone or pull it into a project. After installing, run `/admin-factory-update` once inside Claude Code (first command below): it adds the pull-only `tamdomasource` remote and records the installed release. `origin` is free for your own project repository.

## Start Claude Code

```bash
claude
```

Record the installed release, then initialize the framework:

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
- the framework's reserved dev paths (its test, fixture and recording directories and the script paths the release drops) belong to the framework, not to you: the next successful update removes committed files under them that the incoming release does not ship, including files you added there and your committed edits to them
- you may commit `/.spec/` to your own project repo if you want it versioned
- workspace runtime state belongs under `/.spec/workspaces/<name>/`

Real artifact code still lives in the workspace folder itself, for example `website/src/`.

## Verification

Main verification path:

```bash
bun run contracts:verify
bun run hooks:typecheck
```

Browser readiness is checked via `blepsis --self-check` (see
[connectors/browser-automation](../skills/_shared/subroutines/connectors/browser-automation.md)
for the invocation).

These checks do not cover live browser automation readiness.

## Updating The Framework

Update the framework with:

```text
/admin-factory-update
```

It replaces every framework-owned path with the release snapshot from the pull-only `tamdomasource` remote and commits. Framework paths are never edited in a consumer; if the run stops with a local-edit list, read the stop output itself — it names the `FRAMEWORK_UPDATE_ACCEPT` accept route for edits the release already covers and the seed route for the rest.

Before updating, you can preview without writes beyond the fetch:

```text
/admin-factory-update --check
```

Dependencies reinstall automatically when the lockfile changed. Your `/.spec/` runtime state is consumer-owned; framework updates never write into it.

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
