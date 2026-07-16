# Mini-Blueprint Plan Runbook

## Scope

Read this when a skill returns an execution log containing a `## Phase Plan` block. This runbook turns the returned log into one approved, one-time execution walk. It adds no state-machine mode, schema field, gate type, or persistent plan artifact.

The planner skill owns log emission. The orchestrator owns parsing, approval, handoff writing, canonical spawn-lane spawning, verification, checkpoint handling, crash resume, and Recent-Actions rows.

## Plan Parsing

1. Read the returned execution log.
2. Find a `## Phase Plan` heading.
3. Require the next non-empty content to be exactly one fenced `yaml` block.
4. Parse the YAML into:

```yaml
phases:
  - name: <unique-kebab-case>
    skill: <existing-skill>
    objective: <actionable-string>
    subroutines: []              # optional
    inputs: {}                   # optional
    outputs: {}                  # optional
    work:
      items: []                  # optional scheduling hint
      parallel_max: 5            # optional scheduling hint
    parallel-with: <phase-name>  # optional scheduling hint
    checkpoint: false
```

Invalid or missing plan blocks halt with `HALT: PLAN_PARSE_FAILED` and the exact parse reason. Invalid plan-block configurations halt through the standard halt envelope per `/.claude/workflow/orchestrator/halt.md` and surface in standard Recent-Actions rows - not a new halt class, no state-machine field change.

## Plan Approval

Present the parsed phases to the operator and wait for one authority token before writing any phase handoff.

`/.claude/workflow/orchestrator/invoke-contract.md` Step 4 governs this boundary:

```text
Do not invoke the skill until the user has supplied explicit spawn authority.
```

Allowed plan-approval sources remain `PROCEED`, `PROCEED B<n>`, and user-issued `SPAWN OVERRIDE: NO PROCEED`. The planner log itself is not authority. That approval authorizes the checkpoint-free planned continuation; each phase handoff does not claim a new user decision.

## Plan Walking

For each phase after approval:

1. Confirm the target skill through `bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill-name>`.
2. Resolve inputs per `/.claude/workflow/orchestrator/invoke-contract.md` Steps 2 and 3.
3. Write one `handoff-v1` JSON under the existing handoff path:
   - no active workspace: `/.spec/orchestrator/handoffs/[id].json`
   - active workspace: `/.spec/workspaces/<name>/orchestrator/handoffs/[id].json`
4. Before spawning any phase, confirm the canonical spawn lane (`Agent` in current Claude Code, `Task` in legacy/framework-internal prose) is reachable through either accepted surface name in the active session's tool surface. The framework's PreToolUse normalize layer at `.claude/hooks/infrastructure/enforcement/normalize.ts` canonicalizes both names to the framework `Task` enforcement lane, so the presence of either name in the session's tool surface satisfies the precondition. If neither `Agent` nor `Task` is exposed in the active session, HALT with [`SPAWN_LANE_UNAVAILABLE`](./halt.md#spawn-lane-unavailable). Inline execution is never a permissible fallback. Then spawn one worker per handoff through the normal invoke path.
5. Read the returned log, then verify outputs per `/.claude/workflow/orchestrator/verification.md`.
6. Update state and Recent-Actions rows per `/.claude/workflow/orchestrator/state-and-modes.md`.

Checkpoint behavior is unchanged: `checkpoint: true` creates a `checkpoint_gate`; `checkpoint: false` auto-advances after deterministic verification passes.

## Handoff Construction

Every spawned phase uses the existing `handoff-v1` schema from `/.claude/workflow/orchestrator/handoff-schema.md`.

Required handoff fields:

- `$schema: handoff-v1`
- `id`
- `mode`
- `skill`
- `objective`
- `inputs`
- `outputs.log_path`
- exactly one of `outputs.deliverable_path` or `outputs.deliverable_dir`

`user_confirmation` may be included as optional compatibility metadata, but it is not a required field and does not authorize the walk.

Use `outputs.deliverable_dir` whenever `work.items[]` is expanded into multi-item work. Do not copy `work.items[]` into a handoff with `outputs.deliverable_path`.

## Verify-Phase Handoffs

Construct verification handoffs from the just-completed phase handoff and output paths.

For `test-verify`, set:

- `inputs.phase_handoff_path`: path to the phase handoff being verified
- `inputs.previous_phase_handoff_path`: previous phase handoff path when the selected `verify/*` subroutine needs upstream context

For `test-audit-deliverable`, set:

- `inputs.target_skill`: the skill whose output is being audited
- `inputs.deliverable_paths`: the completed phase's `outputs.deliverable_path` or each concrete output path under `outputs.deliverable_dir`
- `inputs.execution_log_path`: the completed phase log when available

If a plan asks for a verification surface that does not exist, halt before writing the verification handoff and require a plan edit.

## Orchestration Hints

`parallel-with` and `work.items[]` are scheduling hints only. Never copy these fields mechanically into spawned phase handoffs as authoritative work instructions.

Expand `parallel-with` per `/.claude/workflow/orchestrator/parallel.md`: form a cohort, spawn siblings concurrently, wait for every cohort member, then continue to the next non-cohort phase as the join barrier.

Expand `work.items[]` per `parallel.md` and the target skill manifest. If the skill declares `unit_execution.batching`, use the prep and batch flow. If the skill declares `parallel_mode: internal`, spawn one handoff and let the skill manage internal parallelism. If neither supported control plane exists, halt before spawn.

## Subroutine Validation

`subroutines: []` is accepted only as intentional local-planning delegation to the target skill. The target skill's `SKILL.md` then chooses its own route from `handoff.objective`.

When `subroutines` is non-empty, validate every entry against the target skill's on-disk `subroutines/<partition>/<name>.md` surface before writing the handoff. The rule comes from `/.claude/workflow/skill-shape-contract.md#mode-independent-dispatch`: non-empty selected targets are mandatory exact ordered execution.

## Malformed Plan Recovery

When parsing fails:

1. Record `HALT: PLAN_PARSE_FAILED` with the exact reason.
2. Offer either re-spawning `admin-design-mini-blueprint` or accepting an operator-edited inline YAML paste.
3. Re-parse the replacement block.
4. Return to the Plan Approval step before writing handoffs.

## Plan Edit Then PROCEED

The operator may edit the displayed YAML before approval. Treat the edited inline YAML as the plan source for that walk only. Parse and validate it from scratch, then require `PROCEED` before writing any handoff.

## Session-Crash Resume

If the session crashes after planner completion but before the walk finishes:

1. Locate the planner log at `.spec/workspaces/<active>/logs/administration/admin-design-mini-blueprint/<date>-<slug>.md`.
2. Re-parse the on-disk `## Phase Plan` block.
3. Read state Recent-Actions rows and existing handoff files.
4. Before spawning any phase, confirm the canonical spawn lane (`Agent` in current Claude Code, `Task` in legacy/framework-internal prose) is reachable through either accepted surface name in the active session's tool surface. The framework's PreToolUse normalize layer at `.claude/hooks/infrastructure/enforcement/normalize.ts` canonicalizes both names to the framework `Task` enforcement lane, so the presence of either name in the session's tool surface satisfies the precondition. If neither `Agent` nor `Task` is exposed in the active session, HALT with [`SPAWN_LANE_UNAVAILABLE`](./halt.md#spawn-lane-unavailable). Inline execution is never a permissible fallback.
5. Resume at the first planned phase that lacks a completed verified log.
6. If state and handoffs disagree, halt through the standard halt envelope and surface the mismatch.

## Parallel Walking

Parallel cohorts follow `/.claude/workflow/orchestrator/parallel.md`:

- Verify the target skill supports `parallelizable: true`, `unit_execution.batching`, or `parallel_mode: internal` as required by the chosen shape.
- Confirm shared dependencies exist before spawning.
- Spawn cohort members together.
- Collect every execution log.
- Verify every member before the join barrier.
- Clear parallel state before continuing.

## Non-Goals

- No `.spec/workspaces/<name>/orchestrator/mini-blueprint/` directory.
- No `mini_blueprint:` state frontmatter.
- No new schema field.
- No new gate type.
- No planner-written handoff JSON.
