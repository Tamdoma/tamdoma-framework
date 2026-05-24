# Implementation Brief — Orchestrator Resume Contract

## Inherited Intent Snapshot

**Requested change**

To be inherited from the synthesized `planning/plan.md` once planning is complete. The seed proposes a new `admin`-prefix skill, a typed schema, a canonical storage location under `.spec/workspaces/<name>/orchestrator/`, hook coverage at the compact boundary, vocabulary entries in `concepts.md` and `llm-context.md`, and a runbook update under `.claude/workflow/orchestrator/`.

**Execution outcome sought**

To be inherited from the synthesized `planning/plan.md` once planning is complete.

**Why this implementation matters now**

To be inherited from the synthesized `planning/plan.md` once planning is complete.

**Constraints and exclusions**

To be inherited from the synthesized `planning/plan.md` once planning is complete.

**Complexity posture**

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Specifically: extend the existing workspace runtime state schema rather than introduce a parallel state surface, reuse `userprompt-controls.ts` and `.claude/hooks/validation/` rather than introduce a new hook category, and slot the new skill into the existing admin-prefix neighborhood rather than introduce a new skill prefix.

**Execution trigger**

The implementation phase begins when `planning/plan.md` synthesis is complete, both planning consultant files contain substantive independent positions plus substantive rebuttal addendums, and the issue root has been renamed from `P-synth-...` to `I-draft-...` after planning approval.

## Implementation Scope

Inherited from the synthesized planning plan. Placeholder until planning synthesis lands.

## Non-Goals

Inherited from the synthesized planning plan. Placeholder until planning synthesis lands.

## Deliverables

Inherited from the synthesized planning plan. Placeholder until planning synthesis lands.

## Risks

Inherited from the synthesized planning plan. Placeholder until planning synthesis lands.

## Ordered Execution Structure

Inherited from the synthesized planning plan. Placeholder until planning synthesis lands.

## Review Addendum

- Last review date: 2026-05-24
- Issue state: C-fix-orchestrator-resume-contract (transitioned from C-ready when this review found no implementation surface)
- Summary: No implementation surface exists for this issue. None of the eight `## Deliverables` rows from `planning/plan.md` have been authored: no schema under `.claude/schemas/`, no new admin-prefix skill under `.claude/skills/`, no hook surface modification, no runbook, no vocabulary entries, no `framework-overview.md` subsection, no reference-index rows, no worked example. `git diff --stat HEAD -- . ':(exclude)issues'` is empty on the worktree branch. The pre-existing skill `admin-pbn-resume` belongs to a different merged issue (`satellite-network-blueprint-orc`, commit `520713ff`) and is not the implementation surface. Additionally, the prior synthesis commit `cf904a5b` claimed in its message to have rewritten `implementation/plan.md` from placeholder into a five-pass execution contract, but its diffstat shows `implementation/plan.md | 0` lines changed; the inherited intent, scope, deliverables, ordered execution structure, regression checklist, and done-means sections are still the original placeholder text. The implementation phase was launched against a plan that was never populated.

### Fix Checklist

- [ ] Rewrite `implementation/plan.md` from placeholder into an execution-grade brief that inherits scope from `planning/plan.md` and resolves the five planning forks into a concrete ordered execution structure with deliverables, risks, regression checklist, and done-means. The prior synthesis pass (commit `cf904a5b`) did not actually write this content; re-run `tamdoma-consult-issue implementation` synthesis against the populated planning brief.
  - [ ] Inherited Intent Snapshot: replace placeholders with concrete `Requested change`, `Execution outcome sought`, `Why this implementation matters now`, and `Constraints and exclusions` drawn from `planning/plan.md`.
  - [ ] Implementation Scope: enumerate the concrete files and surfaces to be authored or modified.
  - [ ] Ordered Execution Structure: pass-by-pass sequence covering schema, skill, runbook, vocabulary, hook surface, and worked example.
  - [ ] Regression Checklist: enumerate the four `### Workstream G` verifications from `planning/plan.md`.
  - [ ] Done Means: enumerate the eight `## Acceptance Criteria` rows from `planning/plan.md`.
- [ ] Author the resume-readiness schema under `.claude/schemas/` covering `prepared_at`, `last_green_verdicts[]`, `next_phase_handoff_path`, `next_phase_dispatch_cue`, `open_items_register[]` (discriminated-union categories), `operator_authorizations_carried_forward[]`, `mini_blueprints_completed[]`, `session_id_at_prep`, and `_schema_version`.
- [ ] Extend `.claude/schemas/state-workspace.schema.yaml` with `workflow_state` enum (at least `active`, `awaiting_operator_resume`) and an optional `park_state_path` field. No such field exists today — verified.
- [ ] Add an `awaiting_operator_resume` state and its transitions to `.claude/workflow/state-machine.json`.
- [ ] Branch `validate-yaml-frontmatter.ts` `getSchemaForPath` to route the new schema for resume-readiness artifacts at `.spec/workspaces/<name>/orchestrator/<resume-artifact>.md`.
- [ ] Author the new admin-prefix skill under `.claude/skills/<final-name>/` with `SKILL.md`, `kit/quickref.md`, scripts, and the five-step witness checklist with halt codes. The existing `admin-pbn-resume` skill is from the merged `satellite-network-blueprint-orc` issue and is unrelated; do not collide.
- [ ] Update `.claude/workflow/orchestrator/startup.md` with the `Session Resume Protocol` and `Resume Gate` branches keyed on `workflow_state: awaiting_operator_resume`.
- [ ] Update `.claude/workflow/orchestrator.md` `Runbook Trigger Map` with the compact-class trigger row.
- [ ] Update `.claude/workflow/orchestrator/state-and-modes.md` documenting the new `workflow_state` field and its relationship to `state.md`.
- [ ] Add the `Workspace Resume State` (or finalized name) row to `.claude/docs/concepts.md`.
- [ ] Extend `.claude/docs/llm-context.md` `State Structure` with the new artifact.
- [ ] Add the `Session-Boundary Continuity` subsection to `.claude/docs/framework-overview.md`.
- [ ] Update `.claude/docs/reference-index.md` `Skills`, `Schemas`, `Workflow`, and `Documentation` sections.
- [ ] Wire the compact-class soft warning into `.claude/hooks/userprompt/userprompt-controls.ts` with the documented header-scope guard.
- [ ] Add `validateResumeDispatch` to `.claude/hooks/validation/validate-orchestrator-work.ts` and wire it from `.claude/hooks/pretool/pretool-task.ts` (the Task lane runs through `pretool-task.ts`, not `index.ts`, which short-circuits at line 260-261 for non-Write/non-Edit tools).
- [ ] Add freshness-predicate helper at `.claude/hooks/validation/freshness-predicates.ts`.
- [ ] Promote the Phase Contracts row in `.claude/workspaces/global/blueprints/_template.md` from advisory to blocking with `enforced_by: hook`, `blocks_at_kind: hook`, evidence `.claude/hooks/validation/validate-orchestrator-work.ts`.
- [ ] Author the worked-example blueprint round-trip plus the acceptance harness under the new skill's `kit/fixtures/` or `.claude/hooks/tests/`.
- [ ] Run `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run contracts:verify`, and `bun run skills:scan` clean before re-check.

## Regression Checklist

Inherited from the synthesized planning plan. Placeholder until planning synthesis lands.

## Rollout Notes

Inherited from the synthesized planning plan. Placeholder until planning synthesis lands.

## Done Means

Inherited from the synthesized planning plan. Placeholder until planning synthesis lands.

## Framework Anchors

Inherited from `planning/plan.md` `## Framework Anchors` and extended with the implementation-phase anchors documented in `.claude/docs/reference-index.md` `Related Docs` columns for every touched file, plus `framework-overview.md` for framework-intent grounding, plus `naming-convention.md` and `skill-shape-contract.md` since the implementation adds a skill and a schema.

## Doc/Code Tensions

Inherited from `planning/plan.md` `## Doc/Code Tensions`. To be re-evaluated during the implementation grounding pass.

## Addendum Log

- 2026-05-20 — Placeholder file created during portable seed report import; awaiting planning synthesis before implementation drafting begins.
- 2026-05-24 — Contract review (`tamdoma-check-issue`) found zero implementation surface and that the prior synthesis commit `cf904a5b` did not actually rewrite this file despite its commit message. Issue advanced from C-ready to C-fix with the full deliverables list as the fix checklist; the first fix item is to re-run implementation-phase synthesis against the populated `planning/plan.md`.
