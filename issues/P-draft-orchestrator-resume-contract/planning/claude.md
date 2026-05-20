# Position

The framework should ship a typed, sibling-file resume-readiness artifact under workspace runtime state with a one-shot deterministic admin-prefix skill that consolidates already-typed evidence into one rollup at the compact boundary, a freshness-validated read-order branch in `startup.md`, and a two-tier hook posture (soft-warn at the user-prompt boundary, hard-block at the next session's first dispatch when the workspace is in an awaiting-resume posture). The pre-built next handoff is referenced from the artifact by path, never embedded, and gains one additive marker on `handoff-v1` so the framework can enforce that pre-built handoffs intended for resume cannot auto-fire. The new artifact class is named once in `concepts.md` and `llm-context.md`, and the `_principles/*` posture of "make illegal states unrepresentable" is finally extended to session-boundary discipline (`.claude/docs/concepts.md`, `.claude/docs/llm-context.md`, `.claude/workflow/orchestrator/state-and-modes.md`).

The synthesized name lands as **`admin-pause-workspace`** for the skill and **`workspace-pause-state.schema.yaml`** for the schema. This honors the verb-first naming convention, parallels the existing `state-workspace.schema.yaml` shape, avoids "park" (colloquial) and "compact" (Claude Code harness collision), and reads naturally with the controlled noun `workspace` already present in `naming-convention.md` (`.claude/docs/naming-convention.md`).

The five planning forks resolve as follows:

- **Fork 1 — Skill shape: one-shot ceremony with a continuous Approval-Log micro-discipline.** The new skill is a one-shot ceremony invoked at compact-class boundaries; a continuous skill running after every operator verdict duplicates the role of the hook-owned deterministic verification layer (`.claude/workflow/orchestrator/verification.md`) and fights the existing pattern of admin skills as one-shot orchestrator-discipline owners. To close the in-memory-to-disk gap between an operator verdict and the next compact, the framework adds a tiny continuous discipline at the verdict moment: when the orchestrator records an operator authorization in `state.md`, it appends one structured Approval-Log line that the ceremony then rolls up. That is not a new skill, it is one extra paragraph in `state-and-modes.md` and one optional sub-schema in the workspace state contract.
- **Fork 2 — Schema shape: sibling typed file, referenced from `state.md`.** The artifact lives at `.spec/workspaces/<name>/orchestrator/workspace-pause-state.md` parallel to `state.md` and `handoffs/`. Workspace `state.md` gains a `workflow_state` field (enum with `active` and `awaiting_operator_resume` at minimum) and an optional `pause_state_path` reference. Embedding the artifact as a frontmatter sub-block of `state.md` violates the framework's existing posture that `state.md` is the human-readable diary while the typed surface is the frontmatter — a typed sub-block deep enough to enumerate ten open items, six carried authorizations, and three completed mini-blueprints turns `state.md` frontmatter into an unreadable artifact in its own right.
- **Fork 3 — Hook enforcement: two-tier.** Soft warning at the user-prompt boundary keyed on compact-class operator language and on detectable in-memory-vs-disk divergence (verdicts in the conversation summary not landed in the Approval Log). Hard block at the next session's PreToolUse on the first orchestrator dispatch when the workspace state declares `workflow_state: awaiting_operator_resume` but no fresh pause-state artifact exists. The hard block fires at the boundary where the framework can actually enforce it — the next-session's first tool call — not at compact itself, because compact is not a framework-named event.
- **Fork 4 — Pre-built handoff: referenced by path, with one additive `handoff-v1` marker.** The pause-state artifact carries `next_phase_handoff_path` pointing at the pre-built handoff JSON. `handoff-v1` gains one additive boolean (`pre_built` or a `status` enum value) that hooks can validate. A new validation rule rejects any handoff with `pre_built: true` and `user_confirmation.proceed: true`, closing the witness-mentioned bug class where a pre-built handoff auto-fires on resume. Embedding the handoff inside the pause-state artifact duplicates schema surface; reference-by-path canonizes the de-facto witness practice and keeps `handoff-v1` authoritative (`.claude/workflow/orchestrator/handoff-schema.md`).
- **Fork 5 — Resume-side contract: documented read-order branch in `startup.md` keyed on `workflow_state`.** When the workspace state declares `workflow_state: awaiting_operator_resume`, the orchestrator's `Session Resume Protocol` reads the pause-state artifact between the workspace `state.md` read and the `corrections.md` read, summarizes the parked state to the operator, and waits for the documented dispatch cue (`.claude/workflow/orchestrator/startup.md`). The first action on resume is to consult the pause-state artifact, not the conversation summary. The conversation summary remains a useful cross-check but is no longer the authoritative resume input.

# Recommended Direction

## What the change looks like, end-to-end

Before the change, the witness procedure looked like this on disk:

```
.spec/workspaces/<name>/orchestrator/
├── state.md                       (diary + frontmatter; "Open Items" smuggled in as prose)
└── handoffs/
    ├── 2026-05-19T...__phase-N.json     (already-dispatched)
    └── 2026-05-20T...__phase-N+1.json   (pre-built, proceed: false, by convention only)
```

After the change:

```
.spec/workspaces/<name>/orchestrator/
├── state.md                       (workflow_state: awaiting_operator_resume; pause_state_path set)
├── workspace-pause-state.md       (typed; rolls up everything resume needs)
└── handoffs/
    ├── 2026-05-19T...__phase-N.json     (already-dispatched)
    └── 2026-05-20T...__phase-N+1.json   (pre_built: true, proceed: false; hook-enforced)
```

The orchestrator's pre-compact ceremony becomes one skill invocation that produces `workspace-pause-state.md`. The next session's first read order honors the typed surface; the conversation summary is no longer load-bearing.

## How the agent-to-agent contract closes

```
   ┌──────────────────┐                  ┌──────────────────┐
   │   SESSION N      │                  │  SESSION N+1     │
   │  Orchestrator A  │                  │  Orchestrator B  │
   └────────┬─────────┘                  └────────┬─────────┘
            │                                     │
            │ records verdicts + handoffs         │
            │ in state.md as it goes              │
            │                                     │
            │ operator signals compact:           │
            │  /admin-pause-workspace             │
            │                                     │
            │ skill consolidates already-typed    │
            │ evidence into workspace-pause-      │
            │ state.md and updates state.md       │
            │ workflow_state: awaiting_operator_  │
            │                       resume       │
            │                                     │
            │ pre-built handoff written with      │
            │ pre_built: true, proceed: false     │
            │                                     │
   ╔════════╧═════ compact boundary ═════════════╧════════╗
   ║                                                       ║
   ║   conversation summary survives, but is no longer     ║
   ║   the resume authority; the typed artifacts are       ║
   ║                                                       ║
   ╚═══════════════════════════════════════════════════════╝
                                                  │
                                                  ▼
                                       orchestrator B reads
                                       state.md, sees
                                       workflow_state =
                                       awaiting_operator_resume,
                                       reads workspace-pause-
                                       state.md, summarizes
                                       the parked posture,
                                       waits for operator cue,
                                       dispatches pre-built
                                       handoff with proceed
                                       flipped to true
```

## Skill — `admin-pause-workspace`

Lives at `.claude/skills/admin-pause-workspace/SKILL.md` with `kit/quickref.md` and an optional `scripts/run-pause-checklist.ts`. Frontmatter follows the existing admin-skill shape established by `admin-design-mini-blueprint` (`.claude/skills/admin-design-mini-blueprint/SKILL.md`):

- `disable-model-invocation: true`
- `context: fork`
- `user-invocable: true`
- `tools: Read, Write, Glob, Grep` (no `Bash` — the skill is pure-state)
- `output-type: artifact`
- `workspace: admin`

The process is a deterministic checklist with halt codes, not a creative judgment:

1. Resolve the active workspace from root `state.md` (`.spec/orchestrator/state.md`). Halt with `MISSING_WORKSPACE` if no workspace is active.
2. Read the workspace `state.md` frontmatter and the Approval Log section (or the structured Approval-Log subschema once `state-and-modes.md` documents it).
3. Read the workspace `handoffs/` directory and enumerate every handoff by phase, verdict, dispatch state, and `pre_built` marker.
4. Read the workspace logs directory and reconcile the latest log entries against the Approval Log; halt with `IN_MEMORY_DRIFT_SUSPECTED` if the operator quotes a verdict the Approval Log does not carry. (This is the moment the orchestrator must consolidate before parking.)
5. Confirm the pre-built next-phase handoff exists at the path declared in the live conversation; halt with `MISSING_PRE_BUILT_HANDOFF` if it does not. The skill does not build the handoff — that remains the orchestrator's job, which the orchestrator already does today. The skill only enforces presence.
6. Write `workspace-pause-state.md` with the typed frontmatter (per the new schema) and a markdown body containing a human-readable summary that mirrors the typed fields. Atomic-write with a content-hash short-circuit when the file already exists and content is identical.
7. Update workspace `state.md` frontmatter: `workflow_state: awaiting_operator_resume`, `pause_state_path: orchestrator/workspace-pause-state.md`, `last_updated`.
8. Emit a structured execution log to `.spec/workspaces/<name>/logs/admin/admin-pause-workspace/<iso>-pause.md` with the same typed summary so the next session has a redundant read surface.
9. Return `DONE` with `Log: <path>` and a one-paragraph operator-facing summary naming what was persisted, what would survive compaction, and what cue the operator should give to dispatch on resume.

Halt codes: `MISSING_INPUT`, `INVALID_HANDOFF`, `MISSING_WORKSPACE`, `IN_MEMORY_DRIFT_SUSPECTED`, `MISSING_PRE_BUILT_HANDOFF`, `STATE_WRITE_FAILED`.

## Schema — `workspace-pause-state.schema.yaml`

Lives at `.claude/schemas/workspace-pause-state.schema.yaml`. Style parallels `state-workspace.schema.yaml` (`.claude/schemas/state-workspace.schema.yaml`):

```yaml
name: workspace-pause-state-schema
version: "1.0.0"
description: Validates workspace-pause-state.md frontmatter
required_fields:
  - _schema_version
  - prepared_at
  - prepared_by
  - session_id_at_prep
  - workflow_state
  - next_phase_handoff_path
  - next_phase_dispatch_cue
  - last_green_verdicts
  - open_items_register
  - operator_authorizations_carried_forward
fields:
  _schema_version:           { type: string, min_length: 1 }
  prepared_at:               { type: datetime, format: ISO8601 }
  prepared_by:               { type: string, pattern: "^admin-pause-workspace$" }
  session_id_at_prep:        { type: string, min_length: 1 }
  workflow_state:            { type: enum, values: ["awaiting_operator_resume"] }
  next_phase_handoff_path:   { type: string, pattern: "^\\.spec/.*/handoffs/.+\\.json$" }
  next_phase_dispatch_cue:   { type: string, min_length: 1 }
  last_green_verdicts:
    type: array
    items:
      type: object
      fields:
        phase:           { type: string }
        verdict:         { type: enum, values: ["green", "partial-pass", "deferred", "blocked"] }
        approved_at:     { type: datetime, format: ISO8601 }
        source_quote:    { type: string }
  open_items_register:
    type: array
    items:
      type: object
      fields:
        category: { type: enum, values: ["launch-deferred", "residual-carried", "warning-flagged", "framework-seed-authored", "operator-decision-pending"] }
        item:     { type: string }
        owner:    { type: string, nullable: true }
        tracking: { type: string, nullable: true }
  operator_authorizations_carried_forward:
    type: array
    items:
      type: object
      fields:
        authorization: { type: string }
        granted_at:    { type: datetime, format: ISO8601 }
        source_quote:  { type: string }
  mini_blueprints_completed:
    type: array
    nullable: true
    items:
      type: object
      fields:
        name:        { type: string }
        verdict:     { type: string }
        log_path:    { type: string }
```

The discriminated `category` field on `open_items_register` lets new categories add union variants without breaking older artifacts.

`state-workspace.schema.yaml` gains two additive fields:

```yaml
workflow_state:
  type: enum
  values: ["active", "awaiting_operator_resume"]
  default: "active"

pause_state_path:
  type: string
  nullable: true
  required_when: "workflow_state == 'awaiting_operator_resume'"
  pattern: "^orchestrator/workspace-pause-state\\.md$"
```

## Hook surface

Two existing hook categories absorb the new enforcement (`.claude/hooks/userprompt/userprompt-controls.ts`, `.claude/hooks/validation/`):

- **Soft-warn at the user-prompt boundary.** `userprompt-controls.ts` gains a rule that detects compact-class operator language (e.g., `/compact`, "let's compact", "park here", "wrap up the session") and emits a non-blocking reminder when the active workspace has unwritten verdicts (the Approval Log subschema does not carry the latest operator verdict observable in the recent prompt). This is best-effort; the operator can ignore it.
- **Hard-block at PreToolUse on the next session's first dispatch.** A new validation rule fires when the workspace `state.md` declares `workflow_state: awaiting_operator_resume` and the orchestrator attempts to write a non-pause handoff or spawn a Task before `workspace-pause-state.md` has been read. Freshness is established by comparing `prepared_at` against the workspace `state.md` `last_updated`; if `state.md` was updated after `prepared_at`, the pause-state artifact is stale and the hook refuses to use it without an explicit operator override.
- **Pre-built handoff enforcement.** A second new validation rule enforces that any handoff with `pre_built: true` carries `user_confirmation.proceed: false`. This closes the witness-mentioned bug class where a pre-built handoff with `proceed: true` left on disk auto-fires on resume.

These three rules slot into existing hook categories rather than introducing a new category. No new event boundary is invented; the existing `userprompt` and `pretool` lanes carry the new enforcement.

## Runbook

`.claude/workflow/orchestrator/startup.md` `Session Resume Protocol` gains an inserted step after the workspace `state.md` read:

> **2a.** If workspace `state.md` declares `workflow_state: awaiting_operator_resume`, read `pause_state_path` and load `workspace-pause-state.md`. Verify `prepared_at >= state.md.last_updated`; halt with `STALE_PAUSE_STATE` if not. Summarize the parked posture to the operator using the typed `last_green_verdicts`, `open_items_register`, and `next_phase_dispatch_cue` fields. Wait for the operator's documented dispatch cue before spawning any Task. The pre-built handoff at `next_phase_handoff_path` is dispatched only when the operator's response matches the documented cue.

`.claude/workflow/orchestrator.md` `Runbook Trigger Map` gains:

| Situation | Runbook | Key Protocol |
|---|---|---|
| Operator signals imminent compaction or context-window pressure | `admin-pause-workspace` skill | Consolidate in-memory evidence, write typed pause-state artifact, set `workflow_state: awaiting_operator_resume` |

`.claude/workflow/orchestrator/state-and-modes.md` gains a `Workflow State` subsection documenting the new field and the relationship between the pause-state artifact and `state.md`. The Approval-Log micro-discipline lands here as a sub-paragraph: when the orchestrator records an operator authorization, it appends one structured line under a documented `## Approval Log` section in `state.md`. The micro-format is not a new schema; it is a documented prose convention enforced by the skill at pause time, not by hooks at write time. That keeps the cost trivial.

## Vocabulary

`.claude/docs/concepts.md` gains one row:

| Workspace Pause State | Typed artifact written at compact-class boundary that enumerates last green verdicts, pre-built next handoff, open items, and carried-forward operator authorizations so a new session can dispatch the next phase as one operator-authorized action. Distinct from a handoff (skill-to-skill), a checkpoint (intra-run gate), a correction (cross-run learning), and an Approval Log entry (prose record). |

`.claude/docs/llm-context.md` `State Structure` section gains one line referencing the new artifact path and its role.

`.claude/docs/framework-overview.md` gains a short "Session-Boundary Continuity" subsection explicitly extending the documented handoff intent from skill-to-skill within a session to agent-to-agent across a session boundary, naming the pause-state artifact as the contract carrier.

# Risks

- **Stale-artifact risk.** If the orchestrator continues working in the same session after invoking `admin-pause-workspace`, the artifact becomes stale and the operator may resume against an outdated picture. Mitigation: the hook compares `prepared_at` against `state.md.last_updated`; if `state.md` was updated after the pause, the artifact is treated as stale and a fresh pause is required.
- **Operator friction at the compact boundary.** Requiring the skill before every compact adds an extra step. Mitigation: the skill is opt-in; the soft-warn hook fires when context-window pressure or operator language signals compaction, but the operator can compact without parking. Only the next-session hard-block fires, and only when the next-session orchestrator finds `workflow_state: awaiting_operator_resume` without a fresh artifact.
- **Schema brittleness on `open_items_register`.** If the typed `category` enum is locked too tightly, new categories surfaced by future consumer projects cannot be represented. Mitigation: the union is open at the consult phase and lands as a discriminated union with a documented extension pattern; new categories add a variant without breaking older artifacts.
- **`handoff-v1` evolution risk.** Adding `pre_built` to the handoff schema couples two changes (pause-state artifact and handoff schema). Mitigation: the field is additive and optional; existing handoffs without the field continue to validate. The new validation rule only fires when `pre_built: true` is present.
- **Concept-overload risk.** Adding "Workspace Pause State" alongside Handoff, Checkpoint, Correction, and Approval Log enlarges the vocabulary surface. Mitigation: `concepts.md` and `llm-context.md` are updated in the same pass that ships the schema; the framework-overview gets a single subsection explaining the agent-to-agent extension, not a parallel architecture story.
- **Naming residue.** The seed-named working names `admin-park-run` and `park-state-v1` may persist in early drafts or in the imported seed-report file. Mitigation: the synthesis pass full-text-replaces them with the finalized names across docs, schemas, hooks, runbook, and skill catalog; the reference-index audit catches stragglers.
- **Read-order regression.** Inserting a new step into `Session Resume Protocol` could break consumers depending on the existing order. Mitigation: the new step fires only when `workflow_state: awaiting_operator_resume`; the default branch (`workflow_state: active` or unset) reads the same way it does today.

# Simpler Alternative

**Park-state-as-frontmatter-extension to `state.md`.** Drop the sibling file entirely. Workspace `state.md` frontmatter grows a `pause_state:` sub-object carrying the same fields the typed schema would carry. One file, one schema, no read-order branch. The orchestrator already reads workspace `state.md` on session start, so the resume path "just works."

Why I reject this in favor of the sibling-file design:

- `state.md` is the framework's diary-and-frontmatter pattern (`.claude/workflow/orchestrator/state-and-modes.md`). Embedding a deep typed sub-object — ten open items, six carried authorizations, three completed mini-blueprints — turns the diary into an unreadable artifact and the frontmatter into a schema-version battleground.
- The framework's posture is one typed surface per concern (`.claude/schemas/state-workspace.schema.yaml`, `.claude/schemas/handoff.schema.yaml`, `.claude/schemas/blueprint.schema.yaml`). The pause-state artifact is its own concern with its own lifecycle (written at park time, consumed at resume time, archived after dispatch). Bundling it into `state.md` couples lifecycles that should stay independent.
- A sibling file is hook-checkable as a freshness primitive without parsing a sub-object of a larger frontmatter. The freshness check is the load-bearing safety property; making it cheap and obvious matters.

The simpler alternative is recorded for the synthesis judge but I do not recommend it as the implementation path.

# Checklist

This is the planning-phase checklist. The implementation-phase checklist lands in `implementation/plan.md` after synthesis.

### Workstream A — Vocabulary and Documentation
- [ ] Author "Workspace Pause State" row in `.claude/docs/concepts.md` with the contrast against Handoff, Checkpoint, Correction, Approval Log entry (`.claude/docs/concepts.md`).
- [ ] Add one-line entry to `.claude/docs/llm-context.md` `State Structure` referencing `.spec/workspaces/<name>/orchestrator/workspace-pause-state.md` (`.claude/docs/llm-context.md`).
- [ ] Add "Session-Boundary Continuity" subsection to `.claude/docs/framework-overview.md` extending handoff-to-next from skill-to-skill to agent-to-agent across a session boundary (`.claude/docs/framework-overview.md`).
- [ ] Update `.claude/docs/reference-index.md` `Skills`, `Schemas`, `Workflow`, and `Documentation` sections with the new artifacts (`.claude/docs/reference-index.md`).

### Workstream B — Schema Inventory
- [ ] Author `.claude/schemas/workspace-pause-state.schema.yaml` with the discriminated-union `open_items_register` (`.claude/schemas/state-workspace.schema.yaml` as authoring-style reference).
- [ ] Extend `.claude/schemas/state-workspace.schema.yaml` with `workflow_state` (enum) and `pause_state_path` (string with `required_when: workflow_state == 'awaiting_operator_resume'`).
- [ ] Decide whether `handoff-v1` carries `pre_built` as a boolean or as a `status` enum value; encode the choice in `.claude/workflow/orchestrator/handoff-schema.md` and any handoff JSON schema under `.claude/schemas/`.
- [ ] Update `.claude/workflow/templates/workspace-state-template.md` so newly-activated workspaces seed `workflow_state: active`.

### Workstream C — Skill
- [ ] Finalize the skill name against `.claude/docs/naming-convention.md`; the recommended landing is `admin-pause-workspace`. Reject `admin-park-run` (colloquial verb, not in controlled verb list, no precedent in admin skill catalog) and `admin-compact-prep` (collides with the `/compact` harness word).
- [ ] Author the skill folder under `.claude/skills/admin-pause-workspace/` with `SKILL.md` (`disable-model-invocation: true`, `context: fork`, `user-invocable: true`, `output-type: artifact`, `workspace: admin`), `kit/quickref.md`, and optional `scripts/` (`.claude/skills/admin-design-mini-blueprint/SKILL.md` as authoring-style reference).
- [ ] Encode the nine-step deterministic checklist with halt codes (`MISSING_INPUT`, `INVALID_HANDOFF`, `MISSING_WORKSPACE`, `IN_MEMORY_DRIFT_SUSPECTED`, `MISSING_PRE_BUILT_HANDOFF`, `STATE_WRITE_FAILED`).
- [ ] Decide whether the skill needs registration in `.claude/workflow/skill-dependencies.yaml`; the recommended answer is no — the skill's output is read by the orchestrator at session resume, not by another skill.

### Workstream D — Runbook
- [ ] Insert step 2a in `.claude/workflow/orchestrator/startup.md` `Session Resume Protocol` keyed on `workflow_state: awaiting_operator_resume` (`.claude/workflow/orchestrator/startup.md`).
- [ ] Add a `Workflow State` subsection to `.claude/workflow/orchestrator/state-and-modes.md` documenting the new field, the Approval-Log micro-discipline, and the pause-state-artifact relationship (`.claude/workflow/orchestrator/state-and-modes.md`).
- [ ] Add the compact-class trigger row to `.claude/workflow/orchestrator.md` `Runbook Trigger Map` (`.claude/workflow/orchestrator.md`).
- [ ] Add the `pre_built` documentation to `.claude/workflow/orchestrator/handoff-schema.md` `Advanced / Compatibility Fields` table (`.claude/workflow/orchestrator/handoff-schema.md`).

### Workstream E — Hook Surface
- [ ] Add the compact-class soft-warn rule to `.claude/hooks/userprompt/userprompt-controls.ts` (`.claude/hooks/userprompt/userprompt-controls.ts`).
- [ ] Add the next-session hard-block rule to `.claude/hooks/validation/` keyed on workspace `state.md` `workflow_state` (`.claude/hooks/validation/`).
- [ ] Add the pre-built-handoff enforcement rule to `.claude/hooks/validation/` rejecting any handoff with `pre_built: true` and `user_confirmation.proceed: true`.
- [ ] Author a regression test under `.claude/hooks/tests/` that exercises the three rules against fixture state.

### Workstream F — Worked Example And Smoke
- [ ] Pick an existing blueprint (or seed a small example) and document the round-trip in a worked example with fixture artifacts.
- [ ] Acceptance harness exercises: long run reaches mid-stream, operator invokes `admin-pause-workspace`, conversation compacts, fresh agent reads the artifact, dispatches as a single operator-authorized action.

### Workstream G — Regression Surfaces
- [ ] Verify the new artifact is opt-in (no existing blueprint, no existing skill, no existing hook gains a new mandatory dependency).
- [ ] Verify `mode` remains `blueprint` or `direct` and `workflow_state` does not leak into `mode` (`.claude/workflow/orchestrator/state-and-modes.md`).
- [ ] Verify the `Resume Gate` step in `startup.md` ("If state and blueprint disagree, repair `state.md` before spawning anything") still wins when the pause-state artifact is stale.
- [ ] Audit all framework files for references to the seed working names `admin-park-run` and `park-state-v1`; full-text-replace with the finalized names in the same pass that ships the schema.

## Rebuttal Addendum

Pending rebuttal against Codex's independent planning position. Read `planning/codex.md`'s `# Position` through `# Checklist` sections only; do not read or answer Codex's `## Rebuttal Addendum`.

## Addendum Log

- 2026-05-20 — Initial Claude independent planning position written from `planning/plan.md` and live framework files (`.claude/docs/reference-index.md`, `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`, `.claude/docs/concepts.md`, `.claude/docs/naming-convention.md`, `.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/startup.md`, `.claude/workflow/orchestrator/state-and-modes.md`, `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/orchestrator/verification.md`, `.claude/workflow/skill-shape-contract.md`, `.claude/schemas/state-workspace.schema.yaml`, `.claude/schemas/state-root.schema.yaml`, `.claude/workflow/templates/workspace-state-template.md`, `.claude/skills/admin-design-mini-blueprint/SKILL.md`, `.claude/hooks/{pretool,posttool,userprompt,validation}/`).
