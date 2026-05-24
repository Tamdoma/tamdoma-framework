# Implementation Plan — Parallel Execution Mandate

## Inherited Intent Snapshot

**Requested change.** Land the three rings of the parallel-execution mandate as decided in planning: reconcile the framework doc surfaces, harden the existing validator to refuse non-parallel-batch partitions on `unit_execution.batching` skills, and add the per-handoff override surface with audit-log capture.

**Execution outcome sought.** After this issue ships, an orchestrator that attempts to spawn a `phases/whole-skill-default` (or any non-`batch`/`units`/allowed-`prep` partition) handoff against a parallel-execution-declared skill is refused deterministically before the spawn, with a structured `PARALLEL_EXECUTION_MANDATE_VIOLATION` payload. The only path through is an explicit `options.parallel_override` with all three required sub-fields populated, and every such use writes a structured audit-log entry.

**Why this implementation matters now.** The defect's blast radius is every parallelizable skill in every blueprint. Until the runtime teeth land, every new parallel-execution-declared skill keeps inheriting the silent-serialization risk.

**Constraints and exclusions.**

- Direct-mode usability for non-parallelizable skills preserved.
- No retroactive enforcement.
- No new manifest fields.
- No phase-by-phase carve-outs.
- The fix lives in the existing rule + validator; no new rule file is created.
- Step-level parallelism stays advisory.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Extend the existing `validateUnitExecutionEntries` function rather than introducing a parallel enforcement lane. Reuse the existing `pushBlock`/`pushNotice` channels and the existing audit-log surface. Add a typed override shape in the existing types file. Do not add new infrastructure when an existing one carries the concern.

**Execution trigger.** Planning synthesis is complete and approved; this implementation plan is sealed and ready for execution by `tamdoma-implement-issue`.

## Implementation Scope

In scope:

1. Edit `.claude/workflow/skill-shape-contract.md` to add the parallel-execution carve-out.
2. Edit `.claude/workflow/orchestrator/parallel.md` to cross-reference the carve-out and the override.
3. Edit `.claude/workflow/orchestrator.md` to upgrade the parallel-work trigger row to mandatory phrasing.
4. Edit `.claude/workflow/orchestrator/handoff-schema.md` to document `options.parallel_override`.
5. Edit `.claude/hooks/validation/validate-parallel-execution.ts` to add the new mandate clause inside `validateUnitExecutionEntries` and the `options.parallel_override` consumption path.
6. Edit `.claude/hooks/types/index.ts` (or matching types file) for the new typed shape.
7. Add `.claude/hooks/tests/test-parallel-execution-mandate.ts` with the six acceptance cases.
8. Edit `.claude/docs/validation.md` to add the new block code mention.
9. Edit `.claude/docs/reference-index.md` for every touched file and the new test file.
10. Update `tamdoma-explain-issue`'s grounding paragraph (or closest explainer surface) with a short note about the mandate.

Out of scope:

- Migrating non-parallelizable skills.
- Step-level parallelism enforcement.
- Retroactive re-runs.
- Changes to `parallel-execution.ts` rule wiring (the rule already plumbs through the validator).

- Phase Contracts refresh: `.claude/workspaces/global/blueprints/_template.md` plus every blueprint hard-pinning a parallelizable skill owns the advisory Phase Contracts row for parallelizable skill spawn handoff; promotion waits on `owner created by issue P-draft-parallel-execution-mandate` with `Promotion criterion: Runtime owner lands when non-batch partitions are refused for `unit_execution.batching` skills and the explicit override surface is audited.`

## Non-Goals

- Adding a new rule file.
- Adding new `SKILL.md` manifest fields.
- Deprecating `phases/whole-skill-default`.
- Restructuring the audit-log writer beyond the minimum needed to route notices.

## Deliverables

- Updated docs: `skill-shape-contract.md`, `parallel.md`, `orchestrator.md`, `handoff-schema.md`, `validation.md`.
- Updated validator: `validate-parallel-execution.ts` with new clause and override consumption.
- Updated types: typed shape for `options.parallel_override`.
- New tests: `.claude/hooks/tests/test-parallel-execution-mandate.ts` with six cases.
- Updated reference index: `.claude/docs/reference-index.md`.
- Updated explainer: short paragraph in the relevant explainer surface.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Specifically:

- Use the existing `validateUnitExecutionEntries` function as the home for the new clause.
- Use the existing `pushBlock` / `pushNotice` channels.
- Use the existing `Frontmatter` and `UnitExecutionConfig` types as the read-side; add the override-side type alongside.
- Use the existing audit-log path; if it captures only blocks, expand it minimally to capture override notices in the smallest viable patch.

## Risks

- **R1.** Existing tests `test-batch-prep-enforcement.ts` or `test-manifest-enforcement-batch.ts` exercise paths that the new clause might inadvertently catch. Mitigation: run those tests before and after each validator edit; if a regression appears, the new clause is mis-scoped — narrow it.
- **R2.** A consumer project may legitimately need to run a parallel-execution-declared skill in collapsed mode for a one-off Direct-mode debugging session. Mitigation: the `options.parallel_override` opt-out exists for exactly this case; the explainer surface documents the path.
- **R3.** A blueprint phase may currently encode `subroutines: ["phases/whole-skill-default"]` against a parallel-execution-declared skill in a published blueprint YAML. Mitigation: grep for that pattern under `.claude/workspaces/*/blueprints/` and `.claude/workflow/templates/` during implementation; if any case exists, fix the blueprint YAML in the same edit pass and call it out in the addendum log.
- **R4.** The `options.parallel_override` opt-out could become a back-door if used routinely. Mitigation: the audit-log entry per use makes overuse visible to reviewers; the explainer surface clarifies the override is for cross-dependency-bound work, not general use.

## Ordered Execution Structure

### Step 1 — Ring 1 docs (no behavior change)

1. Edit `.claude/workflow/skill-shape-contract.md`:
   - Add a new subsection or paragraph under `## External-Control Boundary and Dispatch Contract` (near anchor `#omitted-target-local-planning`) titled `### Parallel-Execution Mandate Carve-Out`.
   - State: when the target skill's manifest declares `parallelizable: true` plus either `unit_execution.batching` or `parallel_mode: internal`, `phases/whole-skill-default` is not a permitted delegated plan. The skill must enter the manifest-declared parallel-batch lane or its `parallel_mode: internal` lane.
   - Cross-reference `parallel.md` and the new block code `PARALLEL_EXECUTION_MANDATE_VIOLATION`.
   - Add a frozen anchor `#parallel-execution-mandate-carve-out` to the `## Citation Anchors` list.
2. Edit `.claude/workflow/orchestrator/parallel.md`:
   - At lines 41, 43, and 428–434, keep the BLOCKING wording; add a cross-reference back to `skill-shape-contract.md#parallel-execution-mandate-carve-out` and to the new `options.parallel_override` surface.
3. Edit `.claude/workflow/orchestrator.md`:
   - Change the parallel-work trigger row at line 80 from advisory phrasing to mandatory phrasing. Suggested wording: `Parallel work (parallelizable: true or work.items.length >= 3) | [parallel.md](./orchestrator/parallel.md) | MUST enter the parallel-batch lane on parallel-execution-declared skills; refusal at PreToolUse via PARALLEL_EXECUTION_MANDATE_VIOLATION`.
4. Edit `.claude/workflow/orchestrator/handoff-schema.md`:
   - Under `### Advanced / Compatibility Fields`, add a row for `options.parallel_override` (typed object with `reason`, `authorized_by`, `applies_to_round`).
   - Add an example handoff illustrating the override under `## Example Handoffs`.
   - Cross-reference `parallel.md` and `skill-shape-contract.md`.
5. Verify each doc edit reads coherently end-to-end. Run `bun run hooks:typecheck` to confirm no doc imports broke (this is mostly a sanity check; docs do not affect typecheck).

### Step 2 — Ring 3 schema and types (override surface)

6. Edit `.claude/hooks/types/index.ts` (or the file currently housing `Frontmatter` and related types):
   - Add a typed shape: `interface ParallelOverride { reason: string; authorized_by: string; applies_to_round: string; }` (string-only sub-fields keeps the validator's structural check trivial).
   - Extend the handoff-options type so `options.parallel_override?: ParallelOverride`.
7. Edit `.claude/schemas/` handoff schema definition (if a JSON/YAML schema file exists alongside the markdown handoff schema doc): add the `parallel_override` shape under `options` with the three required string fields when present.
8. Edit `.claude/docs/validation.md`:
   - Add a sentence under the relevant section naming `PARALLEL_EXECUTION_MANDATE_VIOLATION` and the override surface.

### Step 3 — Ring 2 validator hardening (runtime teeth)

9. Edit `.claude/hooks/validation/validate-parallel-execution.ts`:
   - Inside `validateUnitExecutionEntries`, after the existing `selectedEntries` resolution and before the for-loop, add an early-return check: when `fm.unit_execution` has `batching` configured AND `selectedEntries.length > 0`, the entries must include at least one `batch/*` target OR an `allowed_prep/*` target. If the entries instead point at any partition outside `batch/*`, `units/*`, or the explicit `allowed_prep` set (i.e., `phases/*`, `finalize/*`, `analysis/*`, `validation/*`, `build/*`, `targeted/*`, etc.), return a refused result with structured `PARALLEL_EXECUTION_MANDATE_VIOLATION` payload naming the offending entries and the manifest fields (`parallelizable`, `unit_execution.batching.units_per_agent_per_round`, `unit_execution.allowed_prep`, `unit_execution.subroutine_path`).
   - Add a sibling helper `hasValidParallelOverride(handoffOptions)` that returns `true` only when all three sub-fields are populated non-empty strings. The check runs BEFORE the new refusal clause; when the override is valid, skip the refusal and `pushNotice('parallel-mandate-override', ...)` with the structured fields.
   - Re-read the existing session-level `hasParallelOverride()` flow (line 121) — keep it; the new handoff-level override is checked first, the session-level override remains as the secondary one-shot path.
10. Thread `handoff.options` into the validator's input. The validator currently takes `handoffInputs`; either extend its signature to accept `handoffOptions` or thread `handoff.options` through the rule's call site at `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts`.
11. Wire the audit-log capture:
    - If the audit log currently captures `pushBlock` entries only, expand the audit writer to also capture `pushNotice` entries tagged with code `parallel-mandate-override`. Use the smallest viable patch; the existing writer probably already supports notices.
    - The notice payload must carry `skill`, `blueprint`, `phase`, `applies_to_round`, `reason`, `authorized_by`.

### Step 4 — Tests

12. Create `.claude/hooks/tests/test-parallel-execution-mandate.ts` with the six cases:
    - (a) `design-create-components` + handoff with `subroutines: ["phases/whole-skill-default"]` → refused with `PARALLEL_EXECUTION_MANDATE_VIOLATION`.
    - (b) `design-create-components` + handoff with `subroutines: ["prep/compute-batch-assignments"]` (and then a separate handoff with `subroutines: ["batch/shape-extraction-batch"]` and the three required batch inputs) → accepted.
    - (c) `design-create-components` + monolithic handoff + `options.parallel_override: { reason: "cross-unit dep", authorized_by: "operator", applies_to_round: "build" }` → accepted; notice captured.
    - (d) a non-parallelizable skill (e.g., `arch-create-ia`) + monolithic handoff → accepted (existing behavior preserved).
    - (e) Direct-mode call to `design-create-components` with `subroutines: ["phases/whole-skill-default"]` and `mode: direct` → refused.
    - (f) Direct-mode call to a non-parallelizable skill → accepted.
    - Each case asserts the exact block code or accept outcome and (for c) the audit notice payload.
13. Verify the `Agent` canonicalization holds: in case (a), call the rule with `toolName: 'Agent'` (going through `normalizeInvocation`) and confirm the refusal still fires.

### Step 5 — Reference index and explainer

14. Edit `.claude/docs/reference-index.md`:
    - Confirm `validate-parallel-execution.ts` is row-keyed under `## Hooks`. If not, add the row with `Related Docs` pointing at `.claude/docs/validation.md` and `.claude/workflow/orchestrator/parallel.md`.
    - Add the new test file row under `## Hooks` with `Related Docs` pointing at `validation.md` and `parallel.md`.
    - Update the `Related Docs` column for each touched doc file in `## Documentation` and `## Workflow` so cross-references stay coherent.
15. Update `tamdoma-explain-issue`'s grounding-pass output (or the closest explainer surface — check whether the explainer reads `parallel.md` and `skill-shape-contract.md` by default; if it does, the explainer is already grounded after the doc edits). Add at most one paragraph saying the mandate exists, naming the override field, and pointing at the block code.

### Step 6 — Final verification

16. Run `bun run hooks:typecheck`.
17. Run `bun run hooks:verify`.
18. Run the new test file directly: `bun .claude/hooks/tests/test-parallel-execution-mandate.ts`.
19. Run the two existing tests that touch the same path: `bun .claude/hooks/tests/test-batch-prep-enforcement.ts` and `bun .claude/hooks/tests/test-manifest-enforcement-batch.ts`.
20. Grep for any blueprint YAML or workflow template that pre-encodes `phases/whole-skill-default` against a parallel-execution-declared skill; if found, fix in the same edit pass and note it in the addendum log.
21. Confirm reference-index audit shows no drift on touched files.

## Review Addendum

(Populated after the planning synthesis is approved and during implementation.)

## Regression Checklist

- [ ] `bun run hooks:typecheck` passes.
- [ ] `bun run hooks:verify` passes.
- [ ] `bun .claude/hooks/tests/test-parallel-execution-mandate.ts` passes with all six cases.
- [ ] `bun .claude/hooks/tests/test-batch-prep-enforcement.ts` continues passing.
- [ ] `bun .claude/hooks/tests/test-manifest-enforcement-batch.ts` continues passing.
- [ ] `bun run skills:scan` (if part of `framework:verify`) reports no new skill-shape findings.
- [ ] `reference-index.md` lists every touched file with current `Related Docs`.
- [ ] `parallel.md`, `skill-shape-contract.md`, and `orchestrator.md` read coherently end-to-end with no surviving contradiction.
- [ ] `handoff-schema.md` documents `options.parallel_override` with one full example.
- [ ] Direct-mode call to `arch-create-ia` (or any non-parallelizable skill) still passes through.
- [ ] No blueprint YAML under `.claude/workspaces/` pre-encodes `phases/whole-skill-default` against a parallel-execution-declared skill.

- [ ] Phase Contracts refresh literals remain present in this implementation brief: enforced_by: hook, blocks_at_kind: hook, evidence `.claude/hooks/validation/validate-parallel-execution.ts`, meta-skill upkeep gate meta-update-skill-subroutines.

## Rollout Notes

- Land Ring 1 doc edits first; they are no-behavior-change and can be reviewed independently.
- Land Ring 3 schema + types next so the override surface exists in the type system before the validator references it.
- Land Ring 2 validator hardening last; this is the runtime teeth and must not regress existing tests.
- The mandate is forward-only. Existing in-flight handoffs are not retried.
- Communicate the new block code and override field to any consumer projects that maintain custom blueprints, so they can audit their YAML before the validator hardens.

## Done Means

- All steps in `## Ordered Execution Structure` are closed.
- All regression-checklist items are checked.
- `check-issue` accepts the implementation and the issue advances to `D-merge`.

- Phase Contracts refresh done means: the relevant planning and Claude consultant surfaces name `.claude/workspaces/global/blueprints/_template.md` plus every blueprint hard-pinning a parallelizable skill, parallelizable skill spawn handoff, `enforced_by: hook`, `blocks_at_kind: hook`, evidence `.claude/hooks/validation/validate-parallel-execution.ts`, and meta-skill upkeep gate meta-update-skill-subroutines.

## Framework Anchors

### Skills

- `.claude/skills/design-create-components/SKILL.md` — manifest reference for test fixture (a) and (e).
- `.claude/skills/design-create-components/subroutines/prep/compute-batch-assignments.md` — test fixture (b) target.
- `.claude/skills/design-create-components/subroutines/batch/shape-extraction-batch.md` — test fixture (b) target.
- `.claude/skills/arch-create-ia/SKILL.md` — non-parallelizable fixture for case (d) and (f).

### Documentation

- `.claude/docs/reference-index.md` — final-pass audit target.
- `.claude/docs/validation.md` — new block-code mention.

### Workflow

- `.claude/workflow/orchestrator.md` — trigger-map row edit.
- `.claude/workflow/orchestrator/parallel.md` — cross-reference edits.
- `.claude/workflow/skill-shape-contract.md` — carve-out addition.
- `.claude/workflow/orchestrator/handoff-schema.md` — override field documentation.
- `.claude/workflow/orchestrator/state-and-modes.md` — existing gate listing (no edit; reread context only).

### Principles

- None.

### Root Artifacts

- None.

### Hooks

- `.claude/hooks/validation/validate-parallel-execution.ts` — validator extension.
- `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` — call-site for the override threading.
- `.claude/hooks/types/index.ts` — typed override shape.
- `.claude/hooks/tests/test-parallel-execution-mandate.ts` — new test file.
- `.claude/hooks/tests/test-batch-prep-enforcement.ts` — regression target.
- `.claude/hooks/tests/test-manifest-enforcement-batch.ts` — regression target.
- `.claude/hooks/infrastructure/hook-logger.ts` — `pushBlock`/`pushNotice` channels used unchanged.

## Doc/Code Tensions

None observed during the implementation grounding pass beyond what the planning brief already records. (Carried from planning: `parallel.md` vs `skill-shape-contract.md`, `parallel.md` BLOCKING claim vs runtime behavior, `orchestrator.md` advisory phrasing, missing per-handoff override surface, `parallel_mode: internal` opt-out implication, Approach-1 vs bounded-batch coexistence.)

## Addendum Log

- Implementation plan seeded from planning brief on 2026-05-20.

- 2026-05-22: Refreshed by `I-ready-refresh-sibling-plans` against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Updated intent, scope, findings, decision framing, acceptance criteria, done means, and Claude planning position; Claude rebuttal reset for a fresh peer pass.

