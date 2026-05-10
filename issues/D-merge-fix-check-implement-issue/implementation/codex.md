# Position

The implementation plan is executable as written. The target surface is narrow, the live skill files still match the inherited planning assumptions, and the work should stay as pure textual insertion into the four named skill files.

The key implementation constraint is equivalence without cleanup. The Claude and Codex `implement-issue` copies currently match in the affected sections, so the three `implement-issue` insertions should be identical across those two files. The Claude and Codex `check-issue` copies differ around `## Review Addendum Format` because the Codex copy already records reviewer identity fields; that asymmetry must stay untouched while the two new `check-issue` rule insertions remain equivalent.

This issue is especially easy to overwork. The implementation should not refactor the sections it touches, normalize surrounding wording, add examples, or improve unrelated skill text. The final edits should read like the existing skills learned one new rule, not like the skills were rewritten.

# Recommended Direction

Use the implementation plan's ordered execution exactly:

1. Author the five canonical insertion strings once.
2. Apply the three `implement-issue` insertions to the Claude copy, then the exact same strings to the Codex copy.
3. Apply the two `check-issue` insertions to the Claude copy, then the exact same strings to the Codex copy.
4. Verify the changed sections pairwise and confirm the Codex-only reviewer identity fields remain present.

For `implement-issue`, the canonical paragraph should live at the top of `## Editing Standard`, before the numbered list. `## Execution Workflow` step 3 should be extended to name the scan target directly: naming conventions, existing abstraction types, and placement patterns for documents, scripts, and code. The QA checklist should get one new bullet for drift from those patterns unless the implementer surfaced an explicit and defensible reason.

For `check-issue`, the `## Review Contract` priority list should get one severity-anchored bullet for pattern drift. `## Review Standard` step 2 should get the two-form anti-loophole test: the reviewer should treat a deviation reason as weak when it identifies neither a specific existing primitive considered and why it does not fit, nor the relevant pattern space scanned and why it is empty for the artifact type.

No new artifact, heading, checklist section, state prefix, or review lens is needed.

# Risks

- Wording drift between Claude and Codex copies would undermine the cross-agent contract. The implementer should copy the same insertion strings into both copies of each skill and then compare the affected sections.
- Reflowing or renumbering existing lists would violate the minimal-insertion requirement. Edits should target exact local text and leave surrounding rules as-is.
- The `check-issue` Codex reviewer identity fields are close enough to the affected sections that a broad rewrite could accidentally remove or normalize them. The implementation must inspect that format before and after editing.
- The anti-loophole wording can become too strict if it requires a named rejected primitive in every case. The implementation should preserve the two-form test from the planning synthesis.
- The rule can become too vague if "same severity discipline" is left outside the `## Review Contract` bullet. The implementation should put that phrase directly in the new priority bullet.

# Simpler Alternative

The only simpler implementation would be to edit one copy of each skill and manually paraphrase the other copy afterward. I do not recommend that because it increases the exact risk this issue is trying to prevent: small, silent drift across parallel surfaces.

The simplest safe path is still the plan's path: one canonical string per insertion, copied into both relevant files, with pairwise verification.

# Checklist

- [ ] Edit only the four target skill files.
- [ ] Add the `implement-issue` `## Editing Standard` canonical paragraph to both Claude and Codex copies.
- [ ] Extend `implement-issue` `## Execution Workflow` step 3 in both copies with equivalent scan wording.
- [ ] Add the `implement-issue` mandatory QA drift-check bullet in both copies.
- [ ] Add the `check-issue` severity-anchored review priority bullet in both copies.
- [ ] Add the `check-issue` two-form anti-loophole sentence in both copies.
- [ ] Preserve the Codex-only `check-issue` reviewer identity fields unchanged.
- [ ] Verify no surrounding numbered rules are renumbered or rewritten.
- [ ] Verify no stack-specific or repo-specific examples enter the inserted wording.
- [ ] Verify pairwise equivalence of the new wording across Claude and Codex copies.

## Rebuttal Addendum

Claude's independent implementation position is materially aligned with mine and with the implementation plan. I agree with its strongest points:

- Locking the five insertion strings before editing is the right way to prevent wording drift.
- The new rule should be applied to this issue's own implementation style, because the four `SKILL.md` files are the host codebase for this change.
- Symmetry verification should not depend on repo `git diff`, because the target skill files live under `C:\Users\ijura\` outside the framework repository checkout.
- The `check-issue` Codex reviewer identity fields need an explicit before/after check.

I would make three implementation corrections before synthesis.

First, Claude's String 1 adds: "This rule is independent of any specific stack or framework and applies to every execution pass below." The first half is good; the second half reintroduces a self-reference that the planning synthesis deliberately dropped once the mirrors existed. The implementation should keep the stack-neutral sentence but omit "applies to every execution pass below." Cross-pass visibility should come from the three actual anchors, not from a sentence claiming scope.

Second, the canonical strings should use plain ASCII punctuation. Claude's String 4 and String 5 contain dash punctuation that is already rendering as mojibake in this repo context. The implementation should phrase those clauses with commas, semicolons, or parentheses so the global skill files do not inherit encoding noise.

Third, String 5's markdown indentation risk is real, but the proposed continuation paragraph is still the right shape. The implementation plan should require reading the rendered markdown structure by inspection after edit: step 2 must still own the continuation paragraph, and step 3 must remain step 3. If the indentation proves fragile during implementation, the fallback should be a fourth sub-bullet under step 2 rather than moving the anti-loophole hook into `## Review Contract`.

My synthesis recommendation is therefore:

- Adopt Claude's "lock five strings first" approach.
- Use direct file reads or `Compare-Object` for symmetry verification, not repo `git diff`.
- Keep the exact insertion locations from the implementation plan.
- Remove the redundant "applies to every execution pass below" clause from String 1.
- Use ASCII-only punctuation in all five canonical strings.
- Preserve the two-form anti-loophole hook in `## Review Standard` step 2.

## Addendum Log

- 2026-05-10 - Independent implementation position written by Codex from `implementation/plan.md`, inherited `planning/plan.md`, and live target skill sections only.
- 2026-05-10 - Rebuttal addendum written by Codex against Claude's independent implementation position only.
