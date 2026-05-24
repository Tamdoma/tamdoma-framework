# Position

<<<<<<< HEAD
Pending independent Codex implementation position. Written after planning synthesis is approved and the implementation phase begins.

# Recommended Direction

Pending.

# Risks

Pending.

# Simpler Alternative

Pending.

# Checklist

Pending.

## Rebuttal Addendum

Pending rebuttal addendum.

## Addendum Log
=======
Codex recommends executing the implementation plan, with a few tightening constraints before `tamdoma-implement-issue` starts. The plan correctly treats the mandate as a dispatch/enforcement repair in the existing orchestrator handoff path: Tamdoma's runtime hierarchy is workspace -> blueprint -> phase -> skill -> subroutine, and the orchestrator is the component that writes a handoff and delegates execution through the skill envelope (`.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`; `.claude/workflow/orchestrator.md`).

The lowest-risk implementation path is still the existing priority-30 `parallel-execution` rule plus `validate-parallel-execution.ts`. That rule already observes framework `Task` and native `Skill` invocations, and `normalize.ts` already canonicalizes `Agent` to `Task`, so a new rule file would create a second enforcement lane without increasing coverage (`.claude/docs/validation.md`; `.claude/workflow/orchestrator.md`).

The plan's three-ring shape is right: docs first, typed override surface second, runtime refusal third. The implementation should be strict about the runtime owner: `parallel.md` says `unit_execution` skills must use bounded batch flow and monolithic spawns are blocked, while `skill-shape-contract.md` currently preserves local planning and whole-skill fallback for omitted targets. The fix should reconcile those surfaces without removing Direct Mode usability for non-parallel-declared skills (`.claude/workflow/orchestrator/parallel.md`; `.claude/workflow/skill-shape-contract.md`).

The main implementation risk is not the refusal clause itself. The missing clause is small. The risk is proving the structured surfaces the issue promises: a real `PARALLEL_EXECUTION_MANDATE_VIOLATION` block code in `result.blocks[]`, a real structured override notice in `result.notices[]`, and a real `hooks:selftest` path that executes the new test file instead of leaving it as an orphan.

# Recommended Direction

1. Keep the implementation inside the existing enforcement path.

   Extend `validateParallelExecution` and its `validateUnitExecutionEntries` helper, then have `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` map validator results into `pushBlock`, `pushWarn`, and `pushNotice`. Do not add `parallel-execution-mandate.ts`; the reference index already identifies the existing hooks and validation layers as the home for this behavior (`.claude/docs/reference-index.md`; `.claude/docs/validation.md`).

2. Preserve dispatch semantics while adding the carve-out.

   `skill-shape-contract.md` should keep the omitted-target local-planning rule for ordinary skills, but add the explicit parallel-execution carve-out: when a target skill declares `parallelizable: true` with `unit_execution.batching`, `phases/whole-skill-default` is not a valid delegated plan unless the handoff carries a valid override. This keeps Direct Mode useful for non-parallel skills while making the manifest-declared parallel lane mandatory for parallel-execution-declared skills (`.claude/workflow/skill-shape-contract.md`; `.claude/workflow/orchestrator/parallel.md`; `.claude/workflow/orchestrator/handoff-schema.md`).

3. Add a typed result code, not message parsing.

   Add `code?: string` to the parallel validator result and have the rule use `parallelCheck.code ?? 'parallel-required'`. The new non-allowed-partition clause should return `code: 'PARALLEL_EXECUTION_MANDATE_VIOLATION'`. Avoid branching on message text; the host code already treats `DiagnosticEntry.code` as the structured enforcement identity.

4. Make override audit metadata durable in the result object.

   `pushNotice` currently emits metadata to the console but stores only `{ code, message }` in `RuleResult.notices`. That is not enough to prove the required structured audit entry. The smallest host-fit patch is to add optional `meta?: Record<string, unknown>` to `DiagnosticEntry`, store `meta` in `pushBlock`/`pushWarn`/`pushNotice`, and assert the override notice's `meta` in tests. This aligns with the layered validation model instead of inventing a new audit writer (`.claude/docs/validation.md`).

5. Type `options.parallel_override` where handoffs are actually typed.

   There is no `.claude/schemas/handoff*.yaml` file to extend. Do not create one just for this issue. Add `ParallelOverride` to `.claude/hooks/types/index.ts` or `.claude/hooks/types/contracts.ts`, type `HandoffObject.options` as an object that may contain `parallel_override`, and validate the field shape in the existing handoff validator or the parallel rule path. `handoff-schema.md` remains the human-facing schema document (`.claude/workflow/orchestrator/handoff-schema.md`).

6. Avoid duplicate `Skill`-lane validation.

   The implementation plan is right that the current `Skill` branch is under-covered when `handoff.work.items` is absent. Implement this as one shared helper that runs the parallel check for `Task` and `Skill`, passing `workItems` when present. That preserves the existing item-count diagnostics without running the validator twice for `Skill` handoffs that do contain `work.items` (`.claude/workflow/orchestrator.md`; `.claude/docs/validation.md`).

7. Test at the rule/engine boundary, not only the pure validator.

   The new tests should include direct validator cases for the partition rule, but the acceptance cases that prove `Agent` canonicalization, `Skill` coverage, `result.blocks[].code`, and override notice metadata need to run through `normalizeInvocation` plus `runEnforcement` or through the actual rule object. A pure `validateParallelExecution` test cannot prove the enforcement result shape (`.claude/docs/validation.md`; `.claude/workflow/orchestrator.md`).

8. Treat the explainer update as a repo-scope decision.

   I found the active `tamdoma-explain-issue` skill under the user-level Codex skills directory, not as a framework-owned file in this checkout. If implementation is meant to stay inside this repo, prefer updating the repo-owned docs that `tamdoma-explain-issue` grounds from, especially `framework-overview.md`, `llm-context.md`, `validation.md`, or the relevant workflow docs. If the user-level skill must be changed, call that out as an explicit out-of-repo edit in the implementation result (`.claude/docs/reference-index.md`; `.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`).

# Risks

1. **False audit confidence.** Console `meta` output from `pushNotice` is visible, but the current result arrays drop it. If the implementation does not extend `DiagnosticEntry`, acceptance criterion 8 can appear satisfied in logs while tests cannot assert durable structured fields.

2. **Duplicate diagnostics on native `Skill`.** A literal additive branch can call `validateParallelExecution` twice when `work.items` exists. That can produce duplicate warnings or consume the session-level `parallel_override` unexpectedly. A shared helper preserves behavior without double consumption.

3. **Schema drift by invention.** The plan says to edit `.claude/schemas/` only if a handoff schema file exists. It does not. Creating a new schema file would add a second schema authority; the current host code validates handoffs in `.claude/hooks/validation/validate-handoff-schema.ts` and documents the shape in `handoff-schema.md` (`.claude/workflow/orchestrator/handoff-schema.md`; `.claude/docs/validation.md`).

4. **Test orphaning.** `hooks:selftest` is a hard-coded package script. A new file under `.claude/hooks/tests/` is not automatically executed, so the package script edit is part of the acceptance surface.

5. **Blueprint Phase Contracts overreach.** The implementation plan correctly requires Phase Contracts promotion, but the implementer must first identify the exact blueprints that hard-pin parallelizable skills. The global template plus affected concrete blueprints should be updated; unrelated blueprint rows should not be churned (`.claude/docs/framework-overview.md`).

6. **Out-of-repo explainer edit.** Updating a user-level Codex skill is not covered by `framework:verify`, `reference-index.md`, or repository review. If the implementation touches it, the final report should say so plainly and should not treat it as framework-repo verification.

# Simpler Alternative

The simpler alternative is to land only the docs and the new `validateUnitExecutionEntries` partition refusal, deferring `options.parallel_override`, audit metadata persistence, and Phase Contracts promotion.

I do not recommend that alternative for this issue. It would fix the immediate monolithic-spawn leak, but it would leave the issue's explicit escape hatch and auditability contract incomplete. The smallest complete version is still compact: one doc set, one typed override field, one validator result-code extension, one optional diagnostic metadata field, one shared rule helper, one new wired test file, and the Phase Contracts row promotion.

# Checklist

- [ ] Update `skill-shape-contract.md`, `parallel.md`, `orchestrator.md`, `handoff-schema.md`, and `validation.md` as one consistent contract set.
- [ ] Add `#parallel-execution-mandate-carve-out` to the frozen citation anchors in `skill-shape-contract.md`.
- [ ] Add the handoff-level `ParallelOverride` shape to hook types; do not create a new `.claude/schemas/handoff*.yaml` file unless one already exists by the time implementation runs.
- [ ] Validate `options.parallel_override` as an object with non-empty `reason`, `authorized_by`, and `applies_to_round`.
- [ ] Extend parallel validator results with a structured `code` field and return `PARALLEL_EXECUTION_MANDATE_VIOLATION` for non-allowed partitions.
- [ ] Thread `handoff.options` from `parallel-execution.ts` into `validateParallelExecution`.
- [ ] Add a shared rule helper so `Task` and `Skill` use the same validator-to-diagnostics mapping.
- [ ] Extend `DiagnosticEntry` or the equivalent result surface so notice metadata survives in `result.notices[]`.
- [ ] Preserve the existing session-level `PARALLEL OVERRIDE: ALLOW_SEQUENTIAL` flow and clear it only when actually consumed.
- [ ] Add rule/engine tests for monolithic refusal, valid prep, valid batch, valid override plus metadata, invalid override, non-parallel skill pass-through, Direct-mode `Skill` without `work.items`, Direct-mode `Skill` with `work.items`, and `Agent` canonicalization.
- [ ] Wire the new test file into `hooks:selftest`.
- [ ] Run `bun run hooks:typecheck`, `bun run hooks:verify`, the new test directly, `test-batch-prep-enforcement.ts`, `test-manifest-enforcement-batch.ts`, and `bun run contracts:verify`.
- [ ] Promote the Phase Contracts row on the global template and every affected hard-pinned blueprint only after the runtime owner lands.
- [ ] Update `reference-index.md` for every touched framework file and test file.
- [ ] Resolve the explainer surface inside repo-owned docs unless the implementation deliberately accepts an out-of-repo user-skill edit.

## Rebuttal Addendum

Claude's implementation position is mostly additive to Codex's independent position, not a competing direction. Codex accepts the core correction: the implementation plan is structurally right, but it under-specifies several acceptance-bearing details that planning already made mandatory. The missing details are not nice-to-have hardening. They are the evidence paths that prove the mandate works: structured block-code propagation, Direct-mode `Skill` coverage, `hooks:selftest` wiring, the full nine-case matrix, durable override audit metadata, and Phase Contracts promotion.

Codex agrees that those items should be folded back into the execution brief before implementation starts. The framework's validation model is layered and priority-based, so a defect like this must be proven at the same hook result surface that will block a real spawn, not only inside a helper function (`.claude/docs/validation.md`). The orchestrator writes handoffs and delegates through the skill envelope, and the PreToolUse enforcement lane is the right runtime boundary for this mandate (`.claude/workflow/orchestrator.md`; `.claude/workflow/orchestrator/handoff-schema.md`).

Where Codex would sharpen Claude's additions:

1. **Make the six insertions part of the same existing enforcement lane.** Claude is right to restore the missing obligations, but the synthesis should present them as refinements to the existing `parallel-execution` rule and validator path, not as a second plan shape. `parallel.md` already says `unit_execution` skills must use bounded batch flow and that monolithic spawns are blocked; `skill-shape-contract.md` is the doc that needs a carve-out for the omitted-target local-planning rule, not a replacement dispatch model (`.claude/workflow/orchestrator/parallel.md`; `.claude/workflow/skill-shape-contract.md`).

2. **Prefer typed result-code propagation over reason-text branching.** Claude correctly calls out `parallel-execution.ts` lines 58 and 89 as the block-code choke point. The current live code always pushes `parallel-required`, while the current `ParallelValidationResult` has no `code` field. The safest fix is a typed `code?: string` on the validator result plus a rule-side default of `parallelCheck.code ?? 'parallel-required'`. Reason-text branching should stay only as the fallback if the typed path proves unexpectedly invasive, because `DiagnosticEntry.code` is the stable enforcement identity in the hook result surface (`.claude/docs/validation.md`).

3. **Repair the Direct-mode `Skill` branch without double-running the validator.** Claude is right that the current `Skill` branch is gated on `handoff.work.items` and therefore misses a Direct-mode handoff to a parallel-execution-declared skill with no work block. Codex's caution still matters: do not implement that as a literal second validator call that can run alongside the existing call when `work.items` is present. The existing one-shot session override is cleared after `overrideUsed`, so duplicate validation could consume the override once and then block or emit duplicate diagnostics. Use one shared helper, one frontmatter read, and one validator-to-diagnostics mapping per invocation (`.claude/workflow/orchestrator.md`; `.claude/docs/validation.md`).

4. **Treat audit durability as a concrete live-code finding.** Claude's "prove it first" point is correct. The live `pushNotice` path emits `meta` to the console, but `DiagnosticEntry` currently stores only `{ code, message }`, so `result.notices[]` cannot carry `reason`, `authorized_by`, `applies_to_round`, `skill`, `blueprint`, `phase`, or `gateId` today. The smallest host-fit repair remains adding optional `meta?: Record<string, unknown>` to `DiagnosticEntry` and preserving it in `pushBlock`, `pushWarn`, and `pushNotice`, unless implementation finds a different already-durable structured audit sink. Stdout-only notice text should not count as the structured audit deliverable (`.claude/docs/validation.md`).

5. **Resolve the schema question without inventing a schema authority.** Claude's pre-resolve step is good. The current `.claude/schemas/` directory has no handoff schema file; `handoff-schema.md` is the human-facing handoff shape document, and live handoff validation is under the hook validation layer. If implementation still finds no handoff schema file, it should not create one just to house `parallel_override`. It should type the option in the hook types and validate it once in the existing rule/validator path (`.claude/workflow/orchestrator/handoff-schema.md`; `.claude/docs/validation.md`).

6. **Keep the Phase Contracts promotion, but scope it after the runtime owner lands.** Claude is right that the promotion cannot be left as a vague scope note. The synthesis should add a discrete ring for `.claude/workspaces/global/blueprints/_template.md` plus the actual blueprints that hard-pin parallelizable skills. It should also preserve the sequencing: find any pre-existing `phases/whole-skill-default` conflicts before runtime teeth land, then promote the Phase Contracts row after the hook owner exists and `contracts:verify` can prove the row shape (`.claude/docs/framework-overview.md`; `.claude/workflow/scripts/contracts-verify.ts`).

7. **Keep tests at the enforcement boundary.** Claude's nine-case matrix is the right minimum because each missing case proves a different regression surface. Codex adds that the core cases must exercise the rule or enforcement engine, not only `validateParallelExecution`, because only the rule path proves `result.blocks[].code`, `result.notices[].meta`, native `Skill` handling, and `Agent` canonicalization through `normalizeInvocation` (`.claude/docs/validation.md`; `.claude/workflow/orchestrator.md`).

Codex's resulting synthesis recommendation is straightforward: adopt Claude's six insertions and ordering tightening, while preserving Codex's safeguards against duplicate validation, invented schema authority, stdout-only audit evidence, and pure-validator-only tests. That is the smallest complete implementation contract that still matches the planning brief.

## Addendum Log

- 2026-05-24: Codex independent implementation position written from `implementation/plan.md`, sibling `planning/plan.md`, framework docs, and live hook/workflow surfaces. Peer implementation position was not read.
- 2026-05-24: Codex rebuttal addendum written in response to Claude's independent implementation position only. Claude's rebuttal addendum was not read and remains pending.
>>>>>>> worktree-parallel-execution-mandate
