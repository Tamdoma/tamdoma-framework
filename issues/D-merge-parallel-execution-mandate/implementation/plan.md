# Implementation Plan — Parallel Execution Mandate

## Inherited Intent Snapshot

**Requested change.** Land the three rings of the parallel-execution mandate as decided in planning: reconcile the framework doc surfaces, harden the existing validator to refuse non-parallel-batch partitions on `unit_execution.batching` skills, and add the per-handoff override surface with audit-log capture whose durability is proved rather than assumed.

**Execution outcome sought.** After this issue ships, an orchestrator that attempts to spawn a `phases/whole-skill-default` (or any non-`batch`/`units`/allowed-`prep` partition) handoff against a parallel-execution-declared skill is refused deterministically before the spawn, with a structured `PARALLEL_EXECUTION_MANDATE_VIOLATION` payload that surfaces at `result.blocks[].code`. The only path through is an explicit `options.parallel_override` with all three required sub-fields populated; every such use writes a structured audit notice whose metadata survives at `result.notices[].meta`. The refusal applies identically across the `Task`, `Skill`, and `Agent` spawn lanes, including Direct-mode `Skill` invocations that carry no `work.items` block. The Phase Contracts row on every blueprint that hard-pins a parallelizable skill is promoted from advisory to blocking in the same implementation pass.

**Why this implementation matters now.** The defect's blast radius is every parallelizable skill in every blueprint. Until the runtime teeth land — code propagation end-to-end, Direct-mode `Skill` coverage, durable audit capture, the wired test file — every new parallel-execution-declared skill keeps inheriting the silent-serialization risk. The Phase Contracts row stays advisory until promoted in this same pass; `contracts:verify` is the live signal that protects the row's shape during the implementation window.

**Constraints and exclusions.**

- Direct-mode usability for non-parallelizable skills preserved.
- No retroactive enforcement.
- No new `SKILL.md` manifest fields.
- No phase-by-phase carve-outs.
- The fix lives in the existing rule + validator; no new rule file is created.
- The `Skill`-branch repair is additive, not subtractive: validation runs exactly once per rule run via one shared helper, and `workItems` is an optional helper parameter that drives fan-out diagnostics when present.
- The override parse is colocated with consumption inside the hook enforcement lane; no new orchestrator pre-parse component.
- The `tamdoma-explain-issue` skill is user-level and out of repo; the explainer is not directly edited. Its grounding inputs (`parallel.md`, `skill-shape-contract.md`, `validation.md`) carry the mandate and surface it on the explainer's next grounding pass.
- Step-level parallelism stays advisory.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Extend the existing `validateUnitExecutionEntries` function rather than introducing a parallel enforcement lane. Reuse the existing `pushBlock` / `pushNotice` channels and the existing `DiagnosticEntry` shape (with the smallest viable `meta` extension to make notice payloads durable). Add a typed `code` field to the validator-result shape and a typed `ParallelOverride` interface in the existing types file. One shared `Task`/`Skill` helper replaces a literal two-branch additive path so the validator does not run twice per `Skill` handoff. Do not add new infrastructure when an existing one carries the concern.

**Execution trigger.** Both consultants converged on the same shape; planning synthesis is sealed and implementation synthesis has absorbed the four convergence refinements (schema-file resolution, `DiagnosticEntry.meta` durability, rule/engine test-harness pinning, shared-helper reframing) and the two scope tightenings (drop the explainer edit, add the blueprint discovery sub-step). No user decision fork remains. Ready for execution by `tamdoma-implement-issue`.

## Implementation Scope

In scope:

1. Edit `.claude/workflow/skill-shape-contract.md` to add the parallel-execution carve-out and the frozen citation anchor.
2. Edit `.claude/workflow/orchestrator/parallel.md` to cross-reference the carve-out and the override (line-anchored preservation at lines 41, 43, 428–434).
3. Edit `.claude/workflow/orchestrator.md` to upgrade the parallel-work trigger row (line 80) to mandatory phrasing.
4. Edit `.claude/workflow/orchestrator/handoff-schema.md` to document `options.parallel_override`.
5. Edit `.claude/hooks/validation/validate-parallel-execution.ts` to add the new mandate clause inside `validateUnitExecutionEntries`, the `options.parallel_override` consumption path, the typed `code` field on the validator result, and the override notice emission with structured `meta`.
6. Edit `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` to map the validator-result `code` onto `pushBlock` (lines 58/89), introduce one shared helper that runs the validator once for both `Task` and `Skill` branches (closing the Direct-mode `Skill` coverage gap at line 71 additively), and thread `handoff.options` through the helper.
7. Edit `.claude/hooks/types/index.ts` for the `ParallelOverride` interface, the `options.parallel_override` field on the handoff-options type, the `code?: string` field on the validator-result shape, and the `meta?: Record<string, unknown>` field on `DiagnosticEntry`.
8. Extend `.claude/hooks/infrastructure/hook-logger.ts` (or whichever file owns `pushBlock` / `pushWarn` / `pushNotice`) so notice payloads carry `meta` through to `RuleResult.notices[]` in structured form.
9. Add `.claude/hooks/tests/test-parallel-execution-mandate.ts` with the nine acceptance cases, partitioned across rule/engine and validator harnesses.
10. Wire the new test file into `hooks:selftest` so `bun run hooks:verify` exercises it.
11. Edit `.claude/docs/validation.md` to name the new block code, the override surface, and the audit-durability path via `DiagnosticEntry.meta`.
12. Edit `.claude/docs/reference-index.md` inline for every touched file (in the same edit pass as each file) and add rows for the new test file plus any newly row-keyed surfaces.
13. Promote the Phase Contracts row from advisory to blocking on `.claude/workspaces/global/blueprints/_template.md` plus every blueprint hard-pinning a parallelizable skill (after a discovery grep enumerates the set).

Out of scope:

- Migrating non-parallelizable skills.
- Step-level parallelism enforcement.
- Retroactive re-runs.
- Changes to `parallel-execution.ts` rule wiring beyond the helper introduction and the `code` mapping (the rule already plumbs through the validator at priority 30).
- Creating a `.claude/schemas/handoff*.yaml` file. None exists today; the type-system home is `.claude/hooks/types/index.ts` and the human-facing schema document is `handoff-schema.md`. If the implementer's Ring 1 grep finds a handoff schema file by the time implementation runs, add the `parallel_override` shape there; otherwise do not create one.
- Editing `tamdoma-explain-issue`. The explainer is user-level and lives outside the framework checkout; its grounding inputs are updated in Ring 1 / Ring 3, and the mandate surfaces on its next grounding pass without a direct edit.

## Non-Goals

- Adding a new rule file.
- Adding new `SKILL.md` manifest fields.
- Deprecating `phases/whole-skill-default`.
- Restructuring the audit-log writer beyond the minimum `DiagnosticEntry.meta` extension needed to carry notice metadata in structured form.
- Subtracting the existing `work.items`-gated invocation path. The shared helper preserves fan-out diagnostics for handoffs that carry a work block.

## Deliverables

- Updated docs: `skill-shape-contract.md`, `parallel.md`, `orchestrator.md`, `handoff-schema.md`, `validation.md`.
- Updated validator: `validate-parallel-execution.ts` with new clause, typed `code` field, override consumption, and structured override-notice emission.
- Updated rule wiring: `parallel-execution.ts` with `code` propagation (lines 58/89), one shared `Task`/`Skill` helper, and `handoff.options` threaded through.
- Updated types: `ParallelOverride` interface, `options.parallel_override` typing on the handoff-options shape, `code?: string` on the validator-result shape, `meta?: Record<string, unknown>` on `DiagnosticEntry`.
- Updated diagnostic surface: `pushBlock` / `pushWarn` / `pushNotice` preserve `meta` into `RuleResult.notices[]` (and the equivalent block/warn surfaces).
- New tests: `.claude/hooks/tests/test-parallel-execution-mandate.ts` with the full nine-case matrix, wired into `hooks:selftest`.
- Updated reference index: `.claude/docs/reference-index.md`, updated inline per touched file with a final delta-check audit.
- Phase Contracts row promotion on `.claude/workspaces/global/blueprints/_template.md` plus every blueprint hard-pinning a parallelizable skill, with required literals.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Specifically:

- Use the existing `validateUnitExecutionEntries` function as the home for the new clause.
- Use the existing `pushBlock` / `pushNotice` channels.
- Extend `DiagnosticEntry` minimally (one optional `meta` field) rather than building a separate audit writer.
- Use one shared helper for `Task` and `Skill` rather than literal two-branch validation, so the validator runs exactly once per rule run.
- Use the existing `Frontmatter` and `UnitExecutionConfig` types as the read-side; add the override-side type and the validator-result `code` field alongside.
- Update `reference-index.md` inline with each file edit; final-step audit is a delta-check, not a finalization gather.

## Risks

- **R1.** Existing tests `test-batch-prep-enforcement.ts` or `test-manifest-enforcement-batch.ts` exercise paths that the new clause might inadvertently catch. Mitigation: run those tests before and after each validator edit; if a regression appears, the new clause is mis-scoped — narrow it.
- **R2.** A consumer project may legitimately need to run a parallel-execution-declared skill in collapsed mode for a one-off Direct-mode debugging session. Mitigation: the `options.parallel_override` opt-out exists for exactly this case; `validation.md` documents the path.
- **R3.** A blueprint phase YAML may currently encode `subroutines: ["phases/whole-skill-default"]` against a parallel-execution-declared skill. Ring 1's pre-existence grep resolves this before Ring 2's runtime teeth land; any match is fixed in the Ring 1 edit pass and noted in the addendum log.
- **R4.** The `options.parallel_override` opt-out could become a back-door if used routinely. Mitigation: the structured `DiagnosticEntry.meta` audit entry per use makes overuse visible to reviewers; `validation.md` clarifies the override is for cross-dependency-bound work, not general use.
- **R5.** Test case (a) silently weakens if the validator stops returning the typed `code` field. Mitigation: the rule/engine-boundary harness for cases (a), (c), (d), (f), (g), (i) asserts directly on `result.blocks[].code` and `result.notices[].meta`; an assertion failure surfaces the regression rather than a degraded substring match.
- **R6.** Duplicate validation on `Skill` handoffs that carry `work.items` could double-consume the session-level `parallel_override` one-shot. Mitigation: the shared `Task`/`Skill` helper invokes `validateParallelExecution(...)` once per rule run; fan-out diagnostics inside the helper are gated on `workItems` being non-empty.

## Ordered Execution Structure

### Step 1 — Ring 1 docs (no behavior change) plus pre-resolves

1. Edit `.claude/workflow/skill-shape-contract.md`:
   - Add a new subsection under `## External-Control Boundary and Dispatch Contract` (near anchor `#omitted-target-local-planning`) titled `### Parallel-Execution Mandate Carve-Out`.
   - State: when the target skill's manifest declares `parallelizable: true` plus either `unit_execution.batching` or `parallel_mode: internal`, `phases/whole-skill-default` is not a permitted delegated plan. The skill must enter the manifest-declared parallel-batch lane or its `parallel_mode: internal` lane.
   - Cross-reference `parallel.md` and the new block code `PARALLEL_EXECUTION_MANDATE_VIOLATION`.
   - Add a frozen anchor `#parallel-execution-mandate-carve-out` to the `## Citation Anchors` list.
2. Edit `.claude/workflow/orchestrator/parallel.md`:
   - At lines 41, 43, and 428–434, preserve the BLOCKING wording exactly (line-anchored preservation; do not weaken during the cross-reference pass).
   - Add a cross-reference back to `skill-shape-contract.md#parallel-execution-mandate-carve-out` and to the new `options.parallel_override` surface.
3. Edit `.claude/workflow/orchestrator.md`:
   - Change the parallel-work trigger row at line 80 from advisory phrasing to mandatory phrasing. Suggested wording: `Parallel work (parallelizable: true or work.items.length >= 3) | [parallel.md](./orchestrator/parallel.md) | MUST enter the parallel-batch lane on parallel-execution-declared skills; refusal at PreToolUse via PARALLEL_EXECUTION_MANDATE_VIOLATION`.
4. Edit `.claude/workflow/orchestrator/handoff-schema.md`:
   - Under `### Advanced / Compatibility Fields`, add a row for `options.parallel_override` (typed object with `reason`, `authorized_by`, `applies_to_round`).
   - Add an example handoff illustrating the override under `## Example Handoffs`.
   - Cross-reference `parallel.md` and `skill-shape-contract.md`.
5. **Pre-resolve A: schema-file existence.** Grep `.claude/schemas/` for any handoff schema file (`handoff*.yaml`, `handoff*.json`, or equivalent). Codex's reading is that no such file exists. Confirm or refute. Record the finding in the addendum log. If absent, drop the conditional Ring 3 schema-file edit entirely; if present, the Ring 3 schema-file edit is unconditional.
6. **Pre-resolve B: blueprint YAML pre-existence.** Grep `.claude/workspaces/*/blueprints/` and `.claude/workflow/templates/` for `phases/whole-skill-default` paired with a parallel-execution-declared skill (i.e., any blueprint phase whose target skill's `SKILL.md` manifest declares `parallelizable: true` plus `unit_execution.batching`). If any match exists, fix the blueprint YAML in this same Ring 1 edit pass so Ring 2's runtime teeth do not convert an existing blueprint spawn into a hard regression. Note any match in the addendum log.
7. Update `.claude/docs/reference-index.md` inline for each Ring 1 file touched in this step (same edit pass, not deferred).
8. Verify each doc edit reads coherently end-to-end. Run `bun run hooks:typecheck` as a sanity check.

### Step 2 — Ring 3 schema and types (override surface plus durability)

9. Edit `.claude/hooks/types/index.ts` (or the file currently housing `Frontmatter` and related types):
   - Add `interface ParallelOverride { reason: string; authorized_by: string; applies_to_round: string; }` (string-only sub-fields keep the structural check trivial).
   - Extend the handoff-options type so `options.parallel_override?: ParallelOverride`.
   - Add `code?: string` to the validator-result shape (currently `ParallelValidationResult` at `validate-parallel-execution.ts` lines 48–53; either re-export from `types/index.ts` or keep it local with the new typed field) so the validator-to-rule code-propagation path is typed.
   - Add `meta?: Record<string, unknown>` to `DiagnosticEntry` so notice payloads survive in structured form on `RuleResult.notices[]` (and the equivalent block/warn surfaces).
10. Edit `.claude/hooks/infrastructure/hook-logger.ts` (or whichever file owns `pushBlock` / `pushWarn` / `pushNotice`):
    - When `meta` is passed to `pushBlock`, `pushWarn`, or `pushNotice`, store it on the produced `DiagnosticEntry` so it appears in `RuleResult.blocks[].meta`, `RuleResult.warns[].meta`, and `RuleResult.notices[].meta`.
    - This is the smallest viable patch and the canonical durability path; do not invent a separate audit writer.
11. Ring 3 schema-file edit (conditional on Step 5's pre-resolve): if a `.claude/schemas/handoff*.yaml` file exists, add the `parallel_override` shape under `options` with the three required string fields when present; absence is fine.
12. Edit `.claude/docs/validation.md`:
    - Add a section (or paragraph in an existing section) naming `PARALLEL_EXECUTION_MANDATE_VIOLATION`, the `options.parallel_override` surface, and the audit-durability path via `DiagnosticEntry.meta` on `RuleResult.notices[]`.
13. Update `.claude/docs/reference-index.md` inline for each Ring 3 file touched in this step (same edit pass).

### Step 3 — Ring 2 validator hardening (runtime teeth)

14. Edit `.claude/hooks/validation/validate-parallel-execution.ts`:
    - Inside `validateUnitExecutionEntries`, add a positive-shape clause: when `fm.unit_execution.batching` is configured (and especially when `fm.parallelizable === true`), refuse any partition outside `batch/*`, `units/*`, or the `allowed_prep` list (in particular `phases/*`, `finalize/*`, `analysis/*`, `validation/*`, `build/*`, `targeted/*`). Return a `ParallelValidationResult` with the typed `code` field set to `'PARALLEL_EXECUTION_MANDATE_VIOLATION'` and a message naming the offending entries and the manifest fields (`parallelizable`, `unit_execution.batching.units_per_agent_per_round`, `unit_execution.allowed_prep`, `unit_execution.subroutine_path`).
    - Add a sibling helper `hasValidParallelOverride(handoffOptions)` that returns `true` only when all three sub-fields are populated non-empty strings. The check runs BEFORE the new refusal clause; on valid override, skip the refusal and emit `pushNotice('parallel-mandate-override', message, { meta: { skill, blueprint, phase, applies_to_round, reason, authorized_by, gateId } })` so the structured fields survive on `RuleResult.notices[].meta`.
    - Reject invalid overrides explicitly (success-shaped error handling is forbidden): if `options.parallel_override` is present but any sub-field is missing or empty, do not skip the mandate clause and do not emit the override notice.
    - Preserve the existing session-level `hasParallelOverride()` flow at line 121: the new handoff-level override is checked first; the session-level override remains as the secondary one-shot path.
15. Edit `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts`:
    - At lines 58 and 89, map the validator-result `code` field onto `pushBlock`'s code argument: `pushBlock(result, parallelCheck.code ?? 'parallel-required', ...)`. Preserve `'parallel-required'` as the default code for non-mandate refusals.
    - At line 71 (the `Skill` branch), introduce one shared helper (e.g. `runParallelCheck({ invocation, handoff, workItems })`) that calls `validateParallelExecution(...)` once. The helper accepts `workItems` as an optional input; the helper runs whenever the resolved skill is a Tamdoma framework skill with a parallelizable manifest (`parallelizable === true` plus `unit_execution.batching`), regardless of `work.items` presence. Fan-out diagnostics inside the helper are gated on `workItems` being non-empty so the existing `work.items`-driven diagnostics remain.
    - Route both the `Task` branch and the `Skill` branch through `runParallelCheck(...)` so validation runs exactly once per rule run for either spawn lane; the `Agent` lane is already canonicalized to `Task` at `normalize.ts:117` and inherits the same path.
    - Thread `handoff.options` (specifically `handoff.options.parallel_override`) through the helper into the validator call site so the override path resolves end-to-end without a separate orchestrator pre-parse component.
16. Update `.claude/docs/reference-index.md` inline for each Ring 2 file touched in this step (same edit pass).

### Step 4 — Tests (nine-case matrix, harness-pinned, wired into selftest)

17. Create `.claude/hooks/tests/test-parallel-execution-mandate.ts` with the nine acceptance cases. Partition by harness:
    - **Rule/engine boundary** (run via `normalizeInvocation` + `runEnforcement` or against the actual rule object; assert on `result.blocks[].code` and `result.notices[].meta`):
      - (a) `design-create-components` + handoff `subroutines: ["phases/whole-skill-default"]` → REFUSED with `result.blocks[].code === 'PARALLEL_EXECUTION_MANDATE_VIOLATION'`.
      - (c) `design-create-components` + monolithic handoff + valid `options.parallel_override: { reason, authorized_by, applies_to_round }` → ACCEPTED; assert `result.notices[].meta` carries `skill`, `blueprint`, `phase`, `applies_to_round`, `reason`, `authorized_by` (and `gateId` when available).
      - (d) `design-create-components` + monolithic handoff + INVALID `options.parallel_override` (any sub-field missing or empty) → REFUSED with the structured mandate code (success-shaped error handling forbidden).
      - (f) Direct-mode `Skill` invocation to `design-create-components` with `subroutines: ["phases/whole-skill-default"]` and NO `handoff.work.items` → REFUSED via the new shared-helper path. Explicitly proves F9 is closed.
      - (g) Direct-mode `Skill` invocation to `design-create-components` WITH `handoff.work.items` present → REFUSED via the same shared-helper path, carrying the structured mandate code; assert validation runs once (no duplicate diagnostics).
      - (i) `Agent` spawn lane (`toolName: 'Agent'`) against `design-create-components` with monolithic handoff → REFUSED (proves `normalize.ts:117` `Agent`→`Task` canonicalization plus the new clause cover the `Agent` lane identically).
    - **Pure validator** (run against `validateParallelExecution(...)` or `validateUnitExecutionEntries(...)`; positive-shape acceptance):
      - (b) `design-create-components` + handoff `subroutines: ["prep/compute-batch-assignments"]` then a separate handoff `subroutines: ["batch/shape-extraction-batch"]` with `batch_id`, `manifest_path`, `batch_assignments_path` inputs → ACCEPTED.
      - (e) `arch-create-ia` (non-parallelizable) + monolithic handoff → ACCEPTED (no false positive; existing behavior preserved).
      - (h) Direct-mode `Skill` invocation to a non-parallelizable skill → ACCEPTED (no false positive on the new shared-helper path).
    - Each case asserts the exact block code, accept outcome, and (for c) the structured `result.notices[].meta` fields.
18. **Wire the new test file into `hooks:selftest`**. A test file dropped into `.claude/hooks/tests/` is not auto-discovered. Add the new test file's path to the selftest harness's discovered-tests list (or whatever mechanism the harness uses to enumerate test files) so `bun run hooks:verify` actually exercises the nine cases.
19. Update `.claude/docs/reference-index.md` inline for the new test file under `## Hooks` (same edit pass).

### Step 5 — Phase Contracts row promotion (discrete ring)

20. **Discovery sub-step.** Grep `.claude/workspaces/*/blueprints/**/*.md` for phase entries whose target skill manifest declares `parallelizable: true`. Record the enumerated set in the addendum log before any blueprint edit. The global template (`.claude/workspaces/global/blueprints/_template.md`) is unconditional; the concrete blueprints are conditional on this enumeration.
21. **Promotion edit pass.** On `.claude/workspaces/global/blueprints/_template.md` plus every enumerated blueprint, promote the parallelizable skill spawn handoff Phase Contracts row from advisory to blocking. Required literals: `enforced_by: hook`, `blocks_at_kind: hook`, evidence `.claude/hooks/validation/validate-parallel-execution.ts`, meta-skill upkeep gate `meta-update-skill-subroutines`. Drop the advisory-row `reason_blocking_not_owned` and `Promotion criterion` rows in the same edit pass; the runtime owner now exists.
22. Update `.claude/docs/reference-index.md` inline for each blueprint file touched in this step (same edit pass).

### Step 6 — Final verification

23. Run `bun run hooks:typecheck`.
24. Run `bun run hooks:verify` (must exercise the wired new test file via `hooks:selftest`).
25. Run the new test file directly: `bun .claude/hooks/tests/test-parallel-execution-mandate.ts` — all nine cases pass with structured codes and structured `notices[].meta` for case (c).
26. Run the two existing tests that touch the same path: `bun .claude/hooks/tests/test-batch-prep-enforcement.ts` and `bun .claude/hooks/tests/test-manifest-enforcement-batch.ts` — both continue passing.
27. Run `bun run contracts:verify` — passes with the promoted blocking Phase Contracts row, emitting none of the six structured findings.
28. **Reference-index delta audit.** Confirm zero drift on touched files; the inline updates in Steps 1, 7, 13, 16, 19, 22 should leave no remaining row mismatches at this gate.
29. If Step 6's blueprint-YAML grep returned a match, confirm the fix landed in Ring 1 and the runtime walk no longer breaks on a consumer-project blueprint.

## Decision

Both consultants converged. The merged implementation contract executes the implementation plan as written, plus:

- Codex's no-schema-file finding (verify in Step 5; if confirmed, skip Step 11's schema-file edit).
- `DiagnosticEntry.meta` extension as the canonical audit-durability path (Step 9 type extension plus Step 10 `pushNotice` plumbing).
- Rule/engine harness pinning for cases (a), (c), (d), (f), (g), (i); pure-validator harness for (b), (e), (h) (Step 17).
- One shared `Task`/`Skill` helper that runs the validator exactly once per rule run (Step 15), eliminating the duplicate-invocation risk and the session-level `parallel_override` double-consumption risk.
- Drop the explainer edit; `tamdoma-explain-issue` is user-level and out of repo, and its grounding inputs (`parallel.md`, `skill-shape-contract.md`, `validation.md`) are updated in Ring 1 / Ring 3.
- Discovery grep before the Phase Contracts blueprint edits (Step 20).
- Inline `reference-index.md` updates per touched file (Steps 7, 13, 16, 19, 22) with a final delta-check at Step 28.
- Line-anchored BLOCKING preservation at `parallel.md` lines 41, 43, 428–434 (Step 2).
- Pre-existence blueprint grep inside Ring 1 (Step 6) so Ring 2's runtime teeth do not convert existing blueprints into hard regressions.

No user decision fork remains. Synthesis advances the issue to `I-synth`; awaiting operator approval before `I-ready`.

## Review Addendum

- Last review date: 2026-05-24
- Checked by agent: Codex
- Checker LLM: GPT-5 (Codex session system label)
- Addendum authored by: Codex
- Issue state: D-merge-parallel-execution-mandate
- Summary: Codex `tamdoma-check-issue` review found no remaining contract findings. The implementation satisfies the original mandate plus the C-fix internal-mode and unit-based prep repairs, and the issue is ready for merge.

### Fix Checklist
- [x] `parallel_mode: internal` skills must not accept `phases/whole-skill-default` as a collapsed fallback.
  - [x] Reproduce original failure with `dev-build-astro` (`parallelizable: true`, `parallel_mode: internal`) and `handoffSubroutines: ["phases/whole-skill-default"]`; repaired validator result is `allowed: false` with `PARALLEL_EXECUTION_MANDATE_VIOLATION` via `internalParallelModeViolation` helper.
  - [x] Add runtime validation or narrow the documented contract so the implementation and `skill-shape-contract.md` agree.
  - [x] Add regression coverage for the chosen internal-lane behavior (case (j) in `test-parallel-execution-mandate.ts`).
- [x] `unit_execution.batching` prep allowance must match the documented `unit_execution.allowed_prep` contract.
  - [x] Reproduce original failure with `write-content` (`unit_execution.batching`, `subroutine_path: "subroutines/units/"`) and `handoffSubroutines: ["prep/not-real"]`; repaired validator result is `allowed: false` with `PARALLEL_EXECUTION_MANDATE_VIOLATION`.
  - [x] `write-content/SKILL.md` declares explicit `unit_execution.allowed_prep` entries (`prep/extract-unit-specs`, `prep/init-manifest`); validator's `isAllowedPrepSubroutine` gates on those entries.
  - [x] Add regression coverage for unlisted prep on a unit-based batching skill (case (k) in `test-parallel-execution-mandate.ts`).
- [x] No new fixes required by this review.
  - [x] Exact repros verify `dev-build-astro` whole-skill fallback and `write-content` unlisted prep now block with `PARALLEL_EXECUTION_MANDATE_VIOLATION`.
  - [x] `hooks:verify`, `contracts:verify`, `skills:scan`, diff-check, and reference-index audit are clean enough for merge.

## Regression Checklist

- [x] `bun run hooks:typecheck` passes.
- [x] `bun run hooks:verify` passes (with the new test file wired into `hooks:selftest`).
- [x] `bun .claude/hooks/tests/test-parallel-execution-mandate.ts` passes with all eleven cases; case (a) asserts `result.blocks[].code === 'PARALLEL_EXECUTION_MANDATE_VIOLATION'`; case (c) asserts structured `result.notices[].meta` fields; cases (j) and (k) cover the C-fix internal-mode and unit-based prep regressions.
- [x] `bun .claude/hooks/tests/test-batch-prep-enforcement.ts` continues passing.
- [x] `bun .claude/hooks/tests/test-manifest-enforcement-batch.ts` continues passing.
- [x] `bun run contracts:verify` passes with the promoted blocking Phase Contracts row, emitting none of: unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion.
- [x] `bun run skills:scan` (if part of `framework:verify`) reports no new skill-shape findings.
- [x] `reference-index.md` lists every touched file with current `Related Docs`; inline updates per file plus the final delta-check audit show zero drift.
- [x] `parallel.md`, `skill-shape-contract.md`, and `orchestrator.md` read coherently end-to-end with no surviving contradiction; lines 41, 43, 428–434 of `parallel.md` preserve the BLOCKING wording exactly.
- [x] `handoff-schema.md` documents `options.parallel_override` with one full example.
- [x] Direct-mode call to `arch-create-ia` (or any non-parallelizable skill) still passes through (case h).
- [x] No blueprint YAML under `.claude/workspaces/` pre-encodes `phases/whole-skill-default` against a parallel-execution-declared skill (verified by Step 6's grep).
- [x] Phase Contracts row promotion literals are present on every enumerated blueprint and on `.claude/workspaces/global/blueprints/_template.md`: `enforced_by: hook`, `blocks_at_kind: hook`, evidence `.claude/hooks/validation/validate-parallel-execution.ts`, meta-skill upkeep gate `meta-update-skill-subroutines`.

## Rollout Notes

- Land Ring 1 doc edits and pre-resolves first; no-behavior-change. Resolve any blueprint-YAML pre-existence finding in this same pass so Ring 2's land does not convert an existing blueprint spawn into a hard regression.
- Land Ring 3 schema + types + `DiagnosticEntry.meta` plumbing next so the override surface, the typed `code` field, and the structured notice path exist in the type system and the diagnostic writer before the validator references them.
- Land Ring 2 validator hardening (validator clause + override consumption + override notice emission) plus rule wiring (typed code propagation + shared `Task`/`Skill` helper + `handoff.options` threading) last; this is the runtime teeth and must not regress existing tests.
- Land Step 4 tests immediately after Ring 2 so the regression-checklist assertions exercise the just-landed runtime.
- Land Step 5 (Phase Contracts promotion) after Ring 2 so `contracts:verify` can prove the row shape against the live runtime owner.
- The mandate is forward-only. Existing in-flight handoffs are not retried.
- Communicate the new block code and override field to any consumer projects that maintain custom blueprints, so they can audit their YAML before the validator hardens.

## Done Means

- All steps in `## Ordered Execution Structure` are closed.
- All regression-checklist items are checked.
- `check-issue` accepts the implementation and the issue advances to `D-merge`.

- Phase Contracts refresh done means: `.claude/workspaces/global/blueprints/_template.md` plus every enumerated blueprint hard-pinning a parallelizable skill name the blocking parallelizable skill spawn handoff row with `enforced_by: hook`, `blocks_at_kind: hook`, evidence `.claude/hooks/validation/validate-parallel-execution.ts`, and meta-skill upkeep gate `meta-update-skill-subroutines`.

## Framework Anchors

### Skills

- `.claude/skills/design-create-components/SKILL.md` — manifest reference for test fixtures (a), (c), (d), (f), (g), (i).
- `.claude/skills/design-create-components/subroutines/prep/compute-batch-assignments.md` — test fixture (b) target.
- `.claude/skills/design-create-components/subroutines/batch/shape-extraction-batch.md` — test fixture (b) target.
- `.claude/skills/arch-create-ia/SKILL.md` — non-parallelizable fixture for cases (e) and (h).

### Documentation

- `.claude/docs/reference-index.md` — inline-update target per touched file, plus final-pass delta-check audit.
- `.claude/docs/validation.md` — new block-code mention, override surface, audit-durability path via `DiagnosticEntry.meta`.

### Workflow

- `.claude/workflow/orchestrator.md` — trigger-map row edit (line 80).
- `.claude/workflow/orchestrator/parallel.md` — line-anchored BLOCKING preservation at lines 41, 43, 428–434 plus cross-reference edits.
- `.claude/workflow/skill-shape-contract.md` — carve-out addition plus frozen citation anchor.
- `.claude/workflow/orchestrator/handoff-schema.md` — override field documentation plus example handoff.
- `.claude/workflow/orchestrator/state-and-modes.md` — existing gate listing (no edit; reread context only).

### Principles

- None.

### Root Artifacts

- None.

### Hooks

- `.claude/hooks/validation/validate-parallel-execution.ts` — validator extension (new clause, typed `code` field, override consumption, structured override notice).
- `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` — `code` propagation at lines 58/89, shared `Task`/`Skill` helper at line 71, `handoff.options` threading.
- `.claude/hooks/types/index.ts` — `ParallelOverride` interface, handoff-options typing, validator-result `code` field, `DiagnosticEntry.meta` field.
- `.claude/hooks/infrastructure/hook-logger.ts` — `pushBlock` / `pushWarn` / `pushNotice` carry `meta` through to `RuleResult` diagnostics.
- `.claude/hooks/tests/test-parallel-execution-mandate.ts` — new test file, original nine-case matrix plus two C-fix regressions, harness-partitioned, wired into `hooks:selftest`.
- `.claude/hooks/tests/test-batch-prep-enforcement.ts` — regression target.
- `.claude/hooks/tests/test-manifest-enforcement-batch.ts` — regression target.

## Doc/Code Tensions

Implementation grounding found one additional runtime-order nuance: the existing `skill-invocation-non-canonical` rule blocks full-engine native `Skill` invocations before the priority-30 parallel rule can run. The implementation keeps that Task-envelope guard unchanged and pins the Direct-mode `Skill` coverage at the parallel rule boundary, while `Agent` coverage is pinned through `normalizeInvocation('Agent')` canonicalization to `Task`.

Codex check-issue review found two mandate-language tensions that the C-fix repair closes. First, `.claude/workflow/skill-shape-contract.md` says a `parallel_mode: internal` skill must use its internal parallel lane instead of a whole-skill fallback; `.claude/hooks/validation/validate-parallel-execution.ts` now refuses `phases/whole-skill-default` for live `dev-build-astro` with `PARALLEL_EXECUTION_MANDATE_VIOLATION`. Second, `.claude/docs/validation.md` and `skill-shape-contract.md` say `unit_execution.batching` handoffs may use only `batch/*`, `units/*`, or explicitly listed `unit_execution.allowed_prep`; live `write-content` now declares `prep/extract-unit-specs` and `prep/init-manifest` under `unit_execution.allowed_prep`, and the validator refuses unlisted `prep/not-real`.

(Carried from planning: `parallel.md` vs `skill-shape-contract.md`, `parallel.md` BLOCKING claim vs runtime behavior, `orchestrator.md` advisory phrasing, missing per-handoff override surface, `parallel_mode: internal` opt-out implication, Approach-1 vs bounded-batch coexistence, rule-level block-code propagation gap, Direct-mode `Skill`-branch coverage gap, override audit durability unverified, override parse-location ambiguity.) Implementation synthesis closed the rule-code propagation, Direct-mode `Skill`, override durability, and type-system tensions; the C-fix repair closes the internal-mode and unit-based prep tensions.

## Addendum Log

- 2026-05-24: Codex `tamdoma-check-issue` review (Checker LLM: GPT-5, Codex session system label; Addendum authored by: Codex) found no blocking, major, or minor findings. Exact repros confirmed `dev-build-astro` + `phases/whole-skill-default` blocks, `write-content` allows listed prep, and `write-content` blocks unlisted prep plus whole-skill fallback with `PARALLEL_EXECUTION_MANDATE_VIOLATION`. Reran `bun run hooks:typecheck`, `bun .claude/hooks/tests/test-parallel-execution-mandate.ts` (11/11 passed), `bun .claude/hooks/tests/test-batch-prep-enforcement.ts` (23/23 passed), `bun .claude/hooks/tests/test-manifest-enforcement-batch.ts` (21/21 passed), `bun run hooks:verify` (passed on clean rerun), `bun run contracts:verify` (`contracts: ok`, pre-existing backlink-portfolio warnings only), `bun run skills:scan` (`failures=0`), `git --no-pager diff --check` (LF/CRLF warnings only), reference-index row audit, blueprint/template `phases/whole-skill-default` grep, and Phase Contracts literal grep. Issue remains `D-merge` in both checkouts.
- Implementation plan seeded from planning brief on 2026-05-20.
- 2026-05-22: Refreshed by `I-ready-refresh-sibling-plans` against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Updated intent, scope, findings, decision framing, acceptance criteria, done means, and Claude planning position; Claude rebuttal reset for a fresh peer pass.
- 2026-05-24: Implementation synthesis. Absorbed four Codex refinements (schema-file no-create, `DiagnosticEntry.meta` durability, rule/engine test-harness pinning, shared-helper reframing on the `Skill`-branch repair) and two scope tightenings (drop explainer edit, add blueprint discovery sub-step) into `plan.md`. Preserved Claude's six insertions (nine-case test matrix, named `parallel-execution.ts` lines 58/89 edit, additive `Skill`-branch repair now via shared helper, audit-durability proof step, `hooks:selftest` wiring, Phase Contracts row promotion as discrete ring) and one ordering tightening (inline `reference-index.md` updates per touched file with final delta-check). Preserved line-anchored Ring 1 BLOCKING preservation at `parallel.md` lines 41, 43, 428–434 and the R6 pre-existence blueprint grep inside Ring 1. No user decision fork remains; awaiting operator approval to advance to `I-ready`.
- 2026-05-24: Implementation pre-resolves confirmed no `.claude/schemas/handoff*.yaml` or `.claude/schemas/handoff*.json` file exists, so no schema-file edit was created. Blueprint pre-existence grep found no `phases/whole-skill-default` handoff encoded under `.claude/workspaces/` or `.claude/workflow/templates/` against a parallel-execution-declared skill. Phase Contracts discovery enumerated hard-pinned parallelizable skill phases in local-business, national-brand, ecommerce, and advertising-landing blueprints; no satellite-network hard-pinned subroutine target was found.
- 2026-05-24: Codex QA review (Checker LLM: GPT-5, Codex session system label; Addendum authored by: Codex) found no blocking implementation issues. Focused rerun passed `bun run hooks:typecheck`, `bun .claude/hooks/tests/test-parallel-execution-mandate.ts`, `bun .claude/hooks/tests/test-batch-prep-enforcement.ts`, `bun .claude/hooks/tests/test-manifest-enforcement-batch.ts`, `bun run contracts:verify` with existing backlink-portfolio warnings only, and `bun run skills:scan`; parent-reported `bun run hooks:verify` remains recorded as passing.
- 2026-05-24: Independent Claude `tamdoma-check-issue` review confirmed the implementation honors the synthesized plan contract end-to-end. Re-ran `bun run hooks:typecheck` (clean), `bun .claude/hooks/tests/test-parallel-execution-mandate.ts` (9/9 passed), `bun .claude/hooks/tests/test-batch-prep-enforcement.ts` (21/21 passed), `bun .claude/hooks/tests/test-manifest-enforcement-batch.ts` (21/21 passed), and `bun run contracts:verify` (`contracts: ok`, pre-existing backlink-portfolio outputs_written warnings only — none of the six structured Phase Contracts findings emitted). Verified validator emits `PARALLEL_EXECUTION_MANDATE_VIOLATION` code via `parallelOverrideNotice` and `mandateViolation` helpers; rule wiring at `parallel-execution.ts` propagates `parallelCheck.code ?? 'parallel-required'` to `pushBlock` and uses one shared `runParallelCheck(...)` helper for both `Task` and `Skill` lanes; `DiagnosticEntry.meta` extension in `hook-logger.ts` preserves notice metadata on `RuleResult.notices[]`; `package.json` `hooks:selftest` wiring lists `test-parallel-execution-mandate.ts`; Phase Contracts rows present on global template plus local-business, national-brand, ecommerce, and advertising-landing blueprints with the required four literals plus the upkeep-owner footer line. Issue advances `C-ready -> D-merge` in both checkouts.
- 2026-05-24: Codex `tamdoma-check-issue` review (Checker LLM: GPT-5, Codex session system label; Addendum authored by: Codex) found two blocking coverage gaps after rerunning `bun run hooks:typecheck`, `bun .claude/hooks/tests/test-parallel-execution-mandate.ts`, `bun .claude/hooks/tests/test-batch-prep-enforcement.ts`, `bun .claude/hooks/tests/test-manifest-enforcement-batch.ts`, `bun run hooks:verify`, `bun run contracts:verify`, `bun run skills:scan`, and `git --no-pager diff --check`. `dev-build-astro` with `parallel_mode: internal` still accepts `phases/whole-skill-default`, and `write-content` with unit-based batching still accepts unlisted `prep/*`; issue routes `D-merge -> C-fix`.
- 2026-05-24: Mandatory Codex QA reviewer pass for `tamdoma-implement-issue` C-fix repair (Checker LLM: GPT-5, Codex session system label; Addendum authored by: Codex) found no blocking, major, or minor findings. Exact repro now blocks `dev-build-astro` + `phases/whole-skill-default` with `PARALLEL_EXECUTION_MANDATE_VIOLATION`; exact `write-content` repro allows `prep/extract-unit-specs` and `prep/init-manifest`, and blocks `prep/not-real` plus `phases/whole-skill-default` with `PARALLEL_EXECUTION_MANDATE_VIOLATION`. Reran `bun run hooks:typecheck`, `bun .claude/hooks/tests/test-parallel-execution-mandate.ts` (11/11 passed), `bun .claude/hooks/tests/test-batch-prep-enforcement.ts` (23/23 passed), `bun .claude/hooks/tests/test-manifest-enforcement-batch.ts` (21/21 passed), `bun run contracts:verify` (`contracts: ok`, pre-existing backlink-portfolio warnings only), `bun run skills:scan` (`failures=0`), and `git --no-pager diff --check` (LF/CRLF warnings only). C-fix checklist marked complete.
- 2026-05-24: Codex `tamdoma-implement-issue` completed the C-fix repair, synced issue state, and advanced the issue `C-fix -> C-ready` for independent `check-issue` review.
- 2026-05-24: Independent Claude `tamdoma-check-issue` review of the C-fix repair (Checker LLM: Claude Opus 4.7 (1M context); Addendum authored by: Claude) found no blocking, major, or minor findings. Reran `bun run hooks:typecheck` (clean), `bun .claude/hooks/tests/test-parallel-execution-mandate.ts` (11/11 passed including the new (j) `parallel_mode: internal` whole-skill refusal and (k) unit-based unlisted prep refusal cases), `bun .claude/hooks/tests/test-batch-prep-enforcement.ts` (23/23 passed), `bun .claude/hooks/tests/test-manifest-enforcement-batch.ts` (21/21 passed), `bun run hooks:verify` (32/32 enforcement tests passed plus context-loading scan PASS, mojibake scan PASS, image-prop-wiring fixtures PASS), `bun run contracts:verify` (`contracts: ok`, pre-existing `test-audit-backlink-portfolio` outputs_written warnings only — none of the six structured Phase Contracts findings emitted), and `bun run skills:scan` (`compliant=59 failures=0 shape_findings=0 regressions=0 orphans=0`). Verified validator emits `PARALLEL_EXECUTION_MANDATE_VIOLATION` via both `mandateViolation` (unit_execution lane) and `internalParallelModeViolation` (parallel_mode: internal lane) helpers, with the override path consuming `options.parallel_override` and emitting `parallelOverrideNotice` with structured `meta`. Rule wiring at `parallel-execution.ts` propagates `parallelCheck.code ?? 'parallel-required'` to `pushBlock` and runs the validator once per rule run via the shared `runParallelCheck(...)` helper for both `Task` and `Skill` lanes. `DiagnosticEntry.meta` extension preserves notice metadata on `RuleResult.notices[]`. `package.json` `hooks:selftest` script lists `test-parallel-execution-mandate.ts`. Phase Contracts rows present on the global template plus local-business, national-brand, ecommerce, and advertising-landing blueprints with the required four literals plus the upkeep-owner footer line. `write-content/SKILL.md` declares explicit `unit_execution.allowed_prep` entries. Issue advances `C-ready -> D-merge` in both checkouts.
