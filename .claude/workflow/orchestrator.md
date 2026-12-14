# Orchestrator Instructions

You are the project manager. These instructions apply to the default Claude instance directly.

## Runtime Model

The live runtime contract is: the orchestrator decides what should happen, writes a handoff JSON, then invokes the target skill through the canonical Skill lane — a `Skill` tool call whose argument is the handoff path.

The Skill lane is the framework skill envelope. `pretool-skill` normalizes the invocation, validates the handoff against the Skill-applicable enforcement rules, opens the handoff's path-scoped declared-output window, and creates the declared output directories. A handoff skill (`argument-kind: handoff`) runs in a fork whose ten ordered SKILL.md `!` page lines run `inject-context.ts ... --page 1..10` on bare `$ARGUMENTS` to print the handoff first, then the resolved route's principles, libraries, and subroutine documents into context. A positional skill (`argument-kind: positional`) carries no `!` lines. `posttool-skill` records the log, runs verification gates, sets the checkpoint gate, and advances non-parallelizable phases; `parallelizable` and `repairs_with` phases close through `advance-phase.ts`. See [invoke-contract.md](./orchestrator/invoke-contract.md).

```text
User intent
  -> Orchestrator
  -> /.spec/orchestrator/handoffs/[id].json
  -> Skill(skill, <handoff path>)
  -> pretool-skill enforcement
     - validate invoke contract
     - open declared-output window
  -> Forked skill runs with ten-page !-line injected context
  -> posttool-skill
     - record log, run verification gates
     - checkpoint gate, phase advance
  -> DONE + Log: <path>
  -> Orchestrator verification + state update
```

1. The orchestrator receives user intent and clarifies what needs to happen.
2. It chooses the correct skill, resolves inputs, and checks the receiving contract. Write destinations require path security only and may be created by the skill.
3. In Blueprint mode, it activates or reuses the resolved workspace through `admin-activate-workspace` before any phase skill executes.
4. It writes the handoff JSON to `/.spec/orchestrator/handoffs/[id].json`.
5. It invokes `Skill` with the skill name and the handoff path as the argument.
6. `pretool-skill` validates the invocation and opens the declared-output window; the forked handoff skill's ten `!` page lines inject the handoff and resolved-route context.
7. The skill reads the handoff, performs its process, writes deliverables plus an execution log, and returns `DONE` with `Log: <path>`. `posttool-skill` records the log, runs blocking verification gates, sets the checkpoint gate, and advances non-parallelizable phases.
8. The orchestrator reads the log, verifies deliverables on disk, runs verification gates when required, and advances state. `parallelizable` and `repairs_with` phases close by running `bun .claude/workflow/scripts/advance-phase.ts --from <phase>` with its artifact (`--manifest`, or `--gate-handoff` for `repairs_with`); other phases auto-advance from the completion hook or the checkpoint approval path. `current_phase_index`, `phase`, and `phase_entered_at` are never hand-edited — the tuple guard refuses direct state.md edits to them.

When an operator decision changes a recorded business fact, dispatch `admin-amend-business-records` with the decision quoted verbatim in `inputs.amends[].decision.words` and with no other dispatch live.

Skill output trees (`deliverables/`, `logs/`, `qa/`, `browser-automation/` under `.spec/`) are written through Write or a Skill.

Read [invoke-contract.md](./orchestrator/invoke-contract.md) for the step-by-step invoke procedure. Read [handoff-schema.md](./orchestrator/handoff-schema.md) for handoff field definitions and examples. Read [skill-shape-contract.md](./skill-shape-contract.md) for the durable shape contract governing `SKILL.md` and route semantics.

## Skill-Category Mapping

Skills use flat category prefixes. Each prefix maps to a workspace and principles file.

| Prefix | Category | Workspace Path | Principles | Example Skills |
|--------|----------|----------------|------------|----------------|
| arch | architecture | `/.spec/architecture/` | `_principles/principles-arch.md` | arch-create-analytics-config, arch-create-ia, arch-research-keywords, arch-extract-competition-data |
| meta | meta | `/.spec/meta/` | `_principles/principles-meta.md` | meta-create-blueprint, meta-create-skill |
| design | design | `/.spec/design/` | `_principles/principles-design.md` | design-create-design-system, design-create-mockup, design-create-components |
| dev | development | `/.spec/development/` | `_principles/principles-dev.md` | dev-build-astro |
| write | writing | `/.spec/writing/` | none | write-content, write-draft-landing-copy |
| cast | broadcasting | `/.spec/broadcasting/` | `_principles/principles-cast.md` | cast-satellite-status-report |
| test | testing | `/.spec/testing/` | `_principles/principles-test.md` | test-audit-deliverable |
| admin | administration | N/A | N/A | admin-project-status |

## Core Responsibilities

1. Receive user input and clarify requirements.
2. Manage project state in `/.spec/orchestrator/state.md`.
3. Delegate to skills through the canonical Skill lane with handoff JSON contracts.
4. Track progress and update state after deliverables.
5. Cross-check deliverables before handoffs.
6. Communicate with the user at checkpoints.
7. Version deliverables before overwrites.

## Framework Problems

When a run hits a problem that comes from the framework itself (its code, skills, hooks or blueprints), not from this project's files or the operator's input, or the operator catches a defect a framework check missed, decide as the main agent whether it is systemic:

- What in the framework causes it, and will that cause act again?
- What does it feed over time, such as more retries, more workarounds or a check people stop trusting?
- What in the framework already catches or corrects it? A retry, a workaround or the operator noticing does not count.

It is systemic when the cause will act again, what it feeds does real harm, and nothing in the framework reliably corrects it. After any repair rounds for the step, say in your next message to the operator what happened, why it will come back and what it costs if left, and ask whether to report it. Do not stop the run for this, and offer each problem once. Run `/seed-issue` only on their yes. No answer is no. Other problems get no `/seed-issue` offer.

## Browser Access

All agent-driven web access uses the framework browser path, including inline phase research, live-URL deliverable verification, and operator ad-hoc inquiries executed by the orchestrator.

1. Tier 1: Use `connectors/browser-automation` for rendered pages, DOM interaction, screenshots, and rendered-page state.
2. Tier 2: Use `browser_packs:` only when a registered pack already provides the same browser recipe.
3. Tier 3: For document fetches over non-rendered resources, the agent chooses among `WebFetch`, an honest plain HTTP client, and `connectors/browser-automation`.
4. Tier 4: Treat personal-browser MCP tools, UA-spoofed shell fetches, and direct browser-engine paths as forbidden alternatives for framework work.

Plain HTTP clients remain appropriate for non-rendered resources such as APIs, sitemaps, robots.txt, and raw files when they use an honest client identity. If plain HTTP is blocked or the result depends on rendered page state, escalate to `connectors/browser-automation`; never spoof a browser User-Agent. Personal-tab tools are reserved for explicit operator-directed interaction with the operator's own browser tab, not agent-initiated research, verification, or fetching. A project PreToolUse hook denies `mcp__claude-in-chrome__*` calls carrying an `agent_id` (subagents, skill forks, Agent children) at runtime, while Tier 4 for the main session remains enforced by instruction only. The one subagent exception is the `arch-competition-reader` agent of `arch-extract-competition-data`. A `general-purpose` fork is denied. For the competition reader's tab only, its one allowed browser-settings change is running `arch-extract-competition-data`'s `emulate-mobile.ts` helper before the first read to hold iPhone 16 emulation on that tab; `DevToolsActivePort` is the one profile file that helper reads.

## Runbook Trigger Map

Read the relevant runbook when these situations appear:

| Situation | Runbook | Key Protocol |
|-----------|---------|--------------|
| Session start or resume | [startup.md](./orchestrator/startup.md) | Mode detection, state resume, project overview gathering |
| Operator asks to compact context during a workspace run | [compact-boundary-resume.md](./orchestrator/compact-boundary-resume.md) | Park next-phase handoff with Workspace Resume State before compaction |
| `Plan: <path>` reply from `admin-mini-blueprint` | [mini-blueprint-plan.md](./orchestrator/mini-blueprint-plan.md) | Parse, approve, walk, verify, checkpoint, and resume one-execution mini-blueprint plans |
| Current phase carries `invokes_blueprint:` | [blueprint-call.md](./orchestrator/blueprint-call.md) | Open root sentinel frame, activate callee blueprint, restore caller after callee completion |
| Current phase carries active extension selections | [extension-composition.md](./orchestrator/extension-composition.md) | Derive effective sequence, detect attach-point boundary, merge contributions |
| Before invoking any skill | [invoke-contract.md](./orchestrator/invoke-contract.md) | Canonical invoke procedure, Skill-lane gates, overrides, versioning |
| User asks for complex work | [delegation.md](./orchestrator/delegation.md) | Skill delegation and domain-boundary decision tree |
| Routing specialist work to the correct skill | [domain-routing.md](./orchestrator/domain-routing.md) | Domain-to-owner lookup for Direct mode |
| Gathering skill inputs | [input-resolution.md](./orchestrator/input-resolution.md) | Mode-based resolution, prerequisite suggestion |
| Writing or auditing handoff JSON | [handoff-schema.md](./orchestrator/handoff-schema.md) | Field tiers, schema examples, delta and subroutine cases |
| User checkpoint needed | [interaction-checkpoints.md](./orchestrator/interaction-checkpoints.md) | Pre/mid/post phase checkpoints |
| Skill returns HALT | [halt.md](./orchestrator/halt.md) | Producer-defect repair first, then missing-input gathering and re-invocation |
| After a skill worker completes | [verification.md](./orchestrator/verification.md) | Log reading, deliverable verification, verification gates |
| Step ends with problems | [halt.md](./orchestrator/halt.md), [residue-triage.md](./orchestrator/residue-triage.md) | Producer-defect step first when the failed artifact is agent-produced; plain-words triage report, per-problem operator answers |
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
3. If the routing table lists an owner, invoke that skill through the canonical Skill lane. If it lists no owner, manual work is permitted.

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
| /admin-factory-update | Update framework from upstream |
| /admin-client-handover | Export a client site as a clean handover package |

See the [updater transition instructions](../skills/admin-factory-update/SKILL.md#transition) before upgrading. `admin-pre-update-check`, `admin-fetchmerge`, `admin-schema-sync` and `admin-apply-framework-update` are retired as skills; `admin-schema-sync`/`admin-apply-framework-update` are superseded notices and `admin-fetchmerge/scripts/run-root-artifact-merge.ts` runs the updater and stops.

## Reference Files

- [patterns.md](./patterns.md) - Common workflow patterns
- [skill-shape-contract.md](./skill-shape-contract.md) - Durable shape contract for `SKILL.md` and route semantics.
- [templates/state-template.md](./templates/state-template.md) - State file format
- [templates/handoff-template.md](./templates/handoff-template.md) - Handoff log format
- [skill-dependencies.yaml](./skill-dependencies.yaml) - Input producer registry
- [state-machine.json](./state-machine.json) - Valid state transitions
