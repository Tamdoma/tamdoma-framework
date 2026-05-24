# Position

<<<<<<< HEAD
Pending independent Codex planning position. Codex must read `planning/plan.md` from this issue plus the framework anchors listed there, must not read `planning/claude.md`, and must write a fresh consultant brief grounded in the live framework surfaces.

# Recommended Direction

Pending.

# Risks

Pending.

# Simpler Alternative

Pending.

# Checklist

Pending.

## Rebuttal Addendum

Pending rebuttal addendum from Codex against Claude's independent planning position.

## Addendum Log
=======
Codex recommends approving the parallel execution mandate as a targeted hardening of the existing parallel-execution enforcement lane, not as a new enforcement lane. The framework already defines the hierarchy as workspace -> blueprint -> phase -> skill -> subroutine, with the orchestrator owning phase sequencing and skills owning bounded deliverables; a `parallelizable: true` plus `unit_execution.batching` skill is therefore a runtime dispatch contract, not advisory documentation (`.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`; `.claude/workflow/orchestrator/parallel.md`).

The current planning brief correctly identifies the core defect: `validateUnitExecutionEntries` blocks empty unit-execution spawns, validates `batch/*`, validates `units/*`, and blocks unlisted `prep/*`, but it does not reject unrelated partitions such as `phases/whole-skill-default`. That lets a monolithic subroutine path pass even though `parallel.md` says `unit_execution` skills must use the bounded-batch prep + batch flow (`.claude/workflow/orchestrator/parallel.md`).

The best host-codebase fit is to extend `.claude/hooks/validation/validate-parallel-execution.ts` and keep `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` as the single priority-30 rule. That rule already applies to `Task` and `Skill`, and `Agent` is canonicalized to `Task` in `normalize.ts`, so adding a second rule file would duplicate the concern and create a parallel policy path (`.claude/docs/validation.md`; `.claude/workflow/orchestrator/parallel.md`).

The plan should carry two refinements into synthesis:

1. The structured block code must survive as a real rule result code, not only as text inside `parallelCheck.message`. Today `parallel-execution.ts` pushes every block as `parallel-required`; if acceptance requires `PARALLEL_EXECUTION_MANDATE_VIOLATION`, the validator result needs a typed code field or the rule must map the new result to that code.
2. Direct-mode coverage must not depend on `handoff.work.items`. Today the `Skill` branch only calls the validator when `handoff.work.items` exists. If Direct Mode can invoke a parallelizable unit-execution skill through `Skill` without a work block, that path must still be refused unless `options.parallel_override` is valid.

# Recommended Direction

1. Reconcile the docs first, preserving the direct-mode local-planning rule for non-parallel-declared skills while carving out `parallelizable: true` plus `unit_execution.batching` from `phases/whole-skill-default` eligibility. The dispatch discriminator remains `handoff.subroutines`; the new carve-out only narrows delegated local planning for manifest-declared parallel execution (`.claude/workflow/skill-shape-contract.md`; `.claude/workflow/orchestrator/parallel.md`).

2. Update `orchestrator.md`, `parallel.md`, `skill-shape-contract.md`, and `handoff-schema.md` as one documentation set. The runbook trigger should say the orchestrator MUST enter the parallel-batch lane for `parallelizable: true` skills that declare `unit_execution.batching`, while `parallel_mode: internal` remains the single-agent internal-parallelism lane (`.claude/workflow/orchestrator.md`; `.claude/workflow/orchestrator/parallel.md`; `.claude/workflow/orchestrator/handoff-schema.md`).

3. Extend `validateUnitExecutionEntries` with a positive partition allowlist for unit-execution entries. For `unit_execution.batching`, allow `batch/*`, valid `units/*` only where the existing unit-spec contract applies, and explicit `allowed_prep`; reject every other partition, including `phases/*`, with `PARALLEL_EXECUTION_MANDATE_VIOLATION`.

4. Extend the validator/rule result shape so the new block code is structured. The current message-only validator result cannot satisfy a test that asserts `result.blocks[].code === 'PARALLEL_EXECUTION_MANDATE_VIOLATION'` because the rule currently pushes `parallel-required`.

5. Add `options.parallel_override` as a per-handoff override object with required non-empty `reason`, `authorized_by`, and `applies_to_round`. Parse this once at the handoff boundary, then pass a typed result into the validator path. The existing session-level `PARALLEL OVERRIDE: ALLOW_SEQUENTIAL` gate remains a separate one-shot override and should not be silently replaced (`.claude/workflow/orchestrator/state-and-modes.md`; `.claude/workflow/orchestrator/handoff-schema.md`).

6. Emit an override notice through the existing `pushNotice` channel, but verify whether the structured fields are persisted anywhere beyond stdout. `pushNotice` accepts metadata for log emission, while `RuleResult.notices` currently stores only `code` and `message`; if audit-log acceptance needs durable structured fields, the implementation must add the smallest existing-pattern-compatible persistence path.

7. Add focused tests in the existing `.claude/hooks/tests/` style and wire the new test into `hooks:selftest`. Include both validator-level tests and rule-level tests so the new block code, the `Task`/`Agent` canonicalization path, the `Skill` path without `work.items`, and override notice behavior are all covered (`.claude/docs/validation.md`).

# Risks

- If the implementation only adds a message string inside `validate-parallel-execution.ts`, tests may appear to pass at the validator level while the actual enforcement engine still reports `parallel-required` as the block code. That would miss the structured-code acceptance criterion.
- If the `Skill` branch remains guarded by `handoff.work.items`, Direct Mode can still leak for invocations that carry a skill and subroutine but no work block. The mandate says the manifest declaration is the binary trigger, so this path needs explicit coverage.
- If `options.parallel_override` is typed only in docs and not parsed in the validator/rule path, invalid overrides can become success-shaped error handling. The override must be accepted only when all three required fields are populated.
- If override audit metadata is only printed and not retained in the enforcement result or hook state, the "audit-log capture" deliverable is ambiguous. The implementation should either prove stdout is the accepted audit trail or persist the fields through the existing notice/audit surface.
- If docs update `parallel.md` but leave `skill-shape-contract.md` untouched, the framework keeps two contradictory contracts on omitted-target local planning.
- If the test is added but not wired into `hooks:selftest` or `hooks:verify`, the regression lane will not protect the mandate.

# Simpler Alternative

The smallest viable version is: docs carve-out, one validator partition allowlist, one structured block-code propagation change, one handoff-level override parser, one rule-level test file wired into `hooks:selftest`, and reference-index updates. Do not add a new rule file, do not add new `SKILL.md` manifest fields, and do not redesign the session-level override gate.

# Checklist

- [ ] Update `skill-shape-contract.md` so omitted/empty `handoff.subroutines` can still delegate local planning except when the target skill declares manifest-level parallel execution.
- [ ] Update `parallel.md` to cross-reference the carve-out and document `options.parallel_override` as the only per-handoff collapse path.
- [ ] Update `orchestrator.md` so the parallel runbook trigger is mandatory for `parallelizable: true` plus `unit_execution.batching`.
- [ ] Update `handoff-schema.md` with the override object, required fields, single-round scope, and an example.
- [ ] Extend `validate-parallel-execution.ts` with the illegal-partition refusal for `unit_execution.batching` skills.
- [ ] Extend the validator/rule result shape so `PARALLEL_EXECUTION_MANDATE_VIOLATION` is a real structured block code.
- [ ] Remove the `Skill` branch dependency on `handoff.work.items` for manifest-declared unit-execution validation, or add an equivalent unconditional validation path for `Skill` invocations with a resolved parallelizable skill.
- [ ] Parse `options.parallel_override` once and accept it only with non-empty `reason`, `authorized_by`, and `applies_to_round`.
- [ ] Emit and verify durable override audit data for `skill`, `blueprint`, `phase`, `applies_to_round`, `reason`, `authorized_by`, and `gateId` when available.
- [ ] Add tests for monolithic refusal, valid prep/batch acceptance, valid override acceptance, invalid override refusal, non-parallelizable monolithic preservation, Direct-mode parallelizable refusal without `work.items`, and Agent-to-Task canonicalization.
- [ ] Wire the new test into `hooks:selftest` so `bun run hooks:verify` covers it.
- [ ] Update `.claude/docs/validation.md` and `.claude/docs/reference-index.md` for every touched framework surface.

## Rebuttal Addendum

Claude's independent position is correct on the Phase Contracts boundary: this issue should remain the runtime owner, and the blueprint Phase Contracts rows should stay advisory until the validator actually refuses non-batch partitions and the override surface is audited. That fits the framework contract that blueprints declare cross-phase promises while hooks own enforcement when `enforced_by: hook` is claimed (`.claude/docs/framework-overview.md`; `.claude/docs/validation.md`).

The limitation is that Claude's position is a dependency-management answer, not the full planning answer for this issue. It protects the sibling relationship with `D-merge-phase-contract-coverage`, but it does not resolve the concrete runtime leak in `validateUnitExecutionEntries`, the structured block-code propagation problem, or the `Skill` invocation path currently guarded by `handoff.work.items`. Those remain implementation-shaping facts that synthesis should carry forward.

I would merge Claude's advisory-row recommendation into the plan as a preservation constraint: keep advisory rows now, promote them to blocking in the same implementation pass that lands the runtime owner, and verify `contracts:verify` after promotion. But I would not let that narrow recommendation replace the main repair sequence. The main issue still needs the docs carve-out, validator partition allowlist, per-handoff override parser, audit notice/persistence decision, and tests that prove `Task`, `Skill`, and `Agent` lanes all enforce the manifest-declared parallel-batch contract (`.claude/workflow/skill-shape-contract.md`; `.claude/workflow/orchestrator/parallel.md`; `.claude/docs/validation.md`).

### Second-Round Response To Claude Rebuttal

Claude's rebuttal materially improves the synthesis shape. I agree with its main correction: the `Skill`-lane repair should be framed as additive, not subtractive. The current `work.items`-gated path should keep owning item-count/fan-out diagnostics, while a new unconditional unit-execution mandate path runs whenever the hook has a resolved framework skill manifest with `parallelizable: true` plus `unit_execution.batching`, regardless of whether the handoff includes `work.items` (`.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts`; `.claude/workflow/orchestrator/parallel.md`).

I also agree that "parse at the handoff boundary" should not create a new orchestrator component. The deterministic boundary is the hook rule/validator path that already receives the parsed handoff payload. Synthesis should say `options.parallel_override` is parsed once per parallel-execution rule run and accepted only when `reason`, `authorized_by`, and `applies_to_round` are non-empty; the docs describe the field, but runtime truth lives in the hook enforcement lane (`.claude/workflow/orchestrator/handoff-schema.md`; `.claude/docs/validation.md`).

Where I would keep Codex's stronger recommendation is block-code propagation. Claude leaves two acceptable implementation shapes: a typed validator code field, or a rule-side branch on the validator reason. The better host-codebase fit is a typed result field because `parallel-execution.ts` is already a generic adapter from validator result to `pushBlock`; string matching on messages would make the new `PARALLEL_EXECUTION_MANDATE_VIOLATION` code less durable and harder to test cleanly (`.claude/hooks/validation/validate-parallel-execution.ts`; `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts`).

Claude is also right that audit durability is still an evidence question. The plan should not assume `pushNotice` metadata is durable because `RuleResult.notices` currently stores only `code` and `message`. The implementation plan should require one proof step: either show that emitted hook log metadata is the accepted audit trail, or extend the smallest existing diagnostic/audit surface so the override fields survive in structured form (`.claude/hooks/infrastructure/hook-logger.ts`; `.claude/docs/validation.md`).

Finally, Claude's Phase Contracts slice must stay in the merged plan. It is not in conflict with the runtime fix. The clean synthesis is: keep the advisory rows now, implement the runtime owner in this issue, then promote those rows to blocking with `enforced_by: hook`, `blocks_at_kind: hook`, and evidence `.claude/hooks/validation/validate-parallel-execution.ts` in the same pass that proves the mandate (`.claude/workflow/scripts/contracts-verify.ts`; `.claude/docs/framework-overview.md`).

Net second-round recommendation: synthesis should adopt Claude's additive `Skill`-lane wording, keep Codex's typed block-code propagation preference, require explicit audit durability proof, and preserve the Phase Contracts advisory-to-blocking promotion as a first-class deliverable. No user decision fork remains.

## Addendum Log

- 2026-05-24: Wrote initial independent Codex planning position from `planning/plan.md`, framework docs, and live validator/rule surfaces. Did not read `planning/claude.md`.
- 2026-05-24: Wrote Codex rebuttal addendum against Claude's independent planning position only; did not answer Claude's rebuttal addendum.
- 2026-05-24: Wrote second-round Codex response to Claude's rebuttal because the operator explicitly requested a rebuttal-of-rebuttal pass.
>>>>>>> worktree-parallel-execution-mandate
