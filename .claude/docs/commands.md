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
| `/admin-pre-update-check` | Checks for at-risk framework edits before updating | Before pull or fetchmerge |
| `/admin-review-handoff` | Validates that a handoff is ready for the next phase | Between phases |
| `/admin-schema-sync <pre_merge_sha> <post_merge_sha>` | Verifies and synchronizes schema definitions over an explicit merge range | After schema updates |
| `/admin-fetchmerge` | Fetches from `tamdomasource` and merges upstream framework changes | Low-level merge step; prefer `/admin-factory-update` |
| `/admin-factory-update` | Gated framework update: capture merge range → fetch/merge → delta scan → conditional schema sync → conditional reconciliation → one report | Pulling framework updates (the gated entrypoint) |

## Update Commands

### /admin-factory-update

The gated framework-update entrypoint. Pulling upstream changes is one
operation that leaves workspace runtime state consistent with the merged
framework contract — reconciliation is a **required step of the flow**, not a
skippable manual follow-up.

The command composes the existing units in order, keeping each independently
invocable:
1. Captures the pre-merge ref so the exact merge range is known.
2. Blocking pre-update risk preflight, owned and invoked by `/admin-fetchmerge` inside its exact-SHA transaction (not invoked separately here).
3. Runs `/admin-fetchmerge` through its protected-root transaction and captures the post-merge ref only after commit.
4. Runs a deterministic delta scan over the two-tree merge range.
5. If schemas changed, runs `/admin-schema-sync <pre_merge_sha> <post_merge_sha>` with the captured refs before reconciliation.
6. If the merge carries structural deltas (skills, blueprints, schemas,
   orchestrator surfaces), runs `/admin-apply-framework-update` once, set-aware,
   to reconcile every workspace runtime `state.md` against the real merge delta.
   Live workspaces hard-block with an explicit instruction; dormant-resumable
   workspaces are deterministically repaired; ambiguous ones are flagged
   `MANUAL ATTENTION`.
7. Emits one consolidated report.

A merge with structural deltas cannot complete silently: it either reconciles
the live candidate set or hard-blocks with an explicit instruction.

### /admin-schema-sync

Requires exactly two refs: `/admin-schema-sync <pre_merge_sha> <post_merge_sha>`.
A bare call halts; the command never guesses a range. It
verifies schema bytes and top-level `version: "N.N.N"` values before applying
the existing version tiers:

- **Patch (1.0.x):** Auto-update, typos/clarifications
- **Minor (1.x.0):** Show diff, confirm before applying
- **Major (x.0.0):** Show migration guide, require explicit decisions

If content changed without a version bump, the command shows the complete
sorted offender set and requires one aggregate confirmation before applying
anything in that set.

### /admin-fetchmerge

The low-level merge step. Fetches and merges upstream framework changes from the
`tamdomasource` remote. Prefer `/admin-factory-update`, which composes this step
behind the reconciliation gate.

The command:
1. Repairs remotes to the canonical shape: `tamdomasource` is the pull-only framework remote, and an `origin` pointing at the canonical framework repo is renamed or removed.
2. Fetches from `tamdomasource`.
3. Starts a paused, no-commit merge of `tamdomasource/main`.
4. Keeps `.spec/**` conflicts local, keeps ordinary framework conflicts upstream, and resolves the six protected root artifacts through the connector contract in [Architecture](architecture.md#protected-root-artifacts).
5. Commits once only after every conflict and protected artifact is resolved; failures remain abortable with `git merge --abort`.

## Deprecated Commands

- `/admin-clear-routing` is retired. Routing decisions are no longer a live framework runtime concept.
- `/admin-launch-workspace` is a deprecated alias for `/admin-activate-workspace`.
- `/admin-project-init --blueprint` is a deprecated shim. Use `/admin-activate-workspace <name>` followed by `/admin-select-blueprint <blueprint>`.

## Next Steps

- [Getting Started](getting-started.md)
- [Concepts](concepts.md)
- [Validation](validation.md)
