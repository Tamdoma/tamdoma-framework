# Position

The seed's recommended direction is the right shape and should be adopted: add one new normative `## Planning Grill Gate` section to all four target SKILL.md files as the operator-intent grounding counterpart to the docs-first grounding that already exists in the two `tamdoma-*` variants. The gate is a clean parity move — operator-intent grounding is the missing half of the `grill-with-docs`-derived source pattern, and the seed's bounded category-batched single-section design is the minimum-complexity expression of that half.

But the seed leaves real fuzz that the consultant cannot self-resolve. Five forks need a synthesis decision before implementation can start: (D1) which consultant runs the grill, (D2) the `plan.md` edit lane during the grill turn, (D3) base-variant parity wording for the gate's "after grounding" trigger, (D4) the termination contract, and (D5) the fast-path skip grammar. Of these, D1 and D2 are structural — they change what the gate is. D3 is a default-and-document call. D4 and D5 are tunable but should still be locked before implementation.

Two real doc/code tensions also need ratification at synthesis (T1 and T2 in `planning/plan.md`). T1 is the seed's overclaim that doc-grounding is "already implemented in the four skills" when in fact only the two Tamdoma variants carry the `## Framework Context Anchor` block. T2 is that the seed's in-place `plan.md` mutation during the grill turn opens an edit lane the existing `## Plan Editing Rule` and `## Synthesis Rule` do not currently authorize. Ratifying T2 explicitly inside the gate text is cheaper than leaving it implicit and discovering the conflict during implementation.

The four target SKILL.md files live in user-global skill folders, not in the framework checkout's `.claude/skills/` tree, and so are not listed in the framework's reference index (`.claude/docs/reference-index.md`). The implementation phase will touch paths outside the framework checkout. This is real and should be called out explicitly so the implementing agent does not look for a reference-index row to update.

# Recommended Direction

Adopt the seed's recommended direction with the following sharpenings on the five forks:

## D1 — Both consultants grill, with self-limiting termination

Both Codex and Claude run their own grill at the head of their initial planning position pass. Codex's grill runs first (per the existing `## Standard Review Sequence` ordering in all four files); Claude's grill runs second against the brief Codex has already sharpened. The intended self-limiting behavior is that Claude's grill terminates after zero question batches when Codex's grill has resolved the visible fuzz, and runs more rounds only when Claude's own fuzz-sensors surface material drift the first grill missed.

Reason: the gate's value comes from each consultant grounding its independent position in its own surfaced fuzz, not in inherited fuzz. Single-consultant grilling collapses two independent fuzz-sensors into one and weakens the "two independent positions" invariant that the whole dual-consult workflow rests on. The self-limiting termination is the cheap protection against double-burdening the operator on the common case where the first grill resolves everything.

## D2 — Authorize a narrow plan.md edit lane for the grill turn

The `## Planning Grill Gate` section explicitly authorizes the consultant running the grill to write operator answers into `plan.md` in place, scoped to sharpening the brief's existing sections — scope, decision triggers, acceptance criteria, non-goals, constraints. The existing `## Plan Editing Rule` integration-into-existing-sections rule continues to apply; no new sections, no new subheadings, no parallel capture surface.

Reason: the seed's whole point is "shaping behavior, not record-leaving behavior." Writing the operator's answers anywhere except `plan.md` in place defeats the design. The current `## Plan Editing Rule` already mandates the integration discipline this lane needs; ratifying the lane explicitly avoids leaving the consultant guessing whether the grill is allowed to touch `plan.md` at all. A one-line cross-reference (or a parenthetical) inside `## Plan Editing Rule` pointing back at the gate is the cheapest way to keep both sections honest.

## D3 — Base-variant parity wording: default to "after the consultant has read the phase brief"

In the two base variants (`.claude/skills/consult-issue/SKILL.md` and `.codex/skills/consult-issue/SKILL.md`) the gate's trigger sentence reduces to "after the consultant has read the phase brief and grounded in host-codebase context." In the two Tamdoma variants the trigger stays "after doc-grounding completes." This is honest to each file's existing grounding contract and avoids inventing a doc-grounding pass in the base variants that does not exist.

Reason: doc-grounding parity wording in the base variants would be fiction; the base variants only have the generic host-codebase-grounding paragraph at the top of `## Standard Review Sequence`. Honoring that variance is structural parity (`.claude/docs/reference-index.md`), not divergence.

## D4 — Pure self-attestation termination, anchored by a canonical fuzz-category list

Termination stays as the seed proposes: the consultant self-declares no remaining material fuzz; operator can short-circuit at any time. The gate text lists the canonical fuzz categories (ambiguous scope, unspecified decision triggers, fuzzy terminology, hidden assumptions, missing acceptance criteria, unclear non-goals) so the consultant has an objective anchor for "what counts as material." No minimum-batch floor — clean briefs may terminate at zero batches.

Reason: a minimum-batch floor would force grilling on briefs the consultant judges clean, which is exactly what the seed wants to avoid (line 122 of the seed). The canonical-category list is light scaffolding, not a hard rule; it nudges the consultant toward an objective bar without making the bar mandatory.

## D5 — Fast-path skip via operator natural-language

The gate fires by default. The operator skips it by saying anything that clearly signals "skip the grill" / "go straight to position" / "this is trivial." The four consult-issue skills already interpret operator messages; no new grammar is needed. Document the skip behavior inside the gate text with one sentence so the consultant knows to honor it.

Reason: every fixed grammar adds mental-model burden the seed asks to minimize. Operator natural-language costs zero new vocabulary and matches how the rest of the consult-issue surfaces handle operator overrides.

## Skill-shape parity across the four files

The four edits are structurally identical modulo each file's variant-specific surrounding text:

- `.claude/skills/consult-issue/SKILL.md` — Claude-first ordering; no framework-anchor wrapping.
- `.claude/skills/tamdoma-consult-issue/SKILL.md` — Claude-first ordering; gate placed after the existing `## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, and `## Anchor Capture Format` sections, with no edit to any of those sections.
- `.codex/skills/consult-issue/SKILL.md` — Codex-first ordering; no framework-anchor wrapping.
- `.codex/skills/tamdoma-consult-issue/SKILL.md` — Codex-first ordering; gate placed after the existing framework-anchor sections, with no edit to those sections.

In all four files: gate is inserted between `## Standard Review Sequence` and the existing downstream sections (`## Start Gate`, `## Create Flow`, etc.); `## Standard Review Sequence` is amended to wire the grill ahead of step 1 and step 2; `## Output Standard` is amended to add the `planning grill pass` operation label.

# Risks

## R1 — Dual-consultant grill could double-burden the operator (Medium)

When the first consultant's grill misses a category the second consultant's fuzz-sensors surface, the operator gets a second round of questions for the same brief. Mitigation: the self-limiting termination keeps clean briefs at zero second-grill batches; the canonical fuzz-category list (D4) aligns both consultants' fuzz-sensors so they tend to surface the same fuzz on the same brief. Residual risk: the operator may still answer overlapping questions twice on truly fuzzy briefs. The dual-grill design accepts this cost in exchange for keeping the two independent positions independent.

## R2 — Authorizing consultant plan.md edits during the grill turn opens a new edit lane (Medium)

Today's contract reserves `plan.md` mutation for the synthesis pass; initial Codex and Claude passes write only to their owned consultant files. The grill is the first initial-pass edit lane for `plan.md`. The `## Substantive Consultant File Rule`'s "reset rebuttal addendum to pending if independent position is materially rewritten after rebuttal already exists" is the existing protection against late mutation; the grill runs BEFORE the independent position is written, so this protection does not trigger. Mitigation: ratify the lane explicitly inside the gate text and inside `## Plan Editing Rule`, scoped to in-place sharpening of existing sections only. Residual risk: an implementing agent could over-read the lane and start adding new subheadings or new prose blocks. The "no new subheading anywhere" rule from the seed and the `## Plan Editing Rule` integration-into-existing-sections rule are the explicit backstops.

## R3 — Self-attestation termination is gameable (Low-Medium)

A consultant could under-grill (declare done too quickly to avoid burdening the operator) or over-grill (chase every soft term as fuzz). Mitigation: the canonical fuzz-category list anchors the bar; operator override is the explicit backstop. Residual risk: a consultant running on a sparse brief without operator engagement could miss a real fuzz category. The cost of the alternative (minimum-batch floor) is forcing grills on clean briefs, which the seed explicitly forbids.

## R4 — Seed's claim that doc-grounding is "already implemented in the four skills" is false for two of them (Medium)

The seed's framing carries an inaccurate premise. If the implementation phase propagates that premise into the base-variant gate text ("after doc-grounding completes"), the base variants gain a reference to a pass they do not perform. Mitigation: D3 explicitly resolves this by using base-variant-honest trigger wording. The synthesized plan must lock D3 so the implementing agent does not regress into the seed's premise.

## R5 — The four target files live outside the framework checkout (Medium)

Per `.claude/docs/reference-index.md`, the framework's owned skills table does not list the four user-global consult-issue variants. The implementation phase must touch paths outside the framework checkout (`C:\Users\ijura\.claude\skills\` and `C:\Users\ijura\.codex\skills\`). The standard `tamdoma-implement-issue` `Related Docs` discipline cannot apply because these files have no `Related Docs` row. Mitigation: the implementation plan must call this out explicitly so the implementing agent does not look for a reference-index row to update and does not try to write the edits inside the framework checkout. The framework's `.claude/docs/reference-index.md` itself is not modified by this issue.

## R6 — Wire-in placement could collide with future SKILL.md restructures (Low)

If the four target files are restructured later (e.g., section reordering, renaming `## Standard Review Sequence` to something else), the gate's wire-in points break silently. Mitigation: the gate text references sections by their current names; any future restructure must update the gate alongside. This is no worse than the existing cross-section references inside the four files.

# Simpler Alternative

If D1 lands on "minimize operator burden" as the dominant concern, the simpler alternative is **first-only grill**: only the FIRST initial-pass consultant in each file's `## Standard Review Sequence` (Codex in all four current orderings) runs the grill. The second consultant inherits the sharpened brief and writes its independent position against that.

Tradeoffs versus the recommended dual-grill direction:

- Pros: one consultant owns `plan.md` mutation during the initial pass (no risk of Codex-then-Claude re-sharpening conflicts); zero risk of double-burden; the second consultant's independence is preserved via its rebuttal addendum, which still scrutinizes the first consultant's position.
- Cons: collapses two fuzz-sensors into one. The second consultant's potentially-different ambiguity perspective never surfaces to the operator; only the first consultant's view shapes the brief.

A second, more minimal alternative bypasses the `## Planning Grill Gate` section entirely and appends the grill behavior as three bullets under each of the existing `## Standard Review Sequence` initial pass steps (Codex and Claude). No new section header at all. The wire-in IS the gate. Tradeoff: less discoverable in the table of contents, but smallest line-count delta and smallest section-count delta of any option. The seed explicitly chose a new section (line 60 of the seed), so this is an even-simpler option, not the seed's path.

# Checklist

The planning checklist below is what synthesis needs to lock before the issue advances to `I-draft`. The implementation phase's own checklist will be drawn from the synthesized plan.

## Workstream A — Lock the five forks

- [ ] D1 — Confirm dual-consultant grilling (both Codex and Claude run the grill at the head of their own initial pass) versus first-only grilling.
- [ ] D2 — Confirm the explicit `plan.md` edit lane authorization inside `## Planning Grill Gate` and a one-line cross-reference inside `## Plan Editing Rule`.
- [ ] D3 — Confirm base-variant parity wording: "after the consultant has read the phase brief and grounded in host-codebase context" in the two base variants; "after doc-grounding completes" in the two Tamdoma variants.
- [ ] D4 — Confirm pure self-attestation termination, anchored by a canonical fuzz-category list (ambiguous scope, unspecified decision triggers, fuzzy terminology, hidden assumptions, missing acceptance criteria, unclear non-goals), with no minimum-batch floor.
- [ ] D5 — Confirm fast-path skip via operator natural-language, with one sentence inside the gate documenting the skip behavior.

## Workstream B — Ratify the two doc/code tensions

- [ ] T1 — Lock the resolution: the gate's "after doc-grounding completes" trigger applies verbatim only in the two Tamdoma variants; the two base variants use the host-codebase-grounding trigger wording from D3.
- [ ] T2 — Lock the resolution: `## Planning Grill Gate` explicitly authorizes consultant `plan.md` edits during the grill turn, scoped to in-place sharpening of existing sections; `## Plan Editing Rule` carries a one-line cross-reference.

## Workstream C — Lock the wire-in points

- [ ] `## Standard Review Sequence`: insert a "Planning grill pass" step ahead of step 1 (Initial Codex pass) and step 2 (Initial Claude pass) in each file, gated to initial planning position writing only.
- [ ] `## Output Standard`: add the operation label `planning grill pass` to the labels list in each file.
- [ ] Confirm no other section requires structural edits in any of the four files.

## Workstream D — Lock the parity contract

- [ ] Confirm the four edits are structurally identical modulo Codex/Claude ordering and Tamdoma framework-anchor wrapping.
- [ ] Confirm the gate is placed AFTER the existing framework-anchor sections in the two Tamdoma variants and BEFORE `## Start Gate` in all four files.
- [ ] Confirm no edit touches `## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, or `## Anchor Capture Format` in either Tamdoma variant.
- [ ] Confirm `issue-series-structure.md` is not modified.

## Workstream E — Lock the host-codebase-fit guard for implementation

- [ ] Record explicitly inside `implementation/plan.md` that the four target files live in user-global skill folders, outside the framework checkout, and that `.claude/docs/reference-index.md` has no row to update for them.
- [ ] Record that implementation edits write to absolute paths under `C:\Users\ijura\.claude\skills\` and `C:\Users\ijura\.codex\skills\`, not under the framework checkout.
- [ ] Record that the seed file `issues/P-draft-planning-grill-gate.md` is left untouched by implementation.

## Workstream F — Lock the standard question-category set

- [ ] Confirm the standard question-category set (proposed: scope, contracts and decision triggers, acceptance and termination, rollout and risk, non-goals) appears verbatim inside `## Planning Grill Gate` in all four files.

## Workstream G — Lock the forbidden-pattern guard

- [ ] Confirm the gate text explicitly excludes sequential single-question API behavior, per-question gating loops, and design-tree walking.
- [ ] Confirm the gate text states that question batching by category within a single turn is the only in-grill parallelism.

# Rebuttal Addendum

Pending rebuttal addendum against Codex's independent planning position.

# Addendum Log

- 2026-05-20 — Initial independent planning position written from `planning/plan.md` and the four target SKILL.md files. Not yet rebutted against Codex.
