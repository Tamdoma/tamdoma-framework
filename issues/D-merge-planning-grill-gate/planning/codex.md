# Position

I recommend implementing the planning grill gate, but only as a small normative addition to the four global consult-issue skill files. The gate should clarify operator intent before an initial independent planning position is written; it should not become a new artifact, a new phase, or a standing interview workflow. The framework already treats `plan.md` as the canonical judge file for planning decisions, so the grill's durable output should be a sharper `planning/plan.md`, not another capture surface (`.claude/docs/framework-overview.md`).

The strongest version of this issue is a scoped behavior rule:

- The gate fires only at the head of an initial independent planning position pass.
- It reads the active phase brief and the relevant host-codebase surfaces before asking questions.
- It asks batched questions only when material fuzz remains.
- It integrates operator answers into existing `planning/plan.md` sections.
- It then writes the consultant's independent position from the sharpened brief.
- It leaves no `grill.md`, no `## Mutual Understanding`, and no extra consultant-file section.

That shape fits the current consult lifecycle because the skill files already define a two-consultant planning phase, a canonical `plan.md`, and exactly one rebuttal round before synthesis. The new gate should tighten the input to that lifecycle, not change the lifecycle itself (`.claude/docs/llm-context.md`).

# Recommended Direction

Add one `## Planning Grill Gate` section to each target SKILL.md file and wire it into `## Standard Review Sequence` before both initial planning position passes. I would settle the planning forks this way:

**D1. Both consultants get the gate, but the second does not have to re-interview.** Each consultant should run the same material-fuzz scan against the current `planning/plan.md`. If Codex's earlier grill already sharpened the brief, Claude's gate terminates with zero question batches. If Claude sees remaining material fuzz, it can ask its own batched questions. This preserves independent review value without requiring duplicate operator burden.

**D2. Explicitly authorize a narrow `plan.md` edit lane during the grill.** The seed's intended behavior depends on the brief being sharpened before the position is written. Because the current skill contract otherwise reserves substantial `plan.md` rewriting for synthesis, the new section should state that the grill may update only existing planning-brief sections and the addendum log. The existing plan-editing rule then governs how those edits are made: integrate, rewrite affected sections, remove stale material, and keep `plan.md` authoritative.

**D3. Use variant-specific trigger wording.** In the two Tamdoma variants, the grill runs after the framework context anchor pass and after reading the phase brief. In the two base variants, there is no framework context anchor, so the trigger should be "after reading the phase brief and relevant host-codebase context." This resolves the live-surface mismatch without pretending all four skills have the Tamdoma grounding wrapper (`.claude/docs/reference-index.md`).

**D4. Keep self-attested termination, but bind it to material fuzz.** I would not add a fixed round count or forced minimum question. The gate should terminate when the consultant can state that no unresolved ambiguity would change scope, acceptance criteria, risk posture, non-goals, or the decision trigger. That is still self-attested, but it is not vibes-only; it names the surfaces that matter.

**D5. Use natural-language fast-path skip with examples.** A formal flag is unnecessary for a prompt-native skill. The new section can say the gate does not ask questions when the operator explicitly asks to skip the grill, fast-path the issue, or go straight to the position. This is enough specificity without creating command grammar.

Implementation should keep the four edits structurally parallel:

- `.claude/skills/consult-issue/SKILL.md`: Claude-global base variant.
- `.claude/skills/tamdoma-consult-issue/SKILL.md`: Claude-global Tamdoma variant; preserve the existing framework-anchor sections.
- `.codex/skills/consult-issue/SKILL.md`: Codex-global base variant.
- `.codex/skills/tamdoma-consult-issue/SKILL.md`: Codex-global Tamdoma variant; preserve the existing framework-anchor sections.

The issue should not modify `issue-series-structure.md`. That file is useful evidence that the four disjoint SKILL.md edits qualify as one parallel batch, but the planning grill does not change the issue-series model itself.

# Risks

The main risk is accidental workflow expansion. If the grill is written as a new phase, a new durable artifact, or a recurring check on rebuttal and synthesis passes, it will add more process than the issue asks for. The implementation plan should explicitly reject those expansions.

The second risk is hidden mutation of `plan.md`. Today the initial consultant passes write to their owned consultant files, while synthesis owns the major `plan.md` rewrite. The grill introduces a new edit lane. That is acceptable only if the lane is named, narrow, and limited to in-place clarification of existing planning sections.

The third risk is over-burdening the operator. A literal "both consultants always interview" reading would make the process heavier than necessary. The better contract is "both consultants run the gate, but the gate may terminate with zero question batches."

The fourth risk is Tamdoma anchor drift. The two Tamdoma skill files already have activation, grounding, anchor-capture, and footer contracts. The grill section should sit beside that behavior without editing the existing anchor machinery (`.claude/workflow/orchestrator.md`).

The fifth risk is verification blind spots because the four target files live in user-global skill folders, not under the framework checkout's indexed `.claude/skills/` tree. The implementation plan should include direct file-content checks rather than relying only on framework reference-index coverage (`.claude/docs/reference-index.md`).

# Simpler Alternative

The simpler alternative is to add only a short line to the standard review sequence: "ask clarifying questions before writing an initial planning position when the planning brief is ambiguous." I do not recommend that as the final plan because it would leave the important contracts implicit: where answers go, whether `plan.md` can be edited, whether both consultants ask, and when the gate terminates.

The smallest acceptable implementation is still one new section plus two small wire-ins per file. Anything less will probably recreate the same hidden-assumption problem this issue is trying to fix.

# Checklist

- [ ] Add `## Planning Grill Gate` to all four target SKILL.md files.
- [ ] State that the gate applies only to initial independent planning position passes.
- [ ] State that the gate never applies to implementation passes, rebuttal addendums, synthesis, or non-initial attach-flow work.
- [ ] State that the consultant asks batched questions only for material fuzz.
- [ ] Define material fuzz as ambiguity that could change scope, non-goals, acceptance criteria, risk posture, or the decision trigger.
- [ ] State that zero-question termination is valid when no material fuzz remains.
- [ ] State that the operator can skip the grill with explicit natural language such as "skip the grill," "fast path," or "go straight to position."
- [ ] Authorize a narrow `planning/plan.md` edit lane during the grill.
- [ ] Limit that edit lane to existing sections plus the addendum log.
- [ ] Forbid new grill artifacts, new headings, and consultant-file capture sections.
- [ ] In Tamdoma variants, run the grill after framework grounding and phase-brief reading.
- [ ] In base variants, run the grill after phase-brief and host-codebase reading.
- [ ] Wire the gate before both initial consultant passes in `## Standard Review Sequence`.
- [ ] Add `planning grill pass` to each file's output-label list.
- [ ] Preserve the existing consultant file template exactly.
- [ ] Preserve existing Tamdoma `## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, and `## Anchor Capture Format` text exactly.
- [ ] Verify `issue-series-structure.md` remains untouched.
- [ ] Verify no `Locked Text Fragments` or forbidden-term references are added unless the implementation also creates the referenced text in the same SKILL.md surface.
- [ ] Verify each target file has the same gate shape modulo Claude/Codex ordering and Tamdoma/base trigger wording.

## Rebuttal Addendum

Claude's position is broadly compatible with mine: both positions favor a narrow `## Planning Grill Gate`, both consultants running the gate with zero-question termination, a narrow `planning/plan.md` edit lane, base/Tamdoma trigger differences, natural-language fast-path skip, and no new durable grill artifact. That convergence is useful because the synthesis can treat D1, D2, D3, and D5 as mostly settled rather than as unresolved forks.

I would push back on three details before synthesis locks the implementation contract.

First, Claude's "one-line cross-reference inside `## Plan Editing Rule`" for D2 may be more edit surface than this issue needs. The current planning brief's deliverables name one new gate section plus amendments to `## Standard Review Sequence` and `## Output Standard`; its acceptance criteria also emphasize minimal aggregate edit cost. The safest low-diff path is to authorize the narrow `plan.md` edit lane inside `## Planning Grill Gate` itself and let the existing plan-editing rule continue to govern all `plan.md` edits. If synthesis wants a Plan Editing Rule cross-reference, it should explicitly update the implementation contract because that becomes a third touched section in each file, not just a footnote.

Second, Claude's D3 wording should not reduce the Tamdoma trigger to only "after doc-grounding completes." The Tamdoma variants still need the phase brief and host-codebase scan before the grill, because the consult workflow requires recommendations to be grounded in how the host repo actually works, while the Tamdoma wrapper adds framework documentation grounding on top (`.claude/docs/reference-index.md`, `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`). I would phrase the Tamdoma trigger as "after framework grounding, phase-brief reading, and relevant host-codebase context," and the base trigger as "after phase-brief reading and relevant host-codebase context."

Third, Claude's position has an ordering ambiguity that synthesis should not copy forward. It says Codex runs first in all four current `## Standard Review Sequence` sections, but later labels the `.claude/skills/*` files as "Claude-first ordering." The live target surfaces should win over branding shorthand: implementation should inspect each target file and wire the grill before whatever initial consultant passes are actually listed there. That keeps structural parity tied to the real SKILL.md files rather than to assumed Claude/Codex ownership.

On D4, I agree with Claude's self-attestation direction, but I would expand the canonical fuzz categories slightly so "material fuzz" includes risk posture, rollout/risk, and acceptance/termination ambiguity. Those categories appear in the phase brief's own decision framing and checklist, and they are the places where a planning brief can look clean while still sending implementation down the wrong path.

So my rebuttal recommendation is: adopt Claude's main path, but keep the gate self-contained if possible, use trigger wording that includes both framework grounding and host-codebase grounding where applicable, and make implementation inspect the live file ordering instead of relying on variant labels.

### Second-Round Addendum

Claude's rebuttal improves the synthesis surface in several places, and I accept those improvements: the gate should scan by fuzz category but terminate by consequence surface, the authorized grill edit lane should include the existing `## Addendum Log`, and implementation should verify the four user-global SKILL.md files directly because they are not indexed as framework-owned `.claude/skills/` rows (`.claude/docs/reference-index.md`). I also agree that the forbidden-fragment guard should be explicit: no `Locked Text Fragments` reference should be added unless the same edit creates the referenced fragment surface.

I still disagree on the Plan Editing Rule cross-reference as the default recommendation. Claude frames the cost as four lines, but the planning brief's current acceptance criteria define the edit footprint as one new `## Planning Grill Gate` section plus amendments to `## Standard Review Sequence` and `## Output Standard`. A cross-reference in `## Plan Editing Rule` is not free in this issue; it expands the named touch surface in all four files. If synthesis chooses that expansion, it should say so explicitly and update the implementation contract. Otherwise the cleaner path is to keep the exception self-contained: `## Planning Grill Gate` authorizes the initial-pass `plan.md` edit lane, and the existing Plan Editing Rule continues to govern any `plan.md` edit once that lane is open.

I also disagree that the three-bullet no-section alternative should remain live as a serious implementation option. It may be mechanically smaller, but the planning brief's deliverables and acceptance criteria already require each target file to contain a new `## Planning Grill Gate` section. Keeping the no-section alternative alive would force synthesis to rewrite the issue's core deliverable, not merely choose a smaller implementation spelling. Since both consultants agree the seed's new-section path is the intended path, synthesis should close the no-section alternative as rejected for poor discoverability and contract drift.

On Claude's D1 clarification, I agree with the concern but would phrase the rule less narrowly. The second consultant's grill should not re-litigate already resolved fuzz, but it may revise previously sharpened text when newly surfaced material makes the current brief internally inconsistent. The right sentence is: a later grill only edits sections needed to integrate newly surfaced material into one coherent current brief; it does not reopen resolved grill answers just to restate them. That preserves the `plan.md` current-state model while avoiding a silent overwrite lane (`.claude/workflow/orchestrator.md`).

Finally, Claude's rebuttal does not resolve the ordering-label ambiguity I raised. Synthesis should not rely on labels such as "Claude-first" or "Codex-first" when the live files can be inspected. The implementation contract should say: in each target SKILL.md, wire the grill before each listed initial planning consultant pass as the file actually orders it. That keeps the workflow tied to the durable skill surfaces rather than to stale shorthand (`.claude/docs/llm-context.md`).

Net second-round position: accept Claude's category/consequence merge and verification guards; reject the no-section alternative; make the Plan Editing Rule cross-reference an explicit synthesis choice rather than an assumed requirement; and add the later-grill mutation sentence in current-brief terms.

## Addendum Log

- 2026-05-20 - Placeholder file created during portable seed import.
- 2026-05-21 - Added Codex independent planning position for the planning grill gate issue, grounded in the phase brief, framework reference index, vocabulary anchors, orchestrator contract, issue-series structure, and the four live target SKILL.md surfaces.
- 2026-05-21 - Added Codex rebuttal addendum responding to Claude's independent planning position.
- 2026-05-21 - Added Codex second-round rebuttal responding to Claude's rebuttal addendum.
