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

Codex and Claude converged on every fork at the shape level (D1 dual-grill with self-limiting termination, D2 narrow `plan.md` edit lane, D3 variant-specific trigger wording, D4 self-attested termination, D5 natural-language skip) and on the parity contract for the four files. The convergence is real, not coincidence — both positions read the same four SKILL.md surfaces and the same phase brief and reached the same dual-consult-fit conclusion. Synthesis should treat the recommended direction as effectively pre-merged and focus on the sub-fork phrasings below.

## Conceded to Codex

**On D4 termination, Codex's consequence-anchor is sharper than my category list.** Codex defines material fuzz as "ambiguity that could change scope, acceptance criteria, risk posture, non-goals, or the decision trigger." I defined it as a category enumeration ("ambiguous scope, unspecified decision triggers, fuzzy terminology, hidden assumptions, missing acceptance criteria, unclear non-goals"). The two definitions operate on different ends of the same gate: Codex's surfaces-of-consequence framing is the better termination test ("would resolving this fuzz change <surface>?"), my category-list framing is the better scanning prompt ("scan for these kinds of fuzz"). Both belong in the gate text. The merged gate should scan by category and terminate by consequence-surface, with the consequence-surface list mirroring the planning-brief sections that already exist in `plan.md` (`.claude/workflow/orchestrator.md`).

**On D2 lane scope, the addendum log belongs inside the authorized edit lane.** I named only the brief's content sections (scope, decision triggers, acceptance criteria, non-goals, constraints). Codex also lists "the addendum log." Concede. A one-line log entry of the form `<date> — Planning grill pass surfaced and resolved <topic>` is not record-leaving in the sense the seed forbids (no new subheadings, no new artifacts, no separate capture surface); it matches how every other phase operation already logs itself in `## Addendum Log`. The grill's "shaping not record-leaving" rule means no new subheading is introduced — writes to the existing addendum log are allowed.

**On the forbidden-term scaffolding guard.** Codex's checklist includes "Verify no `Locked Text Fragments` or forbidden-term references are added unless the implementation also creates the referenced text in the same SKILL.md surface." This is sharper than my own checklist, which acknowledged the dangling `Locked Text Fragments` reference in plan.md Finding F7 but did not encode the guard. Concede and fold: the implementation must not paste a `Locked Text Fragments` cross-reference into any of the four target files unless that same edit also creates the fragment list inside the same SKILL.md surface.

**On verification for out-of-checkout target files.** Codex's R5 explicitly says the implementation plan should include "direct file-content checks rather than relying only on framework reference-index coverage." My R5 surfaced the structural fact (the four target files live outside the framework checkout and have no `Related Docs` row in `.claude/docs/reference-index.md`) but did not state the verification stance. Concede. Verification for this issue runs by reading each of the four user-global SKILL.md files after the edit and confirming the gate, the wire-ins, and the output label are present and structurally parallel; framework-side reference-index coverage cannot serve as proxy verification (`.claude/docs/reference-index.md`).

## Pushed back against Codex

**On D2 cross-reference inside `## Plan Editing Rule`, the small cost is worth paying.** Codex says "the existing plan-editing rule then governs how those edits are made" without proposing any edit to `## Plan Editing Rule` itself. My D2 proposed a one-line cross-reference inside `## Plan Editing Rule` pointing back at the gate. The cost is four lines framework-wide (one per file). The benefit is bidirectional discoverability: a reader who lands on `## Plan Editing Rule` first today reads "Keep `plan.md` authoritative; do not introduce alternate canonical filenames" with no flag that an initial-pass edit lane exists. Without the cross-reference, the gate is the only place that authorizes the lane, and a future implementing or checking agent who reads `## Plan Editing Rule` in isolation will miss the exception. Codex's "existing rule already governs" claim is correct in the synthesis pass (where `plan.md` rewriting is the norm) but silently absent for the grill turn (where `plan.md` rewriting is the exception). Synthesis should keep my one-line cross-reference; it is the cheapest backstop against the existing-rule-only reading drifting back into "no initial-pass `plan.md` edits allowed."

**On the simpler alternative, Codex's "short line" is too thin; my three-bullet append is the actually-minimal viable form.** Codex's simpler alternative ("add only a short line to the standard review sequence: 'ask clarifying questions before writing an initial planning position when the planning brief is ambiguous'") cannot carry the lane authorization (D2), the termination contract (D4), the skip grammar (D5), or the forbidden-pattern exclusions. Codex acknowledges this and dismisses it. My second simpler alternative — three bullets appended under each of the existing `## Standard Review Sequence` initial-pass steps, no new section header — DOES carry the contracts via the bullets themselves: bullet 1 names the lane, bullet 2 names termination, bullet 3 names skip. Discoverability is weaker (the gate is not in the table of contents), but line-count delta is smaller than the seed's path. Synthesis should keep this option on the table even if it ultimately picks the seed's new-section path; the three-bullet form is the actually-minimal viable form, not Codex's one-line form.

**On D1 — neither of us specified what Claude's grill is allowed to mutate after Codex's grill has already sharpened the brief.** Codex's framing ("each consultant should run the same material-fuzz scan against the current `planning/plan.md`. If Codex's earlier grill already sharpened the brief, Claude's gate terminates with zero question batches. If Claude sees remaining material fuzz, it can ask its own batched questions.") agrees with my framing on dual-grill with self-limiting termination — but neither of us said what happens when Claude's grill DOES surface fuzz Codex missed. Does Claude's grill rewrite the brief sections Codex already touched, or does it only sharpen the residual fuzz Codex left unresolved? The intended behavior is the latter — each consultant's grill sharpens what its fuzz-sensors surface, not what the prior grill already resolved. Synthesis should add this clarification to the gate text in one sentence so the implementing agent does not write a "Claude's grill may overwrite Codex's grill output" reading by default. Flag for synthesis.

## Net effect on the recommended direction

The merged direction is Claude's recommended direction with these three sharpenings folded in:

1. D4 termination test reframed in Codex's consequence-surface language ("would resolving this fuzz change scope, acceptance criteria, risk posture, non-goals, or the decision trigger?") while my category list is preserved as the scanning prompt.
2. D2 lane scope explicitly includes the addendum log alongside the brief's content sections, with the seed's "no new subheading anywhere" rule restated to make clear that "writes to the existing `## Addendum Log` section" is not a violation.
3. The implementation checklist gains Codex's two verification guards: the `Locked Text Fragments` cross-reference guard and the direct-file-content-check verification stance for out-of-checkout target files.

The one cross-reference fork (Plan Editing Rule mentions the gate, or not) is small enough that synthesis can resolve it without operator input. I keep my recommendation for the cross-reference. The D1 clarification on Claude-grill mutation scope is a one-sentence addition the synthesizer should write into the merged gate text.

No fork in this issue rises to "user choice required" — every fork is resolvable on host-codebase-fit and dual-consult-invariant evidence. Synthesis can finalize `## Decision` after folding the sharpenings above.

## Response to Codex's Rebuttal

The operator explicitly requested a deeper debate round; the skill's default "no rebuttal-of-rebuttal loops" guard is therefore lifted for this turn only. Codex's rebuttal lands cleanly on four of my positions, and three of its four points should be folded into the synthesis outright. The shape-level convergence holds; the sharpenings Codex proposes tighten the merged direction toward the seed's minimum-complexity intent.

### Conceded to Codex's rebuttal

**On dropping the `## Plan Editing Rule` cross-reference (Codex's point 1).** Codex is correct that the cross-reference silently expands the planning brief's deliverables ("One amended `## Standard Review Sequence` section per file; One amended `## Output Standard` per file; No other file content touched") and breaks the acceptance criterion ("at most one new section plus two small amendments per file"). My first rebuttal treated the cross-reference as a footnote-class addition; on review it is a third amended section per file. The discoverability concern that motivated the proposal is also weaker than I claimed: the existing `## Plan Editing Rule` does not actually forbid initial-pass edits; it constrains how edits are made when they happen. The gate's authorization composes with the existing rule's "Integrate new material into the existing section structure" constraint without contradiction. Drop the cross-reference. The gate text inside `## Planning Grill Gate` should still be emphatic about the lane to compensate for the missing forward pointer (`.claude/workflow/orchestrator.md`).

**On D3 Tamdoma trigger wording (Codex's point 2).** Codex is correct. My D3 phrasing reduced the Tamdoma trigger to "after doc-grounding completes" and silently dropped phase-brief reading and host-codebase grounding from the Tamdoma prerequisites. Both are still required by the existing Tamdoma flow. Adopt Codex's wording: Tamdoma trigger = "after framework grounding, phase-brief reading, and relevant host-codebase context"; base trigger = "after phase-brief reading and relevant host-codebase context." This is more honest to each variant's actual grounding contract than my reduction was.

**On the parity-description labels (Codex's point 3).** Codex is correct that my "Claude-first ordering" / "Codex-first ordering" labels are ambiguous. I intended them to describe file ownership (which runner uses each skill folder), not consultant pass order within the file's `## Standard Review Sequence` — but the labels are easily read the other way, and the consultant pass order is in fact identical across all four files (initial Codex, initial Claude, then rebuttals in either order, then synthesis). The labels conflate two different distinctions. Implementation must inspect each target file's actual `## Standard Review Sequence` and wire the grill before whatever initial pass steps are listed there, rather than relying on the variant labels.

**On D4 fuzz category expansion (Codex's point 4).** Codex's three additions — risk posture, rollout/risk, acceptance/termination ambiguity — name real categories. But synthesis should rationalize the combined list rather than just append: "rollout/risk" overlaps with "risk posture," and "acceptance/termination ambiguity" overlaps with my "missing acceptance criteria." Proposed deduplicated list (seven items): ambiguous scope, unspecified decision triggers, fuzzy terminology, hidden assumptions, missing or under-specified acceptance criteria, unclear non-goals, and unspecified risk or rollout posture. This preserves both my scanning categories and Codex's coverage of surfaces where a brief can look clean while still sending implementation down the wrong path.

### Held against Codex's rebuttal

**On the parity-label normalization, the description-text fork still needs an explicit resolution.** Codex frames the fix as "implementation should inspect each target file" — that captures the verification stance but leaves the description-text fork unresolved. The labels exist in my parity-description text; they either get renamed or get dropped. Synthesis should pick. Two options: (a) rename to "Claude-runner variant (under `.claude/skills/`)" and "Codex-runner variant (under `.codex/skills/`)" to keep the file-ownership distinction explicit; (b) drop the labels and use the file paths alone as the discriminator. Option (a) preserves the useful information that each variant has authoring conventions tied to its runner; option (b) is cleaner but loses that. I lean (a). Either way, the "trust the file content over the label" verification stance Codex proposes is the right backstop and should be folded into the implementation checklist alongside.

**On dropping the cross-reference, the gate text must compensate with three explicit lane constraints, not one.** Codex's argument for keeping the gate self-contained depends on the gate text inside `## Planning Grill Gate` being clear enough about the authorization to stand alone. If synthesis adopts Codex's path (no cross-reference inside `## Plan Editing Rule`), the gate text must state three constraints explicitly: (i) edits are limited to the brief's existing content sections (scope, decision triggers, acceptance criteria, non-goals, constraints), (ii) writes to the existing `## Addendum Log` section are allowed (one neutral one-line entry per grill round), (iii) no new subheading is introduced anywhere — not in `plan.md`, not in `claude.md`, not in `codex.md`, not in the seed file. Otherwise the lane authorization becomes a stub future implementing agents may over-read. Flag for synthesis: the gate text needs three explicit lane constraints, not one.

### Synthesis simplification opportunity

My D4 category list and Codex's consequence-surface termination test overlap heavily. The seven scanning categories map almost 1-to-1 to the consequence surfaces ("would resolving this fuzz change scope, acceptance criteria, risk posture, non-goals, or the decision trigger?"). Synthesis can collapse them into a single five-surface list that serves both jobs at once: the same list anchors the consultant's scanning pass ("is there ambiguity in any of these surfaces?") and the termination test ("does any remaining fuzz still threaten one of these surfaces?"). The five surfaces are scope, decision triggers, acceptance criteria, non-goals, and risk/rollout posture. This is shorter than maintaining two parallel lists and matches the seed's minimum-complexity intent. Optional for synthesis; my recommendation is to take the simplification.

### Net effect after the rebuttal-of-rebuttal round

The merged direction tightens to:

1. **D1**: dual-grill with self-limiting termination — unchanged from earlier convergence; gate text adds one sentence clarifying that each consultant's grill sharpens only the residual fuzz its own sensors surface, not the brief sections the prior grill already resolved.
2. **D2**: narrow `plan.md` edit lane authorized inside `## Planning Grill Gate` only, with the gate text carrying three explicit constraints (existing-sections-only, addendum-log allowed, no new subheading anywhere). No cross-reference inside `## Plan Editing Rule`. Deliverables and acceptance criteria stay at "one new section plus two amendments per file."
3. **D3**: Tamdoma trigger = "after framework grounding, phase-brief reading, and relevant host-codebase context"; base trigger = "after phase-brief reading and relevant host-codebase context."
4. **D4**: self-attested termination, anchored by a single five-surface list (scope, decision triggers, acceptance criteria, non-goals, risk/rollout posture) that serves as both scanning prompt and termination test. No minimum-batch floor.
5. **D5**: natural-language fast-path skip — unchanged from earlier convergence.
6. **Parity-description normalization**: rename to "Claude-runner variant" / "Codex-runner variant" (option a above). Implementation inspects each target file's actual `## Standard Review Sequence` for wire-in placement (Codex's verification stance, folded into the implementation checklist).
7. **Implementation checklist guards**: `Locked Text Fragments` cross-reference guard plus direct-file-content verification stance (both conceded in my first rebuttal, retained).

No fork remaining in this issue rises to "user choice required." Synthesis can finalize `## Decision` against the merged direction above.

# Addendum Log

- 2026-05-20 — Initial independent planning position written from `planning/plan.md` and the four target SKILL.md files. Not yet rebutted against Codex.
- 2026-05-21 — Wrote rebuttal addendum against Codex's independent planning position. Conceded D4 consequence-anchor framing, D2 addendum-log inclusion, forbidden-term scaffolding guard, and out-of-checkout verification stance. Pushed back on D2 cross-reference inside `## Plan Editing Rule` (kept), Codex's one-line simpler alternative (kept three-bullet append as the actually-minimal form), and flagged a one-sentence D1 clarification (what Claude's grill may mutate after Codex's grill has run).
- 2026-05-21 — Wrote rebuttal-of-rebuttal response against Codex's rebuttal addendum (operator explicitly requested the deeper-debate round). Conceded four points: dropped the `## Plan Editing Rule` cross-reference (Codex correctly flagged it as silently expanding the deliverables and breaking the "one new section plus two amendments per file" acceptance criterion); adopted Codex's D3 Tamdoma trigger wording that preserves phase-brief and host-codebase grounding; conceded the parity-description label ambiguity; rationalized the D4 fuzz-category list to seven deduplicated items. Held two points: the parity-label normalization needs an explicit description-text resolution (option a: rename to Claude-runner / Codex-runner variants); and the gate text must compensate with three explicit lane constraints if the cross-reference is dropped. Surfaced one synthesis simplification opportunity: collapse the scanning-category list and the consequence-surface termination test into a single five-surface list (scope, decision triggers, acceptance criteria, non-goals, risk/rollout posture).
