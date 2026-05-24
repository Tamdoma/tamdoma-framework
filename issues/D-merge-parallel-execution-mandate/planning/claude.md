# Position

This sibling remains a kept sibling with promotion criteria, not work absorbed by the refresh umbrella. Its runtime owner is still sibling-owned, so the current blueprint state is advisory until implementation lands.

# Recommended Direction

Carry an advisory Phase Contracts row on `.claude/workspaces/global/blueprints/_template.md` plus every blueprint hard-pinning a parallelizable skill for parallelizable skill spawn handoff with reason_blocking_not_owned: owner created by issue P-draft-parallel-execution-mandate. Promotion criterion: Runtime owner lands when non-batch partitions are refused for `unit_execution.batching` skills and the explicit override surface is audited. On promotion, make it blocking with enforced_by: hook, blocks_at_kind: hook, and evidence `.claude/hooks/validation/validate-parallel-execution.ts`. Meta-skill upkeep gate: meta-update-skill-subroutines.

# Risks

The risk is treating advisory as optional. `contracts:verify` checks row shape, not whether the future owner exists, so the sibling implementer must promote the row in the same change that lands the owner. Expected malformed-row findings include unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion.

# Simpler Alternative

Keep the advisory row and promotion criterion in the planning brief now; defer the blocking-row promotion to this sibling's own implementation pass.

# Checklist

- [ ] planning/plan.md names `.claude/workspaces/global/blueprints/_template.md` plus every blueprint hard-pinning a parallelizable skill and parallelizable skill spawn handoff.
- [ ] Required literals are present: enforced_by: hook, blocks_at_kind: hook, evidence `.claude/hooks/validation/validate-parallel-execution.ts`, meta-skill upkeep gate meta-update-skill-subroutines.
- [ ] The advisory reason includes owner created by issue P-draft-parallel-execution-mandate and Promotion criterion: before this sibling advances.

## Rebuttal Addendum

<<<<<<< HEAD
Pending independent planning position rebuttal - reset by Refresh Sibling Plans umbrella refresh pass.

## Addendum Log

=======
Codex's independent position is materially stronger than this file's current Phase Contracts framing on the runtime-fix side, and silent on the Phase Contracts obligation side. Both vectors must land in synthesis together; neither is a substitute for the other.

**Where Codex is correct and the merged plan must absorb the refinement (no fork).**

1. *Structured block code propagation.* Verified at `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` lines 58 and 89: the rule pushes `'parallel-required'` for every block, irrespective of the validator's message text. Acceptance criterion #4 in `planning/plan.md` ("structured `PARALLEL_EXECUTION_MANDATE_VIOLATION` payload") cannot be satisfied by edits confined to `validate-parallel-execution.ts`. Either the validator result grows a typed `code` field that the rule maps onto `pushBlock`'s code argument, or the rule branches on the validator's reason and emits the mandate code directly. Plan Ring 2 should name this propagation step explicitly so the implementation does not stop at the validator file (`.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts`).

2. *Direct-mode `Skill` leak.* Verified at the same file, line 71: the `Skill` branch runs the validator only when `(handoff?.work as Record<string, unknown>)?.items` is truthy. A Direct-mode `Skill` invocation that resolves to a parallelizable `unit_execution.batching` skill but carries no `work.items` (or carries an empty `items` array) bypasses the validator entirely. The mandate is binary on the manifest declaration, so this guard contradicts the stated intent. Plan Ring 2 should add an explicit checklist item: the `Skill` branch invokes the validator whenever `isTamdomaSkill` plus a resolved parallelizable-manifest skill is detected, regardless of `work.items`.

3. *Test wiring through `hooks:selftest`.* Codex is right that a test file dropped into `.claude/hooks/tests/` is not auto-discovered. The plan's "Tests and verification" checklist names the new file but does not name the wiring step. Add it so `bun run hooks:verify` actually exercises the six cases.

4. *Override durability past stdout.* `pushNotice` accepts metadata, but whether that metadata is persisted into a durable audit log beyond stdout is open. The plan should specify the verification step: either confirm the existing log writer captures notice metadata, or add the smallest persistence path before claiming "audit-log capture" as a deliverable. `.claude/docs/validation.md` is the right place to resolve this once (`.claude/docs/validation.md`).

**Where Codex's phrasing risks unnecessary scope and should be tightened in synthesis.**

5. *"Remove the `Skill` branch dependency on `handoff.work.items`."* The cleanest framing is additive, not subtractive. The existing branch protects the fan-out validation path for skills that carry a work block; the mandate adds a second, unconditional validation path for parallelizable-manifest skills. Subtracting the guard outright risks running fan-out diagnostics on handoffs that never claimed a work block. Synthesis should phrase Ring 2 as "the validator is invoked unconditionally for parallelizable-manifest skills; the existing work-items-gated path is preserved for fan-out diagnostics."

6. *Parsing `options.parallel_override` "at the handoff boundary."* The hooks layer is the only boundary that runs deterministically against a handoff payload. There is no separate orchestrator-side parse step that could pre-validate the override before the rule fires (`.claude/workflow/orchestrator/handoff-schema.md`). Synthesis should keep the parse colocated with consumption inside `validate-parallel-execution.ts` or its caller in `parallel-execution.ts`. "Parse once" should mean "parse once per rule run," not "parse in a separate orchestrator component."

**Where Codex's position is silent and Claude's planning slice must hold.**

7. *Phase Contracts row obligation.* Codex's position does not address the Phase Contracts advisory row on `.claude/workspaces/global/blueprints/_template.md` plus every blueprint hard-pinning a parallelizable skill, nor the promotion criterion that the row transitions from advisory to blocking when the runtime owner lands. That row is the cross-issue contract surface this sibling owes the merged `D-merge-phase-contract-coverage` umbrella. Synthesis must treat the Phase Contracts refresh as an additive deliverable that lives alongside Codex's runtime refinements, not as something the runtime fix supersedes. The required literals (`enforced_by: hook`, `blocks_at_kind: hook`, evidence `.claude/hooks/validation/validate-parallel-execution.ts`, meta-skill upkeep gate `meta-update-skill-subroutines`) and the `reason_blocking_not_owned` text remain mandatory contract surface that `contracts:verify` will flag if missing (`.claude/workflow/scripts/contracts-verify.ts`).

**Where Claude and Codex fully agree (merge language, no synthesis work).**

8. The Ring 1 / Ring 2 / Ring 3 ordering is correct: docs reconcile first (no behavior change), the validator clause plus code propagation land second (the runtime teeth), and the per-handoff override surface stages third with audit-log capture.
9. The existing `parallel-execution.ts` rule is the right host for the new clause; a parallel `parallel-execution-mandate.ts` file would duplicate engine wiring and create a second enforcement lane for one concern (`.claude/workflow/orchestrator/parallel.md`).
10. The session-level `PARALLEL OVERRIDE: ALLOW_SEQUENTIAL` flow in `.claude/hooks/userprompt/userprompt-controls.ts` lines 153-156 is preserved as a separate one-shot escape; the new handoff-level override layers on top, does not replace.
11. The mandate stays binary on the manifest declaration: no new `SKILL.md` fields, no per-skill carve-outs, no phase-by-phase whitelist (`.claude/workflow/skill-shape-contract.md`).

**Net rebuttal recommendation for synthesis.** Adopt Codex's two technical refinements (structured code propagation + Direct-mode `Skill` branch fix) into `plan.md` Ring 2 as named checklist items. Reframe the "remove the `Skill` branch dependency" language as additive rather than subtractive. Keep the Phase Contracts row obligation as an explicit additive deliverable that Codex's position did not surface. This is not a fork to resolve; it is a merge that absorbs Codex's runtime refinements while preserving Claude's Phase Contracts contribution.

## Rebuttal of Rebuttal

User explicitly invoked the deeper-debate carve-out; this round responds to Codex's owned rebuttal addendum, not to Codex's independent position. Both sides have already converged on the merge framing - Codex's rebuttal explicitly endorses "merge Claude's advisory-row recommendation into the plan as a preservation constraint... but I would not let that narrow recommendation replace the main repair sequence" - so this round refines three residual language edges rather than re-opening the convergence.

1. *"Dependency-management answer" framing is fair but should be recorded as intentional, not as scope shortfall.* Codex characterizes Claude's position as "a dependency-management answer, not the full planning answer for this issue." That is accurate as a description of the current `# Position` text, but it is a slice intentionally narrowed by the 2026-05-22 `I-ready-refresh-sibling-plans` refresh pass, not a scope failure of Claude's planning judgment. Claude's earlier independent grounding (documented in this file's `## Addendum Log`) sharpened Ring 2 from "create a new rule file" to "extend the existing function" - that finding remains Claude's, and synthesis should not read the present narrow framing as evidence that Claude lacked an opinion on the runtime mechanics.

2. *"Preservation constraint" understates the active enforcement surface around the Phase Contracts row.* Codex frames the advisory-row obligation as a preservation constraint inside the main repair sequence. That is the correct structural slot, but a preservation constraint usually describes "what must not regress." The Phase Contracts row obligation is more active than that: `contracts:verify` independently emits six structured findings against this row's shape - unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion. Synthesis should record those findings as the live enforcement signal that protects the row, not collapse them into a general preservation note (`.claude/workflow/scripts/contracts-verify.ts`).

3. *Codex's checklist item #7 still leaves the additive-vs-subtractive choice ambiguous.* Codex's `# Checklist` line still reads "Remove the `Skill` branch dependency on `handoff.work.items` for manifest-declared unit-execution validation, **or** add an equivalent unconditional validation path for `Skill` invocations with a resolved parallelizable skill." Claude's first rebuttal pushed for the additive path; Codex's rebuttal addendum did not engage with that choice. The "or" survives into the checklist and risks the implementer picking the subtractive path - removing the existing `work.items` guard - and unintentionally running fan-out diagnostics on handoffs that never claimed a work block. Synthesis should pin checklist item #7 to the additive framing only and drop the disjunction.

**Net deeper-debate recommendation for synthesis.** No substantive fork remains - both sides converge on the merge framing. The three refinements above are language-level tightenings that synthesis can apply directly when rewriting `plan.md`. No further debate round is needed from Claude's side unless the user wants Codex to write its own rebuttal-of-rebuttal in response.

## Addendum Log

- 2026-05-24: Wrote owned planning rebuttal-of-rebuttal against Codex's owned rebuttal addendum under the user-invoked deeper-debate carve-out. Did not re-litigate Codex's independent position. Three language-level refinements identified; no substantive fork.
- 2026-05-24: Wrote owned planning rebuttal addendum against Codex's independent planning position. Did not read Codex's pending rebuttal addendum. Verified two of Codex's technical refinements directly against `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` (lines 58, 89 for the code-propagation gap; line 71 for the `Skill`-branch `work.items` guard).
>>>>>>> worktree-parallel-execution-mandate
- 2026-05-22: Claude planning position refreshed by I-ready-refresh-sibling-plans; rebuttal addendum reset because the independent position now references the merged Phase Contracts surface.
- Independent planning position written 2026-05-20 by Claude grounded in the live framework surfaces named in `planning/plan.md` `## Framework Anchors`. Key grounding finding: `validate-parallel-execution.ts` exists and runs; the runtime leak is a missing clause inside `validateUnitExecutionEntries`, not a missing validator. This sharpens the seed report's Ring 2 from "create a new rule file" to "extend the existing function" and is reflected in `## Position` and `## Recommended Direction`.
