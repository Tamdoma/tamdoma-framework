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

The planning phase is complete when both consultants have written substantive independent positions plus substantive rebuttal addendums against the five named forks (skill shape, schema shape, hook enforcement severity, pre-built handoff relationship, resume-side read-order contract), and the synthesis lands those five forks, finalizes the skill name and schema name against the framework vocabulary, and ships an implementation-grade checklist. **Status: complete.** All five forks are resolved by merged synthesis; see `## Judge Synthesis` and `## Decision` below.

- **Phase Contracts refresh.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Until the runtime owner lands, `.claude/workspaces/global/blueprints/_template.md` carries an advisory row for resumed phase startup / compact boundary with `reason_blocking_not_owned: owner created by issue P-draft-orchestrator-resume-contract. Promotion criterion: Runtime owner lands when resume-state persistence and compact-boundary validation are wired into the orchestrator hook path.`. On promotion, the sibling implementer updates that row to blocking with `enforced_by: hook`, `blocks_at_kind: hook`, and evidence `.claude/hooks/validation/validate-orchestrator-work.ts`. The advisory row is promoted to blocking in the **same implementation change** that lands the hook evidence and the `workflow_state` schema declaration; that single change is treated as one atomic plan-of-record. If the row is missing or malformed, `contracts:verify` can fire: unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion. Meta-skill upkeep gate: meta-create-blueprint; meta-update-skill-subroutines.

## Scope

This is a framework-owned change. In scope:

1. A new `admin`-prefix skill `admin-create-resume-state` under `.claude/skills/` that owns the resume-readiness ceremony as a deterministic, idempotent one-shot. Rerunning replaces the current resume-state artifact with a fresher one rather than accumulating parallel files.
2. A new typed schema `.claude/schemas/resume-state.schema.yaml` for the **Workspace Resume State** artifact. Required fields enumerate `prepared_at`, `session_id_at_prep`, source workspace state timestamp or hash, `last_green_verdicts[]`, `next_phase_handoff_path`, a next-phase-handoff digest or target summary, `next_phase_dispatch_cue`, `open_items_register[]` (discriminated-union categories), `operator_authorizations_carried_forward[]`, `mini_blueprints_completed[]`, plus a `_schema_version` field matching existing conventions.
3. A canonical storage location for the artifact at `.spec/workspaces/<workspace>/orchestrator/resume-state.md`, parallel to `state.md` and `handoffs/`. The artifact uses typed YAML frontmatter plus a short human-readable body.
4. Workspace state schema extension: `.claude/schemas/state-workspace.schema.yaml` gains `workflow_state` (enum: `active | awaiting_operator_resume`, plus any other documented postures already recognized by `validate-state-transition.ts`) and `resume_state_path` (nullable string referencing the resume-readiness artifact path). This repair lands in or before the same change that promotes the Phase Contracts row, closing the live drift where `validate-state-transition.ts` already reads `workflow_state` while the schema does not declare it.
5. Hook coverage at two distinct severities at two distinct boundaries:
   - **Soft warning** at compact-class boundaries — surfaced in `.claude/hooks/userprompt/userprompt-controls.ts`, fires on explicit compact-class operator language when the active workspace is not already in `workflow_state: awaiting_operator_resume` with a fresh resume-state artifact. Ships in the same change as the hard block but is **not** named in the Phase Contracts row's `evidence` literal.
   - **Hard block** at the resume-dispatch boundary — surfaced in `.claude/hooks/validation/validate-orchestrator-work.ts`. The hook's current responsibility is Write/Edit path ownership; the implementation **extends** that surface so the same named file enforces resume-dispatch validation. Blocks the next skill dispatch when `workflow_state: awaiting_operator_resume` and any of: `resume_state_path` missing, schema-invalid, stale against state evidence, or referencing a parked next-phase handoff candidate that is immediately invokable (`user_confirmation.proceed: true`). This validator file is the **sole** `evidence` literal on the Phase Contracts row.
6. Vocabulary updates in `.claude/docs/concepts.md` (new **Workspace Resume State** row, contrasted against Handoff, Checkpoint, Deterministic verification, Approval Log, Correction, Operator invariant) and `.claude/docs/llm-context.md` (State Structure addition).
7. Runbook updates under `.claude/workflow/orchestrator/` documenting when to invoke the skill (operator signals compaction, framework signals context-window pressure, explicit `/compact` boundary) and the on-resume read order: when `workflow_state: awaiting_operator_resume`, the orchestrator reads `resume_state_path` immediately after workspace `state.md`, summarizes the parked state to the operator, and waits for the documented dispatch cue before finalizing the parked handoff for invocation.
8. Reference-by-path treatment of the parked next-phase handoff. The resume-state artifact records the handoff path **plus a digest or target-summary** for stale detection; it does **not** embed the full handoff. `handoff-v1` remains the single invoke authority.
9. A worked round-trip example in a blueprint demonstrating: long run reaches mid-stream state, orchestrator invokes the new skill, conversation compacts, fresh agent picks up the workspace from summary-only context, reads the artifact, dispatches the next phase as a single operator-authorized action.
10. Acceptance fixtures covering: clean park/resume path, missing artifact, stale artifact (timestamp, hash, session id mismatch, handoff digest drift), invalid schema, missing next handoff, parked handoff with unsafe `proceed: true`, and operator-authorized final dispatch.

- Phase Contracts refresh: `.claude/workspaces/global/blueprints/_template.md` owns the advisory Phase Contracts row for resumed phase startup / compact boundary; promotion waits on `owner created by issue P-draft-orchestrator-resume-contract` with `Promotion criterion: Runtime owner lands when resume-state persistence and compact-boundary validation are wired into the orchestrator hook path.` The advisory row is promoted to blocking in the same implementation change that lands the hook evidence and `workflow_state` schema declaration.

## Non-Goals

- Auto-resume. The artifact makes resume cheap, not automatic.
- Cross-session memory beyond what fits in the conversation summary plus on-disk state. Solving the broader context-window problem is a separate concern.
- Detecting that the operator wants to compact. That signal comes from the operator or the CLI, not from the framework predicting it; the soft-warning hook is heuristic, not a safety gate.
- Replacing existing contract surfaces. The new primitive adds; it does not subsume.
- A new runtime `mode`. The new state belongs to workspace runtime state via `workflow_state`, not to `mode`.
- Continuous every-phase bookkeeping. The skill is one-shot at park boundaries; continuous refresh would duplicate the verification layer, checkpoint gates, pending-log discipline, and handoff validation already owned elsewhere.
- A general project-status reporter, checkpoint resolver, handoff reviewer, or mini-blueprint designer. The skill must only create or refresh the resume-state artifact.

## Deliverables

| Deliverable | Path | Owner Phase |
|---|---|---|
| `admin-create-resume-state` skill folder with `SKILL.md`, `kit/quickref.md`, optional scripts | `.claude/skills/admin-create-resume-state/` | implementation |
| Resume-state typed schema | `.claude/schemas/resume-state.schema.yaml` | implementation |
| Workspace state schema extension for `workflow_state` + `resume_state_path` | `.claude/schemas/state-workspace.schema.yaml` | implementation |
| Workspace state template seed for the new fields | `.claude/workflow/templates/workspace-state-template.md` | implementation |
| Reference-index rows for the new skill, schema, and runbook file | `.claude/docs/reference-index.md` | implementation |
| Vocabulary entries for **Workspace Resume State** | `.claude/docs/concepts.md`, `.claude/docs/llm-context.md` | implementation |
| Framework-overview note extending the handoff intent to agent-to-agent session-boundary continuity | `.claude/docs/framework-overview.md` | implementation |
| Runbook documenting when to invoke the skill, the on-resume read order, and the compact-class trigger | `.claude/workflow/orchestrator/<final-runbook-name>.md` and updates to `.claude/workflow/orchestrator/startup.md`, `.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/state-and-modes.md` | implementation |
| Soft-warning hook surface (advisory, not a Phase Contracts evidence file) | `.claude/hooks/userprompt/userprompt-controls.ts` | implementation |
| Hard-block validator extension (sole Phase Contracts evidence file) | `.claude/hooks/validation/validate-orchestrator-work.ts` | implementation |
| Phase Contracts row promotion from advisory to blocking | `.claude/workspaces/global/blueprints/_template.md` | implementation |
| Worked example wiring the skill into a blueprint round-trip | blueprint under `.claude/workspaces/` plus example artifact under `.spec/workspaces/<example>/` | implementation |
| Acceptance harness for fixture cases | `.claude/skills/admin-create-resume-state/kit/fixtures/` and/or `.claude/hooks/tests/` | implementation |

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
- Workspace state template (live `workflow_state` usage): `.claude/workflow/templates/state-template.md`
- Closest neighbor admin skill: `.claude/skills/admin-design-mini-blueprint/SKILL.md`
- Skill-shape contract: `.claude/workflow/skill-shape-contract.md`
- Naming convention doc: `.claude/docs/naming-convention.md`
- Existing hook surfaces inventory: `.claude/hooks/{pretool,posttool,userprompt,validation}/`
- Live hook surfaces consulted during synthesis: `.claude/hooks/validation/validate-orchestrator-work.ts`, `.claude/hooks/validation/validate-state-transition.ts`, `.claude/hooks/validation/validate-phase-sequence.ts`
- Contracts verifier `CROSS_CHECK_MATRIX`: `.claude/workflow/scripts/contracts-verify.ts`

## Findings

**Vocabulary gap.** `concepts.md` enumerates Handoff, Checkpoint, Deterministic verification, Verification phase, Shared deliverable, and Verification gate script. None of these cover session-boundary state. `llm-context.md` describes the execution hierarchy and state structure but not what survives a compact boundary. `framework-overview.md` frames the handoff as machine-enforced contract carrying everything one phase needs to deliver to the next; the framing is skill-to-skill within a session, never agent-to-agent across a session boundary.

**State surface gap.** Workspace runtime state at `.spec/workspaces/<name>/orchestrator/state.md` has a typed frontmatter schema (`state-workspace.schema.yaml`) covering `mode`, `phase`, `active_agent`, `blocked`, `last_updated`, `active_batch`, `parallel_execution`, `last_parallel_group`. There is no `workflow_state` field that can express "awaiting operator resume," and no slot that references a resume-readiness artifact path. The body of `state.md` is freeform markdown by convention; the witness procedure smuggled an "Open Items Heading Into Phase N" section and an Approval Log in via prose.

**Live validator-vs-schema drift (verified during synthesis).** `validate-state-transition.ts` and `validate-phase-sequence.ts` already read `workflow_state`, and `state-template.md` already references it, but `state-workspace.schema.yaml` does not declare it. This issue's schema extension must align all four surfaces in one change, or the framework gains another partial contract.

**Handoff state gap.** `handoff-v1` carries `user_confirmation.proceed`. A pre-built handoff with `proceed: false` is the closest existing primitive to "ready for next dispatch on resume," but the schema does not declare that state. No hook detects "this handoff is pre-built and must not auto-fire on resume." A bug class — a pre-built handoff with `proceed: true` left on disk — would auto-fire on resume and is fully representable.

**Read-order gap.** `startup.md` documents the orchestrator's session-start read order: `config.md`, root `state.md`, workspace `state.md`, `corrections.md`, blueprint. There is no slot for a resume-readiness artifact, no documented behavior change when the workspace is in an awaiting-resume posture, and no defense against a stale summary inferring the next dispatch.

**Hook surface gap.** Existing hooks at `.claude/hooks/{pretool,posttool,userprompt,validation}/` cover invoke contracts, library injection, mode-source validation, parallel execution policy, and handoff validation. None fire at a compact-class event because the framework does not name that event. `userprompt-controls.ts` is the closest existing surface that could host a soft-warning rule keyed on operator messages.

**Hard-block validator scoping (verified during synthesis).** `.claude/hooks/validation/validate-orchestrator-work.ts` currently enforces Write/Edit path ownership only — it allows orchestrator state paths and blocks orchestrator writes to skill-owned deliverable, log, QA, and browser-automation outputs. It is not currently wired into Task dispatch or resume authorization. Naming this file as the Phase Contracts evidence literal is therefore not enough on its own: the implementation must extend the validator's responsibility to enforce the resume-dispatch boundary, or the Phase Contracts row would be shape-valid while failing the issue's intent.

**Skill-catalog gap.** No admin-prefix skill owns "session-boundary discipline." The closest neighbor `admin-design-mini-blueprint` designs a one-execution mini-blueprint plan and emits a log with a `## Phase Plan` YAML block; it is intra-run, not session-boundary. `admin-review-handoff` cross-checks deliverables before spawning the next phase; it is intra-session. `admin-project-status` reports current state; it is read-only.

**Schema-inventory gap.** `.claude/schemas/` carries `state-root`, `state-workspace`, `handoff`, `blueprint`, `agent`, `batch`, `skill`, `config`, and browser-related schemas. None of these covers a typed resume-readiness artifact. The framework's posture documented in `state-workspace.schema.yaml` is "make illegal states unrepresentable via typed frontmatter"; the resume-readiness artifact is missing from this posture.

**Contracts verifier constraint (verified during synthesis).** `.claude/workflow/scripts/contracts-verify.ts` `CROSS_CHECK_MATRIX` accepts `enforced_by: hook` with `blocks_at_kind: hook` only when the evidence predicate resolves to a single file under `.claude/hooks/`. The Phase Contracts row therefore must point at exactly one evidence file; multi-hook composition is documented in the runbook, not in the row.

- **Merged Phase Contracts surface.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Until the runtime owner lands, `.claude/workspaces/global/blueprints/_template.md` carries an advisory row for resumed phase startup / compact boundary with `reason_blocking_not_owned: owner created by issue P-draft-orchestrator-resume-contract. Promotion criterion: Runtime owner lands when resume-state persistence and compact-boundary validation are wired into the orchestrator hook path.`. On promotion, the sibling implementer updates that row to blocking with `enforced_by: hook`, `blocks_at_kind: hook`, and evidence `.claude/hooks/validation/validate-orchestrator-work.ts`. The advisory-to-blocking promotion lands in the same implementation change that lands the hook evidence and the `workflow_state` schema declaration. Meta-skill upkeep gate: meta-create-blueprint; meta-update-skill-subroutines.

## Judge Synthesis

Both consultants converged in their rebuttal-of-rebuttal addendums; the synthesis lands the convergent direction with one tightening on Fork 3. The walkthrough below resolves each of the five forks named in `## Decision Framing`.

**Fork 1 — Skill shape. Winner: Codex.** A one-shot, idempotent skill named `admin-create-resume-state` invoked at compact or park boundaries. Continuous-discipline would duplicate the verification layer, checkpoint gates, pending-log discipline, and handoff validation already owned elsewhere. Idempotent semantics (rerunning replaces the artifact) preclude parallel stale files. Claude's narrow Phase Contracts position did not contest this resolution.

**Fork 2 — Schema shape. Winner: Codex.** A sibling typed artifact at `.spec/workspaces/<workspace>/orchestrator/resume-state.md` plus a small pointer in `state.md` (`workflow_state` + `resume_state_path`). The detailed payload belongs in the sibling artifact; not in `state.md`. This split keeps the `.claude/` software vs `.spec/` mutable-state ownership boundary that `architecture.md` already declares. It also lets the workspace-state schema repair the live `workflow_state` drift in the same change.

**Fork 3 — Hook severity. Merged with tightening.** Both severities at different boundaries: soft warning at compact-class prompts in `.claude/hooks/userprompt/userprompt-controls.ts`; hard block at the resume-dispatch boundary in `.claude/hooks/validation/validate-orchestrator-work.ts`. Tightening: the Phase Contracts row's `evidence` literal names only the hard-block validator. `contracts:verify` accepts `enforced_by: hook` with `blocks_at_kind: hook` only when the evidence predicate resolves to one file under `.claude/hooks/`, so the row must point at exactly one file. The soft-warning surface ships in the same implementation change but is documented separately (in the runbook and `concepts.md` companion notes), not in the row. Implementation must also extend the hard-block validator's responsibility — its current scope is Write/Edit path ownership only — to enforce the resume-dispatch boundary, or the row would be shape-valid while failing the issue's intent.

**Fork 4 — Pre-built handoff relationship. Winner: Codex.** Reference by path. The resume-state artifact records `next_phase_handoff_path` plus a digest or target summary for stale detection. It does not embed the full handoff. `handoff-v1` remains the single invoke authority; embedding would create two sources of truth and would force the new hook to duplicate handoff-schema enforcement. The digest covers the case where a path stays stable while contents change.

**Fork 5 — Resume-side read-order contract. Winner: Codex.** The orchestrator reads root `state.md` and workspace `state.md` first to discover the active workspace and observe `workflow_state`. If `workflow_state: awaiting_operator_resume`, the next mandatory file read is the path at `resume_state_path`, before pending handoff interpretation or any next-dispatch action drawn from the conversation summary. The runbook then requires the orchestrator to summarize the resume-state artifact to the operator and wait for the documented dispatch cue before finalizing the parked handoff for invocation. The conversation summary remains unavoidable context but never carries dispatch authority.

**Cross-cutting tightenings carried into `## Decision`:**

- `mode` remains `blueprint | direct`. The new posture lives in `workflow_state`. Using `mode` for "awaiting operator resume" would violate the existing mode source-of-truth split.
- The Phase Contracts row's promotion criterion text — `Runtime owner lands when resume-state persistence and compact-boundary validation are wired into the orchestrator hook path.` — is pinned verbatim into `reason_blocking_not_owned` until promotion. Claude's "before this sibling advances" wording is a presence-check scaffold, not a competing criterion.
- The schema extension declaring `workflow_state` in `state-workspace.schema.yaml` lands in or before the same change that promotes the Phase Contracts row, closing the live validator-vs-schema drift.
- The hard-block validator's freshness predicates are pinned inside the validator file: `session_id_at_prep` match, `prepared_at` not older than workspace `last_updated`, schema validity, parked-handoff `user_confirmation.proceed: false`, and the next-phase handoff digest or target summary match. Documenting these only in the skill kit would re-create the orchestrator-discipline failure mode the issue exists to repair.

## Decision

1. Add `admin-create-resume-state` as a user-invocable admin skill (`disable-model-invocation: true`, `context: fork`) with deterministic halt codes and idempotent one-shot semantics.
2. Add `.claude/schemas/resume-state.schema.yaml` with the field set in `## Scope` item 2.
3. Add `workflow_state` and `resume_state_path` to `.claude/schemas/state-workspace.schema.yaml` and update `.claude/workflow/templates/workspace-state-template.md` accordingly. This lands in or before the same change as the Phase Contracts row promotion.
4. Land the resume-state artifact at `.spec/workspaces/<workspace>/orchestrator/resume-state.md` (typed frontmatter + short human-readable body).
5. Reference the parked next-phase handoff by path plus digest/target summary. Do not embed.
6. Ship the soft warning in `.claude/hooks/userprompt/userprompt-controls.ts` and the hard block by extending `.claude/hooks/validation/validate-orchestrator-work.ts` to cover the resume-dispatch boundary. Only the hard-block validator file appears in the Phase Contracts row's `evidence` literal.
7. Insert the on-resume read-order branch into `.claude/workflow/orchestrator/startup.md` keyed on `workflow_state: awaiting_operator_resume`, with the orchestrator summarizing the artifact to the operator and waiting for the documented dispatch cue before finalizing the parked handoff.
8. Update `concepts.md`, `llm-context.md`, `framework-overview.md`, `reference-index.md`, `orchestrator.md` (compact-class trigger row), and `state-and-modes.md` (workspace state / resume-state relationship).
9. Promote the advisory Phase Contracts row on `.claude/workspaces/global/blueprints/_template.md` to blocking in the same implementation change that lands the hook evidence and `workflow_state` schema declaration. Until then, the row's `reason_blocking_not_owned` carries the verbatim promotion-criterion literal.
10. Ship a worked round-trip blueprint example plus the acceptance fixture set covering clean park/resume, missing artifact, stale (by timestamp/hash/session id/handoff digest), invalid schema, missing next handoff, unsafe parked handoff (`proceed: true`), and operator-authorized final dispatch.

No remaining real fork requires user choice. The plan is ready for `## Detailed Checklist` execution.

## Detailed Checklist

### Workstream A — Vocabulary and Documentation

- [ ] Add a **Workspace Resume State** row to `.claude/docs/concepts.md` with the meaning and contrast against Handoff, Checkpoint, Deterministic verification, Approval Log entry, Correction, and Operator invariant.
- [ ] Extend `.claude/docs/llm-context.md` "State Structure" section with a one-paragraph entry for the new artifact and its canonical path.
- [ ] Add a "Session-Boundary Continuity" subsection to `.claude/docs/framework-overview.md` extending the documented handoff intent from skill-to-skill within a session to agent-to-agent across a session boundary.
- [ ] Update `.claude/docs/reference-index.md` `Skills`, `Schemas`, `Workflow`, and `Documentation` sections with the new artifacts in the same edit pass.

### Workstream B — Schema Inventory

- [ ] Author `.claude/schemas/resume-state.schema.yaml` with required fields `prepared_at`, `session_id_at_prep`, `source_state_evidence` (timestamp and/or hash), `last_green_verdicts[]`, `next_phase_handoff_path`, `next_phase_handoff_digest` (or equivalent target summary), `next_phase_dispatch_cue`, `open_items_register[]` (discriminated-union categories), `operator_authorizations_carried_forward[]`, `mini_blueprints_completed[]`, and `_schema_version`.
- [ ] Extend `.claude/schemas/state-workspace.schema.yaml` with a `workflow_state` field whose enum aligns with what `validate-state-transition.ts` and `validate-phase-sequence.ts` already recognize, and an optional `resume_state_path` field.
- [ ] Update `.claude/workflow/templates/workspace-state-template.md` to seed the new fields.
- [ ] Confirm `state-template.md` and validator code remain consistent with the now-declared field set; close the live validator-vs-schema drift in this same change.

### Workstream C — Skill

- [ ] Author the skill folder `.claude/skills/admin-create-resume-state/` with `SKILL.md`, `kit/quickref.md`, and any required `scripts/`, matching the framework's existing admin-skill shape (`disable-model-invocation: true`, `context: fork`, `user-invocable: true`).
- [ ] Encode the witness ceremony as the skill's deterministic process with halt codes for every recoverable failure (missing workspace, missing handoff candidate, schema-invalid prior artifact, etc.).
- [ ] Register the skill in `.claude/workflow/skill-dependencies.yaml` only if its typed deliverable is consumed by another skill; otherwise omit.

### Workstream D — Runbook

- [ ] Author or extend an orchestrator runbook under `.claude/workflow/orchestrator/` documenting when to invoke the new skill (operator signals imminent compaction, framework signals context-window pressure, explicit `/compact` boundary).
- [ ] Update `.claude/workflow/orchestrator/startup.md` so the `Session Resume Protocol` and `Resume Gate` insert a mandatory `resume_state_path` read immediately after workspace `state.md` when `workflow_state: awaiting_operator_resume`. Document the operator-summary-and-cue requirement before parked handoff finalization.
- [ ] Update `.claude/workflow/orchestrator.md` `Runbook Trigger Map` with a new row for the compact-class trigger.
- [ ] Update `.claude/workflow/orchestrator/state-and-modes.md` with the documented relationship between `state.md`, `workflow_state`, `resume_state_path`, and the new sibling artifact.

### Workstream E — Hook Surface

- [ ] Add a soft warning to `.claude/hooks/userprompt/userprompt-controls.ts` that fires on compact-class operator language when the active workspace is not already in `workflow_state: awaiting_operator_resume` with a fresh resume-state artifact. This surface is advisory and is **not** named in the Phase Contracts row.
- [ ] Extend `.claude/hooks/validation/validate-orchestrator-work.ts` (currently a Write/Edit path-ownership validator) to enforce the resume-dispatch boundary. The hard-block validator must fire when `workflow_state: awaiting_operator_resume` and any of: `resume_state_path` missing, schema-invalid, stale by `session_id_at_prep` mismatch, stale by `prepared_at` older than workspace `last_updated`, parked-handoff path missing, parked-handoff content digest mismatch, or parked-handoff `user_confirmation.proceed: true`.
- [ ] Document the validator's new responsibility in its file header and in the runbook so the extended scope is discoverable.
- [ ] Ensure the validator file remains the **sole** `evidence` literal on the Phase Contracts row.

### Workstream F — Worked Example And Smoke

- [ ] Pick an existing or new blueprint and document a round-trip in a worked example: long run, operator-initiated park, compact, fresh agent resume, single-action dispatch.
- [ ] Author an acceptance harness (under `.claude/skills/admin-create-resume-state/kit/fixtures/` and/or `.claude/hooks/tests/`) covering: clean park/resume, missing artifact, stale artifact (each freshness predicate), invalid schema, missing next handoff, parked handoff with unsafe `proceed: true`, and operator-authorized final dispatch.

### Workstream G — Regression Surfaces

- [ ] Verify the new skill is opt-in: no existing blueprint, no existing skill, no existing hook gains a new mandatory dependency on the artifact.
- [ ] Verify `mode` remains `blueprint | direct` and the new `workflow_state` field does not leak into `mode`.
- [ ] Verify the existing `Resume Gate` step ("If state and blueprint disagree, repair `state.md` before spawning anything") still wins when the resume-readiness artifact is stale.
- [ ] Verify no existing skill reads `state.md` body sections directly; if any do, surface the dependency and decide whether the new artifact captures the same data without breaking that reader.
- [ ] Verify `contracts:verify` passes both before promotion (with advisory row) and after promotion (with blocking row + hook evidence wired).

### Workstream H — Phase Contracts Row Promotion

- [ ] In the same implementation change that lands the hook evidence and schema extension, promote `.claude/workspaces/global/blueprints/_template.md`'s advisory row for resumed phase startup / compact boundary to blocking with `enforced_by: hook`, `blocks_at_kind: hook`, evidence `.claude/hooks/validation/validate-orchestrator-work.ts`, meta-skill upkeep gate meta-create-blueprint; meta-update-skill-subroutines.
- [ ] Until promotion is applied, the row carries `reason_blocking_not_owned: owner created by issue P-draft-orchestrator-resume-contract. Promotion criterion: Runtime owner lands when resume-state persistence and compact-boundary validation are wired into the orchestrator hook path.` verbatim.
- [ ] If the implementation phase splits the runtime owner across two passes, the advisory row's `reason_blocking_not_owned` must record the split before splitting.

## Acceptance Criteria

1. An orchestrator can invoke `admin-create-resume-state` to produce a typed Workspace Resume State artifact at `.spec/workspaces/<workspace>/orchestrator/resume-state.md` with no manual file-writing or improvisation required.
2. The artifact validates against `.claude/schemas/resume-state.schema.yaml`, and the schema enumerates every field required for cheap, unambiguous resume.
3. A new agent in a different session with summary-only context can read the resume-state artifact alone and know: which verdicts are operator-approved, which handoff to dispatch next, what cue the operator will give to authorize dispatch, what items are deferred-with-tracking, what operator authorizations carry forward.
4. `.claude/schemas/state-workspace.schema.yaml` declares `workflow_state` and `resume_state_path`. The schema, the workspace state template, and the existing `validate-state-transition.ts` / `validate-phase-sequence.ts` references are aligned.
5. Framework documentation (`concepts.md`, `framework-overview.md`, `llm-context.md`, the relevant runbook) names the **Workspace Resume State** artifact and explains its relationship to handoffs, checkpoints, corrections, operator invariants, and the Approval Log.
6. A worked example in a blueprint demonstrates a round-trip: long blueprint reaches mid-run state, orchestrator invokes the new skill, conversation compacts, a fresh agent picks up from summary-only context, reads the artifact, and dispatches the next phase as a single operator-authorized action.
7. A soft warning fires from `userprompt-controls.ts` at compact-class operator language when the workspace lacks a fresh resume-state artifact. A hard block from the extended `validate-orchestrator-work.ts` refuses the next skill dispatch when `workflow_state: awaiting_operator_resume` and the resume-state artifact is missing, schema-invalid, stale (by any documented freshness predicate), or references an unsafe parked handoff (`user_confirmation.proceed: true` or content-digest mismatch).
8. The orchestrator runbook documents the on-resume read order so a future agent's first action — when `workflow_state: awaiting_operator_resume` — is to consult the resume-state artifact before pending handoff interpretation or any conversation-summary-derived dispatch.
9. The reference index is updated in the same edit pass that adds the new skill, schema, and runbook file.
10. `contracts:verify` passes with the Phase Contracts row promoted to blocking using `enforced_by: hook`, `blocks_at_kind: hook`, evidence `.claude/hooks/validation/validate-orchestrator-work.ts`, and meta-skill upkeep gate meta-create-blueprint; meta-update-skill-subroutines.

## Done Means

- All five forks in `## Decision Framing` are resolved per `## Judge Synthesis` and `## Decision`.
- Implementation plan workstreams in `## Detailed Checklist` are realized in code with the rename-on-merge and reference-index audit honored.
- Acceptance criteria pass via the worked example and the new acceptance harness.
- The framework's docs, schemas, hooks, runbook, and skill catalog refer to the new artifact class by one finalized name (**Workspace Resume State**, file `resume-state.md`, schema `resume-state.schema.yaml`, skill `admin-create-resume-state`), with no orphaned references to earlier working names.
- The Phase Contracts row on `.claude/workspaces/global/blueprints/_template.md` is promoted from advisory to blocking in the same implementation change that lands `.claude/hooks/validation/validate-orchestrator-work.ts`'s resume-dispatch extension and the `workflow_state` schema declaration. The row carries `enforced_by: hook`, `blocks_at_kind: hook`, evidence `.claude/hooks/validation/validate-orchestrator-work.ts`, and meta-skill upkeep gate meta-create-blueprint; meta-update-skill-subroutines.

## Framework Anchors

### Skills

- `.claude/skills/admin-design-mini-blueprint/SKILL.md` — closest neighbor admin-prefix skill; one-shot transient mini-blueprint planner. Sets the precedent for `disable-model-invocation`, `context: fork`, `user-invocable`, log-typed deliverable, and explicit halt codes.
- `.claude/skills/admin-review-handoff/` — intra-session cross-check before spawning the next phase. Establishes the pattern of admin-prefix skills owning orchestrator discipline rather than producing user-facing artifacts.
- `.claude/skills/admin-project-status/` — read-only state reporter; precedent for an admin skill reading state without mutating it.
- `.claude/skills/_principles/principles-meta.md` — meta-skill creation and maintenance standards.

### Documentation

- `.claude/docs/framework-overview.md` — declares the skill-to-skill handoff intent; does not extend it to agent-to-agent session-boundary handoff. Target for the new "Session-Boundary Continuity" subsection.
- `.claude/docs/concepts.md` — current vocabulary table (Handoff, Checkpoint, Deterministic verification, Verification phase, Shared deliverable, Verification gate script, Operator invariant). Target for the new **Workspace Resume State** row.
- `.claude/docs/llm-context.md` — agent-facing quick reference. Target for the new "State Structure" entry.
- `.claude/docs/reference-index.md` — required first lookup surface; target for new rows in `Skills`, `Schemas`, `Workflow`, and `Documentation`.
- `.claude/docs/naming-convention.md` — verb-first three-token skill name shape with controlled-verb list. Justifies `admin-create-resume-state`.
- `.claude/docs/architecture.md` — declares `.claude/` framework software vs `.spec/` mutable project memory boundary; the resume-state artifact lives in `.spec/`, the hook evidence lives in `.claude/`.
- `.claude/docs/validation.md` — current enforcement model; reference for the soft/hard severity split.

### Workflow

- `.claude/workflow/orchestrator.md` — main orchestrator entry with the runbook trigger map; target for the new compact-class trigger row.
- `.claude/workflow/orchestrator/startup.md` — current session-start read order; target for the on-resume read-order insertion and for the new `workflow_state`-keyed branch in `Session Resume Protocol` and `Resume Gate`.
- `.claude/workflow/orchestrator/state-and-modes.md` — current state surface contract; target for the documented relationship between the new artifact and `state.md`, plus the new `workflow_state` field.
- `.claude/workflow/orchestrator/handoff-schema.md` — current handoff contract; reference for the `user_confirmation.proceed: false` parked-handoff idiom and for the no-embed boundary.
- `.claude/workflow/orchestrator/verification.md` — current verification layer; reference for the boundary between deterministic deliverable verification and resume-readiness validation.
- `.claude/workflow/skill-shape-contract.md` — durable shape contract for `SKILL.md`; reference for the new skill's structure.
- `.claude/workflow/templates/workspace-state-template.md` — template for workspace runtime state; additive seed for the new fields.
- `.claude/workflow/templates/state-template.md` — live `workflow_state` reference site; consistency check target.
- `.claude/workflow/scripts/contracts-verify.ts` — `CROSS_CHECK_MATRIX` constrains the Phase Contracts row's evidence shape to a single file under `.claude/hooks/`.

### Principles

- `.claude/skills/_principles/principles-meta.md` — meta-skill creation and maintenance standards; reference for the new admin-prefix skill's authoring posture.

### Root Artifacts

- `.claude/schemas/state-workspace.schema.yaml` — workspace runtime state schema; target for the new `workflow_state` field and the optional `resume_state_path` reference.
- `.claude/schemas/state-root.schema.yaml` — root activation sentinel schema; not a direct target but a reference for the schema authoring style.
- `.claude/hooks/userprompt/userprompt-controls.ts` — soft-warning surface for compact-class operator language.
- `.claude/hooks/validation/validate-orchestrator-work.ts` — sole Phase Contracts evidence file; current scope is Write/Edit path ownership and must be extended to enforce the resume-dispatch boundary.
- `.claude/hooks/validation/validate-state-transition.ts` — already reads `workflow_state`; consistency check target.
- `.claude/hooks/validation/validate-phase-sequence.ts` — already reads `workflow_state`; consistency check target.
- `.claude/workspaces/global/blueprints/_template.md` — owner of the advisory Phase Contracts row; target for promotion to blocking in the same change as the hook evidence.

## Doc/Code Tensions

- `.claude/docs/framework-overview.md` describes the handoff as the machine-enforced contract carrying everything one phase needs to deliver to the next, framed as skill-to-skill within a session. A future agent picking up the workspace from summary-only context after compaction is, in effect, the next "skill" reading the previous handoff, but the framework does not name this case or document any contract for it. Tension: documented hand-off-to-next intent (machine-enforced) vs the actual session-boundary case (orchestrator-discipline-enforced). **Resolution in this plan:** new Session-Boundary Continuity subsection extends the framing.
- `.claude/workflow/orchestrator/startup.md` documents the orchestrator's session-start read order — `config.md`, root `state.md`, workspace `state.md`, `corrections.md`, blueprint. None of these is a resume-readiness artifact; on resume, the orchestrator reads the conversation summary plus those existing surfaces and infers the resume action. Tension: documented read order is not optimized for the long-blueprint-resuming-after-compaction case. **Resolution in this plan:** insert a `workflow_state`-keyed mandatory `resume_state_path` read immediately after workspace `state.md`.
- `.claude/docs/concepts.md` enumerates Handoff, Checkpoint, Deterministic verification, Verification phase, Shared deliverable, Verification gate script, and Operator invariant. The vocabulary covers intra-session contracts and cross-run learning but does not name the session-boundary case. Tension: the framework has not named the artifact class, which prevents docs, hooks, schemas, and skills from referring to it consistently. **Resolution in this plan:** add **Workspace Resume State** as a new vocabulary row.
- `.claude/workflow/orchestrator/handoff-schema.md` documents `handoff-v1` and its enforcement hooks. The de-facto pattern of "pre-built next handoff with `user_confirmation.proceed: false`" has been adopted by consumer projects as a park-run primitive, but the schema does not declare a "pre-built awaiting next-session dispatch" state, nor does any hook enforce that idiom. A pre-built handoff with `proceed: true` left on disk would auto-fire on resume and is fully representable. Tension: de-facto practice vs lack of a documented status field that would make the practice machine-enforceable. **Resolution in this plan:** the extended hard-block validator detects parked handoffs whose `user_confirmation.proceed: true` or whose content digest no longer matches the resume-state artifact's recorded digest; the validator is the resume-side authority rather than a second handoff schema.
- `.claude/schemas/state-workspace.schema.yaml` enumerates `mode`, `phase`, `active_agent`, `blocked`, `last_updated`, `active_batch`, `parallel_execution`, `last_parallel_group`. It does not carry a `workflow_state` field that can express "awaiting operator resume," and does not declare a slot referencing a resume-readiness artifact path. Meanwhile, `validate-state-transition.ts`, `validate-phase-sequence.ts`, and `state-template.md` already reference `workflow_state`. Tension: live validator-vs-schema drift; the framework's stated "make illegal states unrepresentable" posture is partial here. **Resolution in this plan:** declare `workflow_state` and `resume_state_path` in the schema in the same implementation change that lands the hook evidence.
- `.claude/hooks/validation/validate-orchestrator-work.ts` currently enforces Write/Edit path ownership and is not wired into Task dispatch or resume authorization. Naming this file as the Phase Contracts evidence literal is shape-valid against `contracts:verify` but would fail the issue's intent unless the validator is extended to enforce the resume-dispatch boundary. **Resolution in this plan:** the implementation extends the validator's responsibility in the same change that promotes the Phase Contracts row.

## Addendum Log

- 2026-05-20 — Imported from seed report `issues/P-draft-orchestrator-resume-contract.md`; phase brief seeded from the report's User Intent Snapshot, Observed Symptom, Expected Behavior, Violated Framework Intent, Broken Systemic Contract, Recommended Direction, Acceptance Criteria, Constraints And Exclusions, Sanitized Evidence Summary, Framework Context Anchors, and Doc/Code Tensions sections.
- 2026-05-22 — Refreshed by `I-ready-refresh-sibling-plans` against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Updated intent, scope, findings, decision framing, acceptance criteria, done means, and Claude planning position; Claude rebuttal reset for a fresh peer pass.
- 2026-05-24 — Planning synthesis pass written from `planning/plan.md`, `planning/claude.md`, `planning/codex.md`, and live framework files (`.claude/hooks/validation/validate-orchestrator-work.ts`, `.claude/hooks/validation/validate-state-transition.ts`, `.claude/hooks/validation/validate-phase-sequence.ts`, `.claude/schemas/state-workspace.schema.yaml`, `.claude/docs/reference-index.md`). Both rebuttal-of-rebuttal addendums converged; no fork required user choice. Synthesis lands Codex's resolutions on Forks 1, 2, 4, 5 plus the merged Fork 3 (both severities with Claude's evidence-file-singleton tightening). Plan now carries `## Judge Synthesis` and `## Decision` sections; checklists, deliverables, acceptance criteria, and done-means tightened against the convergent direction.
