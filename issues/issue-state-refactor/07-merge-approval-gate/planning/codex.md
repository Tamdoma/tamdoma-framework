# Position

Codex recommends keeping this leaf as a narrow lifecycle-law plus `check-issue` skill change, with the operator-approved terminal transition owned by `check-issue`, not `merge-issue`.

The core defect is not that `D-merge` exists or that a clean review can eventually lead there. The defect is that `check-issue` currently treats its own clean verdict as the approval event. That clashes with the issue lifecycle's approval-gate pattern: phase progressions that hand control to a new irreversible stage are legal in the transition table, but the prompt-native skill decides when the operator has approved the move (`.claude/docs/reference-index.md`; `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md`). The fix should therefore change the skill semantics first, then adjust the transition table only where the existing check-phase contract needs executable support.

I agree with the seed direction on G1: add `C-fix -> D-merge` as a legal transition. Without that, an issue that is repaired and then explicitly approved from the fix lane has to take an artificial `C-fix -> C-ready -> D-merge` path. That extra hop creates a second status write just to satisfy the table, and it does not improve operator control. The explicit approval event is the real gate; `state.yaml` should allow the approved terminal move from either check-phase lane (`issues/.scripts/lifecycle.ts`; `.claude/docs/llm-context.md`).

The no-new-state constraint does mean the check phase has to use existing surfaces carefully. A clean review from `C-ready` or `C-fix` should update the active `## Review Addendum` with a merge-ready-pending-approval verdict and should not change lifecycle phase. The addendum becomes the durable evidence for approval; `state.yaml` remains in the check phase until the operator explicitly approves the terminal move. This is a deliberate compromise, because the issue has rejected a separate `C-synth` or approval-pending state (`issues/issue-state-refactor/07-merge-approval-gate/planning/plan.md`).

For G2, `check-issue` should own the operator-approved `-> D-merge` write. `merge-issue` currently accepts a target whose authoritative lifecycle phase is already `D-merge`; making `merge-issue` perform the approval write would change its precondition from "finalize a merge-ready issue" to "approve and finalize an issue still in check" (`C:\Users\ijura\.codex\skills\merge-issue\SKILL.md`). That is a broader contract change than this leaf needs.

For G3, dual-consultant review should be operator-judged, not mechanically enforced. The lifecycle needs to prevent accidental single-review terminal advancement, but it should not encode "both consultants must have reviewed" as a hard transition rule. The operator may decide one review is enough for a tiny fix, or may ask both consultants for larger changes. That keeps the system aligned with the existing approval-gate model without inventing another state surface (`.claude/docs/llm-context.md`).

For G4, the implementation plan should touch the legacy rename/prefix bullets only where this issue already crosses them. The live lifecycle module says transitions write `state.yaml` or the series master and do not rename the visible issue root (`issues/.scripts/lifecycle.ts`). So the terminal-transition prose in `check-issue` should be retied to the approval action and updated to slug-only/state-writer wording, instead of preserving instructions about committing staged prefix renames that no longer match the current issue-state model.

For G5, leaf 07 should wait for leaf 06 before implementation. Leaf 06 is still the upstream barrier for the `init-issues` payload and adjacent `check-issue` activation edits; landing this leaf after leaf 06 settles avoids splitting the lifecycle-law copy chain across branches (`issues/issue-state-refactor/state.yaml`; `issues/issue-state-refactor/SERIES.md`). I would not split skill-only edits first unless the operator declares this an urgent live safety patch.

# Recommended Direction

Resolve the planning gates this way:

- G1: Add `C-fix -> D-merge` to `allowedTransitions`, while leaving `C-ready -> D-merge` and `D-merge -> []` unchanged.
- G2: Put the explicit approval write in `check-issue`, triggered only by an operator approval invocation. Leave `merge-issue` as a `D-merge`-only finalizer.
- G3: Do not require both consultants mechanically. Require explicit operator approval, with the current `## Review Addendum` showing the latest clean verdict and reviewer identity.
- G4: A clean review writes "merge-ready, awaiting operator approval" into the active `## Review Addendum` and holds in `C-ready` or `C-fix`. The terminal `-> D-merge` write happens only on the separate approval action.
- G5: Implement after leaf 06 settles, then propagate the lifecycle edit to every required copy in the same pass.

The planning synthesis should tighten the execution contract around two proof points:

- A clean `check-issue` pass alone cannot call `writeIssuePhase(..., 'D-merge')` or `transitionSeriesLeaf(..., 'D-merge')`.
- An explicit approval invocation can call the module writer from either `C-ready` or `C-fix`, after reading the active review addendum and applying the state write to the main checkout plus active worktree copy.

# Risks

- If the plan says "hold in `C-fix` while merge-ready" without making the `## Review Addendum` authoritative evidence for approval, readers may assume fixes are still required. The implementation plan should explicitly say the addendum carries the clean verdict because no approval-pending state exists.
- If the legacy rename/prefix bullets are preserved too literally, future `check-issue` runs may still try to reason about prefixed roots even though the current lifecycle writes stable slug/marker paths and state fields. The fix should not refactor all legacy prose, but the touched terminal-transition bullets need current wording.
- If `merge-issue` is made responsible for approval, its documented input contract changes and the framework loses the clean separation between "approve terminal handoff" and "perform merge."
- If the lifecycle table changes before leaf 06 settles, the repo copy, global skills, and eventual `init-issues` payload can drift.

# Simpler Alternative

The only credible simpler alternative is to leave `allowedTransitions['C-fix']` unchanged and model a clean re-check as `C-fix -> C-ready`, then require approval through the already-legal `C-ready -> D-merge`. I do not recommend it.

It avoids a transition-table edit, but it makes the workflow more ceremonial: a repaired issue would need one state write to leave `C-fix`, then another operator-approved write to enter `D-merge`. It also requires deleting every `C-fix -> D-merge` skill reference rather than making the executable law match the skill's intended approval surface. The extra hop is not a better approval gate; it is just a workaround for the table.

# Checklist

- [ ] Synthesis resolves G1 as direct legal `C-fix -> D-merge`.
- [ ] Synthesis resolves G2 with `check-issue` owning the explicit approval write and `merge-issue` staying `D-merge`-only.
- [ ] Synthesis resolves G3 as operator-judged review sufficiency, not a hard dual-consultant precondition.
- [ ] Synthesis resolves G4 by making clean review addenda record `merge-ready, awaiting operator approval` while holding lifecycle phase.
- [ ] Synthesis scopes the touched terminal-transition bullets away from legacy prefix/rename mechanics and toward current state-writer behavior.
- [ ] Implementation waits for leaf 06 unless the operator explicitly asks for an urgent safety patch.
- [ ] Verification includes lifecycle self-test coverage for `C-fix -> D-merge`, negative illegal-transition coverage, both-tree `check-issue` parity, and a text scan proving no clean-review-auto-advance wording remains.

## Rebuttal Addendum

Claude's independent position is directionally aligned with Codex on the major gates: direct legal `C-fix -> D-merge`, `check-issue` ownership of the explicit approval write, no mechanical dual-consultant precondition, clean-review evidence in `## Review Addendum`, and implementation after leaf 06 settles. I would carry that convergence into synthesis rather than manufacture a split.

The strongest useful refinement in Claude's position is the warning that the law change is reconciliation, not the cure. I agree. `C-ready -> D-merge` is already legal, so the regression is not solved by adding one more legal transition; it is solved by removing the mechanical clean-review trigger from `check-issue` and requiring an explicit operator approval invocation before any terminal write (`issues/.scripts/lifecycle.ts`; `C:\Users\ijura\.codex\skills\check-issue\SKILL.md`). The synthesis should state this plainly: the `C-fix -> D-merge` addition is safe only when the skill rewrite lands in the same implementation pass, or after the skill rewrite if sequencing forces a split.

I also agree with Claude's G2 framing. Treating `merge-issue` invocation as implicit approval would blur two responsibilities that are currently separate: the check-phase skill decides whether and when the issue may enter `D-merge`, while `merge-issue` consumes a `D-merge` issue and performs the merge (`C:\Users\ijura\.codex\skills\merge-issue\SKILL.md`). The plan should keep that boundary clean. Otherwise the framework moves from "operator approved the terminal handoff" to "operator ran the next tool," which is too close to the same class of conflation this leaf is fixing.

On G3, Claude's rejection of a mechanical dual-review gate is correct, but synthesis should preserve the seed's concern in operational language. The issue should not say "dual review is irrelevant"; it should say the lifecycle will no longer prevent dual review by prematurely entering a terminal state. The operator can require a second consultant before approval, and the active review addendum should make the latest reviewer and verdict visible, but the transition law should not try to count consultants because no existing lifecycle primitive records that count (`.claude/docs/llm-context.md`; `issues/issue-state-refactor/07-merge-approval-gate/planning/plan.md`).

The only substantive nuance I would push back on is Claude's fallback path in G5. Claude says the `check-issue` skill-only edits may land first if leaf 06 stalls. That is true as an emergency safety patch, but I would not make it a normal implementation option. This leaf is deliberately sequenced after leaf 06 because `lifecycle.ts` must be re-bundled through the `init-issues` payload chain; splitting the skill and law edits creates a temporary world where `check-issue` promises approved `C-fix -> D-merge` but the executable writer still rejects it (`issues/.scripts/lifecycle.ts`; `issues/issue-state-refactor/state.yaml`). If synthesis keeps the fallback, it should label it as an operator-approved urgency path, not the default.

For G4, I slightly prefer Codex's original cleanup stance over Claude's narrower "retie but do not rewrite the legacy rename mechanics." The touched terminal-transition bullets currently say not to rename visible issue roots and then immediately describe staged prefix renames. Since this issue already edits that exact terminal-transition surface, the implementation should update those touched bullets to current state-writer behavior instead of preserving internally contradictory prefix-era instructions (`issues/.scripts/lifecycle.ts`; `C:\Users\ijura\.codex\skills\check-issue\SKILL.md`). That is not a broad legacy cleanup; it is making the modified paragraph coherent.

Synthesis should therefore merge the positions as follows: adopt Claude's explicit "skill fix first, law reconciliation second" explanation; keep Codex's direct `C-fix -> D-merge` and `check-issue` ownership decisions; make dual-consultant review an operator judgment supported by visible review-addendum evidence; update the touched terminal-transition prose to current state-writer language; and keep implementation blocked behind leaf 06 unless the operator explicitly authorizes a narrower emergency skill-only patch.

### Second-Round Response

Claude's rebuttal mostly narrows the synthesis instead of reopening it. I accept the main correction: the ordering rule should be explicit and hard. The law edit must never ship before the `check-issue` skill edit, because `C-ready -> D-merge` is already legal and the live bug is the skill pulling a legal terminal trigger without operator approval. Adding `C-fix -> D-merge` first would extend that same unsafe trigger to the fix lane. Synthesis should therefore say: skill-with-law is the normal path; skill-before-law is the only acceptable split; law-before-skill is invalid (`issues/.scripts/lifecycle.ts`; `C:\Users\ijura\.codex\skills\check-issue\SKILL.md`).

I also accept Claude's strengthened G2 rationale. It is not only that `merge-issue` has a `D-merge` precondition; it is that "the operator ran the next tool" must not become implicit authorization. This issue exists because a tool outcome was treated as approval. Keeping the explicit approval write in `check-issue` makes approval a named operator act inside the phase that is holding, while `merge-issue` remains the consumer of an already-approved `D-merge` issue (`C:\Users\ijura\.codex\skills\merge-issue\SKILL.md`).

On G3, Claude's acceptance of reviewer identity in the active review addendum is the right synthesis shape. It gives the operator enough evidence to decide whether a second consultant review is needed without inventing a machine-counted dual-review gate. That preserves the seed concern: the lifecycle should keep the door open for second review, not encode reviewer counting as transition law (`.claude/docs/llm-context.md`).

On G4, Claude's concession resolves the only real textual disagreement. The touched terminal-transition bullets should be updated to current state-writer behavior, especially line 73's phantom "staged rename" language, because line 59 already says visible issue roots do not rename. I agree with Claude's boundary: update only the bullets crossed by this approval-gate edit, and leave the broader prefix/rename residue recorded as a doc/code tension for a later cleanup. That gives the implementation a coherent paragraph without letting this leaf become a legacy-prose sweep (`issues/.scripts/lifecycle.ts`; `C:\Users\ijura\.codex\skills\check-issue\SKILL.md`).

The only precision I would add to Claude's narrowed G5 fallback is that a temporary skill-only lane must not be allowed to create a misleading approval promise. If the operator authorizes an urgent skill-only patch before leaf 06 settles, the interim wording should either restrict approval from `C-fix` to "not yet available until the law reconciliation lands" or route the operator through the already-legal `C-fix -> C-ready -> D-merge` path. Claude proposes restricting the interim approval lane to `C-ready -> D-merge`; I agree with the safety intent, but synthesis should make the operator-facing consequence explicit: direct approval from `C-fix` remains blocked until Workstream A lands. Otherwise the user could still ask for an approval that the writer rejects with `Illegal series transition` (`issues/.scripts/lifecycle.ts`).

Net: Claude's rebuttal improves the plan. Synthesis should adopt Claude's hard ordering rule, strengthened "tool-run is not approval" rationale, and narrowed law-coherent fallback; retain Codex's current-wording stance for the touched terminal bullets; and state that no operator choice remains unless the operator wants the emergency skill-only path before leaf 06 settles.

## Addendum Log

- 2026-06-01: Wrote Codex's independent planning position from `planning/plan.md`, configured grounding docs, and live framework surfaces without reading `planning/claude.md`. Recommended direct legal `C-fix -> D-merge`, `check-issue` ownership of the explicit approval write, operator-judged review sufficiency, review-addendum evidence for merge-ready-pending-approval, narrow cleanup of touched terminal-transition prose, and leaf-06 sequencing before implementation.
- 2026-06-01: Wrote Codex's planning rebuttal addendum against Claude's independent planning position only. Agreed with Claude's core direction and added synthesis guidance: frame the law edit as reconciliation paired with the skill fix, preserve `check-issue` ownership, avoid mechanical dual-review gating, update touched terminal-transition prose to current state-writer behavior, and treat skill-only-first sequencing as an emergency operator-approved fallback rather than the default.
- 2026-06-01: Wrote Codex's second-round planning response to Claude's rebuttal after the operator explicitly requested a rebuttal-of-rebuttal. Accepted Claude's hard ordering rule that the law edit must never ship before the skill edit, adopted the stronger "tool invocation is not approval" rationale, accepted the narrowed G4 scope boundary, and refined the emergency skill-only fallback so direct `C-fix -> D-merge` approval is not promised until the law reconciliation lands.
