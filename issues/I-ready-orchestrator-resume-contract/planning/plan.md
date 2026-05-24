# Planning Brief — Orchestrator Resume Contract

## User Intent Snapshot

**Requested change**

Add a first-class framework primitive that turns post-compaction session resume from an orchestrator-discipline ceremony into a machine-enforced contract. The seed asks for a new `admin`-prefix skill, a typed schema, a canonical storage location, hook validation at the compact boundary, vocabulary in `concepts.md`/`llm-context.md`, and a runbook update in `.claude/workflow/orchestrator/` covering when to invoke the skill and what the agent's read order is on resume.

**Outcome sought**

A consumer-project operator running a multi-phase blueprint can invoke one skill before context compaction and the next session — whether a continued agent or a fresh agent picking up the workspace from summary-only context — can dispatch the next phase as a single operator-authorized action without redoing verification, re-litigating deferrals, or reconstructing operator authorizations from the conversation summary.

**Why this matters now**

A consumer project reached a deliberate operator-initiated compaction late in a long run with substantial in-memory operational state: explicit per-phase verdicts, an authorized credential-class deferral, an authorized partial-pass advance, a remediation mini-blueprint result, a green validation cycle, more than ten deferred-with-tracking items across four categories, and a pre-built next-phase handoff with `proceed: false`. None of that was captured by any framework-typed surface; the orchestrator improvised an additive procedure into `state.md` plus a hand-written handoff JSON. The procedure worked only because the orchestrator was deliberate that session. A less deliberate orchestrator, a fresh agent picking up the workspace, or a different consumer project receives no equivalent framework guarantee.

**Constraints and exclusions**

- Do not break existing workflows. Blueprints that never invoke the new skill must behave identically. The skill is opt-in for the operator and the orchestrator.
- Do not subsume existing surfaces. `handoff-v1` remains skill-to-skill. `state.md` remains the orchestrator running diary. `corrections.md` remains cross-run learning. The Approval Log remains prose. Checkpoints remain advancement gates.
- Do not require consumer-project changes to existing blueprints to benefit from the new primitive. A blueprint that never reaches a compact boundary should behave identically before and after this change.
- Do not auto-dispatch on resume. The operator's authorization to dispatch the next phase remains explicit and must come through the chat interface, not be inferred from artifact existence.
- Do not invent a new `mode`. `mode` remains `blueprint` or `direct`.
- Do not collapse this primitive into `handoff-v1`. A pre-built next handoff is one input to the resume-readiness artifact; the artifact also carries an open-items register, carried authorizations, last green verdicts, and a documented resume cue that the handoff schema is not designed to hold.

**Decision trigger**

The planning phase is complete when both consultants have written substantive independent positions plus substantive rebuttal addendums against five named forks: skill shape (one-shot vs continuous), schema shape (sibling file vs sub-block of `state.md` vs both), hook enforcement severity (soft warn vs hard block vs both), relationship between the pre-built next handoff and the resume-readiness artifact (reference vs embed vs both), and the resume-side read-order contract documented in `startup.md`. The synthesis judges those five forks, finalizes the skill name and the schema name against the framework vocabulary, and ships an implementation-grade checklist.

- **Phase Contracts refresh.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Until the runtime owner lands, `.claude/workspaces/global/blueprints/_template.md` carries an advisory row for resumed phase startup / compact boundary with `reason_blocking_not_owned: owner created by issue P-draft-orchestrator-resume-contract. Promotion criterion: Runtime owner lands when resume-state persistence and compact-boundary validation are wired into the orchestrator hook path.`. On promotion, the sibling implementer updates that row to blocking with `enforced_by: hook`, `blocks_at_kind: hook`, and evidence `.claude/hooks/validation/validate-orchestrator-work.ts`. If the row is missing or malformed, `contracts:verify` can fire: unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion. Meta-skill upkeep gate: meta-create-blueprint; meta-update-skill-subroutines.

## Scope

This is a framework-owned change. In scope:

1. A new `admin`-prefix skill under `.claude/skills/` that owns the resume-readiness ceremony as a deterministic checklist with no operator-judgment dependence.
2. A new typed schema under `.claude/schemas/` for the resume-readiness artifact, with required fields enumerating last green verdicts, the next-phase handoff path, a documented dispatch cue, an open-items register grouped by category, operator authorizations carried forward, completed mini-blueprints, and the session id at preparation time.
3. A canonical storage location for the artifact under `.spec/workspaces/<name>/orchestrator/` parallel to `state.md` and `handoffs/`.
4. Hook coverage: at minimum a soft warning surface that fires when an active workspace lacks a fresh resume-readiness artifact at compact-class events, plus an enforcement check that pre-built handoffs intended for resume carry `user_confirmation.proceed: false` so they do not auto-fire.
5. Vocabulary updates in `.claude/docs/concepts.md` and `.claude/docs/llm-context.md` distinguishing the new artifact class from handoffs, checkpoints, corrections, and the Approval Log.
6. Runbook updates under `.claude/workflow/orchestrator/` documenting when the orchestrator should invoke the new skill and what the agent's documented read order is on resume.
7. A worked round-trip example in a blueprint demonstrating: long run reaches mid-stream state, orchestrator invokes the new skill, conversation compacts, fresh agent picks up the workspace from summary-only context, reads the artifact, dispatches the next phase.

- Phase Contracts refresh: `.claude/workspaces/global/blueprints/_template.md` owns the advisory Phase Contracts row for resumed phase startup / compact boundary; promotion waits on `owner created by issue P-draft-orchestrator-resume-contract` with `Promotion criterion: Runtime owner lands when resume-state persistence and compact-boundary validation are wired into the orchestrator hook path.`

## Non-Goals

- Auto-resume. The artifact makes resume cheap, not automatic.
- Cross-session memory beyond what fits in the conversation summary plus on-disk state. Solving the broader context-window problem is a separate concern.
- Detecting that the operator wants to compact. That signal comes from the operator or the CLI, not from the framework predicting it.
- Replacing existing contract surfaces. The new primitive adds; it does not subsume.
- A new runtime `mode`. The new state belongs to workspace runtime state, not to mode.

## Deliverables

| Deliverable | Path | Owner Phase |
|---|---|---|
| New `admin`-prefix skill folder with `SKILL.md`, `kit/quickref.md`, optional scripts | `.claude/skills/<final-skill-name>/` | implementation |
| Resume-readiness typed schema | `.claude/schemas/<final-schema-name>.schema.yaml` | implementation |
| Reference-index row for the new skill, schema, and any new runbook file | `.claude/docs/reference-index.md` | implementation |
| Vocabulary entries in `concepts.md` and `llm-context.md` for the new artifact class | `.claude/docs/concepts.md`, `.claude/docs/llm-context.md` | implementation |
| Runbook documenting when to invoke the skill and the on-resume read order | `.claude/workflow/orchestrator/<final-runbook-name>.md` | implementation |
| Hook coverage for compact-class soft warning and pre-built-handoff enforcement | `.claude/hooks/<chosen-surface>/` | implementation |
| Worked example wiring the skill into a blueprint round-trip | blueprint under `.claude/workspaces/` plus example artifact under `.spec/workspaces/<example>/` | implementation |
| Framework-overview note explaining agent-to-agent session-boundary continuity | `.claude/docs/framework-overview.md` | implementation |

## Inputs Reviewed

- Imported seed report: `issues/P-draft-orchestrator-resume-contract.md`
- Framework reference index: `.claude/docs/reference-index.md`
- Framework agent quick reference: `.claude/docs/llm-context.md`
- Framework end-to-end overview: `.claude/docs/framework-overview.md`
- Framework concepts vocabulary: `.claude/docs/concepts.md`
- Orchestrator entry: `.claude/workflow/orchestrator.md`
- Orchestrator startup runbook: `.claude/workflow/orchestrator/startup.md`
- Orchestrator state-and-modes runbook: `.claude/workflow/orchestrator/state-and-modes.md`
- Orchestrator handoff schema: `.claude/workflow/orchestrator/handoff-schema.md`
- Orchestrator verification runbook: `.claude/workflow/orchestrator/verification.md`
- Workspace runtime state schema: `.claude/schemas/state-workspace.schema.yaml`
- Root activation sentinel schema: `.claude/schemas/state-root.schema.yaml`
- Workspace state template: `.claude/workflow/templates/workspace-state-template.md`
- Closest neighbor admin skill: `.claude/skills/admin-design-mini-blueprint/SKILL.md`
- Skill-shape contract: `.claude/workflow/skill-shape-contract.md`
- Naming convention doc: `.claude/docs/naming-convention.md`
- Existing hook surfaces inventory: `.claude/hooks/{pretool,posttool,userprompt,validation}/`

## Findings

**Vocabulary gap.** `concepts.md` enumerates Handoff, Checkpoint, Deterministic verification, Verification phase, Shared deliverable, and Verification gate script. None of these cover session-boundary state. `llm-context.md` describes the execution hierarchy and state structure but not what survives a compact boundary. `framework-overview.md` frames the handoff as machine-enforced contract carrying everything one phase needs to deliver to the next; the framing is skill-to-skill within a session, never agent-to-agent across a session boundary.

**State surface gap.** Workspace runtime state at `.spec/workspaces/<name>/orchestrator/state.md` has a typed frontmatter schema (`state-workspace.schema.yaml`) covering `mode`, `phase`, `active_agent`, `blocked`, `last_updated`, `active_batch`, `parallel_execution`, `last_parallel_group`. There is no `workflow_state` field that can express "awaiting operator resume," and no slot that references a resume-readiness artifact path. The body of `state.md` is freeform markdown by convention; the witness procedure smuggled an "Open Items Heading Into Phase N" section and an Approval Log in via prose.

**Handoff state gap.** `handoff-v1` carries `user_confirmation.proceed`. A pre-built handoff with `proceed: false` is the closest existing primitive to "ready for next dispatch on resume," but the schema does not declare that state. No hook detects "this handoff is pre-built and must not auto-fire on resume." A bug class — a pre-built handoff with `proceed: true` left on disk — would auto-fire on resume and is fully representable.

**Read-order gap.** `startup.md` documents the orchestrator's session-start read order: `config.md`, root `state.md`, workspace `state.md`, `corrections.md`, blueprint. There is no slot for a resume-readiness artifact, no documented behavior change when the workspace is in an awaiting-resume posture, and no defense against a stale summary inferring the next dispatch.

**Hook surface gap.** Existing hooks at `.claude/hooks/{pretool,posttool,userprompt,validation}/` cover invoke contracts, library injection, mode-source validation, parallel execution policy, and handoff validation. None fire at a compact-class event because the framework does not name that event. `userprompt-controls.ts` is the closest existing surface that could host a soft-warning rule keyed on operator messages.

**Skill-catalog gap.** No admin-prefix skill owns "session-boundary discipline." The closest neighbor `admin-design-mini-blueprint` designs a one-execution mini-blueprint plan and emits a log with a `## Phase Plan` YAML block; it is intra-run, not session-boundary. `admin-review-handoff` cross-checks deliverables before spawning the next phase; it is intra-session. `admin-project-status` reports current state; it is read-only.

**Schema-inventory gap.** `.claude/schemas/` carries `state-root`, `state-workspace`, `handoff`, `blueprint`, `agent`, `batch`, `skill`, `config`, and browser-related schemas. None of these covers a typed resume-readiness artifact. The framework's posture documented in `state-workspace.schema.yaml` is "make illegal states unrepresentable via typed frontmatter"; the resume-readiness artifact is missing from this posture.

**Doc/code tension.** `framework-overview.md` frames the handoff as carrying everything one phase needs to deliver to the next, machine-enforced. The actual session-boundary case is orchestrator-discipline-enforced. `startup.md` documents a session-start read order that is not optimized for "this is a long blueprint resuming after compaction; read the parked-state artifact first." `concepts.md` does not name the artifact class, which prevents documentation, hooks, schemas, and skills from referring to it consistently. `handoff-schema.md` documents `handoff-v1` and its enforcement hooks but does not declare a "pre-built awaiting next-session dispatch" state, nor does any hook enforce that idiom.

- **Merged Phase Contracts surface.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Until the runtime owner lands, `.claude/workspaces/global/blueprints/_template.md` carries an advisory row for resumed phase startup / compact boundary with `reason_blocking_not_owned: owner created by issue P-draft-orchestrator-resume-contract. Promotion criterion: Runtime owner lands when resume-state persistence and compact-boundary validation are wired into the orchestrator hook path.`. On promotion, the sibling implementer updates that row to blocking with `enforced_by: hook`, `blocks_at_kind: hook`, and evidence `.claude/hooks/validation/validate-orchestrator-work.ts`. If the row is missing or malformed, `contracts:verify` can fire: unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion. Meta-skill upkeep gate: meta-create-blueprint; meta-update-skill-subroutines.

## Decision Framing

Five real forks need consultant judgment before the synthesis is implementation-grade:

**Fork 1 — Skill shape.** Is the new skill a one-shot ceremony invoked once when ready to compact, or a continuous discipline that runs a lightweight rollup after every operator-approved verdict to keep the artifact always-fresh, or a hybrid? A continuous-discipline shape makes the artifact cheap to read at any boundary but duplicates the verification layer's role. A one-shot shape concentrates the work at a named event but leaves an in-memory-to-disk gap between operator approval and the next compact.

**Fork 2 — Schema shape.** Is the resume-readiness artifact a single typed sibling file at a canonical path under `.spec/workspaces/<name>/orchestrator/`, or a typed sub-block of the workspace `state.md` frontmatter, or both with the sibling file referenced from `state.md`? Sibling-file is the strongest contract but adds a file. Embedded sub-block keeps everything in one place but grows the workspace state schema and forces co-evolution.

**Fork 3 — Hook enforcement severity.** Is the validation a soft warning the orchestrator sees before compacting, a hard block that refuses compaction (or refuses the next session's first dispatch) when an active workspace lacks a fresh artifact, or both at different severities at different boundaries? Soft warning preserves operator override; hard block forecloses the failure mode at the cost of being annoying when the operator legitimately wants to compact without parking.

**Fork 4 — Pre-built handoff relationship.** Is the next-phase pre-built handoff referenced by path from the resume-readiness artifact, embedded into it as a sub-object, or both with embedding as the resume-side fallback? Reference-by-path canonizes the de-facto witness practice and keeps `handoff-v1` authoritative; embedding makes the artifact self-contained but duplicates schema surface.

**Fork 5 — Resume-side contract.** What does the framework guarantee a future agent on resume? Is there a documented expectation that the agent's first action on resume is to read the resume-readiness artifact, before the conversation summary or `state.md`? Does `startup.md` insert a new step keyed on a `workflow_state: awaiting_operator_resume` value? Does the orchestrator summarize the parked state to the operator before continuing?

- **Phase Contracts row shape.** The `enforced_by` / `blocks_at_kind` choice is constrained by `.claude/workflow/scripts/contracts-verify.ts` `CROSS_CHECK_MATRIX`; this issue uses `enforced_by: hook`, `blocks_at_kind: hook`, evidence `.claude/hooks/validation/validate-orchestrator-work.ts`, and meta-skill upkeep gate meta-create-blueprint; meta-update-skill-subroutines.

## Detailed Checklist

### Workstream A — Vocabulary and Documentation

- [ ] Add a `Workspace Pause State` (or the synthesized final name) row to `.claude/docs/concepts.md` with the meaning, contrast against Handoff, Checkpoint, Deterministic verification, Approval Log entry, and Correction.
- [ ] Extend `.claude/docs/llm-context.md` "State Structure" section with a one-paragraph entry for the new artifact and its canonical path.
- [ ] Add a "Session-Boundary Continuity" subsection to `.claude/docs/framework-overview.md` extending the documented handoff intent from skill-to-skill within a session to agent-to-agent across a session boundary.
- [ ] Update `.claude/docs/reference-index.md` `Skills`, `Schemas`, `Workflow`, and `Documentation` sections with the new artifacts.

### Workstream B — Schema Inventory

- [ ] Author the resume-readiness schema under `.claude/schemas/` with required fields enumerated in the seed (`prepared_at`, `last_green_verdicts[]`, `next_phase_handoff_path`, `next_phase_dispatch_cue`, `open_items_register[]` grouped by category, `operator_authorizations_carried_forward[]`, `mini_blueprints_completed[]`, `session_id_at_prep`), discriminated-union categories for the open-items register, and a `_schema_version` field matching existing conventions.
- [ ] Extend `.claude/schemas/state-workspace.schema.yaml` with a `workflow_state` field whose enum includes at least `active`, `awaiting_operator_resume`, and any other documented postures, and an optional `park_state_path` field referencing the resume-readiness artifact path.
- [ ] Decide (per Fork 4) whether `handoff-v1` gains a documented `pre_built` flag or an enum value on a status field; if so, extend `.claude/schemas/` and `handoff-schema.md`.

### Workstream C — Skill

- [ ] Finalize the skill name against `naming-convention.md` (controlled-verb posture, three-token budget, `[prefix]-[verb]-[object]` shape, no `compact` collision).
- [ ] Author the skill folder under `.claude/skills/<final-name>/` with `SKILL.md`, `kit/quickref.md`, and any required `scripts/`, matching the framework's existing admin-skill shape (`disable-model-invocation`, `context: fork`, `user-invocable`).
- [ ] Encode the five-step witness checklist as the skill's deterministic process, with halt codes for every recoverable failure.
- [ ] Register the skill in `.claude/workflow/skill-dependencies.yaml` if and only if the resolved skill emits a typed deliverable consumed by another skill; otherwise omit.

### Workstream D — Runbook

- [ ] Author or extend an orchestrator runbook under `.claude/workflow/orchestrator/` documenting when to invoke the new skill (operator signals imminent compaction, framework signals context-window pressure, explicit `/compact` boundary).
- [ ] Update `.claude/workflow/orchestrator/startup.md` `Session Resume Protocol` and `Resume Gate` to insert the resume-readiness artifact read at the documented position keyed on `workflow_state`.
- [ ] Update `.claude/workflow/orchestrator.md` `Runbook Trigger Map` with a new row for the compact-class trigger.

### Workstream E — Hook Surface

- [ ] Decide (per Fork 3) which hook surface owns the compact-class soft warning. The most likely surface is `.claude/hooks/userprompt/userprompt-controls.ts`.
- [ ] Decide whether the hard-block side fires at PreToolUse on the next session's first dispatch when `workflow_state: awaiting_operator_resume` but no fresh artifact exists.
- [ ] Add a `.claude/hooks/validation/` rule enforcing that any handoff written to disk with the synthesized `pre_built` marker carries `user_confirmation.proceed: false`.
- [ ] Add freshness validation: the artifact must reference the same session id as the last log entry, or otherwise be detectable as stale.

### Workstream F — Worked Example And Smoke

- [ ] Pick an existing or new blueprint and document a round-trip in a worked example: long run, operator-initiated park, compact, fresh agent resume, single-action dispatch.
- [ ] Author an acceptance harness (under the new skill's `kit/fixtures/` or under `.claude/hooks/tests/`) that walks the round-trip on fixture data and asserts the artifact validates, the read order succeeds, and the hook surface fires the documented warnings and blocks.

### Workstream G — Regression Surfaces

- [ ] Verify the new skill is opt-in: no existing blueprint, no existing skill, no existing hook gains a new mandatory dependency on the artifact.
- [ ] Verify `mode` remains `blueprint` or `direct` and the new `workflow_state` field does not leak into `mode`.
- [ ] Verify the existing `Resume Gate` step ("If state and blueprint disagree, repair `state.md` before spawning anything") still wins when the resume-readiness artifact is stale.
- [ ] Verify no existing skill reads `state.md` body sections directly; if any do, surface the dependency and decide whether the new artifact captures the same data without breaking that reader.

## Acceptance Criteria

1. An orchestrator can invoke one skill to produce a typed resume-readiness artifact at a canonical path with no manual file-writing or improvisation required.
2. The artifact validates against a published schema, and the schema enumerates every field required for cheap, unambiguous resume.
3. A new agent in a different session with summary-only context can read the resume-readiness artifact alone and know: which verdicts are operator-approved, which handoff to dispatch next, what cue the operator will give to authorize dispatch, what items are deferred-with-tracking, what operator authorizations carry forward.
4. Framework documentation (`concepts.md`, `framework-overview.md`, `llm-context.md`, the relevant runbook) names the new artifact class and explains its relationship to handoffs, checkpoints, corrections, and the Approval Log.
5. A worked example in a blueprint demonstrates a round-trip: long blueprint reaches mid-run state, orchestrator invokes the new skill, conversation compacts, a fresh agent picks up from summary-only context, reads the artifact, and dispatches the next phase as a single operator-authorized action.
6. A hook fires at a documented proxy event (compact-class operator message, next-session first dispatch, or both) and at minimum warns when any active workspace lacks a fresh resume-readiness artifact. A hook enforces that pre-built handoffs intended for resume carry `user_confirmation.proceed: false`.
7. The orchestrator runbook documents the on-resume read order so a future agent's first action — when `workflow_state` signals an awaiting-resume posture — is to consult the resume-readiness artifact before the conversation summary.
8. The reference index has been updated to surface the new skill, the new schema, and any new runbook file under the appropriate sections.

- Phase Contracts refresh acceptance: `contracts:verify` passes with the advisory row in place now, then with a blocking row after promotion using `enforced_by: hook`, `blocks_at_kind: hook`, evidence `.claude/hooks/validation/validate-orchestrator-work.ts`, and meta-skill upkeep gate meta-create-blueprint; meta-update-skill-subroutines.

## Done Means

- All five forks in `## Decision Framing` are resolved through the consult workflow's exactly-one-rebuttal round and the synthesis judges them against host-codebase fit and the six review lenses.
- Implementation plan workstreams in `## Detailed Checklist` are realized in code with the rename-on-merge and reference-index audit honored.
- Acceptance criteria pass via the worked example and the new acceptance harness.
- The framework's docs, schemas, hooks, runbook, and skill catalog refer to the new artifact class by one finalized name, with no orphaned references to the working names `admin-park-run` or `park-state-v1`.

- Phase Contracts refresh done means: the relevant planning and Claude consultant surfaces name `.claude/workspaces/global/blueprints/_template.md`, resumed phase startup / compact boundary, `enforced_by: hook`, `blocks_at_kind: hook`, evidence `.claude/hooks/validation/validate-orchestrator-work.ts`, and meta-skill upkeep gate meta-create-blueprint; meta-update-skill-subroutines.

## Framework Anchors

### Skills

- `.claude/skills/admin-design-mini-blueprint/SKILL.md` — closest neighbor admin-prefix skill; one-shot transient mini-blueprint planner. Sets the precedent for `disable-model-invocation`, `context: fork`, `user-invocable`, log-typed deliverable, and explicit halt codes.
- `.claude/skills/admin-review-handoff/` — intra-session cross-check before spawning the next phase. Establishes the pattern of admin-prefix skills owning orchestrator discipline rather than producing user-facing artifacts.
- `.claude/skills/admin-project-status/` — read-only state reporter; precedent for an admin skill reading state without mutating it.
- `.claude/skills/_principles/` — to be consulted for the prevailing posture on machine-enforced contracts over orchestrator discipline.

### Documentation

- `.claude/docs/framework-overview.md` — declares the skill-to-skill handoff intent; does not extend it to agent-to-agent session-boundary handoff. Target for the new "Session-Boundary Continuity" subsection.
- `.claude/docs/concepts.md` — current vocabulary table (Handoff, Checkpoint, Deterministic verification, Verification phase, Shared deliverable, Verification gate script). Target for the new artifact-class row.
- `.claude/docs/llm-context.md` — agent-facing quick reference. Target for the new "State Structure" entry.
- `.claude/docs/reference-index.md` — required first lookup surface; target for new rows in `Skills`, `Schemas`, `Workflow`, and `Documentation`.
- `.claude/docs/naming-convention.md` — verb-first three-token skill name shape with controlled-verb list. Target of the skill-name-finalization decision.
- `.claude/docs/architecture.md` — declares `.spec/` runtime state ownership; the resume-readiness artifact lives under this ownership.

### Workflow

- `.claude/workflow/orchestrator.md` — main orchestrator entry with the runbook trigger map; target for the new compact-class trigger row.
- `.claude/workflow/orchestrator/startup.md` — current session-start read order; target for the on-resume read-order insertion and for the new `workflow_state`-keyed branch in `Session Resume Protocol` and `Resume Gate`.
- `.claude/workflow/orchestrator/state-and-modes.md` — current state surface contract; target for the documented relationship between the new artifact and `state.md`, plus the new `workflow_state` field.
- `.claude/workflow/orchestrator/handoff-schema.md` — current handoff contract; target for the optional `pre_built` marker if Fork 4 lands that way, and for the documented "pre-built awaiting next-session dispatch" state.
- `.claude/workflow/orchestrator/verification.md` — current verification layer; reference for the boundary between deterministic deliverable verification and resume-readiness validation.
- `.claude/workflow/skill-shape-contract.md` — durable shape contract for `SKILL.md`; reference for the new skill's structure.
- `.claude/workflow/templates/workspace-state-template.md` — template for workspace runtime state; may need an additive seed for the new field.

### Principles

- `.claude/skills/_principles/principles-meta.md` — meta-skill creation and maintenance standards; reference for the new admin-prefix skill's authoring posture.

### Root Artifacts

- `.claude/schemas/state-workspace.schema.yaml` — workspace runtime state schema; target for the new `workflow_state` field and the optional `park_state_path` reference.
- `.claude/schemas/state-root.schema.yaml` — root activation sentinel schema; not a direct target but a reference for the schema authoring style.
- `.claude/hooks/userprompt/userprompt-controls.ts` — current user-prompt hook; candidate surface for the compact-class soft warning.
- `.claude/hooks/validation/` — current validation rules; candidate surface for the pre-built-handoff enforcement check.

## Doc/Code Tensions

- `.claude/docs/framework-overview.md` describes the handoff as the machine-enforced contract carrying everything one phase needs to deliver to the next, framed as skill-to-skill within a session. A future agent picking up the workspace from summary-only context after compaction is, in effect, the next "skill" reading the previous handoff, but the framework does not name this case or document any contract for it. Tension: documented hand-off-to-next intent (machine-enforced) vs the actual session-boundary case (orchestrator-discipline-enforced).
- `.claude/workflow/orchestrator/startup.md` documents the orchestrator's session-start read order — `config.md`, root `state.md`, workspace `state.md`, `corrections.md`, blueprint. None of these is a resume-readiness artifact; on resume, the orchestrator reads the conversation summary plus those existing surfaces and infers the resume action. Tension: documented read order is not optimized for the long-blueprint-resuming-after-compaction case.
- `.claude/docs/concepts.md` enumerates Handoff, Checkpoint, Deterministic verification, Verification phase, Shared deliverable, and Verification gate script. The vocabulary covers intra-session contracts and cross-run learning but does not name the session-boundary case. Tension: the framework has not named the artifact class, which prevents docs, hooks, schemas, and skills from referring to it consistently.
- `.claude/workflow/orchestrator/handoff-schema.md` documents `handoff-v1` and its enforcement hooks. The de-facto pattern of "pre-built next handoff with `user_confirmation.proceed: false`" has been adopted by consumer projects as a park-run primitive, but the schema does not declare a "pre-built awaiting next-session dispatch" state, nor does any hook enforce that idiom. A pre-built handoff with `proceed: true` left on disk would auto-fire on resume and is fully representable. Tension: de-facto practice vs lack of a documented status field that would make the practice machine-enforceable.
- `.claude/schemas/state-workspace.schema.yaml` enumerates `mode`, `phase`, `active_agent`, `blocked`, `last_updated`, `active_batch`, `parallel_execution`, `last_parallel_group`. It does not carry a `workflow_state` field that can express "awaiting operator resume," and does not declare a slot referencing a resume-readiness artifact path. Tension: the framework's stated "make illegal states unrepresentable" posture is fully expressed for parallel execution and batching, but not for session-boundary discipline.

## Addendum Log

- 2026-05-20 — Imported from seed report `issues/P-draft-orchestrator-resume-contract.md`; phase brief seeded from the report's User Intent Snapshot, Observed Symptom, Expected Behavior, Violated Framework Intent, Broken Systemic Contract, Recommended Direction, Acceptance Criteria, Constraints And Exclusions, Sanitized Evidence Summary, Framework Context Anchors, and Doc/Code Tensions sections.

- 2026-05-22: Refreshed by `I-ready-refresh-sibling-plans` against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Updated intent, scope, findings, decision framing, acceptance criteria, done means, and Claude planning position; Claude rebuttal reset for a fresh peer pass.

