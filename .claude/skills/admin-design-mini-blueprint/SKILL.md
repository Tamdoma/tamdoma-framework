---
name: admin-design-mini-blueprint
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Designs a transient mini-blueprint for one approved execution walk. It returns a log with a `## Phase Plan` YAML block that the orchestrator can approve, parse, and execute once. It is not a permanent workspace blueprint, does not create a new skill folder, and does not add runtime modes, schema fields, or persistent plan artifacts.
model: claude-opus-5-5
effort: high
tools: Read, Write, Glob, Grep
output-type: log
workspace: admin
context: fork
allowed-tools: [Read, Write, Glob, Grep]
argument-kind: handoff
user-invocable: true
inputs:
  required:
    - key: operator_prompt
      type: string
      description: "Operator request to decompose into a one-execution phase plan"
kit:
  quickref: kit/quickref.md
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-design-mini-blueprint "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-design-mini-blueprint "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-design-mini-blueprint "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-design-mini-blueprint "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-design-mini-blueprint "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-design-mini-blueprint "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-design-mini-blueprint "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-design-mini-blueprint "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-design-mini-blueprint "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-design-mini-blueprint "$ARGUMENTS" --page 10`


# admin-design-mini-blueprint

## Purpose

Create a one-execution phase plan for complex Direct Mode work that is too large for one skill call but not durable enough to become a permanent blueprint.

The planner emits a log containing `## Phase Plan`. It does not write handoff JSON. The orchestrator parses the log, presents the plan, gates on explicit operator authorization, writes per-phase `handoff-v1` files, dispatches each phase through the Skill lane, verifies each phase, and records Recent-Actions rows.

## Process

### Step 0: Load Handoff (BLOCKING)

1. Read handoff JSON from `$ARGUMENTS`.
2. If `$ARGUMENTS` is empty: `HALT: MISSING_INPUT: [handoff_path]`.
3. Validate `$schema` is `handoff-v1`.
4. Extract `handoff.inputs.operator_prompt` and `handoff.outputs.log_path`.
5. If the handoff is invalid or missing required fields: `HALT: INVALID_HANDOFF`.

### Step 1: Classify the Request

Decide whether the operator request is a good mini-blueprint candidate:

- Use this skill for one-time multi-phase work with clear ordering, verification, and checkpoint needs.
- Prefer a permanent blueprint when the plan should be reused across projects.
- Prefer a direct skill spawn when one skill can complete the work safely.
- Prefer `meta-create-skill` when the requested output is a new framework skill folder.

### Step 2: Choose Phase Owners

Map each phase to the narrowest framework skill that owns the artifact class. For code-touching or built-site phases, prefer `dev-build-astro` plus `targeted/apply-change` when the objective is a bounded edit to an existing Astro project.

When no matching `verify/*-coverage` subroutine exists for a risky artifact, map the verification phase to `test-audit-deliverable` instead of inventing a new verification subroutine.

### Step 3: Apply QA Pattern Rules

Plan verification as explicit phases:

- Put a verify phase after every risky artifact-producing phase.
- Use deterministic verification before checkpoint phases.
- Use `checkpoint: true` only where the operator must review before the next phase.
- Include a final audit checkpoint for multi-phase artifact changes.

### Step 4: Apply Parallelization Heuristics

Use `parallel-with` only when phases have no write conflicts and their outputs are not prerequisites for each other. Use `work.items[]` only as a scheduling hint for itemized work. Follow `/.claude/workflow/orchestrator/parallel.md`; the orchestrator expands these hints into handoffs.

### Step 5: Emit the Log

Write one log to `handoff.outputs.log_path`. The log sections are:

- `## Summary`
- `## Phase Plan`
- `## Verification Notes`
- `## Handoff Notes`

The `## Phase Plan` section must contain exactly one fenced `yaml` block and no prose between the heading and the fence.

## Phase Plan Shape

```yaml
phases:
  - name: bounded-artifact-change
    skill: dev-build-astro
    objective: "Apply one bounded change to the existing Astro project."
    route: apply-change
    inputs:
      output_path: "/.spec/workspaces/website/deliverables/development/site"
      project_name: "example"
    outputs:
      deliverable_dir: "/.spec/workspaces/website/deliverables/development/site"
    checkpoint: false
  - name: verify-change
    skill: test-verify
    objective: "Verify the completed development change."
    route: render
    inputs:
      phase_handoff_path: "<filled-by-orchestrator>"
    checkpoint: false
  - name: final-audit
    skill: test-audit-deliverable
    objective: "Audit the modified deliverables before operator approval."
    inputs:
      target_skill: dev-build-astro
      deliverable_paths:
        - "<filled-by-orchestrator>"
    checkpoint: true
```

Allowed phase keys:

| Key | Required | Notes |
|---|---|---|
| `name` | yes | Unique kebab-case phase name. |
| `skill` | yes | Existing framework skill. |
| `objective` | yes | Actionable phase objective. |
| `route` | no | Route name in the skill's `routes:` map; omitted resolves `default`, an empty `default` delegates local planning. |
| `inputs` | no | Planner-known inputs only; orchestrator resolves paths before spawn. |
| `outputs` | no | Planner-known output intent; orchestrator writes concrete handoff paths. |
| `work.items` | no | Scheduling hint only. |
| `parallel-with` | no | Scheduling hint only. |
| `checkpoint` | yes | `true` pauses on `checkpoint_gate`; `false` auto-advances after verification. |

## Design Request Walk

When the operator request is a mockup design build — one site, any variant count — plan this fixed five-phase walk instead of inventing phases. It mirrors the `website/local-business-website` blueprint's mockup phases.

```yaml
phases:
  - name: variant-planner
    skill: design-create-mockup
    objective: "Plan the mockup variants: briefs, assignments, manifest, batch assignments."
    route: variant-planner
    inputs:
      client_direction: "<operator direction>"
      variant_count: "<operator's requested count; omit for the planner default>"
      supplied_briefs: "<operator-supplied brief files; omit when none>"
    checkpoint: false
  - name: variant-batch
    skill: design-variant-batch
    objective: "Build every variant unit produced by the plan."
    checkpoint: false
  - name: variant-finalize
    skill: design-create-mockup
    objective: "Finalize built variants: status sync and shared artifacts."
    route: variant-finalize
    checkpoint: false
  - name: content-verify
    skill: test-verify
    objective: "Verify mockup content coverage."
    route: mockup-content
    inputs:
      phase_handoff_path: "<filled-by-orchestrator>"
    checkpoint: false
  - name: rendered-review
    skill: test-audit-design-impeccable
    objective: "Rendered functional and distinctness review of the built variants."
    route: rendered-variants
    inputs:
      phase_handoff_path: "<filled-by-orchestrator>"
    checkpoint: false
```

Walk rules:

- `variant-batch` carries no `route` and no `work` hint: `design-variant-batch` is a `context: fork` worker with no `routes:` map, and the orchestrator expands batching per `/.claude/workflow/orchestrator/parallel.md` — one batch handoff per contiguous batch from the prep phase's `_batch-assignments.yaml`.
- Every phase handoff the orchestrator writes for this walk carries `mode: blueprint` and `blueprint: <a real, existing blueprint name>` such as `website/local-business-website`. The recipe names the governing blueprint in the log's `## Handoff Notes`; prep (`batch-lane.ts`), rendered review (`rendered-variant-review`), and repair (`gate-repairs.ts`) refuse a null blueprint, so a null blueprint never runs and a fabricated blueprint name is never emitted.
- Operator `variant_count` and `supplied_briefs` pass through the `variant-planner` phase's `inputs`. The handoff validator refuses a zero count, an unreadable or empty supplied brief, and more supplied briefs than the resolved count (explicit `variant_count`, else the planner default).

## Malformed Plan Handling

If the plan cannot be expressed as one parseable `## Phase Plan` YAML block, return `HALT: PLAN_PARSE_FAILED` with the exact reason. Recovery is either a re-dispatch of this planner or an operator-edited inline YAML paste followed by explicit operator authorization.

## Output Convention

The log path contract is `outputs.log_path`: the planner writes its log there, and the log is the deliverable. `outputs.deliverable_dir` is required on a handoff unless the target skill manifest declares `output-type: log` — this planner does, so its own handoff carries `log_path` alone. No other `outputs` key is legal; the removed single-path output field never appears in a handoff or in a phase `outputs:`.
