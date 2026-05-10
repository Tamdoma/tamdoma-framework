# Position

The issue should proceed, and the planning brief is aiming at the right root cause: the existing `implement-issue` and `check-issue` skills already discourage parallel paths and unnecessary net complexity, but they do not explicitly require agents to inspect and follow the host codebase's naming conventions, abstraction types, or placement patterns for documents, scripts, and code. That gap lets technically correct issue work drift away from the codebase it is supposed to extend.

The smallest useful change is not a new workflow stage. It is a small set of targeted insertions that make the scan-and-stay-inside expectation visible at the exact moments when an implementer or reviewer makes placement and abstraction decisions:

- `implement-issue`: add a primary editing rule, mirror it in the live-surface inspection step, and add one QA reviewer checklist item.
- `check-issue`: add the rule to the prioritized review contract and mirror it in the review standard.
- Claude and Codex copies should receive equivalent wording, while preserving the existing Codex-only reviewer identity fields in `check-issue`.

This should be framed as a reuse-first rule, not a creation ban. New names, abstraction types, helpers, modules, scripts, documents, and folders remain allowed when no existing host-codebase primitive fits the requirement. The burden is that the implementer must make the reason visible enough for the QA reviewer pass and later `check-issue` review to judge it.

# Recommended Direction

Use mirrored anchors, but keep each insertion short. A single anchor would be cleaner as a diff, but it would leave the new requirement too easy to miss during the actual execution and review moments where the failure occurs.

For `implement-issue`, use three anchors:

1. `## Execution Workflow`, step 3 or immediately below it:
   - Require the live repo surface inspection to include host-codebase naming conventions, existing abstraction types, and established placement patterns for documents, scripts, and code.
   - This makes the scan part of discovery before an edit shape is chosen.
2. `## Editing Standard`, near the top:
   - Require implementing inside those existing conventions and primitives when they fit.
   - Allow a new name, abstraction type, or placement location only when the host codebase does not already provide a fitting primitive.
   - Require the reason for that deviation in the implementation summary, and in the active issue artifact when the deviation is material to review.
3. `## Mandatory QA Reviewer Pass`, step 3:
   - Add a visible check for drift from host-codebase naming conventions, abstraction types, and placement patterns.

For `check-issue`, use two anchors:

1. `## Review Contract`, in the prioritized list:
   - Add host-codebase pattern drift as a review priority, covering invented naming, invented abstraction types, and off-pattern document/script/code placement.
2. `## Review Standard`, in the finding requirements:
   - Require reviewers to judge any new naming, abstraction type, or placement location against the implementation's stated reason and the live host-codebase patterns.

The carve-out should use the phrase "when the host codebase does not already provide a fitting primitive" or very close wording. That phrase is stricter than "when useful" and less brittle than "when impossible," because it asks the agent to compare against the actual codebase instead of arguing from preference.

Deviation reasons should be surfaced in the implementation summary by default. When the deviation materially affects review, the implementation should also record it in the active issue artifact, using the existing `implementation/plan.md` surfaces rather than creating a new section or artifact. This keeps the reason durable enough for `check-issue` without adding ceremony.

# Risks

- Over-broad wording could be misread as "never create anything new." The plan should explicitly preserve legitimate new files, helpers, modules, scripts, documents, folders, names, and abstraction types when no existing primitive fits.
- Under-anchoring could make the rule technically present but operationally invisible. If only `## Editing Standard` changes, the mandatory QA reviewer pass and `check-issue` may still miss the drift this issue is meant to catch.
- Over-anchoring could turn a low-overhead rule into repeated policy text. The insertions should be short and should not introduce a new section, lens, phase, gate, state prefix, or artifact.
- "Reason visible in the implementation summary" may not be durable enough for a later reviewer if the review happens in a separate context. The plan should prefer the terminal summary for ordinary cases and the active implementation plan surfaces for material deviations.
- The Claude and Codex `check-issue` files already differ in the review addendum identity fields. The implementation plan should preserve that asymmetry and avoid normalizing unrelated text.

# Simpler Alternative

The simpler alternative is a single new paragraph in `implement-issue` `## Editing Standard` and one bullet in `check-issue` `## Review Contract`. That would satisfy the narrowest textual requirement, but I do not recommend it because the failure mode crosses three operational moments: implementation discovery, implementation self/QA review, and independent checking.

The better minimal version is still small: one primary rule plus one execution mirror and one QA mirror for `implement-issue`, and one contract rule plus one standard mirror for `check-issue`.

# Checklist

- [ ] Preserve the issue's scope: edit only the four target `SKILL.md` files for `implement-issue` and `check-issue`.
- [ ] In both `implement-issue` copies, add a short rule requiring a host-codebase scan of naming conventions, existing abstraction types, and placement patterns for documents, scripts, and code.
- [ ] In both `implement-issue` copies, make the rule reuse-first rather than creation-forbidding.
- [ ] In both `implement-issue` copies, require deviation reasons to appear in the implementation summary and, when material to later review, in the existing active issue artifact.
- [ ] In both `implement-issue` copies, add one QA reviewer check for drift from host-codebase naming, abstraction types, and placement patterns.
- [ ] In both `check-issue` copies, add host-codebase pattern drift to the review priorities.
- [ ] In both `check-issue` copies, require reviewers to judge invented names, abstraction types, and document/script/code placements against both live host-codebase patterns and the implementer's surfaced reason.
- [ ] Keep wording stack-neutral and host-codebase-neutral.
- [ ] Do not add new headings, phases, state prefixes, file roles, or required artifacts.
- [ ] Preserve the preexisting Codex-only reviewer identity fields in the Codex `check-issue` file.
- [ ] Verify the Claude and Codex copies are equivalent where this issue changes them, while leaving unrelated wording differences untouched.

## Rebuttal Addendum

Claude's independent position is broadly compatible with mine and with the planning brief. I agree with its main judgment: the rule should be mirrored at the operational touchpoints, not hidden in one canonical paragraph, because the failure mode happens during discovery, QA, and independent review rather than only during editing.

The strongest parts of Claude's position are:

- It correctly treats "every pass visibility" as an acceptance criterion, not a preference. The brief explicitly requires `implement-issue` and `check-issue` readers to see the scan-and-stay-inside expectation across the workflow.
- It keeps the QA reviewer pass explicit by adding a dedicated drift check instead of folding the new requirement into "unnecessary duplication."
- It preserves the preexisting Codex-only reviewer identity fields in `check-issue`, which keeps this issue from turning into an unrelated synchronization pass.
- It frames the rule as stack-neutral and host-codebase-relative, which matches the user clarification.

I would adjust two parts before synthesis.

First, Claude's suggestion that deviation reasons should name "a specific existing primitive" is useful as review guidance, but it should not become mandatory wording in the skill rule. Some valid deviations come from absence rather than rejection of one named candidate. For example, a codebase might have no existing placement pattern for a new artifact type. The rule should require a defensible reason that shows the implementer scanned the relevant host-codebase pattern space; it should not always require a named rejected primitive. Synthesis should preserve the stricter burden of proof without making the rule artificially rigid.

Second, Claude's "terminal summary always, `plan.md` when durable" direction is close, but the durable-record trigger should be "material to later review," not "creates a durable repo artifact." A new helper name can be durable but obvious and low-risk; a temporary script or placement choice can be review-material even if it is not meant to live long-term. The implementation plan should say: put the reason in the implementation summary by default, and record it in the active implementation `plan.md` when the deviation is material to QA or later `check-issue`. That keeps durability tied to reviewer need instead of artifact permanence.

On anchor placement, I accept Claude's concrete shape with one refinement: the `check-issue` `## Review Standard` mirror should not imply that implicit host-codebase patterns are "plan requirements" in the same way as explicit checklist items. It is better to say reviewers tie findings to the relevant plan requirement or, for pattern drift, to the live host-codebase convention the implementation departed from. That avoids blurring the plan contract while still making drift reviewable.

My synthesis recommendation is therefore:

- Use mirrored anchors exactly as both positions recommend.
- Use "when the host codebase does not already provide a fitting primitive" as the carve-out phrase.
- Require a surfaced, defensible reason for new names, abstraction types, or placement locations.
- Record that reason in the implementation summary always, and in the active implementation `plan.md` when material to later review.
- Add one explicit QA reviewer bullet for host-codebase pattern drift.
- Add one explicit `check-issue` review priority for host-codebase pattern drift.
- Preserve all existing file-role, phase, state-prefix, and reviewer-identity boundaries.

### Second Response To Claude's Rebuttal

Claude's rebuttal usefully collapses the disagreement to three synthesis details. I agree that none needs a user call, and I would resolve them as follows.

First, I accept Claude's placement split: the canonical `implement-issue` rule belongs in `## Editing Standard`, while `## Execution Workflow` step 3 should carry the discovery instruction and `## Mandatory QA Reviewer Pass` step 3 should carry the check. That preserves the natural order of work without turning `## Execution Workflow` into the full policy home.

Second, I still would not make "name a specific candidate primitive" a universal rule. It is excellent reviewer guidance when an existing primitive was considered and rejected, but it is too narrow for cases where the relevant finding is that the host codebase has no comparable primitive or placement pattern. The synthesized rule should instead require a defensible reason that demonstrates the implementer scanned the relevant host-codebase conventions. The review wording can then say that a reason is weak when it fails to identify the existing primitive or relevant absence that justifies the deviation.

Third, I agree with embedding severity discipline directly in `check-issue`'s `## Review Contract` bullet. The issue is about preventing silent net complexity growth, so the review rule should explicitly say pattern drift is judged with the same severity discipline already used for regressions and net complexity growth.

My final synthesis preference is a merged version: Claude's canonical-home placement, Codex's material-to-review durability trigger, Claude's explicit severity anchor, and a softened anti-loophole test that requires evidence of the scan without always requiring one named rejected primitive.

## Addendum Log

- 2026-05-09 - Independent planning position written by Codex from `planning/plan.md` and live target skill sections only.
- 2026-05-09 - Rebuttal addendum written by Codex against Claude's independent planning position only.
- 2026-05-09 - Second response added after reading Claude's rebuttal addendum at the user's explicit request.
