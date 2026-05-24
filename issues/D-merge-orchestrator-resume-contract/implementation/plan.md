# Implementation Brief — Orchestrator Resume Contract

## Inherited Intent Snapshot

**Requested change**

Land the framework primitives synthesized in `planning/plan.md`: the `admin-create-resume-state` skill, the typed `resume-state.schema.yaml` artifact under `.spec/workspaces/<workspace>/orchestrator/resume-state.md`, the `workflow_state` + `resume_state_path` extension to `state-workspace.schema.yaml`, the soft compact-boundary warning in `.claude/hooks/userprompt/userprompt-controls.ts`, the hard resume-dispatch block by extending `.claude/hooks/validation/validate-orchestrator-work.ts` and wiring it into the Task path via `.claude/hooks/pretool/pretool-task.ts`, the on-resume read-order branch in `.claude/workflow/orchestrator/startup.md`, the vocabulary entries, the runbook update, and the Phase Contracts row promotion on `.claude/workspaces/global/blueprints/_template.md`.

**Execution outcome sought**

Post-compaction session resume becomes a machine-enforced contract rather than an orchestrator-discipline ceremony. An operator running a multi-phase blueprint can invoke `admin-create-resume-state` before context compaction, and the next session — whether a continued agent or a fresh agent picking up the workspace from summary-only context — can dispatch the next phase as a single operator-authorized action without redoing verification or reconstructing operator authorizations from the conversation summary. Unsafe resume dispatch is blocked at the Task PreToolUse boundary by a single named evidence file.

**Why this implementation matters now**

The planning synthesis is decision-complete; both implementation consultants converged on the substantive shape. Codex's rebuttal surfaced one wiring detail Claude's plan implicitly assumed (`pretool-task.ts` must call the exported resume-dispatch validator because `hooks/index.ts` exits for non-Write/Edit tools at lines 260-261), and Claude's position surfaced four live-file drift additions the planning checklist did not pin (`state-machine.json` enum, empty `_template.md` advisory table, `userprompt-controls.ts` semantic-matching disclaimer, `state-template.md` line 28 enum comment). All of these fold into one atomic implementation pass that lands the runtime owner the Phase Contracts row has been waiting on since `D-merge-phase-contract-coverage`.

**Constraints and exclusions**

- Do not break existing workflows. Blueprints that never invoke the new skill must behave identically.
- Do not subsume existing surfaces. `handoff-v1` remains skill-to-skill, `state.md` remains the orchestrator running diary, `corrections.md` remains cross-run learning, the Approval Log remains prose, checkpoints remain advancement gates.
- Do not invent a new `mode`. `mode` remains `blueprint | direct`; the new posture lives in `workflow_state`.
- Do not collapse this primitive into `handoff-v1`. The parked next-phase handoff is referenced by path plus digest; it is never embedded.
- Do not auto-dispatch on resume. The operator's authorization to dispatch the next phase remains explicit through the chat interface; existence of the artifact never substitutes for that authorization.
- Do not split the runtime owner across two implementation passes. Per planning synthesis Decision item 9 and Done Means, both halves of the promotion criterion (resume-state persistence and compact-boundary validation wired into the orchestrator hook path) land in the same change as the Phase Contracts row promotion.
- Do not name a second evidence file in the Phase Contracts row. Per Fork 3 (held during implementation synthesis), `.claude/hooks/validation/validate-orchestrator-work.ts` is the sole `evidence` literal; `userprompt-controls.ts` ships in the same change but is advisory, and `pretool-task.ts` is plumbing that delegates to the named validator.
- Do not depend on a durable session id the runtime does not expose. Drop `session_id_at_prep` from the hard-block freshness-predicate set; keep it in the schema as a best-effort opportunistic marker the skill writes if available.

**Complexity posture**

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Specifically:

- Extend the existing workspace runtime state schema rather than introduce a parallel state surface.
- Reuse `userprompt-controls.ts` and `.claude/hooks/validation/` rather than introduce a new hook category, with the `userprompt-controls.ts` header updated to scope in compact-class detection as the single literal-match exception (no new sibling hook file).
- Slot the new skill into the existing `admin`-prefix neighborhood rather than introduce a new skill prefix.
- Treat `pretool-task.ts`'s delegation to the validator as plumbing, not as a second evidence file; keep the freshness logic centralized in `validate-orchestrator-work.ts` and its `freshness-predicates.ts` helper.
- Author the round-trip example as a mini-blueprint embedded in the runbook (reusing the `admin-design-mini-blueprint` precedent) rather than a full workspace blueprint.

**Execution trigger**

Implementation synthesis is complete; both consultants converged with one wiring tightening (Codex's `pretool-task.ts` delegation) and one schema-mapping addition (Codex's `validate-yaml-frontmatter.ts` branch). No remaining real fork requires user choice. Execution begins when the operator approves this synthesized brief and the issue root is renamed to `I-ready-orchestrator-resume-contract` in both checkouts.

## Implementation Scope

In scope, grouped by the ordered passes in `## Ordered Execution Structure`:

1. New schema `.claude/schemas/resume-state.schema.yaml` with the field set from `planning/plan.md` `## Scope` item 2 plus `_schema_version: "1.0.0"`.
2. Workspace state schema extension: `workflow_state` enum field plus optional nullable `resume_state_path` string field on `.claude/schemas/state-workspace.schema.yaml`.
3. State-machine extension: new `awaiting_operator_resume` state in `.claude/workflow/state-machine.json` with reciprocal `can_transition_to` updates on `phase_active`, `phase_review`, `ready`.
4. Template alignment: `.claude/workflow/templates/workspace-state-template.md` seeded with the new fields; `.claude/workflow/templates/state-template.md` line 28 inline enum comment updated.
5. `validate-yaml-frontmatter.ts` `getSchemaForPath` extended with a path-pattern branch for `resume-state.md` -> `resume-state.schema.yaml`.
6. New skill `.claude/skills/admin-create-resume-state/` with `SKILL.md`, `kit/quickref.md`, `kit/fixtures/` matching the `admin-design-mini-blueprint` neighbor's frontmatter shape.
7. New runbook page under `.claude/workflow/orchestrator/` documenting the compact-boundary trigger conditions plus updates to `startup.md` (Session Resume Protocol branch), `orchestrator.md` (Runbook Trigger Map row), and `state-and-modes.md` (workflow_state relationship).
8. Vocabulary updates: `.claude/docs/concepts.md` Workspace Resume State row, `.claude/docs/llm-context.md` State Structure paragraph, `.claude/docs/framework-overview.md` Session-Boundary Continuity subsection.
9. Soft-warning hook surface in `.claude/hooks/userprompt/userprompt-controls.ts` (header rewritten to scope in compact-class detection as the single literal-match exception; new `## Compact Boundary Detection` JSDoc block above the matcher with a no-further-exceptions guard).
10. Hard-block validator extension in `.claude/hooks/validation/validate-orchestrator-work.ts` via a `validateResumeDispatch(toolInput)` companion function backed by a new `.claude/hooks/validation/freshness-predicates.ts` helper module.
11. Task-lane wiring in `.claude/hooks/pretool/pretool-task.ts` calling the exported `validateResumeDispatch` from `validate-orchestrator-work.ts` (Codex's correction: `hooks/index.ts` exits for non-Write/Edit at lines 260-261, so the Task path must dispatch through the pretool surface that already owns Task PreToolUse).
12. Reference-index updates in `.claude/docs/reference-index.md` for `Skills`, `Schemas`, `Workflow`, and `Documentation` sections in the same edit pass.
13. Phase Contracts row added to `.claude/workspaces/global/blueprints/_template.md` `### Blocking` table (per Claude's finding that the Advisory table is currently empty: skip the advisory write entirely and add the blocking row directly).
14. Worked-example mini-blueprint under `.claude/workflow/orchestrator/` demonstrating the round-trip (chosen explicitly here over a full workspace blueprint per Codex's synthesis-decision flag).
15. Fixture coverage under `.claude/skills/admin-create-resume-state/kit/fixtures/` (skill-side ceremony cases) and `.claude/hooks/tests/` (validator-side block-and-allow cases).

## Non-Goals

- Auto-resume. The artifact makes resume cheap; never automatic.
- Cross-session memory beyond what fits in the conversation summary plus on-disk state.
- Detecting operator intent to compact (only literal-pattern matching on compact-class operator language; not heuristic semantic inference).
- Replacing existing contract surfaces (`handoff-v1`, `state.md`, `corrections.md`, Approval Log, checkpoints).
- A new runtime `mode`. The new state lives in `workflow_state`.
- Continuous every-phase bookkeeping. The skill is one-shot at park boundaries.
- A general project-status reporter, checkpoint resolver, handoff reviewer, or mini-blueprint designer.
- Splitting the runtime owner across two implementation passes. (Codex's simpler-alternative carve-out is documented in `planning/codex.md` as a rollback path only; it is not an implementation option.)
- Naming a second evidence file in the Phase Contracts row. `pretool-task.ts`'s delegation to the validator is plumbing, not a competing evidence anchor.
- Adding a new sibling userprompt hook file. The compact-class warning lives inside `userprompt-controls.ts` under a scoped header update.
- Hard-blocking on `session_id_at_prep`. The schema keeps the field as an opportunistic marker; the validator does not enforce it.

## Deliverables

| Deliverable | Path | Pass |
|---|---|---|
| Resume-state typed schema | `.claude/schemas/resume-state.schema.yaml` | 1 |
| Workspace state schema extension | `.claude/schemas/state-workspace.schema.yaml` | 1 |
| State-machine `awaiting_operator_resume` state plus reciprocal transitions | `.claude/workflow/state-machine.json` | 1 |
| Workspace state template seed | `.claude/workflow/templates/workspace-state-template.md` | 1 |
| State template enum-comment alignment | `.claude/workflow/templates/state-template.md` line 28 | 1 |
| Frontmatter validator path-branch for resume-state | `.claude/hooks/validation/validate-yaml-frontmatter.ts` `getSchemaForPath` | 1 |
| Reference-index rows for the new schema | `.claude/docs/reference-index.md` (Schemas section) | 1 |
| Skill folder | `.claude/skills/admin-create-resume-state/SKILL.md`, `kit/quickref.md`, `kit/fixtures/` | 2 |
| Compact-boundary runbook page | `.claude/workflow/orchestrator/<final-name>.md` | 2 |
| Startup Session Resume Protocol branch | `.claude/workflow/orchestrator/startup.md` | 2 |
| Orchestrator Runbook Trigger Map row | `.claude/workflow/orchestrator.md` | 2 |
| State-and-modes documented relationship | `.claude/workflow/orchestrator/state-and-modes.md` | 2 |
| Reference-index rows for the new skill and runbook | `.claude/docs/reference-index.md` (Skills, Workflow sections) | 2 |
| Workspace Resume State concepts row | `.claude/docs/concepts.md` | 3 |
| State Structure paragraph | `.claude/docs/llm-context.md` | 3 |
| Session-Boundary Continuity subsection | `.claude/docs/framework-overview.md` | 3 |
| Reference-index rows for the new docs entries | `.claude/docs/reference-index.md` (Documentation section) | 3 |
| Soft-warning hook surface | `.claude/hooks/userprompt/userprompt-controls.ts` | 4 |
| Hard-block validator extension | `.claude/hooks/validation/validate-orchestrator-work.ts` | 4 |
| Freshness-predicates helper module | `.claude/hooks/validation/freshness-predicates.ts` | 4 |
| Task-lane wiring delegating to the validator | `.claude/hooks/pretool/pretool-task.ts` | 4 |
| Phase Contracts row addition | `.claude/workspaces/global/blueprints/_template.md` `### Blocking` table | 4 |
| Worked-example mini-blueprint | `.claude/workflow/orchestrator/<example-name>.md` | 5 |
| Skill kit fixtures | `.claude/skills/admin-create-resume-state/kit/fixtures/` | 5 |
| Hook tests | `.claude/hooks/tests/` | 5 |

## Risks

- **`validate-orchestrator-work.ts` scope expansion.** The file currently has one clear responsibility (Write-path ownership). Adding the resume-dispatch lane via `validateResumeDispatch` roughly doubles its responsibility. *Mitigation:* keep both responsibilities clearly partitioned (separate top-level functions, separate JSDoc blocks, separate test groups) and house all freshness-predicate logic in `freshness-predicates.ts` so the validator file composes rather than inlines. The Phase Contracts row's `evidence` literal still names the validator file; the helper module is internal composition, not a second evidence file.
- **`pretool-task.ts` becomes the wiring chokepoint.** Because `hooks/index.ts` exits for non-Write/Edit before validation runs, `pretool-task.ts` is the only viable Task-side entrypoint. If the delegation is not added there, the Phase Contracts row passes `contracts:verify` (it points at a real file under `.claude/hooks/`) while the runtime never blocks unsafe resume dispatch — exactly the failure mode the issue exists to prevent. *Mitigation:* add a hook test under `.claude/hooks/tests/` that exercises `pretool-task.ts` with a Task tool input against an awaiting-resume workspace and verifies the block fires.
- **`state-machine.json` transition graph drift.** Adding `awaiting_operator_resume` to `phase_active.can_transition_to` and `phase_review.can_transition_to` means orchestrators can park from anywhere mid-phase. If the operator parks mid-`phase_active` and the resume-state artifact records a not-yet-verified phase as `last_green_verdicts[]`, the resume-side validator must catch the lie. *Mitigation:* the schema's `last_green_verdicts[]` field requires each entry to carry a verdict timestamp the validator compares against the parked-phase state, and a fixture case covers "parked mid-phase with a tampered last-green verdict."
- **`userprompt-controls.ts` scope creep.** Updating the file header to allow one literal-match exception makes it easy for future contributors to add more. *Mitigation:* the JSDoc above the compact-class detector explicitly says "no further literal-match exceptions without an issue authorizing the addition" and this brief's `## Done Means` records the boundary.
- **Worked-example blueprint scope.** Tempting to add a new full blueprint when a small mini-blueprint suffices. *Mitigation:* synthesis pins the mini-blueprint shape under `.claude/workflow/orchestrator/` (Codex's flag accepted: this is an explicit synthesis decision, not an implementation assumption).
- **Schema-version churn.** Touching `state-workspace.schema.yaml` requires a version-bump decision. *Mitigation:* bump the schema doc's top-level `version: "1.1.0"` (additive change, no consumer break) and leave instance `_schema_version: "1.0.0"` consumers untouched (they will not have the new fields and reads should tolerate missing optionals).
- **`session_id_at_prep` runtime source absence.** A `Grep` across `.claude/hooks/**/*.ts` for `session_id|SESSION_ID|sessionId` returns no files. *Mitigation:* drop `session_id_at_prep match` from the hard-block predicate set (Path A from Claude's rebuttal); keep the field in the schema as a best-effort opportunistic marker the skill writes only when a session id is available. The four durable predicates (`prepared_at` not older than workspace `last_updated`, parked-handoff path resolves, parked-handoff digest matches, parked-handoff `user_confirmation.proceed: false`) close the failure-mode gap without depending on a runtime source the grounding pass could not surface.

## Ordered Execution Structure

### Pass 1 — Schema and state-machine foundation

Land the foundation that everything else depends on without writing any new hook logic yet.

- [x] Author `.claude/schemas/resume-state.schema.yaml` with required fields: `_schema_version: "1.0.0"`, `prepared_at`, `session_id_at_prep` (optional, best-effort), `source_state_evidence` (timestamp and/or hash), `last_green_verdicts[]` (each carrying a verdict timestamp), `next_phase_handoff_path`, `next_phase_handoff_digest` (or target summary), `next_phase_dispatch_cue`, `open_items_register[]` (discriminated-union categories), `operator_authorizations_carried_forward[]`, `mini_blueprints_completed[]`. Match the schema-authoring style of `.claude/schemas/state-workspace.schema.yaml`.
- [x] Extend `.claude/schemas/state-workspace.schema.yaml` with a `workflow_state` enum field (values: `not_started`, `initializing`, `ready`, `phase_active`, `phase_review`, `blocked`, `failed`, `completed`, `awaiting_operator_resume` — aligned with `state-machine.json`'s post-Pass-1 state set) and an optional nullable `resume_state_path` string field with path pattern matching `\.spec/workspaces/[a-zA-Z0-9._-]+/orchestrator/resume-state\.md$`. Bump the schema doc's top-level `version: "1.1.0"` (additive change).
- [x] Add `awaiting_operator_resume` to `.claude/workflow/state-machine.json` with `description: "Workspace parked at operator-initiated compact boundary; awaiting documented dispatch cue."` and `can_transition_to: ["phase_active", "ready", "blocked"]`. Update `phase_active`, `phase_review`, and `ready` `can_transition_to` lists to include `awaiting_operator_resume`.
- [x] Update `.claude/workflow/templates/workspace-state-template.md` to seed `workflow_state: ready` and `resume_state_path: null`.
- [x] Update `.claude/workflow/templates/state-template.md` line 28 to add `awaiting_operator_resume` to the inline enum comment.
- [x] Extend `.claude/hooks/validation/validate-yaml-frontmatter.ts` `getSchemaForPath` (lines 89-111) with a path-pattern branch for `/\.spec/workspaces/[^/]+/orchestrator/resume-state\.md$/` returning `resume-state.schema.yaml`. One-line additive edit colocated with the schema authoring per Claude's rebuttal pushback.
- [x] Update `.claude/docs/reference-index.md` `Schemas` and `Workflow` sections with the new schema and the state-machine state. Do not add the Skill / Documentation / Runbook rows yet — those land in Pass 2 / Pass 3 in the same edit-pass-per-section discipline `tamdoma-implement-issue` requires.

### Pass 2 — Skill and runbook

Author the read-only producer side and the documented consumer side before any enforcement hook fires.

- [x] Author `.claude/skills/admin-create-resume-state/SKILL.md` with `disable-model-invocation: true`, `context: fork`, `user-invocable: true`, `workspace: admin`, `tools: Read, Write, Glob, Grep`. Match the `admin-design-mini-blueprint` neighbor's frontmatter shape (per `.claude/workflow/skill-shape-contract.md`).
- [x] Encode the witness ceremony as deterministic steps with explicit halt codes: `MISSING_INPUT`, `INVALID_HANDOFF`, `MISSING_WORKSPACE`, `MISSING_NEXT_HANDOFF_CANDIDATE`, `STALE_PRIOR_ARTIFACT`, `INVALID_PRIOR_ARTIFACT`. Follow the `admin-design-mini-blueprint` HALT pattern.
- [x] Idempotent one-shot semantics: the skill replaces the prior `resume-state.md` rather than accumulating siblings; it also sets `workflow_state: awaiting_operator_resume` and `resume_state_path: .spec/workspaces/<workspace>/orchestrator/resume-state.md` on workspace `state.md` in the same write pass.
- [x] Author `.claude/skills/admin-create-resume-state/kit/quickref.md` mirroring `admin-design-mini-blueprint/kit/quickref.md` shape with the witness-ceremony decision tree.
- [x] Skip `.claude/workflow/skill-dependencies.yaml` registration: no downstream skill consumes the resume-state artifact as a typed input.
- [x] Author the dedicated compact-boundary runbook page under `.claude/workflow/orchestrator/` documenting the operator signals, the framework signals, and the `/compact` boundary.
- [x] Insert the `workflow_state`-keyed branch in `.claude/workflow/orchestrator/startup.md` `Session Resume Protocol` (lines 145-155): after step 2 (`Check /.spec/orchestrator/.hook-state.json for a blocking checkpoint_gate`) and before step 3, add a conditional: "If active workspace `workflow_state: awaiting_operator_resume`, read `resume_state_path` immediately, summarize the parked state to the operator, and wait for the documented `next_phase_dispatch_cue` before finalizing the parked handoff for invocation."
- [x] Update `.claude/workflow/orchestrator/state-and-modes.md` with the documented relationship between workspace `state.md`, `workflow_state`, `resume_state_path`, and the new sibling artifact.
- [x] Update `.claude/workflow/orchestrator.md` `Runbook Trigger Map` with the compact-class trigger row.
- [x] Update `.claude/docs/reference-index.md` `Skills` and `Workflow` sections (runbook page row) in the same edit pass.

### Pass 3 — Vocabulary and framework-overview integration

- [x] Add the **Workspace Resume State** row to `.claude/docs/concepts.md` contrasted against Handoff, Checkpoint, Deterministic verification, Approval Log entry, Correction, and Operator invariant.
- [x] Extend `.claude/docs/llm-context.md` "State Structure" with one paragraph for the new artifact and its canonical path.
- [x] Add the "Session-Boundary Continuity" subsection to `.claude/docs/framework-overview.md` under or near `## Operator Invariants, Handoffs, Corrections, And Deferrals` (line 403) extending the handoff intent to agent-to-agent across a session boundary.
- [x] Update `.claude/docs/reference-index.md` `Documentation` section with the new vocabulary and overview entries in the same edit pass.

### Pass 4 — Hook surfaces, Task-lane wiring, Phase Contracts row

Land both severities, the Task delegation, and the Phase Contracts row promotion in the same atomic change per Fork 3 evidence-file-singleton resolution and per planning Decision item 9.

- [x] Resolve the `userprompt-controls.ts` scope contradiction by updating the file header to scope in compact-class detection as a narrowly bounded literal-match exception. Replace lines 2-7's `"without performing any semantic matching or skill suggestion behavior"` with `"without performing arbitrary semantic matching or skill suggestion behavior; compact-class operator language is the one narrow literal-match exception, see ## Compact Boundary Detection below."`.
- [x] Add a `## Compact Boundary Detection` JSDoc block above the new rule with an explicit `"no further literal-match exceptions without an issue authorizing the addition"` guard.
- [x] Implement a literal-pattern matcher keyed on operator phrases: `/compact`, `compact the (conversation|context)`, `compact now`, `let's compact`. Fire the warning only when the active workspace's `workflow_state !== 'awaiting_operator_resume'` or the resume-state artifact is stale. Emit a `WARN` log via `emit` and surface an `additionalContext` recommendation pointing at `admin-create-resume-state`.
- [x] Author `.claude/hooks/validation/freshness-predicates.ts` exporting pure predicate functions for: `resume_state_path` present + on disk + schema-valid against `resume-state.schema.yaml`; `prepared_at` not older than workspace `state.md` `last_updated`; parked-handoff path resolves; parked-handoff content digest matches the artifact's recorded digest; parked-handoff `user_confirmation.proceed: false`. Drop `session_id_at_prep match` from this set per Path A.
- [x] Extend `.claude/hooks/validation/validate-orchestrator-work.ts` with an exported `validateResumeDispatch(toolInput: ToolInput): ValidationResult` companion function that: reads the active workspace and loads `.spec/workspaces/<workspace>/orchestrator/state.md`; extracts `workflow_state` and `resume_state_path` via the existing `frontmatter-utils` helpers; if `workflow_state: awaiting_operator_resume`, runs the five freshness predicates from `freshness-predicates.ts`; blocks dispatch with a structured `[tamdoma][BLOCK][resume-dispatch]` message naming the failing predicate. Keep the existing Write-path `validateOrchestratorWork` function untouched in its top-level shape; the new function is a separate top-level export.
- [x] Add a documentation header block to `validate-orchestrator-work.ts` (under the existing JSDoc) declaring the new resume-dispatch boundary responsibility so the extended scope is discoverable to future maintainers.
- [x] **Wire `pretool-task.ts` to call `validateResumeDispatch`.** Codex's correction (verified at `hooks/index.ts` lines 260-261 and the existing `pretool-task.ts` priority-based enforcement engine): the Task path must invoke the exported function from `validate-orchestrator-work.ts` before allowing dispatch. The delegation lives in `pretool-task.ts`, but the Phase Contracts row's `evidence` literal continues to name `validate-orchestrator-work.ts` because that file holds the actual gate logic. Treat `pretool-task.ts`'s call as plumbing, not as a second evidence anchor.
- [x] Add the blocking Phase Contracts row directly to `.claude/workspaces/global/blueprints/_template.md` `### Blocking` table. Skip the advisory intermediate (Claude's finding: the Advisory table at lines 148-152 is currently empty — header only, no data rows — so there is no advisory row to promote). Row literal: `| \`resume-state-park-and-dispatch\` | resumed-phase-startup | next-phase-dispatch | - | - | hook | hook | validate-orchestrator-work | PCC-RST-001 | .claude/hooks/validation/validate-orchestrator-work.ts |`. Meta-skill upkeep gate (tracked in runbook annotation): `meta-create-blueprint; meta-update-skill-subroutines`.
- [x] Verify no pre-existing advisory row for resumed phase startup / compact boundary exists on `_template.md`; if one does (sanity check; Claude's grounding says no), remove it in the same edit pass.

### Pass 5 — Worked example, fixtures, verification

- [x] Author the worked-example mini-blueprint under `.claude/workflow/orchestrator/` (chosen explicitly over a full workspace blueprint per synthesis decision). Reuse the `admin-design-mini-blueprint` plan precedent. The mini-blueprint demonstrates: long run reaches mid-stream state; orchestrator invokes `admin-create-resume-state`; conversation compacts; fresh agent picks up workspace from summary-only context; reads `resume-state.md`; dispatches the next phase as a single operator-authorized action.
- [x] Author the skill-side fixture suite under `.claude/skills/admin-create-resume-state/kit/fixtures/`: clean park/resume, missing artifact, stale by `prepared_at` newer than `last_updated`, schema-invalid artifact, missing next handoff path, parked handoff with `user_confirmation.proceed: true`, parked-handoff digest mismatch, operator-authorized final dispatch. (Drop the `session_id_at_prep`-stale fixture per Path A; replace with the `prepared_at`-stale fixture.)
- [x] Author the validator-side fixture suite under `.claude/hooks/tests/` matching the existing hook-test convention: one fixture case per blocked predicate (artifact missing; artifact schema-invalid; `prepared_at` stale; parked-handoff path missing; parked-handoff digest mismatch; parked-handoff unsafe `proceed: true`) plus the allowed-dispatch case. Wire one of these to exercise `pretool-task.ts` end-to-end so the Task-lane delegation is regression-covered, not just the validator function in isolation.
- [x] Run `bun run hooks:typecheck`. Must pass.
- [x] Run `bun run hooks:verify`. Must pass.
- [x] Run `bun run contracts:verify`. Must pass with the new blocking row.
- [x] Run `bun run skills:scan` if the skill catalog inventory is wired to it. Must pass.
- [x] Confirm all `## Done Means` items below are satisfied; no orphaned references to earlier working names remain.

## Review Addendum

- Last review date: 2026-05-24
- Checked by agent: Codex (initial D-merge pass); Claude Opus 4.7 1M (independent co-verifying re-check)
- Checker LLM: GPT-5 Codex (Codex pass); Claude Opus 4.7 1M (Claude pass)
- Addendum authored by: Codex (D-merge promotion); Claude (co-attribution + re-check log entry)
- Issue state: D-merge-orchestrator-resume-contract
- Summary: Clean re-check from both reviewers. Codex's D-merge promotion was independently re-verified by Claude against the live worktree: malformed workspace `resume_state_path` fails closed in `freshness-predicates.ts:69-74` + `:111-117`; workspace `state.md` read errors fail closed via `loadFrontmatterFile` at `validate-orchestrator-work.ts:185-197` + `:260-267`; `.claude/hooks/tests/test-resume-state-contract.ts` is indexed at `.claude/docs/reference-index.md:255`; `predicateLastGreenVerdictsDoNotClaimParkedPhase` at `freshness-predicates.ts:188-214` is wired into `evaluateResumeReadiness:285`. Full verification suite green: `bun .claude/hooks/tests/test-resume-state-contract.ts` 26/26, `bun run hooks:typecheck`, `bun run hooks:verify` 32/32, `bun run contracts:verify` ok (pre-existing warning-only `test-audit-backlink-portfolio` rows unrelated), `bun run skills:scan` compliant=60 failures=0 orphans=0.

### Fix Checklist
- [x] No required fixes found in this review.
  - [x] Verified malformed workspace `resume_state_path` fails closed as `resume_state_artifact` (Codex + Claude).
  - [x] Verified workspace `state.md` read errors fail closed as `workspace_state_artifact` (Codex + Claude).
  - [x] Verified `.claude/hooks/tests/test-resume-state-contract.ts` is indexed in `.claude/docs/reference-index.md` (Codex + Claude).
  - [x] Verified `last_green_verdicts` cannot claim the parked handoff phase as green (Codex + Claude).
  - [x] Verified focused and broad framework checks pass (Codex: typecheck/hooks/diff; Claude: typecheck/hooks/contracts/skills/26-test resume-state suite).

## Regression Checklist

- [x] Blueprints that never invoke `admin-create-resume-state` behave identically. The new skill is opt-in.
- [x] `mode` remains limited to `blueprint | direct`. No code path treats `awaiting_operator_resume` as a `mode` value.
- [x] `state-workspace.schema.yaml` `version: "1.1.0"` does not break existing instance `_schema_version: "1.0.0"` consumers (additive optional fields only).
- [x] `validate-state-transition.ts` accepts entry into `awaiting_operator_resume` from `phase_active`, `phase_review`, `ready`, and exit to `phase_active`, `ready`, `blocked`. Transitions outside this graph are still rejected.
- [x] `validate-yaml-frontmatter.ts` `getSchemaForPath` returns `resume-state.schema.yaml` for the resume-state path pattern and continues returning the correct schemas for all existing branches (state.md, state-root.md, others).
- [x] `userprompt-controls.ts` continues to handle framework control tokens and checkpoint responses; the compact-boundary warning is additive and never fires when active workspace is already in `awaiting_operator_resume` with a fresh artifact.
- [x] `validate-orchestrator-work.ts`'s existing Write-path responsibility is preserved unchanged; the new `validateResumeDispatch` function does not share state or mutate shared module-level data with the Write path.
- [x] `pretool-task.ts`'s existing Task PreToolUse behavior is preserved; the new delegation to `validateResumeDispatch` is invoked only when the active workspace is in `awaiting_operator_resume`.
- [x] `contracts:verify` passes both with the new blocking row and against the existing rows. The `CROSS_CHECK_MATRIX[hook]` predicate continues to resolve the evidence path to one file under `.claude/hooks/`.
- [x] `.claude/docs/reference-index.md` rows for the new skill, schema, runbook, and docs entries pass `bun run skills:scan` / `bun run docs:reference-index-verify` (or the equivalent the framework currently runs in `framework:verify`).
- [x] Existing `admin-design-mini-blueprint`, `admin-review-handoff`, `admin-project-status` skills continue to load and pass their existing fixture suites.
- [x] The Resume Gate step in `startup.md` ("If state and blueprint disagree, repair `state.md` before spawning anything") still wins when the resume-readiness artifact is stale.

## Rollout Notes

- The change lands as one atomic implementation pass per planning Decision item 9 and Done Means. Do not split into two PRs. The advisory row in `_template.md` is empty today; the blocking row is the first row added.
- Schema bump `state-workspace.schema.yaml` `version: "1.0.0"` -> `"1.1.0"` is additive. Existing instance files do not need migration.
- Reference-index updates land in the same edit pass as each pass's file additions per the per-pass discipline `tamdoma-implement-issue` enforces.
- If `bun run contracts:verify` fails after Pass 4, do not split the Phase Contracts row promotion into a separate change. Fix the validator wiring or the row literal in the same change.
- If review uncovers the Codex simpler-alternative escape hatch (ship skill + schema + docs first, defer hard block and row promotion), it is reject-by-default per Constraints And Exclusions. Document any deviation in `_template.md`'s `reason_blocking_not_owned` before reverting the row.

## Done Means

- All five forks from `planning/plan.md` `## Decision Framing` remain resolved per `planning/plan.md` `## Judge Synthesis` and `## Decision`; the implementation honors all ten Decision items.
- All Ordered Execution Structure passes are complete in code with `## Detailed Checklist` items in each pass checked.
- All Acceptance Criteria items from `planning/plan.md` (items 1-10) pass against the worked-example mini-blueprint and the new fixture suites.
- The framework's docs, schemas, hooks, runbook, and skill catalog refer to the new artifact class by one finalized name (**Workspace Resume State**, file `resume-state.md`, schema `resume-state.schema.yaml`, skill `admin-create-resume-state`), with no orphaned references to earlier working names.
- The Phase Contracts row on `.claude/workspaces/global/blueprints/_template.md` carries `enforced_by: hook`, `blocks_at_kind: hook`, evidence `.claude/hooks/validation/validate-orchestrator-work.ts`, failure code `PCC-RST-001`, and meta-skill upkeep gate `meta-create-blueprint; meta-update-skill-subroutines`.
- `.claude/hooks/pretool/pretool-task.ts` invokes the exported `validateResumeDispatch` from `validate-orchestrator-work.ts`. A hook test exercises the end-to-end Task-lane block.
- `.claude/hooks/userprompt/userprompt-controls.ts` carries the scoped header update plus the `## Compact Boundary Detection` JSDoc with the "no further literal-match exceptions without an issue authorizing the addition" guard.
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` `getSchemaForPath` returns `resume-state.schema.yaml` for the resume-state path pattern.
- `.claude/workflow/state-machine.json` declares `awaiting_operator_resume` with reciprocal `can_transition_to` edges.
- `.claude/schemas/state-workspace.schema.yaml` declares `workflow_state` and `resume_state_path`. `.claude/schemas/resume-state.schema.yaml` declares the full field set with `session_id_at_prep` marked as an optional best-effort marker, not a hard-block predicate.
- `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run contracts:verify`, and `bun run skills:scan` (where applicable) all pass.
- `.claude/docs/reference-index.md` updates landed in the same edit passes that added the corresponding files.

## Framework Anchors

Inherited from `planning/plan.md` `## Framework Anchors` and extended with the implementation-phase anchors below per `.claude/docs/reference-index.md` `Related Docs` columns for every touched file, plus `framework-overview.md` for framework-intent grounding, plus `naming-convention.md` and `skill-shape-contract.md` since the implementation adds a skill and a schema.

### Skills

- `.claude/skills/admin-design-mini-blueprint/SKILL.md` — frontmatter shape, halt-code pattern, kit/quickref structure, mini-blueprint embedded plan precedent for the worked example.
- `.claude/skills/admin-review-handoff/` — admin-prefix orchestrator-discipline ownership pattern.
- `.claude/skills/admin-project-status/` — read-only state-reader precedent.
- `.claude/skills/_principles/principles-meta.md` — meta-skill creation and maintenance standards.

### Documentation

- `.claude/docs/reference-index.md` — required first lookup surface; target for rows in Skills, Schemas, Workflow, and Documentation sections.
- `.claude/docs/framework-overview.md` — Session-Boundary Continuity subsection target near `## Operator Invariants, Handoffs, Corrections, And Deferrals` (line 403).
- `.claude/docs/concepts.md` — Workspace Resume State vocabulary row target.
- `.claude/docs/llm-context.md` — State Structure paragraph target.
- `.claude/docs/naming-convention.md` — controlled-verb list justifying `admin-create-resume-state`.
- `.claude/docs/architecture.md` — `.claude/` vs `.spec/` boundary; the artifact lives in `.spec/`, the hook evidence lives in `.claude/`.
- `.claude/docs/validation.md` — soft/hard severity split reference.

### Workflow

- `.claude/workflow/orchestrator.md` — Runbook Trigger Map; compact-class row target.
- `.claude/workflow/orchestrator/startup.md` — Session Resume Protocol; workflow_state-keyed branch target (lines 145-155).
- `.claude/workflow/orchestrator/state-and-modes.md` — workflow_state / resume_state_path relationship target.
- `.claude/workflow/orchestrator/handoff-schema.md` — single invoke authority; reference-by-path constraint source.
- `.claude/workflow/orchestrator/verification.md` — boundary between deterministic deliverable verification and resume-readiness validation.
- `.claude/workflow/skill-shape-contract.md` — SKILL.md durable shape.
- `.claude/workflow/templates/workspace-state-template.md` — additive seed target.
- `.claude/workflow/templates/state-template.md` — line 28 inline enum comment target.
- `.claude/workflow/state-machine.json` — `awaiting_operator_resume` state and reciprocal transitions target.
- `.claude/workflow/scripts/contracts-verify.ts` — `CROSS_CHECK_MATRIX[hook]` single-evidence-file constraint source.

### Principles

- `.claude/skills/_principles/principles-meta.md` — meta-skill creation and maintenance posture.

### Root Artifacts

- `.claude/schemas/state-workspace.schema.yaml` — `workflow_state` + `resume_state_path` additive fields target; version bump to 1.1.0.
- `.claude/schemas/state-root.schema.yaml` — schema-authoring style reference (not a direct target).
- `.claude/hooks/index.ts` — exits for non-Write/Edit at lines 260-261 (the routing constraint that forces Pass 4's `pretool-task.ts` wiring).
- `.claude/hooks/pretool/pretool-task.ts` — Task PreToolUse priority-based enforcement engine; new delegation site to `validateResumeDispatch`.
- `.claude/hooks/userprompt/userprompt-controls.ts` — soft-warning surface; header rewrite plus `## Compact Boundary Detection` block.
- `.claude/hooks/validation/validate-orchestrator-work.ts` — sole Phase Contracts evidence file; gains exported `validateResumeDispatch` companion function.
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` — `getSchemaForPath` lines 89-111; resume-state path-pattern branch additive.
- `.claude/hooks/validation/validate-state-transition.ts` — already reads `workflow_state`; consistency target after Pass 1.
- `.claude/hooks/validation/validate-phase-sequence.ts` — already reads `workflow_state`; consistency target after Pass 1.
- `.claude/workspaces/global/blueprints/_template.md` — `### Blocking` table row addition; `### Advisory` table currently empty (no row to remove).

## Doc/Code Tensions

Inherited from `planning/plan.md` `## Doc/Code Tensions` (six tensions resolved at synthesis). Re-evaluated during the implementation grounding pass; one additional implementation-phase tension surfaced:

- **`hooks/index.ts` Write/Edit-only routing vs `validate-orchestrator-work.ts` as Phase Contracts evidence for Task-dispatch failure mode.** `hooks/index.ts` line 4 comment and lines 260-261 confirm the entrypoint exits for non-Write/Edit tools before calling `preWriteValidation`. The Phase Contracts row's intent (block unsafe Task dispatch) cannot be satisfied by extending `validate-orchestrator-work.ts` alone; the Task path must dispatch through `.claude/hooks/pretool/pretool-task.ts`. **Resolution:** Pass 4 wires `pretool-task.ts` to call the exported `validateResumeDispatch` from `validate-orchestrator-work.ts`. The Phase Contracts row's `evidence` literal continues to name `validate-orchestrator-work.ts` because that file owns the gate logic; `pretool-task.ts` is plumbing, not a second evidence anchor.

## Addendum Log

- 2026-05-24 - Clean review by Codex using GPT-5 Codex (current session). Re-checked the completed implementation against the plan, framework anchors, reference-index rows, and live hook/schema/workflow surfaces. No blocking findings remain. Verification rerun: `bun .claude/hooks/tests/test-resume-state-contract.ts` passed 26/26, `bun run hooks:typecheck` passed, `bun run hooks:verify` passed, `bun run contracts:verify` passed with existing warning-only backlink portfolio rows, `bun run skills:scan` passed, and `git --no-pager diff --check` passed with line-ending warnings only. Active Review Addendum refreshed for `D-merge-orchestrator-resume-contract`.

- 2026-05-20 — Placeholder file created during portable seed report import; awaiting planning synthesis before implementation drafting begins.
- 2026-05-24 — Implementation synthesis written from `implementation/plan.md` (pre-synthesis placeholder), `planning/plan.md` (synthesized), `implementation/claude.md` (`# Position` through `## Rebuttal Addendum`), and `implementation/codex.md` (`# Position` through `## Rebuttal Addendum`). Live framework checks: `.claude/hooks/index.ts` (Write/Edit-only routing confirmed at line 4 comment and lines 260-261, validating Codex's `pretool-task.ts` wiring concern); `.claude/hooks/pretool/pretool-task.ts` (Task PreToolUse entrypoint confirmed present). No remaining real fork required user choice. Synthesis lands the convergent five-pass implementation shape with three folded resolutions: (1) `pretool-task.ts` wiring requirement explicit in Pass 4 (Codex's rebuttal); (2) `validate-yaml-frontmatter.ts` `getSchemaForPath` branch as one-line additive in Pass 1 (Codex's gap call-out, Claude's pushback on workstream-elevation accepted); (3) `session_id_at_prep` dropped from hard-block predicate set with the field demoted to an opportunistic schema marker (Path A from Claude's rebuttal). Claude's four live-file drift additions carried forward unchanged: `state-machine.json` enum update, empty `_template.md` advisory table -> direct blocking-row write, `userprompt-controls.ts` header rewrite to scope in compact-class detection as the single literal-match exception, `state-template.md` line 28 enum comment update. Fork 3 evidence-file singleton held: `validate-orchestrator-work.ts` is the sole `evidence` literal; `pretool-task.ts` delegation is plumbing, not a competing anchor. Worked-example shape pinned as mini-blueprint embedded in runbook (Codex's flag accepted as explicit synthesis decision). Brief rewritten from placeholder into execution-grade contract per `## Synthesis Rule` step 8.
- 2026-05-24 — QA review by Codex using GPT-5 Codex (current session). Static review confirmed the planned schema, skill, runbook, vocabulary, template, reference-index, Phase Contracts, and Task-lane wiring surfaces are present. Focused verification run: `bun .claude/hooks/tests/test-resume-state-contract.ts` passed. Additional edge probes found two required fixes: malformed parked handoff JSON can throw through `pretool-task.ts`'s pre-enforcement fail-open catch and allow dispatch, and `resume-state.md` without `_schema_version` is treated as a legacy-compatible schema pass. Active Review Addendum updated with required fix checklist; issue remains `I-ready-orchestrator-resume-contract`.
- 2026-05-24 - QA findings fixed: malformed parked handoff JSON and unreadable parked handoff reads now fail through explicit freshness predicates instead of throwing through the Task hook, and `resume-state.md` without `_schema_version` no longer enters legacy compatibility. Added focused regressions for missing schema version, malformed parked handoff with matching digest, pretool end-to-end malformed JSON blocking, non-awaiting workspace allowance, and compact prompt warning/non-warning behavior. Verification rerun: `bun run hooks:typecheck`, `bun .claude/hooks/tests/test-resume-state-contract.ts`, `bun run hooks:verify`, `bun run contracts:verify`, and `bun run skills:scan` all pass. `contracts:verify` still reports existing warning-only malformed `outputs_written` rows under `test-audit-backlink-portfolio` and exits ok.
- 2026-05-24 - Issue root renamed from `I-ready-orchestrator-resume-contract` to `C-ready-orchestrator-resume-contract` in the active worktree and main checkout after verification and QA fixes completed.
- 2026-05-24 - Review by Codex using GPT-5 Codex (current session). Required fixes found: `resume-state.schema.yaml` artifacts with legacy `_schema_version` values still pass compatibility before the schema enum can reject them, and `resume-state.md` artifact read failures can throw through `pretool-task.ts`'s pre-enforcement fail-open catch. Focused verification rerun: `bun run hooks:typecheck` and `bun .claude/hooks/tests/test-resume-state-contract.ts` pass. Active Review Addendum updated with unchecked fixes; issue moved to `C-fix-orchestrator-resume-contract`.
- 2026-05-24 - Independent re-check by Claude (Opus 4.7 1M) at operator request ("Check codex implementation"). Verified Codex's two findings against the live code: `validate-yaml-frontmatter.ts:194` does put legacy `_schema_version` resume-state documents into compatibility mode at line 197 before the enum check at line 222 runs; `pretool-task.ts:40-45` does call `validateResumeDispatch` inside the outer `try` whose `catch` at line 74 calls `exitAllow()`. Carried both forward in the active Review Addendum. Surfaced four additional findings: (3) resume-state schema's `items: { type: object, fields: { ... } }` syntax is dead code against the validator's `item_fields:` handler (`validate-yaml-frontmatter.ts:247-301`), so the inner shape of `last_green_verdicts`, `open_items_register`, `operator_authorizations_carried_forward`, and `mini_blueprints_completed` is never enforced; (4) the synthesis Risk section's required `last_green_verdicts[].verified_at` vs parked phase state predicate is missing from `freshness-predicates.ts`; (5) `validateResumeDispatch` blocks every Task dispatch when the artifact is stale, including dispatches that target `admin-create-resume-state` itself — deadlock risk with no documented recovery procedure; (6) additional unguarded `fs.readFileSync` sites in `freshness-predicates.ts:74,95` and a non-comprehensive errno whitelist in `readTextFile:70` share Codex Finding 2's fail-open root cause at additional call sites. Issue stays at C-fix; six unchecked fix items in the active checklist.
- 2026-05-24 - C-fix repair pass by Codex. All six Review Addendum items are fixed and checked: `resume-state.schema.yaml` requires exact `_schema_version: "1.0.0"`, resume-state arrays now use enforced `item_fields:`, datetime validation covers top-level and nested fields, resume-state and handoff read errors return failed freshness predicates instead of throwing through the Task prehook, `last_green_verdicts` consistency is checked against the workspace `last_updated` floor, and `admin-create-resume-state` has a documented recovery lane through the Task prehook for stale artifacts. QA reviewer found two regression gaps; both were closed with an end-to-end recovery-spawn test and an `EBUSY`-style read-error test. Verification rerun: `bun .claude/hooks/tests/test-resume-state-contract.ts` (23 passed), `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run contracts:verify`, `bun run skills:scan`, and `git --no-pager diff --check` pass. `contracts:verify` still reports existing warning-only malformed `outputs_written` rows under `test-audit-backlink-portfolio` and exits ok.
- 2026-05-24 - Review by Codex using GPT-5 Codex (current session). Re-check found one remaining resume-dispatch fail-open path: malformed workspace `resume_state_path` metadata throws through `resolveRepoRelativePath` before becoming a failed predicate, and `pretool-task.ts`'s pre-enforcement catch exits allow. A direct pretool probe with `workflow_state: awaiting_operator_resume` and object-shaped `resume_state_path` exited status 0 with no block. Also found `.claude/hooks/tests/test-resume-state-contract.ts` missing from `.claude/docs/reference-index.md`. Focused verification rerun: `bun .claude/hooks/tests/test-resume-state-contract.ts` and `bun run hooks:typecheck` pass. Active Review Addendum updated with unchecked fixes; issue moved to `C-fix-orchestrator-resume-contract`.
- 2026-05-24 - Independent re-check by Claude (Opus 4.7 1M) at operator request ("check codex implementation"). Verified the prior six items are fixed against the live code: resume-state `_schema_version` enforced exactly at `validate-yaml-frontmatter.ts:206-213`; schema rewritten to use `item_fields:` syntax the validator already handles; `freshness-predicates.ts:76-83` `readTextFile` is catch-all and all internal `fs.readFileSync` sites route through it; `predicateLastGreenVerdictsConsistent` present at `freshness-predicates.ts:151-177` and wired into `evaluateResumeReadiness` at line 244; `admin-create-resume-state` whitelisted at `validate-orchestrator-work.ts:262-264`; the full 23-test contract suite (including the EBUSY-mocked path and the recovery-spawn end-to-end test) passes. Verified Codex's two new findings (items 1-2) against the live code: `resolveRepoRelativePath` at `freshness-predicates.ts:67-70` does `.replace()` on its input and throws when `resume_state_path` is non-string, propagating through `predicateResumeStateArtifact:110` to `pretool-task.ts`'s outer fail-open catch. Surfaced one additional finding (item 3): the new `loadWorkspaceStateFrontmatter` helper introduced by the prior C-fix repair at `validate-orchestrator-work.ts:182-194` calls `fs.readFileSync(statePath, 'utf8')` at line 188 without try/catch — the same fail-open class as Codex's item 1 and the original Codex Finding 2 from the prior round, at a distinct new call site. The existing `resume readiness converts non-whitelisted fs read errors into blocks` test only mocks the resume-state path, not the workspace `state.md` path. Also added a residual-risk note (item 4) on the prior item 4 interpretation: the chosen `last_updated` floor for `predicateLastGreenVerdictsConsistent` is defensible per that addendum's `(or last_updated floor)` wording but does not catch the synthesis Risk section's "parked mid-phase with a tampered last-green verdict" threat model; operator decision required to accept-and-document or strengthen-with-phase-history. Issue stays at `C-fix-orchestrator-resume-contract`.
- 2026-05-24 - QA reviewer pass by Codex using GPT-5 Codex (current session). Verified the active Review Addendum repair items only: malformed workspace `resume_state_path` now returns a failed `resume_state_artifact` predicate before `resolveRepoRelativePath`; workspace `state.md` read failures route through `loadFrontmatterFile` and block as `workspace_state_artifact`; `.claude/hooks/tests/test-resume-state-contract.ts` is indexed in `.claude/docs/reference-index.md`; and `predicateLastGreenVerdictsDoNotClaimParkedPhase` blocks carried green verdicts that claim the parked handoff phase. Focused verification rerun: `bun .claude/hooks/tests/test-resume-state-contract.ts` passed 26/26, `bun run hooks:typecheck` passed, `bun run hooks:verify` passed, and `git --no-pager diff --check` passed with line-ending warnings only. Active Review Addendum checklist updated to checked for the verified repair items; no blocking QA findings remain.
- 2026-05-24 - Independent co-verifying re-check by Claude (Opus 4.7 1M) at operator request ("check codex implementation"). Re-read the live worktree at the C-ready root and re-verified each of the four repaired items against the live code: (1) `freshness-predicates.ts:69-74` `workspaceResumeStatePath` returns null on non-string `resume_state_path`, so `predicateResumeStateArtifact:111-117` short-circuits to a failed `resume_state_artifact` predicate before `resolveRepoRelativePath` is reached; (2) `.claude/docs/reference-index.md:255` carries the `test-resume-state-contract.ts` row with description and related-docs columns populated; (3) `validate-orchestrator-work.ts:185-197` `loadWorkspaceStateFrontmatter` routes through `loadFrontmatterFile` (catch-all `readTextFile`), and `validateResumeDispatch:260-267` returns a structured `[tamdoma][BLOCK][resume-dispatch]` exit on workspace-state read failure; (4) `freshness-predicates.ts:188-214` `predicateLastGreenVerdictsDoNotClaimParkedPhase` is wired into `evaluateResumeReadiness` at line 285. Verification rerun: `bun .claude/hooks/tests/test-resume-state-contract.ts` 26 passed / 0 failed, `bun run hooks:typecheck` ok, `bun run hooks:verify` 32 passed / 0 failed, `bun run contracts:verify` ok (pre-existing warning-only `test-audit-backlink-portfolio` rows unrelated), `bun run skills:scan` compliant=60 failures=0 orphans=0. Issue root renamed C-ready -> D-merge in both worktree and main checkout via `git mv` with explicit operator authorization; filesystem and staged index agree on one canonical root in each location.
