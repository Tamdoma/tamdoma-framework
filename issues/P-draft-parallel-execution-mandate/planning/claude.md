# Position

The seed report is correct about the symptom, the blast radius, and the three-ring shape of the remediation, but its sharpest claim — that the validator does not exist or does not observe the spawn lane the orchestrator used — is empirically wrong on the live framework. The runtime leak is one missing clause inside an existing, wired, priority-30 validator. That changes the right answer for Ring 2 from "create a new enforcement file" to "extend the existing one."

My position has four moving parts:

**1. Land all three rings together.** Ring 1 (doc reconciliation), Ring 2 (runtime teeth), and Ring 3 (per-handoff override) are interdependent. Shipping any one in isolation either leaves the contract surfaces contradictory (Ring 1 alone) or leaves the runtime out of step with the doc (Ring 2 alone) or has no audit trail for the legitimate edge cases (Ring 3 alone). The seed report already lands this point; I reaffirm it.

**2. Ring 1 lands as written.** `skill-shape-contract.md` gets an explicit carve-out under anchor `#omitted-target-local-planning`: when the target skill's manifest declares parallel execution (`parallelizable: true` plus either `unit_execution.batching` or `parallel_mode: internal`), the local-planning rule does not permit `phases/whole-skill-default`. `parallel.md`'s BLOCKING wording is preserved and cross-referenced. `orchestrator.md`'s parallel-work trigger row is upgraded from advisory phrasing to mandatory phrasing and cites the new block code. `handoff-schema.md` documents the new `options.parallel_override` field. These are no-behavior-change edits that make the contract surfaces honest before the runtime starts enforcing them (`.claude/workflow/skill-shape-contract.md`, `.claude/workflow/orchestrator/parallel.md`, `.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/handoff-schema.md`).

**3. Ring 2 lands inside the existing validator, not as a new file.** The seed report proposes a new rule file `parallel-execution-mandate.ts` under `.claude/hooks/infrastructure/enforcement/rules/`. Reading the live framework: `parallel-execution.ts` already exists at priority 30 and already plumbs through `validate-parallel-execution.ts`; `normalize.ts:117` already canonicalizes `Agent` to `Task`, so both spawn lanes are observed identically (`.claude/hooks/infrastructure/enforcement/normalize.ts`); the validator's `validateUnitExecutionEntries` function already enforces three of the four required partitions (`batch/*`, `units/*`, `prep/*`) (`.claude/hooks/validation/validate-parallel-execution.ts`). The runtime leak is one missing clause: when `fm.unit_execution.batching` is configured and the resolved entries do not include at least one `batch/*` target or an `allowed_prep/*` target, the validator must refuse. The block code is `PARALLEL_EXECUTION_MANDATE_VIOLATION` and the payload names the offending entries plus the manifest fields. Adding a new rule file would duplicate the existing wiring, the existing priority slot, the existing frontmatter reader, and the existing override-flow plumbing — that is exactly the "parallel placement location" the host-codebase fit rule says not to introduce when an existing primitive covers the need.

**4. Ring 3 lands as a typed `options.parallel_override` shape with three required string sub-fields.** The framework already carries a session-level `PARALLEL OVERRIDE: ALLOW_SEQUENTIAL` flow via UserPromptSubmit (`.claude/hooks/userprompt/userprompt-controls.ts` lines 153–156), surfaced as the `parallel_override` gate in `state-and-modes.md`. That gate is one-shot, session-scoped, and unstructured (no written reason, no authorizing identity, no round binding, no audit log). The new per-handoff `options.parallel_override` field with required `reason`, `authorized_by`, and `applies_to_round` complements it, does not replace it: the handoff-level override is checked first inside the validator, the session-level override remains as the secondary lever. Every override use writes a `pushNotice('parallel-mandate-override', ...)` carrying the structured fields so the audit log is reviewable.

# Recommended Direction

Execute the three rings in this order during `tamdoma-implement-issue`:

**Order:**

1. **Ring 1 (docs).** No-behavior-change edits to `skill-shape-contract.md`, `parallel.md`, `orchestrator.md`, `handoff-schema.md`. Make the contract surfaces honest first.
2. **Ring 3 (override schema and types).** Add the typed `ParallelOverride` shape to the existing types file (`.claude/hooks/types/index.ts` or matching). Extend `options.parallel_override` on the handoff schema definition. Add the new block-code mention to `validation.md`. Stage the override surface before Ring 2 references it.
3. **Ring 2 (validator hardening).** Extend `validateUnitExecutionEntries` in `validate-parallel-execution.ts`:
   - After existing entry resolution, when `fm.unit_execution` has `batching` configured, the resolved entries must include at least one `batch/*` target or an `allowed_prep/*` target; any partition outside `batch/*`, `units/*`, and `allowed_prep` is refused with `PARALLEL_EXECUTION_MANDATE_VIOLATION`.
   - Add a sibling helper `hasValidParallelOverride(handoffOptions)` that returns `true` only when all three sub-fields are populated non-empty strings. Check the override before the new refusal clause; when valid, skip the refusal and emit a structured notice.
   - Keep the existing session-level `hasParallelOverride()` flow as the secondary one-shot path.
   - Thread `handoff.options` from the rule's call-site at `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` into the validator's input.
4. **Tests.** Add `.claude/hooks/tests/test-parallel-execution-mandate.ts` with the six acceptance cases listed in `plan.md`. Confirm the existing `test-batch-prep-enforcement.ts` and `test-manifest-enforcement-batch.ts` continue passing.
5. **Reference index and explainer.** Update `.claude/docs/reference-index.md` for every touched file plus the new test file. Add one short paragraph to `tamdoma-explain-issue`'s grounding surface so future orchestrator runs read the mandate before drifting.
6. **Blueprint YAML audit.** Grep `.claude/workspaces/*/blueprints/` and `.claude/workflow/templates/` for any pre-encoded `subroutines: ["phases/whole-skill-default"]` against parallel-execution-declared skills. Fix in the same edit pass; note in the addendum log.

**Smallest viable scope per ring:**

- Ring 1 is four file edits and one anchor add. No code touched.
- Ring 2 is one function extension (`validateUnitExecutionEntries`), one signature change to thread `handoff.options`, one helper add (`hasValidParallelOverride`), and one notice emit in the existing logging channel. No new rule file. No new priority slot.
- Ring 3 is one type addition, one schema field addition, one doc paragraph in `validation.md`, one example in `handoff-schema.md`. No new override engine.

# Risks

**Severity-ordered, evidence-backed, tied to the smallest safe fix:**

**High — R1. Existing tests touch the same path.** `test-batch-prep-enforcement.ts` and `test-manifest-enforcement-batch.ts` exercise `validateUnitExecutionEntries` for the cases that already work (batch input shape, allowed-prep gating). The new clause must be additive: it must not change the existing accepted/refused outcomes for any case those tests cover. Mitigation: run both existing tests before and after each validator edit; if a regression appears, the new clause is mis-scoped — narrow it. Verification step is in `plan.md`'s `## Regression Checklist`.

**High — R2. Blueprint YAML may pre-encode `phases/whole-skill-default`.** `skill-shape-contract.md` lines 104–106 says the orchestrator carries blueprint phase `subroutines:` arrays verbatim into the spawn handoff. If a blueprint phase YAML declares `subroutines: ["phases/whole-skill-default"]` against a parallel-execution-declared skill, the existing validator allows the resulting handoff (because of the same leak) and the new mandate refuses it. That refusal is correct, but it can break a blueprint that currently runs in production. Mitigation: in Step 6 above, grep for the pattern and fix in the same edit pass. The mandate is forward-only on consumer-project handoffs; framework-owned blueprints in the repo must be cleaned before the validator hardens.

**Medium — R3. The override field could become a back-door.** If consumer-project operators routinely set `options.parallel_override` with a perfunctory `reason`, the mandate becomes voluntary in practice. Mitigation: the audit-log notice per use makes overuse reviewable; the explainer surface explicitly frames the override as for cross-dependency-bound work, not for general use. The validator does not police the semantic quality of `reason` (an LLM-judgment task is out of scope); it only checks that all three sub-fields are non-empty strings.

**Medium — R4. `parallel_mode: internal` skills must skip the new clause.** Skills that opt out of orchestrator-driven parallelism via `parallel_mode: internal` manage their own concurrency and intentionally spawn a single agent. The existing validator already short-circuits these at line 372–375 in `validate-parallel-execution.ts`. The new clause must preserve that short-circuit; placing the new clause inside `validateUnitExecutionEntries` (which runs only when `unit_execution` is configured) keeps the `parallel_mode: internal` path untouched. Verify by reading the existing flow before editing.

**Medium — R5. Direct mode must still apply the mandate.** The seed report and the planning brief agree the mandate is mode-independent. The validator already runs on both `Task` and `Skill` invocations regardless of `handoff.mode`; the new clause inherits that behavior because it lives inside the existing function. No special handling needed, but a test case for Direct mode is part of the acceptance set.

**Low — R6. Doc cross-reference rot.** The Ring 1 edits add several cross-references between `skill-shape-contract.md`, `parallel.md`, `orchestrator.md`, and `handoff-schema.md`. If any of these files is later restructured, the cross-references can rot. Mitigation: the frozen `## Citation Anchors` list in `skill-shape-contract.md` already protects the anchor name; adding `#parallel-execution-mandate-carve-out` to that list locks the anchor for the same protection.

**Low — R7. `tamdoma-explain-issue` may not be the right surface for the explainer note.** The variant's lifecycle anchor map names `concepts.md`, `framework-overview.md`, and `llm-context.md` as `explain-issue`'s primary anchors. If the explainer reads `parallel.md` and `skill-shape-contract.md` only when an issue cites them, the mandate's visibility depends on the issue. Mitigation: add the one-paragraph note to `parallel.md` (it is already going to be edited in Ring 1); the explainer reaches it through `reference-index.md` anyway. The acceptance criterion in `plan.md` is satisfied as long as some explainer-readable surface carries the note.

# Simpler Alternative

A genuinely simpler path is Ring 1 alone — three doc edits and one trigger-map word change. This makes the contract surfaces honest and lets the orchestrator see the mandate during routine grounding passes. It costs zero code and zero runtime risk.

Why I do not recommend the simpler alternative as the issue's final answer: the seed report's central observation is that the orchestrator already had documented intent (the BLOCKING claims in `parallel.md`) and ignored it because nothing refused the handoff at runtime. Strengthening the doc surface without strengthening the runtime is exactly the failure mode the seed surfaced. Ring 1 is necessary; it is not sufficient.

There is a second simpler alternative inside Ring 2 itself: refuse the handoff at `phase-sequence.ts` or `handoff-schema.ts` instead of inside `validate-parallel-execution.ts`. I considered this and rejected it: `handoff-schema.ts` (priority 20) runs before the validator and is the right layer for shape checks, but the mandate is a semantic check (frontmatter cross-reference) not a shape check. Keeping the mandate inside the validator that already reads the frontmatter is the smaller change and the more accurate placement.

A third simpler alternative: skip Ring 3 entirely and forbid the override. This would close the back-door risk (R3) but would create the opposite failure mode — legitimate cross-dependency-bound work would have to be manually patched in the framework, or the consumer would have to fork the skill manifest to drop `parallelizable: true`. The override field is the cheap safety valve; keep it.

# Checklist

(Mirrors the planning brief's `## Detailed Checklist` ordered for execution. Captured here so the consultant file stands alone.)

**Ring 1 — Doc reconciliation:**

- [ ] Edit `.claude/workflow/skill-shape-contract.md`: add `### Parallel-Execution Mandate Carve-Out` subsection under the External-Control Boundary section; add anchor `#parallel-execution-mandate-carve-out` to the frozen citation-anchor list.
- [ ] Edit `.claude/workflow/orchestrator/parallel.md`: preserve BLOCKING wording at lines 41, 43, 428–434; add cross-references to the new carve-out and the new override field.
- [ ] Edit `.claude/workflow/orchestrator.md`: change the parallel-work trigger row at line 80 from advisory phrasing to mandatory phrasing; cite `PARALLEL_EXECUTION_MANDATE_VIOLATION`.
- [ ] Edit `.claude/workflow/orchestrator/handoff-schema.md`: add `options.parallel_override` row under Advanced/Compatibility Fields; add one example handoff illustrating the override.

**Ring 3 — Override schema and types:**

- [ ] Edit `.claude/hooks/types/index.ts` (or matching types file): add `ParallelOverride` interface (`reason`, `authorized_by`, `applies_to_round` — all required non-empty strings); extend handoff-options type.
- [ ] Edit `.claude/schemas/` handoff schema definition file (if present): mirror the typed shape.
- [ ] Edit `.claude/docs/validation.md`: add a sentence naming `PARALLEL_EXECUTION_MANDATE_VIOLATION` and the override surface.

**Ring 2 — Validator hardening:**

- [ ] Extend `validateUnitExecutionEntries` in `.claude/hooks/validation/validate-parallel-execution.ts`: add the positive-shape clause refusing non-`batch`/`units`/`allowed_prep` partitions against `unit_execution.batching` skills with `PARALLEL_EXECUTION_MANDATE_VIOLATION`.
- [ ] Add `hasValidParallelOverride(handoffOptions)` helper; check before the new refusal clause; emit `pushNotice('parallel-mandate-override', ...)` when consumed.
- [ ] Thread `handoff.options` from `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` into the validator's input parameters.
- [ ] Preserve the existing session-level `hasParallelOverride()` flow as the secondary one-shot path.
- [ ] Confirm the audit-log writer captures notices tagged `parallel-mandate-override`; if it captures blocks only, expand minimally.

**Tests:**

- [ ] Create `.claude/hooks/tests/test-parallel-execution-mandate.ts` with six cases (a–f) per `plan.md` `## Acceptance Criteria`.
- [ ] Confirm `Agent` canonicalization path: case (a) called through `Agent` tool produces the same refusal.
- [ ] `bun run hooks:typecheck` passes.
- [ ] `bun run hooks:verify` passes.
- [ ] `bun .claude/hooks/tests/test-batch-prep-enforcement.ts` continues passing.
- [ ] `bun .claude/hooks/tests/test-manifest-enforcement-batch.ts` continues passing.

**Reference index + explainer + blueprint audit:**

- [ ] Update `.claude/docs/reference-index.md` for every touched file plus the new test file.
- [ ] Add one short paragraph to the explainer surface (probably inside `parallel.md` itself, reachable by `tamdoma-explain-issue` via the reference index).
- [ ] Grep `.claude/workspaces/*/blueprints/` and `.claude/workflow/templates/` for `phases/whole-skill-default` against parallel-execution-declared skills; fix in the same edit pass; note in the addendum log.

## Rebuttal Addendum

Pending rebuttal addendum against Codex's independent planning position. Will be written after Codex's independent position lands in `planning/codex.md`.

## Addendum Log

- Independent planning position written 2026-05-20 by Claude grounded in the live framework surfaces named in `planning/plan.md` `## Framework Anchors`. Key grounding finding: `validate-parallel-execution.ts` exists and runs; the runtime leak is a missing clause inside `validateUnitExecutionEntries`, not a missing validator. This sharpens the seed report's Ring 2 from "create a new rule file" to "extend the existing function" and is reflected in `## Position` and `## Recommended Direction`.
