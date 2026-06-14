# Position

Codex recommends a derive-per-step composition rule, not a materialize-at-selection rule. The effective phase sequence should be recomputed from three durable inputs whenever the orchestrator needs it: the selected blueprint's `phases[]`, the selected blueprint's `extension_points[]`, and workspace runtime `selected_extension_ids`; the workspace schema already treats the selected id list as the writer-owned current-selection surface, while `extension_selection_log` is only the append-only pre-attach change log, not composed-walk history (`.claude/schemas/state-workspace.schema.yaml`).

That choice fits the framework's recovery model better than storing a composed sequence. Startup and resume already rebuild intent from on-disk state plus the active blueprint before spawning anything, so extension composition should follow the same pattern instead of adding another state artifact that can drift from its sources (`.claude/workflow/orchestrator/startup.md`, `.claude/workflow/orchestrator/state-and-modes.md`). Mini-blueprint walking is the closest precedent: it reparses the on-disk phase plan after a crash and resumes from persisted handoffs and state, rather than trusting conversation memory (`.claude/workflow/orchestrator/mini-blueprint-plan.md`).

The composed sequence should be defined as a pure ordered derivation:

1. Start with the blueprint `phases[]` in declaration order.
2. After each phase, check whether `extension_points[]` declares that phase as `after_phase`.
3. For that attach point, walk the declared `extension_ids` in blueprint order, filter to ids present in workspace `selected_extension_ids`, then splice each selected extension's manifest `phases[]` in manifest order.
4. Treat inserted extension phases as ordinary blueprint-shaped phases with the same lifecycle, checkpoint, verification, parallel, handoff, and spawn semantics as any other phase (`.claude/schemas/extension.schema.yaml`, `.claude/docs/phase-lifecycle.md`).
5. If no selected extension applies, emit the baseline blueprint sequence unchanged.

The attach-point boundary predicate should be "the named `after_phase` has become phase-complete under the normal phase completion rule." A phase is complete only after its execution log is registered, deterministic deliverable verification passes, shared outputs promote when required, and any checkpoint gate has been approved; if the attach phase is still active, failed, blocked, awaiting verification, or sitting at a checkpoint gate, the boundary has not been passed (`.claude/workflow/orchestrator/state-and-modes.md`, `.claude/docs/phase-lifecycle.md`). This gives 04p one concrete refusal rule: selection changes are allowed only for extension attach points whose `after_phase` is not yet phase-complete.

Contributions should merge when drafting the target phase handoff, not earlier. The current extension contract already says contribution subroutines append after the target phase's own `subroutines[]`, contributions are processed in manifest order, and contributed input keys collide as composition errors rather than overrides (`.claude/docs/extensions.md`, `.claude/schemas/extension.schema.yaml`). Planning should add the missing multi-extension and duplicate-subroutine rule: across multiple selected extensions, apply contributions in the same deterministic order as insertion, and reject exact duplicate subroutine entries in the final handoff target list because `handoff.subroutines` is an exact ordered execution contract, not a set (`.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/orchestrator/handoff-drafting.md`).

# Recommended Direction

Write a dedicated orchestrator runbook at `.claude/workflow/orchestrator/extension-composition.md`. That location matches existing one-concern orchestrator guidance such as mini-blueprint walking, blueprint calls, handoff drafting, startup, and state/mode recovery (`.claude/workflow/orchestrator/mini-blueprint-plan.md`, `.claude/workflow/orchestrator/blueprint-call.md`, `.claude/workflow/orchestrator/handoff-drafting.md`). Keep `.claude/docs/extensions.md` as the authoring and high-level composition vocabulary page, then link it to the runbook instead of expanding it into a runtime algorithm.

The runbook should settle five rules:

1. Effective sequence derivation: pure derivation from blueprint, extension registry manifests, and workspace state.
2. Attach boundary: phase-complete means the normal phase lifecycle has fully crossed the attach phase, including checkpoint approval when applicable.
3. Multi-extension order: blueprint `extension_points[].extension_ids` order controls selected-extension insertion order at the attach point; manifest `phases[]` order controls phase order inside each selected extension.
4. Contribution merge: target phase's own `subroutines[]` and `inputs` come first, then selected extension contributions in insertion order and manifest contribution order; input key collisions and exact duplicate subroutine entries are composition errors.
5. Resume behavior: a fresh session recomputes the same effective sequence from the same blueprint plus workspace state, then uses existing state and handoff evidence to decide what is complete or next.

The worked example should show one fixture-shaped blueprint with one attach point and one allowed extension. The "no" selection path should yield the baseline blueprint sequence verbatim. The "yes" selection path should show the inserted extension phase after `after_phase`, plus a downstream handoff where the target phase keeps its own `subroutines[]` and `inputs` and receives the extension contribution through the existing handoff lanes.

# Risks

- If the plan materializes a composed sequence into workspace state, the framework gets a second source of truth that can drift from blueprint, registry, and selected ids during resume. That clashes with the existing startup pattern, which verifies state against durable blueprint files before continuing (`.claude/workflow/orchestrator/startup.md`).
- If the attach boundary is "handoff written" or "phase log exists" instead of phase-complete, a selected extension can be locked too early or allowed too late around verification failure and checkpoint review. The existing lifecycle defines completion more narrowly than log presence (`.claude/workflow/orchestrator/state-and-modes.md`, `.claude/docs/phase-lifecycle.md`).
- If contribution merge allows input overrides, an extension can silently change the target phase contract after handoff inputs have a verification discipline. The existing extension doc already rejects input collisions, so implementation planning should preserve that hard failure (`.claude/docs/extensions.md`, `.claude/workflow/orchestrator/handoff-schema.md`).
- If duplicate subroutine entries are deduped silently, two authors can produce different final handoff intent depending on which declaration they think "wins." If duplicates are executed twice, the handoff may repeat a mandatory exact target unexpectedly. A composition error is the least surprising rule because it forces the extension author or blueprint author to make the intent explicit (`.claude/workflow/orchestrator/handoff-schema.md`).
- If the runbook edits mini-blueprint behavior, this leaf will overreach. Mini-blueprints remain the post-attach escape hatch and should stay outside extension composition except as a recovery precedent (`.claude/workflow/orchestrator/mini-blueprint-plan.md`).

# Simpler Alternative

The lighter path is to expand `.claude/docs/extensions.md` with the full runtime algorithm and skip a new orchestrator runbook. I do not recommend that path because this issue is specifically about how the orchestrator walks, resumes, gates attach points, and drafts handoffs. Those are orchestrator runtime duties, and the existing docs are already split that way: authoring vocabulary in `.claude/docs/`, execution discipline in `.claude/workflow/orchestrator/` (`.claude/docs/extensions.md`, `.claude/workflow/orchestrator/handoff-drafting.md`).

# Checklist

- Define `.claude/workflow/orchestrator/extension-composition.md`.
  - State that v1 composition is insert-or-skip only.
  - State that extension phases are ordinary blueprint-shaped phase entries.
  - State that no nested extension behavior exists in v1.
  - State that the composed sequence is derived, not persisted as a separate composed-sequence state field.
- Specify effective-sequence derivation.
  - Read blueprint `phases[]` in declaration order.
  - Read blueprint `extension_points[]` as attach declarations.
  - Read workspace runtime `selected_extension_ids` as the current selection list.
  - Treat absent or empty `selected_extension_ids` as no selected extensions.
  - At each `after_phase`, insert selected allowed extension phases in blueprint allowlist order.
  - Preserve each selected extension manifest's `phases[]` order.
  - Produce the baseline sequence verbatim when no extension is selected.
- Specify attach-point boundary detection for 04p.
  - Define "passed attach point" as the `after_phase` being phase-complete.
  - Include execution log registration, deterministic verification, shared promotion, and checkpoint approval in phase-complete.
  - State that active, blocked, failed, pending-verification, and checkpoint-waiting phases have not passed the attach point.
  - Make the rule resume-safe by deriving the answer from workspace runtime state plus durable logs/gates, not conversation memory.
- Specify contribution merge.
  - Merge only when constructing the target phase handoff.
  - Start from the target phase's own `inputs` and `subroutines`.
  - Append extension `subroutines` after the target phase's own subroutines.
  - Process selected extensions in insertion order and each manifest's `contributions[]` in manifest order.
  - Reject `inputs` key collisions.
  - Reject exact duplicate final `subroutines` entries.
  - Preserve handoff schema validity and the exact ordered execution meaning of `handoff.subroutines`.
- Specify resume and crash recovery.
  - Recompute the effective sequence from blueprint, registry manifests, and workspace state during startup or resume.
  - Use existing state, Recent Actions, handoffs, verification gates, and checkpoint gates to decide what has completed.
  - Do not add a new state-machine mode, gate type, or composed-sequence artifact.
- Add references.
  - Link `.claude/docs/extensions.md` to the runtime runbook.
  - Link `.claude/workflow/orchestrator/state-and-modes.md` to the boundary predicate where it names extension selection fields.
  - Leave `.claude/workflow/orchestrator/mini-blueprint-plan.md` behavior unchanged.
- Include the worked example.
  - Show a fixture blueprint with an attach phase, a downstream target phase, and one allowed extension.
  - Show "no extension selected" yielding the original sequence.
  - Show "extension selected" yielding the spliced sequence.
  - Show the downstream handoff's `subroutines` and `inputs` after contribution merge.
- Plan verification handoff for later 06s.
  - Record that verify-gates should assert deterministic composition from same blueprint plus same state.
  - Record that verify-gates should reject invalid contribution collisions and duplicate final subroutine entries.
  - Record that verify-gates should confirm extension phases retain ordinary lifecycle semantics.

## Rebuttal Addendum

Claude's position lands on the same core architecture Codex recommended: derive the effective sequence from durable inputs at use time, keep extension phases ordinary, merge contributions into existing handoff lanes, and halt on subroutine or input collisions. That agreement should carry into synthesis.

I agree with Claude's addition that `.claude/workflow/orchestrator.md` should register the new `extension-composition.md` runbook in the Runbook Trigger Map. The orchestrator root file is already the router for startup, mini-blueprint, blueprint-call, invoke, handoff, verification, parallel, and state-transition runbooks, so the extension walk rule should be discoverable there rather than only linked from authoring docs (`.claude/workflow/orchestrator.md`).

I do not agree that this leaf should avoid concrete field names. The phase brief says this leaf is dependency-barriered on the `01-contracts` leaves being merged, and the live schemas now define the consumed surfaces: blueprint attach points are `extension_points[]` with `after_phase` and ordered `extension_ids`; workspace state carries `selected_extension_ids` and `extension_selection_log`; extension manifests carry `phases[]` and `contributions[]` with `target_phase`, `subroutines`, and `inputs` (`issues/open/extension-system/02-runtime/05p-walk-composition/planning/plan.md`, `.claude/schemas/blueprint.schema.yaml`, `.claude/schemas/state-workspace.schema.yaml`, `.claude/schemas/extension.schema.yaml`). Synthesis should still name the role each field plays, but deferring the names would make this leaf less execution-grade than the current repo contract allows.

I also think Claude's attach boundary is one step too early for checkpointed anchor phases. The "tracked log plus deterministic verification" signal is necessary, but a checkpointed phase has not actually yielded the walk to the next boundary while `checkpoint_gate` is waiting: phase lifecycle says the checkpoint gate is set after phase work and verification, startup says checkpoint gates override continuation, and state timing says approval clears the pending checkpoint before marking the phase complete (`.claude/docs/phase-lifecycle.md`, `.claude/workflow/orchestrator/startup.md`). The boundary should remain "the anchor phase is phase-complete," with checkpoint approval included when the anchor has `checkpoint: true`; otherwise 04p could freeze selection while the operator is still at the review stop immediately before the extension attach point.

Claude's on-disk subroutine validation point is worth preserving with a slight wording change. The merged contribution list should be validated through the same exact-target semantics as any handoff `subroutines` array, and the mini-blueprint runbook is a useful precedent for validating non-empty selected targets before writing handoffs; the durable contract, though, is the handoff schema plus skill-shape contract, not mini-blueprints alone (`.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/skill-shape-contract.md`, `.claude/workflow/orchestrator/mini-blueprint-plan.md`). Static registry and dangling-reference enforcement can stay with `06s-verify-gates`.

Net for synthesis: take Claude's trigger-map row, keep derive-per-step and halt-on-conflict, keep concrete current field names because the live contracts exist, and define the attach boundary as full normal phase completion including checkpoint approval when applicable.

## Addendum Log

- 2026-06-10: Scaffold created during series materialization.
- 2026-06-14: Codex independent planning position written from `planning/plan.md` and grounded orchestrator/schema docs without reading `planning/claude.md`.
- 2026-06-14: Codex rebuttal written against Claude's independent planning position only, without reading Claude's rebuttal addendum.
