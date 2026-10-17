# Startup Sequence

## Scope

**Read this when:** starting a new session or resuming after interruption.
**Skip this when:** already mid-session with the current runtime state loaded.

This runbook covers session startup and resume behavior only. It does not redesign the lifecycle model. For workspace ownership and path authority, anchor to:

- [workspace-activation.md](./workspace-activation.md)
- [state-and-modes.md](./state-and-modes.md)
- [`paths.ts`](../../hooks/infrastructure/paths.ts)
- [`framework-overview.md`](../../docs/framework-overview.md)

## Blueprint Startup

Canonical setup for a new blueprint-governed project is:

1. `/admin-project-init`
2. `/admin-activate-workspace <name>`
3. `/admin-select-blueprint <blueprint>`

After that staged setup succeeds:

1. Read `/.spec/config.md` - the authoritative source of truth for mode - and confirm `mode: blueprint`.
2. Read the root activation sentinel at `/.spec/orchestrator/state.md`.
3. Read the workspace-aware execution state at `specPath('orchestrator', 'state.md')` to recover `blueprint`, `phase`, `current_phase_index`, `selected_extension_ids`, and `extension_selection_log`.
4. If a workspace is active, enumerate `/.spec/workspaces/<workspace>/orchestrator/invariants/` through `loadActiveInvariants`.
5. Resolve the active blueprint through the workspace-package model:
   - if `workspace:` is set in root `state.md`, prefer `/.claude/workspaces/<workspace>/blueprints/<blueprint>.md`
   - if it is missing there, fall back to `/.claude/workspaces/global/blueprints/<blueprint>.md`
   - `_template.md` remains global-package only and is never a user-selected blueprint
6. If this is a brand-new project, gather the project overview before phase execution.

## Project Overview Gathering

When starting a blueprint-governed project, gather enough information to support the whole workflow, not just the first phase.

### Step 1: Understand the Blueprint

1. Read the blueprint description and phase list.
2. Identify the expected end deliverables.
3. Decide what business, product, or project context the later phases will need.

### Step 2: Determine Required Inputs

Reason about the project as a whole. Typical questions include:

- Who is the client, product, or team?
- What do they offer?
- Who is the target audience?
- What goals or constraints matter?
- What differentiators, brand guidance, or implementation constraints already exist?

### Step 3: Choose the Input Shape

Use the lightest input channel that matches the data:

| Method | Best For | Examples |
|--------|----------|----------|
| Direct conversation | Short-form text and clarifications | business summary, goals, differentiators |
| File-backed input under `/.spec/shared/business/` | Structured or multi-file reference data | service catalogs, location lists, brand systems |

Default to direct conversation. Use files only when the data benefits from structure.

### Step 4: Store Shared Business Truth

Create only the folders that the project actually needs under `/.spec/shared/business/`, for example:

```text
/.spec/shared/business/
├── business/
├── locations/
├── services/
├── brand/
└── goals/
```

No fixed subtree is mandatory beyond the shared-business root.

### Step 5: Ask Targeted Questions

Tailor questions to the selected blueprint and project type.

Example: local-business website

1. What is the business name and what does it do?
2. What location or service area matters?
3. What makes it different?
4. Who are the target customers?

Example: SaaS product

1. What problem does the product solve?
2. Who are the users?
3. What are the key features?
4. What constraints or competitors matter?

### Step 6: Fill Gaps Later When Needed

If a later phase reveals missing information:

1. Ask for it at that point.
2. Store durable shared information under `/.spec/shared/business/`.
3. Continue without redesigning the workflow around the missing field.

## Direct Mode (Framework Already Initialized)

1. Read `/.spec/config.md` and confirm `mode: direct`.
2. Read the root activation sentinel at `/.spec/orchestrator/state.md`.
3. Skip blueprint resolution unless the task explicitly requires blueprint context.

## Direct Mode (Framework Not Yet Initialized)

If `/.spec/config.md` does not exist yet:

1. Create the minimal direct-mode root state:

```text
/.spec/
├── config.md
├── orchestrator/state.md
└── patches/.gitkeep
```

2. Set `mode: direct` in `config.md`.
3. Continue with the user task.

## Resume Gate

After any context clear or session restart in blueprint mode:

1. Read the root activation sentinel at `/.spec/orchestrator/state.md`.
2. Read the workspace-aware execution state at `specPath('orchestrator', 'state.md')`.
3. Resolve and read the active blueprint from the workspace package first, then the global package fallback.
4. Verify:
   - `blueprint` in state matches the resolved blueprint filename
   - derive the effective phase sequence from `blueprint`, `selected_extension_ids`, and the extension registry
   - `phase` exists in the effective sequence
   - `current_phase_index` points at the same effective phase
   - `phase_entered_at` is present and finite
   - any stated next action still matches the blueprint progression
5. If root `blueprint_call` is non-null, verify the active workspace and resolved blueprint match `callee_workspace` and `callee_blueprint`, and verify the caller fields still resolve to an existing caller phase. If any check fails, halt and repair before spawning anything.
6. If state and blueprint disagree, repair `state.md` before spawning anything. A stale index or a missing entry time repairs with `bun .claude/workflow/scripts/reconcile-phase.ts`.

`selected_extension_ids` and `extension_selection_log` are recovered only from
the freshly-read workspace runtime `state.md`. Do not reconstruct selected
extensions or their delta log from conversation summary, handoff prose, or
`resume-state.md`.

## Session Resume Protocol

On every session start, after loading root state:

1. Check for a pending checkpoint in `state.md`.
2. Check `/.spec/orchestrator/.hook-state.json` for a blocking `checkpoint_gate`.
3. If a workspace is active and `workflow_state: awaiting_operator_resume`, read `/.spec/workspaces/<workspace>/orchestrator/resume-state.md` before reconstructing phase intent from conversation summary.
4. For `armed_gate`, verify the resume-state handoff path, digest, freshness timestamp, and declared park role: `armed_gate` requires `user_confirmation.proceed: false`. For `empty`, verify artifact freshness and the dispatch cue only. If readiness fails, use `admin-create-resume-state` as the exempt recovery lane before spawning anything.
5. Re-ground every `judgment` decision whose `touches_boundary` is `true` or absent against the current framework. Report the decision, the framework path consulted, and a `confirmed` or `rejected` verdict before asking the operator to choose. A `rejected` verdict halts dependent dispatch; do not request authorization until the recovered next action is repaired or the operator explicitly decides it. For pre-`1.2.0` artifacts that carry no decision register, re-ground the `next_phase_dispatch_cue` and the `open_items_register` entries about to be acted on; exclude `operator_authorizations_carried_forward` and `last_green_verdicts` at every version.
6. If a workspace is active, also inspect `/.spec/workspaces/<workspace>/orchestrator/handoffs/` for pending runtime work.
7. If a workspace is active, enumerate active `INV-N.md` declarations through `loadActiveInvariants`.
8. Check `/.spec/orchestrator/.hook-state.json` for blocking `pending_verification_gates` entries (one per finding) when the prior phase has not advanced.
9. If an `active_agent` is recorded, present resume options instead of assuming the prior execution completed.
10. Summarize the recovered state to the user before continuing.

### Checkpoint Rule

Checkpoint gates override generic continuation instructions.

Even if a prior summary says "continue", the orchestrator must still:

- present unanswered checkpoint options
- wait for explicit approval before advancing
- respect hook-level checkpoint enforcement

## State Update Timing

| Event | Required State Update |
|-------|------------------------|
| Before spawning a skill | set active phase/agent metadata and update timestamps |
| After skill completion | clear active agent, update progress, update timestamps |
| Before presenting checkpoint | persist pending checkpoint state |
| After approval | clear pending checkpoint state and mark the phase complete |
| On explicit stop | preserve blocked/stopped state for recovery |

`state.md` is the recovery source of truth. If the session ends unexpectedly, startup must be able to reconstruct the next action from it.

## Related Runbooks

- [state-and-modes.md](./state-and-modes.md)
- [interaction-checkpoints.md](./interaction-checkpoints.md)
- [input-resolution.md](./input-resolution.md)
- [workspace-activation.md](./workspace-activation.md)
