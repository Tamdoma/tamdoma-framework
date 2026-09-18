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
| `/admin-project-status` | Shows current project state from `config.md` and workspace-aware `state.md`, including mode, phase, active agent, blockers, and next action | Check where you are |
| `/admin-factory-update` | Single framework update: remotes repair, risk preflight, merge, gates, commit, one report | Pulling framework updates |

## Update Commands

### /admin-factory-update

The single framework-update command. One run repairs remotes, runs the risk
preflight, merges the exact upstream SHA, scans the delta, applies schema and
reconcile gates, commits, and writes one report. Exits are 0 done or noop,
2 halt with a rerun command, 3 committed report failed, 1 error.

Typed halts pause with a halt key and a rerun command: `at-risk`
(`--confirm-at-risk`), `unbumped-schema` (`--confirm-unbumped`), `minor-schema`
(`--confirm-minor`), `major-schema` (`--major-decisions`), `origin`
(`--origin` or `--no-origin`). Rerun with the named flag.

`--check` is read-only: it prints a VERIFIED_CLEAR, LOCAL_DIVERGENCE, AT_RISK,
or NOT_DETERMINED verdict for the current HEAD against the release ref and
makes no writes.

Transition: `admin-pre-update-check`, `admin-fetchmerge`, `admin-schema-sync` and `admin-apply-framework-update` are retired as skills; `admin-schema-sync`/`admin-apply-framework-update` SKILL.md and `admin-fetchmerge/scripts/run-root-artifact-merge.ts` remain as forwards to `admin-factory-update` for one release, removed after known consumers update once.

## Deprecated Commands

- `/admin-clear-routing` is retired. Routing decisions are no longer a live framework runtime concept.
- `/admin-launch-workspace` is a deprecated alias for `/admin-activate-workspace`.
- `/admin-project-init --blueprint` is a deprecated shim. Use `/admin-activate-workspace <name>` followed by `/admin-select-blueprint <blueprint>`.

## Next Steps

- [Getting Started](getting-started.md)
- [Concepts](concepts.md)
- [Validation](validation.md)
