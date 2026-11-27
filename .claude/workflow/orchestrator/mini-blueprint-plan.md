# Mini-Blueprint Plan Runbook

## Scope

Read this when `admin-mini-blueprint` replies `Plan: <path>`. This runbook turns the plan file into one approved, one-time execution walk. It adds no state-machine mode, schema field, or gate type.

The fork owns writing the plan file. The orchestrator owns parsing, approval, handoff writing, Skill-lane invocation, verification, checkpoint handling, crash resume, and Recent-Actions rows.

## Plan Parsing

1. Open the exact plan path the handback or approval record names.
2. Find a `## Phase Plan` heading.
3. Require the next non-empty content to be exactly one fenced `yaml` block.
4. Parse the YAML into:

```yaml
phases:
  - name: <unique-kebab-case>
    skill: <existing-skill>
    objective: <actionable-string>
    route: <declared-route>      # required when the skill has a routes: map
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

Present the parsed phases to the operator and wait for explicit approval before writing any phase handoff. Approval binds to the exact parsed plan file; the walk executes the phases of that file at that path and no other.

`/.claude/workflow/orchestrator/invoke-contract.md` Step 4 governs this boundary: the Skill-lane gate set enforces invocation-time boundaries, and the plan file itself is not authority. Operator approval authorizes the checkpoint-free planned continuation; each phase handoff does not claim a new user decision.

## Plan Walking

For each phase after approval:

1. Confirm the target skill through `bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill-name>`.
2. Resolve inputs per `/.claude/workflow/orchestrator/invoke-contract.md` Steps 2 and 3.
3. Draft every walk phase handoff through `draft --mode direct` (`bun .claude/hooks/infrastructure/handoff-resolver.ts draft <skill> --mode direct --overlay <json-file>`) and write the resolved `draft_handoff` to the existing handoff path; the planner chooses no mode and names no phase. The resolver fills `outputs.log_path` and, on a workspace in blueprint mode, carries an earlier repairs phase's identity itself so the review's findings route to repair units. The one exception is the "Design Request Walk", which keeps its own "Walk rules" in `/.claude/skills/admin-mini-blueprint/SKILL.md`.
   - no active workspace: `/.spec/orchestrator/handoffs/[id].json`
   - active workspace: `/.spec/workspaces/<name>/orchestrator/handoffs/[id].json`
4. Invoke each phase through the normal invoke path: call the `Skill` tool with the handoff path as the argument. Inline execution is never a permissible fallback.
5. Read the returned log, then verify outputs per `/.claude/workflow/orchestrator/verification.md`.
6. Update state and Recent-Actions rows per `/.claude/workflow/orchestrator/state-and-modes.md`.

`checkpoint: true` creates a `checkpoint_gate`. For non-review phases, `checkpoint: false` auto-advances after deterministic verification passes. A review that carries a repairs phase closes under `/.claude/workflow/orchestrator/parallel.md` "Repair Lane" on a fresh run that writes `repairs: []`. Skip `advance-phase.ts` for this walk close. A review without a repairs phase closes on its passing log and normal verification.

Repair runs of a review that carries a repairs phase follow the Repair Lane "Exits by cause" paragraph in `/.claude/workflow/orchestrator/parallel.md`, including the round-bound `HALT: INCOMPLETE` exit.

## Handoff Construction

Every dispatched phase uses the existing `handoff-v1` schema from `/.claude/workflow/orchestrator/handoff-schema.md`.

Required handoff fields:

- `$schema: handoff-v1`
- `id`
- `mode`
- `skill`
- `objective`
- `inputs`
- `outputs.log_path`
- `outputs.deliverable_dir` (unless the skill manifest declares `output-type: log`)

`user_confirmation` may be included as optional compatibility metadata, but it is not a required field and does not authorize the walk.

Use `outputs.deliverable_dir` whenever `work.items[]` is expanded into multi-item work.

## Verify-Phase Handoffs

Construct verification handoffs from the just-completed phase handoff and output paths unless a rule below names a different source phase.

For `test-verify`, set:

- `inputs.phase_handoff_path`: path to the phase handoff being verified. In the Design Request Walk, `content-verify` (route `mockup-content`) uses the `variant-planner` handoff.
- `inputs.previous_phase_handoff_path`: previous phase handoff path when the selected `verify/*` subroutine needs upstream context

For `test-audit-deliverable`, set:

- `inputs.target_skill`: the skill whose output is being audited
- `inputs.deliverable_paths`: each concrete output path under the completed phase's `outputs.deliverable_dir`
- `inputs.execution_log_path`: the completed phase log when available

For `test-audit-design-impeccable`, set:

- `inputs.phase_handoff_path`: path to the phase handoff being audited. In the Design Request Walk, `rendered-review` (route `rendered-variants`) uses the `variant-finalize` handoff.
- `inputs.previous_phase_handoff_path`: previous phase handoff path when a rule needs upstream comparison

If a plan asks for a verification surface that does not exist, halt before writing the verification handoff and require a plan edit.

## Orchestration Hints

`parallel-with` and `work.items[]` are scheduling hints only. Never copy these fields mechanically into dispatched phase handoffs as authoritative work instructions.

Expand `parallel-with` per `/.claude/workflow/orchestrator/parallel.md`: form a cohort, dispatch siblings concurrently, wait for every cohort member, then continue to the next non-cohort phase as the join barrier.

Expand `work.items[]` per `parallel.md` and the target skill manifest. If the skill declares `unit_execution.batching`, use the prep and batch flow. If the skill declares `parallel_mode: internal`, dispatch one handoff and let the skill manage internal parallelism. If neither supported control plane exists, halt before dispatch.

## Route Resolution

A phase names a declared route through its `route` field; the handoff then carries that route and dispatch resolves it against the skill's `routes:` map. `route` is required when the target skill has a `routes:` map — without it no route resolves and the handoff is refused. The `default` route carries the whole-skill outcome path and is a valid explicit value; see `/.claude/workflow/skill-shape-contract.md` for route semantics.

## Plan File Location

This section is the one written home of the plan-file location and name rule; `admin-mini-blueprint` points here instead of restating it.

The fork reads `workspace:` in `/.spec/orchestrator/state.md` and picks the plan folder:

- active workspace: `.spec/workspaces/<ws>/user/mini-blueprint/`
- no active workspace: `.spec/user/mini-blueprint/`

The file name is `<YYYY-MM-DD>-<slug>.md`: the date is the date in the fork's context and the slug is the request lowercased with each run of characters other than `a-z` and `0-9` turned into one hyphen. When the name exists, the writer Globs the folder and appends the first free `-<n>`. A plan file is written create-only and never written over. If Write refuses because another writer took the chosen path, Glob again and retry the create-only write with the next free `-<n>`. Edits and pasted replacements follow the same rule: each becomes a new plan file.

- active workspace: `.spec/workspaces/website/user/mini-blueprint/2026-01-22-add-pricing-page.md`
- no active workspace: `.spec/user/mini-blueprint/2026-01-22-add-pricing-page.md`

## Malformed Plan Recovery

When the plan file is missing or parsing fails:

1. Record `HALT: PLAN_PARSE_FAILED` with the exact reason when a parseable file exists but its plan block does not parse.
2. Offer either re-running `/admin-mini-blueprint` or accepting an operator-pasted YAML.
3. Write a pasted YAML to a new plan file by the `## Plan File Location` name rule; that file is the current plan file.
4. Re-parse the replacement block.
5. Return to the Plan Approval step before writing handoffs.

## Plan Edit Then Approval

The operator may edit the displayed YAML before approval. Write the edited plan to a new plan file by the `## Plan File Location` name rule — an edit never overwrites the file it came from. Parse and validate the new file from scratch, present it, and require explicit operator approval binding to it before writing the first phase handoff.

## Session-Crash Resume

If the session crashes after the plan file is written but before the walk finishes:

1. Locate the plan file at the exact path in the handback or the approval record; when the path or the approval cannot be established, ask the operator and re-approve — never pick the newest file.
2. Re-parse the on-disk `## Phase Plan` block.
3. Read state Recent-Actions rows and existing handoff files.
4. Resume at the first planned phase that lacks a completed verified log.
5. If state and handoffs disagree, halt through the standard halt envelope and surface the mismatch.

## Parallel Walking

Parallel cohorts follow `/.claude/workflow/orchestrator/parallel.md`:

- Verify the target skill supports `parallelizable: true`, `unit_execution.batching`, or `parallel_mode: internal` as required by the chosen shape.
- Confirm shared dependencies exist before dispatching.
- Dispatch cohort members together.
- Collect every execution log.
- Verify every member before the join barrier.
- Clear parallel state before continuing.

## Non-Goals

- No `.spec/workspaces/<name>/orchestrator/mini-blueprint/` directory.
- No `mini_blueprint:` state frontmatter.
- No new schema field.
- No new gate type.
- No planner-written handoff JSON.
