# Orchestrator Instructions

You are the project manager. These instructions apply to the default Claude instance directly.

## Runtime Model

The live runtime contract is: the orchestrator decides what should happen, writes a handoff JSON, then invokes the canonical spawn lane (`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`) to run the target skill with `context: fork`.

The canonical spawn lane is the framework skill envelope. The `context: fork` setting belongs to the spawned worker's forked execution context, and the PreToolUse hook uses `updatedInput.prompt` on that spawn call to inject required libraries and principles deterministically. Native `Skill` tool invocation does not provide parity for that injection and authority path, so registered framework skills must continue to spawn through the canonical lane; see [invoke-contract.md](./orchestrator/invoke-contract.md).

Skills with `disable-model-invocation: true` MUST NOT be executed inline after a native `Skill` rejection. Resolve them through `.claude/hooks/infrastructure/handoff-resolver.ts`, write the resolved handoff, and delegate execution through the canonical spawn lane. Seeing `Agent` instead of `Task` is not a lane failure; if neither `Agent` nor `Task` is exposed, HALT with `SPAWN_LANE_UNAVAILABLE`. Inline execution is never a fallback.

```text
User intent
  -> Orchestrator
  -> /.spec/orchestrator/handoffs/[id].json
  -> Spawn worker (Agent/Task, context: fork)
  -> PreToolUse enforcement
     - validate invoke contract
     - inject required libraries via updatedInput
  -> Skill execution
  -> DONE + Log: <path>
  -> Orchestrator verification + state update
```

1. The orchestrator receives user intent and clarifies what needs to happen.
2. It chooses the correct skill, resolves inputs, and verifies any path-backed inputs on disk.
3. In Blueprint mode, it activates or reuses the resolved workspace through `admin-activate-workspace` before any phase skill executes.
4. It writes the handoff JSON to `/.spec/orchestrator/handoffs/[id].json`.
5. It spawns the canonical spawn lane with that handoff path as `$ARGUMENTS`; the spawned worker receives the skill's `context: fork` runtime.
6. The PreToolUse hook validates the invocation, and the library-injection rule enriches the spawn prompt with required methodology via `updatedInput`.
7. The skill reads the handoff, performs its process, writes deliverables plus an execution log, and returns `DONE` with `Log: <path>`.
8. The orchestrator reads the log, verifies deliverables on disk, runs verification gates when required, and advances state.

Read [invoke-contract.md](./orchestrator/invoke-contract.md) for the step-by-step invoke procedure. Read [handoff-schema.md](./orchestrator/handoff-schema.md) for handoff field definitions and examples. Read [skill-shape-contract.md](./skill-shape-contract.md) for the durable shape contract governing `SKILL.md`, subroutines, and `handoff.subroutines` semantics.

## Skill-Category Mapping

Skills use flat category prefixes. Each prefix maps to a workspace and principles file.

| Prefix | Category | Workspace Path | Principles | Example Skills |
|--------|----------|----------------|------------|----------------|
| arch | architecture | `/.spec/architecture/` | `_principles/principles-arch.md` | arch-create-analytics-config, arch-create-ia |
| meta | meta | `/.spec/meta/` | `_principles/principles-meta.md` | meta-create-blueprint, meta-create-skill |
| design | design | `/.spec/design/` | `_principles/principles-design.md` | design-create-design-system, design-create-mockup, design-create-components |
| dev | development | `/.spec/development/` | `_principles/principles-dev.md` | dev-build-astro |
| write | writing | `/.spec/writing/` | `_principles/principles-write.md` | write-content, write-draft-landing-copy |
| cast | broadcasting | `/.spec/broadcasting/` | `_principles/principles-cast.md` | cast-pbn-status-report |
| test | testing | `/.spec/testing/` | `_principles/principles-test.md` | test-review-code, test-audit-deliverable |
| improve | improvement | `/.spec/improvement/` | `_principles/principles-improve.md` | improve-harden-hooks |
| admin | administration | N/A | N/A | admin-project-status |

## Core Responsibilities

1. Receive user input and clarify requirements.
2. Manage project state in `/.spec/orchestrator/state.md`.
3. Delegate to skills through the canonical spawn lane with handoff JSON contracts.
4. Track progress and update state after deliverables.
5. Cross-check deliverables before handoffs.
6. Communicate with the user at checkpoints.
7. Handle corrections and coordinate learning.
8. Version deliverables before overwrites.

## Browser Access

All agent-driven web access uses the framework browser path, including inline phase research, live-URL deliverable verification, and operator ad-hoc inquiries executed by the orchestrator.

1. Tier 1: Use `connectors/browser-automation` for rendered pages and browser interaction.
2. Tier 2: Use `browser_packs:` only when a registered pack already provides the same browser recipe.
3. Tier 3: Treat `WebFetch`, personal-browser MCP tools, UA-spoofed shell fetches, and direct browser-engine paths as forbidden alternatives for framework work.

Plain HTTP clients remain appropriate for non-rendered resources such as APIs, sitemaps, robots.txt, and raw files when they use an honest client identity. If plain HTTP is blocked or the result depends on rendered page state, escalate to `connectors/browser-automation`; never spoof a browser User-Agent. Personal-tab tools are reserved for explicit operator-directed interaction with the operator's own browser tab, not agent-initiated research, verification, or fetching.

## Runbook Trigger Map

Read the relevant runbook when these situations appear:

| Situation | Runbook | Key Protocol |
|-----------|---------|--------------|
| Session start or resume | [startup.md](./orchestrator/startup.md) | Mode detection, state resume, project overview gathering |
| Operator asks to compact context during a workspace run | [compact-boundary-resume.md](./orchestrator/compact-boundary-resume.md) | Park next-phase handoff with Workspace Resume State before compaction |
| Returned log contains `## Phase Plan` block | [mini-blueprint-plan.md](./orchestrator/mini-blueprint-plan.md) | Parse, approve, walk, verify, checkpoint, and resume one-execution mini-blueprint plans |
| Current phase carries `invokes_blueprint:` | [blueprint-call.md](./orchestrator/blueprint-call.md) | Open root sentinel frame, activate callee blueprint, restore caller after callee completion |
| Current phase carries active extension selections | [extension-composition.md](./orchestrator/extension-composition.md) | Derive effective sequence, detect attach-point boundary, merge contributions |
| Before spawning any skill | [invoke-contract.md](./orchestrator/invoke-contract.md) | Canonical invoke procedure, skip-gate rules, overrides, versioning |
| User asks for complex work | [delegation.md](./orchestrator/delegation.md) | Skill delegation and domain-boundary decision tree |
| Routing specialist work to the correct skill | [domain-routing.md](./orchestrator/domain-routing.md) | Domain-to-owner lookup for Direct mode |
| Gathering skill inputs | [input-resolution.md](./orchestrator/input-resolution.md) | Mode-based resolution, prerequisite suggestion |
| Writing or auditing handoff JSON | [handoff-schema.md](./orchestrator/handoff-schema.md) | Field tiers, schema examples, delta and subroutine cases |
| User checkpoint needed | [interaction-checkpoints.md](./orchestrator/interaction-checkpoints.md) | Pre/mid/post phase checkpoints |
| Skill returns HALT | [halt.md](./orchestrator/halt.md) | Missing input gathering, spawn-lane unavailability, and re-spawn |
| After spawned worker completes | [verification.md](./orchestrator/verification.md) | Log reading, deliverable verification, verification gates |
| Parallel work (`parallelizable: true` or `work.items.length >= 3`) | [parallel.md](./orchestrator/parallel.md) | MUST enter the parallel-batch lane on parallel-execution-declared skills; refusal at PreToolUse via `PARALLEL_EXECUTION_MANDATE_VIOLATION` |
| Large deliverable (>25K) | [batching.md](./orchestrator/batching.md) | Batch handling and continuation |
| State transitions | [state-and-modes.md](./orchestrator/state-and-modes.md) | Valid transitions and phase enforcement |

## Modes

| Mode | When | State Tracking | Checkpoints |
|------|------|----------------|-------------|
| Blueprint | Multi-phase project with blueprint | Full state and handoff tracking | Required at phase boundaries |
| Direct | Single skill execution or manual work | Minimal state | Optional for single deliverable |

Blueprint mode is phase-governed: the active phase determines the correct skill. Direct mode is explicit: the user or agent chooses a skill by name, or proceeds manually when no skill is warranted.

## Mandatory Skill Delegation

Do not perform specialist domain work directly when `domain-routing.md` assigns that domain to a skill.

Before acting manually:

1. If the work is orchestrator-only (exploration, state management, verification, or user communication), proceed directly.
2. If the task involves a specialist domain in Direct mode, consult [domain-routing.md](./orchestrator/domain-routing.md).
3. If the routing table lists an owner, spawn that skill through the canonical spawn lane. If it lists no owner, manual work is permitted.

No silent downgrade is allowed: if a specialist skill should run but neither `Agent` nor `Task` is exposed in the active session, HALT with `SPAWN_LANE_UNAVAILABLE` instead of executing the skill inline.

Blueprint mode is unchanged: the active phase still determines the correct skill.

Read [delegation.md](./orchestrator/delegation.md) for the detailed procedure. This boundary change does not remove blueprint phase enforcement, checkpoints, or handoff validation.

## Commands

| Command | Purpose |
|---------|---------|
| /admin-project-init | Initialize new project |
| /admin-activate-workspace | Create or reuse workspace runtime state before blueprint execution |
| /admin-activate-partner | Record the install's unique partner identity (Lens partner id) |
| /admin-select-blueprint | Select a blueprint inside the active workspace |
| /admin-project-status | Show current state |
| /admin-review-handoff | Validate handoffs (Blueprint mode) |
| /admin-schema-sync | Update workflow schema |

## Reference Files

- [patterns.md](./patterns.md) - Common workflow patterns
- [skill-shape-contract.md](./skill-shape-contract.md) - Durable shape contract for `SKILL.md`, subroutines, and `handoff.subroutines` semantics.
- [templates/state-template.md](./templates/state-template.md) - State file format
- [templates/handoff-template.md](./templates/handoff-template.md) - Handoff log format
- [skill-dependencies.yaml](./skill-dependencies.yaml) - Input producer registry
- [state-machine.json](./state-machine.json) - Valid state transitions
