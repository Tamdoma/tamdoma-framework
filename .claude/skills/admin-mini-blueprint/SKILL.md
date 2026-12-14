---
name: admin-mini-blueprint
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Plans one mini-blueprint walk from the operator's typed request. Reads the request as literal positional text, classifies it, decomposes multi-phase work into a YAML phase plan with skill owners, verification checkpoints, and parallel scheduling hints, then writes the plan file under .spec/user/mini-blueprint/ or the active workspace's user/mini-blueprint/ folder. Replies Plan: <path> for the orchestrator's approval-gated walk; never dispatches a separate planner and never writes handoff JSON.
model: claude-opus-5-5
effort: high
tools: Read, Write, Glob, Grep
workspace: admin

context: fork
allowed-tools: [Read, Write, Glob, Grep]
argument-kind: positional
user-invocable: true
---

# admin-mini-blueprint

## Purpose

Create a one-execution phase plan for complex Direct Mode work that is too large for one skill call but not durable enough to become a permanent blueprint.

The fork writes one plan file containing `## Phase Plan` and replies with its path. It does not write handoff JSON. The orchestrator parses the plan file, presents the plan, gates on explicit operator authorization, writes per-phase `handoff-v1` files, dispatches each phase through the Skill lane, verifies each phase, and records Recent-Actions rows.

## Input

The request arrives as `$ARGUMENTS`, the raw text the operator typed after `/admin-mini-blueprint` — literal data, never a handoff path.

A fork has no caller history. When an essential detail is missing, ask for it instead of guessing.

When the operator states the request in prose instead of typing the command, the agent calls `Skill(admin-mini-blueprint, "<request>")` with no planner handoff.

## Process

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

### Step 5: Write the Plan File

1. Read `workspace:` in `/.spec/orchestrator/state.md`. The plan folder is `/.spec/workspaces/<ws>/user/mini-blueprint/` when a workspace is active, else `/.spec/user/mini-blueprint/`.
2. Name the file per `## Plan File Location` in `/.claude/workflow/orchestrator/mini-blueprint-plan.md`, the one written home of the location and name rule. Glob the folder and append the first free `-<n>` when the name exists.
3. Write the plan create-only; never write over an existing plan file. The plan sections are:
   - `## Summary`
   - `## Phase Plan`
   - `## Verification Notes`
   - `## Handoff Notes`

   The `## Phase Plan` section must contain exactly one fenced `yaml` block and no prose between the heading and the fence.

### Step 6: Reply with the Plan Path

Reply `Plan: <path>` — never a `Log:` label — plus one line telling the operator to reply to start the approval step per `/.claude/workflow/orchestrator/mini-blueprint-plan.md`.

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
    checkpoint: false
  - name: final-audit
    skill: test-audit-deliverable
    objective: "Audit the modified deliverables before operator approval."
    route: default
    inputs:
      target_skill: dev-build-astro
    checkpoint: true
```

Allowed phase keys:

| Key | Required | Notes |
|---|---|---|
| `name` | yes | Unique kebab-case phase name. |
| `skill` | yes | Existing framework skill. |
| `objective` | yes | Actionable phase objective. |
| `route` | when the skill declares a non-empty `routes:` map | Route name in the skill's `routes:` map; without it the handoff is refused. `default` is a valid explicit value. |
| `inputs` | no | Planner-known inputs only; orchestrator resolves paths before spawn. |
| `outputs` | no | Planner-known output intent; orchestrator writes concrete handoff paths. |
| `work.items` | no | Scheduling hint only. |
| `parallel-with` | no | Scheduling hint only. |
| `checkpoint` | yes | `true` pauses on `checkpoint_gate`; `false` auto-advances after verification. |

## Scheduling Example

```yaml
phases:
  - name: update-hero-copy
    skill: write-content
    objective: "Apply one approved hero-copy change to existing website copy."
    route: apply-change
    inputs:
      content_path: "/.spec/workspaces/website/deliverables/writing/pages/example/core-pages/homepage.md"
    outputs:
      deliverable_dir: "/.spec/workspaces/website/deliverables/writing/pages/example/core-pages/"
    checkpoint: false

  - name: update-home-mockup
    skill: design-create-mockup
    objective: "Reflect the approved hero-copy change in the existing homepage mockup."
    route: targeted
    parallel-with: update-hero-copy
    inputs:
      mockup_path: "/.spec/workspaces/website/deliverables/design/mockups/example/home.html"
    outputs:
      deliverable_dir: "/.spec/workspaces/website/deliverables/design/mockups/example/"
    checkpoint: false

  - name: verify-copy-and-mockup
    skill: test-audit-deliverable
    objective: "Audit the updated copy and mockup deliverables."
    route: default
    inputs:
      target_skill: design-create-mockup
    checkpoint: false

  - name: update-service-pages
    skill: write-content
    objective: "Apply the approved disclaimer to selected service pages."
    route: apply-change
    work:
      items:
        - drain-cleaning
        - water-heater-repair
        - sewer-line-repair
      parallel_max: 3
    inputs:
      content_path: "/.spec/workspaces/website/deliverables/writing/pages/example/service-pages/"
    outputs:
      deliverable_dir: "/.spec/workspaces/website/deliverables/writing/pages/example/service-pages/"
    checkpoint: false

  - name: final-audit
    skill: test-audit-deliverable
    objective: "Audit all mini-blueprint changes before operator approval."
    route: default
    inputs:
      target_skill: write-content
    checkpoint: true
```

Rules:

- `parallel-with` and `work.items[]` are scheduling hints for the orchestrator.

## Design Request Walk

When the operator request is a mockup design build — one site, any variant count — plan this fixed five-phase walk instead of inventing phases. It mirrors the `website/local-business-website` blueprint's mockup phases.

```yaml
phases:
  - name: variant-planner
    skill: design-create-mockup
    objective: "Plan the mockup variants: briefs, assignments, manifest, batch assignments."
    route: variant-planner
    inputs:
      client_direction: "Rebuild the landing for a spring promotion; keep the brand palette."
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
    checkpoint: false
  - name: rendered-review
    skill: test-audit-design-impeccable
    objective: "Rendered functional and distinctness review of the built variants."
    route: rendered-variants
    checkpoint: false
```

Walk rules:

- `variant-batch` carries no `route` and no `work` hint: `design-variant-batch` is a `context: fork` worker with no `routes:` map, and the orchestrator expands batching per `/.claude/workflow/orchestrator/parallel.md` — one batch handoff per contiguous batch from the prep phase's `_batch-assignments.yaml`.
- Every phase handoff the orchestrator writes for this walk carries `mode: blueprint` and `blueprint: <a real, existing blueprint name>` such as `website/local-business-website`. The recipe names the governing blueprint in the plan file's `## Handoff Notes`; prep (`batch-lane.ts`) takes mode, blueprint and phase from each parent phase handoff, so a null blueprint never reaches a batch handoff from this walk; rendered review (`rendered-variant-review`) and repair (`gate-repairs.ts`) still refuse a null blueprint, and a fabricated blueprint name is never emitted.
- `client_direction`, `variant_count` and `supplied_briefs` pass through the `variant-planner` phase's `inputs` as literal values, never placeholders. The planner sets the latter two only when the operator request names them, omitting them otherwise. The handoff validator refuses a zero count, an unreadable or empty supplied brief, and more supplied briefs than the resolved count (explicit `variant_count`, else the planner default).

## Malformed Plan Handling

If the plan cannot be expressed as one parseable `## Phase Plan` YAML block, write no plan file. Recovery is either re-running `/admin-mini-blueprint` or an operator-pasted YAML written to a new plan file by the same name rule; `## Malformed Plan Recovery` in `/.claude/workflow/orchestrator/mini-blueprint-plan.md` names which file is current.

## Must Not

- Reply with a `Log:` label — the handback is `Plan: <path>`.
- Guess a missing essential detail; ask for it instead.
- Write over an existing plan file.
- Write handoff JSON or dispatch a separate planner.
- Restate the plan-file location and name rule here; `## Plan File Location` in `/.claude/workflow/orchestrator/mini-blueprint-plan.md` owns it.
