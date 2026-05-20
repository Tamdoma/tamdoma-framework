# Seeded Framework Issue

## User Intent Snapshot

A consumer-project operator running a multi-phase blueprint reaches the conversation's context-window limit or initiates a deliberate context compaction. The operator expects the framework to make the resume operation cheap and unambiguous: the next session, whether the same agent resumed or a new agent picking up the workspace, should be able to dispatch the next phase as a single action without redoing verification, re-litigating deferrals, or reconstructing operator authorizations from the conversation summary. Today the framework relies on orchestrator-side improvisation to make resume cheap — manual state-writing, manual pre-built handoff, manual open-items consolidation — and the framework offers no skill, no schema, and no validator that names or owns the park-run ceremony as a first-class workflow event.

## Observed Symptom

A long-running blueprint accumulates session-scoped state across three distinct surfaces:

1. **Orchestrator working memory** — operator-authorized advances, freshly-emitted verdicts, deferrals granted, scope decisions accepted; held in the conversation, not on disk.
2. **`state.md`** — a running diary, written when the orchestrator remembers, with no schema enforcement that says "verdicts emitted this turn must land here before the next turn."
3. **`handoffs/`** — formal contracts, but only for handoffs already dispatched or actively-pending; a "ready for next dispatch" handoff is not a recognized handoff state, even though the procedure of pre-building one for post-compact resume is the standard manual practice.

When the conversation compacts, the conversation summary captures roughly what happened but loses the operational nuance of recent decisions: which verdicts the operator explicitly approved versus which the orchestrator inferred; which residuals the operator decided to defer versus which the operator has not been told about yet; which pre-built handoff is intended to fire next versus which is just a draft. The next session pays for that loss with either redundant verification (re-running expensive sweeps because no verdict survived in a structurally readable form), re-litigation of deferrals (asking the operator again about decisions already made), or lost residuals (work the operator chose to defer slipping out of the register).

The framework has no skill that owns the park-run ceremony. The orchestrator improvises it from memory each time, slightly differently each time, with no validator confirming completeness.

## Expected Behavior

When an operator signals an imminent context compaction, or the framework detects context-window pressure, the orchestrator should be able to invoke a single skill — working name `admin-park-run` — that produces a typed, schema-validated resume-readiness artifact alongside `state.md`. The artifact's contract should guarantee:

1. Every operator-approved verdict from the current run is captured by phase, verdict, approval timestamp, and source quote.
2. The next-phase handoff is pre-built on disk with `user_confirmation.proceed: false`, with a documented `operator_resume_cue` field stating the literal authorization the operator will give to dispatch it.
3. The open-items register enumerates every deferred, blocked, or known-issue item from the current run, grouped by category (launch-deferred, residual carried, warning flagged, framework seed authored, operator-decision-pending).
4. The `state.md` frontmatter is updated to `workflow_state: awaiting_operator_resume` with the next phase index, the next active skill placeholder, and a reference to the resume-readiness artifact.
5. The artifact's freshness is machine-checkable, so a hook or compact-boundary validator can refuse compaction (or warn loudly) if any active workspace lacks a resume-readiness artifact dated within the last N turns.

On resume, the next session — whether a continued agent or a fresh agent picking up the workspace from summary-only context — has a single readable surface that says: "the operator parked here, this is what is green, this is what is pending, this is the next action."

## Violated Framework Intent

The framework's stated intent (per `framework-overview.md`) is that "each department [skill] knows its craft, follows a playbook, and hands its work to the next department automatically." Handoffs are the framework's mechanism for guaranteeing skill-to-skill contract continuity. The framework has not yet extended that posture to **agent-to-agent contract continuity across a session boundary** — the case where the next "skill" reading the prior contract is a future instance of the same orchestrator, or a fresh agent inheriting the workspace.

A second violated intent is the framework's "make illegal states unrepresentable" posture (a principle of orchestrator discipline visible across `_principles/*` and reinforced by enforcement hooks). When the orchestrator must manually copy in-memory decisions to disk on a discretionary schedule, the illegal state — compacting with unwritten verdicts — is fully representable. Only orchestrator vigilance prevents it.

A third violated intent is the framework's verification-cadence doctrine, which holds that defects should be caught at the earliest phase where detection is possible. The defect class "decisions lost at compaction" is detectable at the moment-before-compaction, when the orchestrator still holds the in-memory state. The framework's current cadence has no phase or skill for the moment-before-compaction, so the defect class is detectable only retrospectively — after the next session pays the cost.

## Why This Is Framework-Owned

The defect is in the framework's skill catalog, the schema inventory, the orchestrator runbook, and the hook surface. A consumer project cannot fix this from inside its own scope:

- The skill catalog under `/.claude/skills/` is the framework's enumeration of what skills are dispatchable. No `admin-park-run` or equivalent skill exists. A consumer project cannot author a skill that downstream blueprints would automatically recognize.
- The schema inventory under `/.claude/schemas/` defines the typed artifact classes the framework knows how to validate. No `park-state-v1` or equivalent schema exists. A consumer project cannot extend the schema inventory.
- The orchestrator runbook under `/.claude/workflow/orchestrator/` defines the orchestrator's documented procedures. None of those procedures own the park-run ceremony. A consumer project cannot extend the runbook.
- Hook validation under `/.claude/hooks/` enforces framework contracts at relevant boundaries. No hook fires at a compact boundary because the boundary itself is not a framework-named event. A consumer project cannot author a hook that fires at a framework boundary the framework has not declared.

A consumer project can — and the witness project repeatedly did — improvise a parallel procedure. That procedure is invisible to other consumer projects, brittle against orchestrator vigilance, and adds maintenance load that the framework was supposed to absorb.

## Broken Systemic Contract

The framework's existing contract inventory includes:

- **Handoffs** (`handoff-v1`) — skill-to-skill machine contracts, intra-session
- **`state.md`** — orchestrator-to-self running diary, intra-session, no schema
- **`corrections.md`** (`COR-N`) — cross-run learning, retrospective
- **Approval Log** in `state.md` — operator authorizations within a run, prose
- **Checkpoints** in handoffs — gates that block phase advancement until operator approves

What is missing is a contract that survives the session boundary. None of the above is designed for it:

- Handoffs are skill-to-skill, not agent-to-agent. A handoff with `proceed: false` is closest in shape but is not declared as a resume-readiness marker.
- `state.md` is unstructured. A future agent reading the summary plus `state.md` has no schema-guaranteed surface to enumerate "last green verdicts" or "open items deferred."
- `corrections.md` is cross-run; a resume-readiness artifact is intra-run, at the session boundary.
- The Approval Log enumerates operator authorizations but is human prose, not enumerable by a future agent's tools.
- Checkpoints gate advancement; they do not represent a parked-in-good-order state.

Between these surfaces, there is a gap. The result is that the park-run wrap-up is an orchestrator-judgment moment with no machine contract. Downstream session continuity fails silently:

- A future agent reading the conversation summary has no canonical place to look for "what is resume-ready" versus "what was lost in summarization."
- A consumer-project operator cannot inspect a single artifact and know what is parked safely versus what is at risk.
- A framework hook cannot warn at the compact boundary because the boundary itself is not a typed event.

## Scope Of The Framework Problem

In scope:

- A new skill under `/.claude/skills/` (working name `admin-park-run`, or shorter `admin-park`, per the framework's `[prefix]-[name]` skill-naming convention with `admin` as the orchestrator-discipline prefix) that owns the park-run ceremony as a deterministic checklist: audit in-memory-vs-disk divergences, confirm the next handoff is pre-built with `proceed: false`, write or update the resume-readiness artifact, update `state.md` frontmatter, return a structured summary of what is resume-ready. The skill name deliberately avoids the word `compact` so it does not collide with the Claude Code harness event of the same name.
- A new typed schema (working name `park-state-v1`) under `/.claude/schemas/` defining the resume-readiness artifact's required fields: `prepared_at`, `last_green_verdicts[]`, `next_phase_handoff_path`, `next_phase_dispatch_cue`, `open_items_register[]` grouped by category, `operator_authorizations_carried_forward[]`, `mini_blueprints_completed[]`, `session_id_at_prep`.
- A canonical storage location for the artifact under `/.spec/<workspace>/orchestrator/` parallel to `state.md` and `handoffs/`.
- A hook (or compact-boundary validator) that warns when any active workspace lacks a resume-readiness artifact dated within the last N turns at the compact event, and that warns when a handoff in `handoffs/` is checkpoint-pending but `user_confirmation.proceed: true` (which would auto-fire on resume — wrong).
- A vocabulary clarification in `concepts.md` and `llm-context.md` distinguishing this artifact class from existing contract types (handoff, checkpoint, correction, approval-log entry).
- A runbook update in `/.claude/workflow/orchestrator/` documenting when the orchestrator should invoke the new skill (operator signals imminent compaction, framework signals context-window pressure, explicit `/compact` boundary) and what the agent's documented read order is on resume.

Out of scope:

- Auto-resume. The new artifact makes resume cheap, not automatic. The operator still gives the dispatch authorization on the new session's first turn.
- Cross-session memory beyond what fits in summary plus on-disk state. Solving the broader context-window problem is a separate concern.
- Detecting that the operator wants to compact. That signal comes from the operator (or the CLI), not from the framework predicting it.
- Replacing existing contract surfaces. Compact-prep adds; it does not subsume handoffs, `state.md`, `corrections.md`, the Approval Log, or checkpoints.
- Finalizing the name of the artifact class and the skill. The working names in this seed are `admin-park-run` (skill) and `park-state-v1` (schema), chosen to honor the framework's `[prefix]-[name]` skill-naming convention and to avoid collision with the Claude Code harness `compact` event word. The consult phase should challenge those working names against framework vocabulary (resume-readiness, session-boundary, parked-state, orchestrator-checkpoint, workspace-pause) and pick what fits the framework's voice.

## Recommended Direction

Treat this as a `consult-issue` candidate. The framework anchors to read first during consult are `framework-overview.md`, the existing skill catalog under `/.claude/skills/`, `handoff-schema.md`, the schema inventory under `/.claude/schemas/`, the orchestrator runbook under `/.claude/workflow/orchestrator/`, and the existing hook inventory under `/.claude/hooks/`. The consult should answer five questions before implementation planning:

1. **Skill shape.** Is the new skill a one-shot ceremony (invoked once when ready to compact) or a continuous discipline (the orchestrator runs a lightweight version after every phase verdict to keep the artifact always-fresh)? A continuous-discipline shape makes the artifact cheap to read at any boundary; a one-shot shape concentrates the work at a named event.
2. **Schema shape.** Is the resume-readiness artifact a single typed file at a canonical path, or a typed sub-block within `state.md`, or both (artifact-by-reference from `state.md`)? Sibling-file is the strongest contract; embedded sub-block keeps everything in one place.
3. **Hook enforcement.** Is the validation a soft warning (orchestrator sees a reminder before compacting), a hard block (compact is rejected if any active workspace lacks a fresh artifact), or both at different severities?
4. **Relationship to existing surfaces.** What is the canonical pattern for "the pre-built next handoff" — is it referenced from the resume-readiness artifact, embedded into it, or both? The existing manual practice writes a separate handoff JSON with `proceed: false`; the consult should decide whether that practice is canonized or absorbed.
5. **Resume-side contract.** What does the framework guarantee a future agent on resume? Is there a documented expectation that the agent's first action on resume is to read the resume-readiness artifact, before reading the conversation summary or `state.md`?

## Acceptance Criteria

The framework change is accepted when:

1. An orchestrator can invoke one skill to produce a typed resume-readiness artifact at a canonical path, with no manual file-writing or improvisation required.
2. The artifact validates against a published schema (`park-state-v1` or the equivalent finalized name), and the schema enumerates all fields required for cheap, unambiguous resume.
3. A new agent (different session, summary-only context) can read the resume-readiness artifact alone and know: which verdicts are operator-approved, which handoff to dispatch next, what cue the operator will give to authorize dispatch, what items are deferred-with-tracking, what operator authorizations carry forward.
4. The framework documentation (`concepts.md`, `framework-overview.md`, `llm-context.md`) is updated to name the new artifact class and explain how it relates to handoffs, checkpoints, corrections, and the Approval Log.
5. A worked example in a blueprint demonstrates the round-trip: a long blueprint reaches mid-run state, the orchestrator invokes `admin-park-run`, the conversation compacts, a fresh agent picks up the workspace from summary-only context, reads the resume-readiness artifact, and dispatches the next phase as a single action.
6. A hook fires at the compact boundary (or at a defined proxy event) and at minimum warns when any active workspace lacks a fresh resume-readiness artifact.
7. The orchestrator runbook documents the on-resume read order so a future agent's first action is to consult the resume-readiness artifact before the conversation summary.

## Constraints And Exclusions

- Do not break existing workflows. Blueprints that never invoke the new skill continue to behave identically. The skill is opt-in for the operator and the orchestrator.
- Do not subsume existing surfaces. Handoffs remain skill-to-skill contracts; `state.md` remains the orchestrator running diary; `corrections.md` remains cross-run learning. The resume-readiness artifact is an additional surface, not a replacement.
- Do not require consumer-project changes to existing blueprints to benefit from the new primitive. A blueprint that never reaches a compact boundary should behave identically before and after this change.
- Do not auto-dispatch on resume. The operator's authorization to dispatch the next phase on resume remains explicit and must come through the chat interface, not be inferred from the artifact's existence.
- Do not invent a new mode. This is an orchestrator-discipline surface, not an execution mode. `mode` remains `blueprint` or `direct`.
- Do not collapse this primitive into the existing handoff schema. A pre-built next handoff is one input to the resume-readiness artifact; the artifact carries other inputs (open-items register, carried authorizations, last green verdicts) that the handoff schema is not designed to hold.

## Sanitized Evidence Summary

A consumer project running a multi-phase blueprint reached a deliberate operator-initiated context compaction late in the run. Prior to compaction the orchestrator had accumulated a substantial set of in-memory operational state: explicit operator-approved verdicts for multiple completed phases, an operator-authorized deferral of one launch-credential class, an operator-authorized advance past a phase that landed in a partial-pass posture, a remediation mini-blueprint result with multiple defect-class verdicts, a fresh validation cycle with a green-light verdict, a register of more than ten deferred-with-tracking items across four categories, and the next-phase handoff in pre-built draft form. None of those artifacts were captured by any framework-typed surface; all were captured by orchestrator-improvised additions to `state.md` plus a manually-written next-phase handoff JSON with `user_confirmation.proceed: false`. The improvisation worked because the orchestrator was deliberate about it that session. The improvisation has no framework guarantee that it will work for the next consumer project, for a fresh agent picking up the workspace, or for a less deliberate orchestrator. The defect class is "session-boundary discipline is orchestrator-vigilance-enforced where it should be machine-enforced."

The witness procedure that worked, abstracted from the consumer-project specifics:

1. The orchestrator wrote the latest phase verdict into `state.md`, including operator-approval timestamp and source quote.
2. The orchestrator added an "Open Items Heading Into Phase N" section to `state.md`, grouped by category, with every deferred-with-tracking item listed.
3. The orchestrator wrote a new next-phase handoff JSON to `handoffs/` with all required inputs, all carry-forward verdicts, and `user_confirmation.proceed: false`.
4. The orchestrator updated `state.md` frontmatter to `workflow_state: awaiting_operator_resume`, set the next phase index and name, and named the pre-built handoff path.
5. The orchestrator emitted a short structured wrap-up message to the operator naming what was persisted, what would survive compaction, and what cue the operator should give to dispatch on resume.

That five-step procedure is exactly the deterministic checklist the proposed skill should encode. None of those steps required orchestrator judgment that a typed schema and a deterministic skill could not encode.

## Framework Context Anchors

### Skills

- `/.claude/skills/` — current skill catalog; no `admin-park-run` or equivalent skill present
- `/.claude/skills/admin-design-mini-blueprint/SKILL.md` — closest neighbor in the admin- skill family; designs intra-run remediation plans, not session-boundary artifacts

### Documentation

- `/.claude/docs/framework-overview.md` — declares the skill-to-skill handoff intent; does not extend it to agent-to-agent session-boundary handoff
- `/.claude/docs/concepts.md` — current vocabulary (handoff, checkpoint, correction, approval); no session-boundary artifact vocabulary
- `/.claude/docs/llm-context.md` — agent-facing quick reference; no park-run entry
- `/.claude/docs/architecture.md` — declares `/.spec/` mutable runtime state ownership model; the resume-readiness artifact lives under this ownership

### Workflow

- `/.claude/workflow/orchestrator/startup.md` — defines what the orchestrator reads at session start; if `admin-park-run` ships, this is the canonical place to document the on-resume read order
- `/.claude/workflow/orchestrator/state-and-modes.md` — current state surface; the resume-readiness artifact is either a sibling here or a typed sub-block of `state.md`
- `/.claude/workflow/orchestrator/handoff-schema.md` — current handoff contract; the pre-built-next-handoff pattern is adjacent and may need a recognized state field

### Principles

- `_principles/*` (any principle articulating "make illegal states unrepresentable" or "machine-enforced contracts over orchestrator discipline") — to be consulted for the prevailing posture before drafting the artifact shape

### Hooks

- `/.claude/hooks/` — current hook inventory; no compact-boundary or pre-compact hook present

### Root Artifacts

- `/.claude/schemas/` — current schema inventory; `park-state-v1` (working name) would join this inventory

## Doc/Code Tensions

`framework-overview.md` describes the handoff as the machine-enforced contract carrying everything one phase needs to deliver to the next. The contract is framed as skill-to-skill within a single session. A future agent picking up the workspace from summary-only context after compaction is, in effect, the next "skill" reading the previous handoff — but the framework does not name this case or document any contract for it. The tension is between the documented hand-off-to-next intent (machine-enforced) and the actual session-boundary case (orchestrator-discipline-enforced).

`startup.md` documents what the orchestrator reads at session start — `state.md`, `corrections.md`, the active blueprint definition. None of those is a resume-readiness artifact; the orchestrator on resume reads the conversation summary plus those existing surfaces and infers the resume action. The tension is in the read order itself: the framework's documented startup read order is not optimized for "this is a long-running blueprint resuming after compaction; read the parked-state artifact first."

`concepts.md` enumerates Handoff, Checkpoint, Deterministic verification, Verification phase, Shared deliverable, and Verification gate script. The vocabulary covers intra-session contracts and cross-run learning but does not name the session-boundary case. The tension is in the vocabulary itself: the framework has not named the artifact class, which makes documentation, hooks, schemas, and skills all unable to refer to it consistently.

`handoff-schema.md` documents `handoff-v1` and its enforcement hooks. The existing pattern of "pre-built next handoff with `user_confirmation.proceed: false`" is a contract idiom that consumer projects have adopted as a de facto park-run primitive, but the schema itself does not declare a "pre-built awaiting next-session dispatch" state, nor does any hook enforce that idiom. The tension is between the de facto practice (which is widespread and works) and the framework's lack of a documented status field that would make the practice machine-enforceable.
