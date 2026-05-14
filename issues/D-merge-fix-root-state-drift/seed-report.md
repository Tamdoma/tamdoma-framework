# Seeded Framework Issue

Root `state.md` carries a redundant `mode` field that no init-lifecycle skill updates, so it drifts away from `/.spec/config.md` after `/admin-select-blueprint` runs.

## User Intent Snapshot

The framework user expected `/admin-project-status` and orchestrator startup to consistently report the project's actual mode after running the documented init lifecycle `/admin-project-init` -> `/admin-activate-workspace` -> `/admin-select-blueprint`. Instead, on session resume the orchestrator surfaced the project as Direct mode even though blueprint selection had completed and an active workspace was running blueprint phases.

## Observed Symptom

After the three init-lifecycle commands ran cleanly:

- `/.spec/config.md` reports `mode: blueprint` and names the active blueprint.
- `/.spec/workspaces/<name>/orchestrator/state.md` reports `mode: blueprint` and tracks blueprint, phase, and `current_phase_index`.
- `/.spec/orchestrator/state.md` (the root activation sentinel) still reports `mode: direct`, carried verbatim from the spec template `/.claude/workflow/.spec-template/orchestrator/state.md`.

The three files disagree on `mode`. The disagreement persists across sessions because no skill in the lifecycle owns root-state `mode` synchronization.

## Expected Behavior

Either:

1. The root activation sentinel has no `mode` field. The framework treats `/.spec/config.md` as the single source of truth for `mode`, the root sentinel owns only `workspace:` plus minimal recovery fields, and the workspace-scoped state owns blueprint, phase, `current_phase_index`, `active_skill`, and runtime detail. This matches the framework's documented separation between control-plane sentinel and workspace runtime.

2. Or the root sentinel keeps `mode` and `/admin-select-blueprint` (and any future mode-changing skill) is required to update it together with `/.spec/config.md` and the workspace state, with a hook enforcing parity on every Task spawn.

Either way, the three surfaces that today can each carry `mode` must not be able to drift, and the source-of-truth must be one named surface.

## Violated Framework Intent

The framework's published intent in `.claude/docs/framework-overview.md` and `.claude/docs/architecture.md` is that the root `/.spec/orchestrator/` is an activation sentinel for the control plane, and workspace state under `/.spec/workspaces/<name>/orchestrator/` is the runtime state for the active blueprint. The orchestrator's startup runbook at `.claude/workflow/orchestrator/startup.md` makes that intent operational by ordering reads as `config.md` for `mode`, then the root sentinel for `workspace:`, then the workspace state for blueprint and phase. The current template plus skill chain leaks a redundant `mode` field into the root sentinel and assigns no owner for keeping it in sync. That redundant field violates the intended separation: a control-plane sentinel should carry pointers and activation state, not project-level mode, when a downstream file already owns mode authoritatively.

## Why This Is Framework-Owned

Every artifact involved is framework-owned and shipped with the framework checkout:

- The root state template at `.claude/workflow/.spec-template/orchestrator/state.md` declares `mode: direct` as a templated default.
- `admin-project-init` copies that template byte-for-byte into `/.spec/orchestrator/state.md`.
- `admin-activate-workspace` updates only the root sentinel's `workspace:` field.
- `admin-select-blueprint` writes `mode: blueprint` to `/.spec/config.md` and writes blueprint execution state through `specPath('orchestrator', 'state.md')`, which routes to workspace runtime state when a workspace is active and never touches the root sentinel.
- The orchestrator startup runbook treats `config.md` as the documented `mode` source of truth.

No consumer-app file is required to reproduce the drift, and no consumer-app fix could close the gap. The defect lives entirely in the framework's init-lifecycle contract.

## Broken Systemic Contract

Three named surfaces can each carry `mode` today: `/.spec/config.md`, `/.spec/orchestrator/state.md` (root sentinel), and `/.spec/workspaces/<name>/orchestrator/state.md` (workspace runtime). The init-lifecycle skill chain only writes `mode` consistently to two of them after blueprint selection. No skill, hook, or session-start validator enforces parity across the three, and no doc names a single authoritative surface. The root sentinel's `mode` field is therefore a write-once-at-init artifact masquerading as live state, and any tool that reads it after blueprint selection sees stale data without any signal that it is stale.

## Scope Of The Framework Problem

In scope:

- The `mode` field shape, ownership, and write-path across `/.spec/config.md`, `/.spec/orchestrator/state.md`, and `/.spec/workspaces/<name>/orchestrator/state.md`.
- The init-lifecycle skills `admin-project-init`, `admin-activate-workspace`, and `admin-select-blueprint`, specifically the steps that touch root or workspace state files and the templates they copy.
- The orchestrator startup runbook ordering of reads for `mode` and the doc text that names the source of truth.
- A parity hook or session-start validator (PreToolUse on Task spawn, or startup precondition) that fails loud when the surfaces disagree.
- The state-and-modes runbook and the state template documentation, so the shape change is reflected in the template and in `state-and-modes.md`.

Out of scope for this seed:

- Any consumer-project local cleanup, including the manual root-state edit that was used as a workaround in the observed repro.
- Any change to phase, `current_phase_index`, `active_skill`, `revision`, parallel-execution, or checkpoint-gate semantics. Those fields are unaffected by the `mode` source-of-truth decision and should not be re-litigated as part of this fix.
- Blueprint resolution, workspace activation logic, and `specPath` routing rules. Those are correct as written and only need to keep working under the new field shape.

## Recommended Direction

Prefer option 1: drop `mode` from the root activation sentinel, name `/.spec/config.md` as the single source of truth for `mode`, and let the workspace state own blueprint and phase. The framework's own `architecture.md` and `framework-overview.md` already separate control-plane sentinel from workspace runtime, and `startup.md` already orders reads with `config.md` first for `mode`, so option 1 is the change that aligns the field shape with the documented intent. Option 2 (keep `mode` in the root and force a parity write on every mode-changing skill) is workable but adds an enforcement surface that exists only to defend a redundancy.

Concrete direction:

1. Remove the `mode:` line from `.claude/workflow/.spec-template/orchestrator/state.md`. Keep `workspace:` and the schema header fields.
2. Update `admin-activate-workspace` step 6 to write only `workspace:` to the root sentinel (already the case) and explicitly assert it does not write `mode:`.
3. Update `admin-select-blueprint` step 5 to remain workspace-scoped through `specPath('orchestrator', 'state.md')`, with no root-sentinel mode write needed because the field no longer exists there.
4. Update `admin-project-init` so the byte-for-byte template copy carries no `mode:` line in the root state file it materializes.
5. Update `.claude/workflow/orchestrator/startup.md` to name `/.spec/config.md` as the single source of truth for `mode` and remove any wording that implies the root sentinel carries `mode`.
6. Update `.claude/workflow/orchestrator/state-and-modes.md` so the shape contract for the root sentinel does not include `mode`.
7. Add a PreToolUse or startup validator that hard-fails with a specific error code if a legacy root state file with a stale `mode:` line is detected after blueprint selection, suggesting the migration path.
8. Migration guidance for existing consumer projects: a one-shot validator that drops the `mode:` line from existing root state files when `/.spec/config.md` is authoritative, with no other behavioral change.

If option 2 is taken instead, the equivalent shape is: keep `mode:` in the root sentinel template, require `admin-select-blueprint` to write `mode:` to both `/.spec/config.md` and `/.spec/orchestrator/state.md` (in addition to workspace state) when a workspace is active, and add a hook that fails any Task spawn when the three `mode` surfaces disagree. The functional outcome is identical; the maintenance cost is higher.

## Acceptance Criteria

- After running `/admin-project-init` -> `/admin-activate-workspace <ws>` -> `/admin-select-blueprint <bp>` on a fresh project, `/admin-project-status` and orchestrator session-resume both report the project as Blueprint mode without any manual edit to `/.spec/orchestrator/state.md`.
- No file under `/.spec/` carries a `mode:` value that contradicts `/.spec/config.md`.
- The framework names exactly one authoritative source for `mode` in `.claude/workflow/orchestrator/state-and-modes.md` and `.claude/workflow/orchestrator/startup.md`, and the named source matches the file actually written by `admin-select-blueprint`.
- A hook or startup validator hard-fails when a stale `mode:` field is detected anywhere in `/.spec/` after blueprint selection, with an error code that names the field and the file.
- The init-lifecycle SKILL.md files (`admin-project-init`, `admin-activate-workspace`, `admin-select-blueprint`) each state, in their acceptance criteria, which `mode`-bearing surfaces they own and which they must not write.

## Constraints And Exclusions

- No consumer-app fix is part of this issue. The manual root-state edit used as a workaround in the observed repro is excluded from scope and must be reverted by the migration validator once the framework fix lands.
- The fix must not change blueprint phase enforcement, checkpoint-gate behavior, parallel-execution semantics, or workspace activation logic. Only the `mode` field shape and the surrounding write-and-read contract change.
- The fix must be backwards-compatible for existing consumer projects: a migration validator must accept pre-existing root state files that still carry `mode:` and rewrite them on first session-start after the framework update, rather than hard-failing the project.
- Naming: the framework term is `mode` (Direct mode and Blueprint mode), per `.claude/docs/framework-overview.md`. Do not introduce alternative terms such as `workflow_state` or `runtime_mode` to refer to the same concept. `workflow_state` is a distinct field that tracks state-machine transitions and is unaffected by this issue.

## Sanitized Evidence Summary

After completing the documented init lifecycle on a fresh consumer project, the root activation sentinel reported `mode: direct` while `/.spec/config.md` and the active workspace runtime state both reported `mode: blueprint`. The disagreement persisted across sessions and caused the orchestrator to mis-report the active mode on resume. The init-lifecycle skill chain has no owner for keeping the root sentinel's `mode` field in sync, and the field's existence in the root sentinel template duplicates state that `/.spec/config.md` already owns authoritatively.

## Framework Context Anchors

### Skills

- `.claude/skills/admin-project-init/SKILL.md` - Step 2 copies `/.spec/orchestrator/state.md` byte-for-byte from the template, materializing `mode: direct` regardless of downstream lifecycle.
- `.claude/skills/admin-activate-workspace/SKILL.md` - Step 6 writes `workspace:` to the root sentinel; no `mode:` write.
- `.claude/skills/admin-select-blueprint/SKILL.md` - Step 4 writes `mode: blueprint` to `/.spec/config.md`; step 5 writes blueprint execution state through `specPath('orchestrator', 'state.md')`, which routes to the workspace runtime state when a workspace is active.

### Documentation

- `.claude/docs/framework-overview.md` - Names the init lifecycle and the separation of root state (control plane) from workspace state (runtime).
- `.claude/docs/architecture.md` - Names `/.spec/orchestrator/` as the root activation sentinel and `/.spec/workspaces/<name>/orchestrator/` as the workspace runtime state.

### Workflow

- `.claude/workflow/orchestrator.md` - Lists the init commands and the runbook trigger map; references `state-and-modes.md`.
- `.claude/workflow/orchestrator/startup.md` - Resume procedure reads `/.spec/config.md` first for `mode`, then the root sentinel for `workspace:`, then the workspace state for blueprint and phase.
- `.claude/workflow/orchestrator/state-and-modes.md` - Names the modes (Blueprint, Direct) and describes the gate summary; does not name a single source of truth for `mode`.
- `.claude/workflow/.spec-template/orchestrator/state.md` - Ships the templated `mode: direct` value that `admin-project-init` copies into root state.
- `.claude/workflow/.spec-template/config.md` - Ships `mode: direct` and is the surface `admin-select-blueprint` flips to `mode: blueprint`.
- `.claude/workflow/templates/state-template.md` - Documents the root state shape and frontmatter, including the `mode:` field that this issue proposes to remove.

### Principles

- None consulted for this seed.

### Root Artifacts

- None outside the framework checkout.

## Doc/Code Tensions

- `.claude/workflow/orchestrator/startup.md` line 25 says "Read `/.spec/config.md` and confirm `mode: blueprint`", which names `config.md` as the operational source of truth for `mode` on resume. The state template and the root state file copied from it nevertheless declare a `mode:` field. The doc treats `config.md` as authoritative; the template treats the root state as authoritative-shaped. Resolved term: `mode` source of truth is `/.spec/config.md`. The root sentinel should not carry `mode`.
- `.claude/workflow/templates/state-template.md` shows a `mode: blueprint` example in the YAML frontmatter for the root state, implying root state carries `mode`. This is the documentation surface that licenses the redundant field. Resolved term: the root state template documentation must be updated together with the runtime template if option 1 is taken.
- `.claude/skills/admin-select-blueprint/SKILL.md` acceptance criteria mention "Flips `/.spec/config.md` to `mode: blueprint`" and "Writes blueprint execution state through `specPath('orchestrator', 'state.md')`", but never mention the root sentinel's `mode` field. The skill doc is silent on whether the root `mode` is owned by this skill, by an upstream skill, or by nothing. Resolved term: ownership of the root-sentinel `mode` field is currently unassigned. The seed's recommended direction removes the field rather than assigning the ownership.

My last operation: wrote seed report to `issues/P-draft-root-state-mode-source-of-truth-drift.md`
Next step: in the framework checkout, run `/consult-issue` against this seed to start the dual-consult planning phase
Grounding: .claude/docs/reference-index.md, .claude/docs/framework-overview.md, .claude/docs/architecture.md, .claude/workflow/orchestrator.md, .claude/workflow/orchestrator/startup.md, .claude/workflow/orchestrator/state-and-modes.md, .claude/workflow/templates/state-template.md, .claude/workflow/.spec-template/orchestrator/state.md, .claude/workflow/.spec-template/config.md
