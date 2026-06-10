# Planning Brief

Parent seed: `issues/open/extension-system.md`
Series: `issues/open/extension-system/`
Phase: `02-runtime`
Issue root: `issues/open/extension-system/02-runtime/05p-walk-composition/`
Execution mode: parallel (files-disjoint with `04p-selection-flow`: this leaf owns orchestrator workflow runbook surfaces under `.claude/workflow/orchestrator/`; 04p owns the admin-select-blueprint skill surface)
Dependency barrier: all `01-contracts` leaves merged so the extension, blueprint, and state contracts exist.

## User Intent Snapshot

Requested change: Define how the orchestrator composes the effective phase sequence from the blueprint plus the selected extensions, how it detects the attach-point boundary, and how extension contributions merge into downstream phase handoffs.

Outcome sought: The effective sequence is deterministically derivable from blueprint plus state selections at any session boundary - including resume and crash recovery - and a selected extension's contributed subroutines and inputs visibly arrive in the named downstream phase's handoff through the existing handoff lanes.

Why this matters now: This is the semantic core of the whole mechanism - everything else (selection UX, verify gates, fixture proof) is wiring around the composition rule defined here. The verification wave is barrier-blocked on these semantics being fixed.

Constraints and exclusions: No hook or verify enforcement (the verification wave owns it), no nesting or divergent-branch behavior, no admin skill changes. Checkpoint semantics inside inserted bundles must remain the ordinary phase-lifecycle semantics - extensions get no special checkpoint treatment.

Decision trigger: The operator locked insert-or-skip composition with explicit named contributions riding existing handoff lanes during the 2026-06-10 grill (decisions 1, 3, 4); the composition rule must be settled and documented before the verification wave can encode it into blocking checks.

## Observed Symptom

The orchestrator only walks the static frontmatter `phases:` array, and nothing defines how selected extension phases join the walk or how their contributions reach later handoffs. Without a defined composition rule, the contracts from wave 01 are inert data.

## Expected Behavior

- The effective phase sequence is deterministically derivable from blueprint plus state selections at any session boundary - two derivations from the same inputs always agree.
- Selected extension phases join the walk at their blueprint-declared attach points as ordinary phases: same lifecycle, same checkpoint semantics, same verification-phase treatment per `.claude/docs/phase-lifecycle.md`.
- Contributed subroutines and inputs merge into the named downstream phase's handoff through the existing `inputs:`/`subroutines:` lanes, producing a handoff that is valid per the handoff schema - downstream skills cannot tell a contributed subroutine from a blueprint-declared one.
- An attach-point boundary predicate exists that the selection flow's add/remove gate can consume: a well-defined answer to "has the walk passed this attach point?".

## Scope Of The Leaf

- Orchestrator workflow runbook surfaces under `.claude/workflow/orchestrator/` covering:
  - the composition rule (how blueprint phases plus selected extension phases become the effective sequence),
  - attach-point boundary detection (the predicate 04p's gate consumes),
  - the handoff contribution merge (ordering, conflict handling, validity per handoff schema).
- A worked yes/no selection example demonstrating both walk outcomes over a fixture-shaped blueprint.
- No admin skill changes, no hook changes, no verify scripts.

## Operator-Locked Decisions In Force

From the parent seed's 2026-06-10 grill (binding, not re-litigable in leaf planning):

- Decision 1: insert-or-skip only; divergent-branch choice is a documented seam, not composition behavior.
- Decision 3: extension phases are ordinary blueprint-shaped phase entries; no sub-phase concept; `scope:` siblings per `phase-decomposition-rules.md`.
- Decision 4: contributions are explicit and named, riding the existing handoff `inputs:`/`subroutines:` lanes - no new handoff field.
- Decision 5: no runtime mutation of skills - contributions reference skill-owned subroutines that must already exist on disk.
- Decision 6: the boundary predicate must support the pre-attach add/remove gate.

## Cross-Leaf Dependencies

- Consumes from `01p-extension-schema`: the phase-entry and contributions-block shapes.
- Consumes from `02p-blueprint-attach-fields`: the attach declarations and (if 02p recorded it) the multi-extension insertion-order rule.
- Consumes from `03p-state-selection-fields`: the selection fields the derivation reads.
- Provides to `04p-selection-flow`: the attach-point boundary predicate - the one semantic coupling between the two parallel runtime leaves; this leaf defines it, 04p consumes it, and the definition must be agreed at synthesis time and recorded in both plans before execution.
- Provides to `06s-verify-gates`: the composition semantics the Phase Contracts coverage check encodes.
- Provides to `07s-fixture-extension`: the composition rule the end-to-end walk proof exercises.

## Recommended Direction

Resolve materialize-at-selection versus derive-per-step against the resume and mini-blueprint precedents, and specify contribution merge order plus checkpoint semantics inside bundles.

## Open Questions For Planning

Consultants must resolve these in their positions; they are deliberately unsettled in this brief:

1. Materialize-at-selection (write the composed sequence into state once when the operator answers) versus derive-per-step (recompute the effective sequence from blueprint plus state at each walk step)? Argue from the resume/crash-recovery precedents and from the late add/remove requirement (decision 6), and name the single-source-of-truth consequence either way.
2. Contribution merge order: when a downstream phase has blueprint-declared `subroutines:` and one or more extension contributions, what is the merged order, and what happens on a duplicate subroutine entry or an `inputs:` key conflict - halt, override, or dedupe? The rule must be explicit enough for two independent implementers to produce identical handoffs.
3. The exact boundary predicate: completed phase log? verified execution? The definition must be precise enough that 04p's refusal gate and a resumed session agree.
4. Insertion order when multiple selected extensions share one attach point (inherit 02p's rule or define it here - whichever leaf defines it, exactly one does).
5. Where the runbook lives and how the orchestrator's routing docs reference it.

## Acceptance Criteria

- [ ] The composition rule is documented with a worked yes/no selection example over a fixture-shaped blueprint: "no" yields the baseline sequence verbatim; "yes" shows the spliced sequence.
- [ ] Attach-point boundary detection is defined precisely enough for the add/remove gate and for resume to agree, and is recorded where 04p can cite it.
- [ ] The contribution merge produces a valid handoff per the handoff schema, with merge order and conflict behavior explicitly stated.
- [ ] Checkpoint and verification-phase semantics inside inserted bundles are confirmed unchanged against `phase-lifecycle.md`.
- [ ] The resume path is documented: how a fresh session reconstructs the effective sequence from blueprint plus state alone.
- [ ] Determinism is stated as a contract: same blueprint plus same state always derives the same effective sequence.

## Constraints And Exclusions

No hook or verify enforcement (the verification wave owns it) and no nesting or divergent-branch behavior. No admin skill changes (04p owns the operator surface). No modification of the mini-blueprint contract - it remains the post-attach-point escape hatch exactly as documented.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/phase-lifecycle.md`
- `.claude/workflow/orchestrator/mini-blueprint-plan.md`
- `.claude/workflow/phase-decomposition-rules.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.
