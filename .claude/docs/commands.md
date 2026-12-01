# Commands Reference

Type these in Claude Code to trigger framework actions.

## Command Overview

| Command | What It Does | When to Use |
|---------|--------------|-------------|
| `/admin-project-init` | Creates the root `.spec/` control-plane state | First-time setup |
| `/admin-activate-workspace` | Creates or reuses workspace runtime state from the resolved package | Before blueprint execution or workspace switching |
| `/admin-activate-partner` | Records the install's unique partner identity (Lens partner id) in global `.spec` state | Once per install, before Lens workflows |
| `/admin-select-blueprint` | Selects a blueprint inside the active workspace and records blueprint-governed state | After workspace activation for guided workflows |
| `/admin-select-extensions` | Adds or removes an allowed extension before its attach point in the active blueprint walk | After selecting a blueprint, before the extension's attach point passes |
| `/admin-mini-blueprint` | Plans the walk itself in a fork, writes the plan file, and replies with its path | One-off multi-phase work that needs an approved phase plan |
| `/admin-project-status` | Shows current project state from `config.md` and workspace-aware `state.md`, including mode, phase, active agent, blockers, and next action | Check where you are |
| `/admin-factory-update` | Single framework update: snapshot owned paths, reinstall when needed, commit | Pulling framework updates |
| `/admin-client-handover` | Exports a static client site into a clean handover package | Delivering a client's site for independent hosting |

## Update Commands

### /admin-factory-update

The single framework-update command. One run replaces every framework-owned path with the release snapshot, reinstalls only when the lockfile changed or `node_modules` is absent, and commits. Exits are 0 done or no-op, 2 stopped with a local-edit list, 1 error. The reinstall runs only at the end of an applied update: it does not run on the "Already at" no-op exit, on `--check`, or on a local-edit stop. A checkout with no root `node_modules` needs `bun install --frozen-lockfile` at the root before other work.

Flags: `--check` previews without writes beyond the fetch and never aborts a merge; `--overwrite` completes a stopped run and records the overwritten edits in the commit body. The `FRAMEWORK_UPDATE_ACCEPT` environment variable accepts stopped local edits the release already covers. A stopped run prints its own guidance: read the output itself, it names the accept route and what to seed instead.

See the [updater transition instructions](../skills/admin-factory-update/SKILL.md#transition) before upgrading. `admin-pre-update-check`, `admin-fetchmerge`, `admin-schema-sync` and `admin-apply-framework-update` are retired as skills; `admin-schema-sync`/`admin-apply-framework-update` are superseded notices and `admin-fetchmerge/scripts/run-root-artifact-merge.ts` runs the updater and stops.

### /admin-client-handover

Exports a recorded commit of a client repo into a clean handover package: strips framework and agency references, substitutes form ids, localizes media, rewrites the CSP, and produces a buildable `source.zip` with a DEPLOY.md guide and INVENTORY.md record. Static sites only; `preview` refuses server/hybrid output, non-bun.lock lockfiles, emdash dependencies, and missing project files.

Run order is fixed: `preview`, one or more `apply` against a written answers file, then `write`. Everything the script writes stays under `<repo>/.temp/client-handover/`; account transfers, revocations, DNS and domain moves are human steps in the inventory.

## Deprecated Commands

- `/admin-clear-routing` is retired. Routing decisions are no longer a live framework runtime concept.
- `/admin-launch-workspace` is a deprecated alias for `/admin-activate-workspace`.
- `/admin-project-init --blueprint` is a deprecated shim. Use `/admin-activate-workspace <name>` followed by `/admin-select-blueprint <blueprint>`.

## Next Steps

- [Getting Started](getting-started.md)
- [Concepts](concepts.md)
- [Validation](validation.md)
