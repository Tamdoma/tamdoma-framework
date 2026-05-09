# Position

The planning brief is approved in principle and the seed report's recommended direction is the right shape. The four open forks are tractable and have evidence-backed answers. My judged position on each:

1. **Anchor strategy: mirrored, not single.** A single anchor at the top of `## Editing Standard` is not enough. The acceptance criteria require that "the rule visibly applies across all phases of the workflow, not just one. A reader of either skill should be able to see that the same scan-and-stay-inside expectation governs every pass." A reader who lands inside `## Mandatory QA Reviewer Pass` or `## Review Standard` first should not have to scroll back to a different section to find the rule. The right shape is: one canonical paragraph at the top of the strongest anchor section, plus one tight one-line bullet inside each other governed section that points back to the canonical phrasing. This is still minimal — every additional touch is a single bullet, not a paragraph — and it is the only shape that satisfies the "every pass" criterion without inventing a new section.

   - For `implement-issue`: canonical paragraph at the top of `## Editing Standard`. One-line bullets inside `## Execution Workflow` step 3 (live-surface inspection already exists there) and `## Mandatory QA Reviewer Pass` step 3 (its check list).
   - For `check-issue`: canonical paragraph as a new bullet at the bottom of `## Review Contract`'s prioritized list. One-line mirror sentence inside `## Review Standard` step 2 ("Tie each finding to … the relevant plan requirement"), framed so the reviewer is told the host-codebase patterns count as relevant requirements when implicit.

2. **Carve-out wording: "no existing primitive fits", anchored to the user clarification.** The phrase that matches the user's clarification verbatim and is the hardest to abuse is: "Introduce new names, new abstraction types, or new placement locations only when the host codebase does not already provide a primitive that fits, and name the reason in the implementation summary so the QA reviewer pass and `check-issue` can judge it." This phrasing has three properties that close the loophole:

   - "Provide a primitive that fits" forces the implementer to name a specific existing primitive they considered before deciding it does not fit. Vague phrasings like "when the existing ones cannot meet the requirement" let the implementer skip that step.
   - "Name the reason in the implementation summary" forces visibility. Without a visible reason, `check-issue` defaults to flagging the new name/abstraction/location as drift.
   - "So the QA reviewer pass and `check-issue` can judge it" sets the burden of proof: the reviewer judges whether the reason actually holds up, not whether one exists.

3. **Visibility of deviation reasons: terminal summary always, `plan.md` when durable.** The seed report's "Constraints and exclusions" explicitly bars adding a new mandatory section to the implementation plan or `## Review Addendum`. So the rule must not require a new artifact. The right shape is:

   - The implementation terminal-facing summary (which `implement-issue`'s `## Output Standard` already requires) records the reason at minimum.
   - When the deviation creates a durable repo artifact (a new helper name, a new module, a new folder, a new doc location), the rule additionally asks the implementer to record one short sentence inside the existing implementation `plan.md` so it survives past the terminal session. This is not a new section — it is one sentence inside the existing plan, exactly the same shape as the existing addendum log.
   - No change to `## Review Addendum` is needed; reviewers consult the implementation summary and `plan.md` either way.

4. **QA reviewer pass scope: one new bullet, not a reshape.** The seed report's acceptance criteria explicitly say "The mandatory QA reviewer pass in `implement-issue` is explicitly told to check for drift from the host codebase's existing naming conventions, abstraction types, and placement patterns, alongside its existing checks." The cleanest way to satisfy "explicit" is to add one new bullet to the QA check list at `## Mandatory QA Reviewer Pass` step 3. Reshaping the existing "unnecessary duplication" bullet to absorb the idea would make the new requirement implicit, which is exactly what this issue is trying to fix.

5. **Symmetry stance: leave the preexisting Codex-only reviewer identity fields alone.** The Codex `check-issue` `## Review Addendum Format` already records `Checked by agent`, `Checker LLM`, and `Addendum authored by`; the Claude copy does not. That asymmetry predates this issue and has nothing to do with the host-codebase scan rule. The acceptance criteria require equivalent **rule** wording across the Claude and Codex copies, not full equivalence of the surrounding format. Touching the reviewer identity fields here would broaden the issue.

# Recommended Direction

A single, low-overhead "host codebase scan and stay-inside" rule, dropped into both skills with mirrored visibility:

**For `implement-issue` (both copies):**

- Add one canonical paragraph at the top of `## Editing Standard`, in front of the existing rule list. Suggested wording (planning intent, not literal copy):

  > Before editing, scan the host codebase enough to understand its naming conventions, the abstraction types it already uses, and the established patterns for where documents, scripts, and code are placed. Implement using those same conventions, abstraction types, and placement patterns where the host codebase already provides a primitive that fits. Introduce new names, new abstraction types, or new placement locations only when no existing primitive fits, and name the reason in the implementation summary so the QA reviewer pass and `check-issue` can judge it. This rule applies to every execution pass below — start gate, execution workflow, editing, and the mandatory QA reviewer pass — and is independent of any specific stack or framework.

- Add one one-line bullet inside `## Execution Workflow` step 3 ("Inspect the live repo surfaces the work will touch") that adds: "as part of this inspection, also scan host-codebase naming conventions, existing abstraction types, and placement patterns for documents, scripts, and code, per `## Editing Standard`."
- Add one new bullet to the QA check list at `## Mandatory QA Reviewer Pass` step 3: "drift from host-codebase naming conventions, abstraction types, or placement patterns for documents, scripts, and code, unless the implementer surfaced an explicit reason that holds up."

**For `check-issue` (both copies):**

- Add one canonical bullet at the bottom of `## Review Contract`'s prioritized list. Suggested wording:

  > drift from the host codebase's existing naming conventions, existing abstraction types, and established placement patterns for documents, scripts, and code, when the implementer did not surface a defensible reason for introducing new ones — judged with the same severity discipline already used for regressions and net complexity growth.

- Add one mirror sentence inside `## Review Standard` (after step 2's "the relevant plan requirement"): "treat the host codebase's existing naming conventions, abstraction types, and placement patterns as relevant plan requirements when implicit, and apply the same severity discipline already used for regressions and net complexity growth."
- Leave the Codex-only reviewer identity fields in `## Review Addendum Format` untouched.

# Risks

Severity-ordered:

1. **High — carve-out abused as a loophole.** Without the "name a specific existing primitive you considered and why it does not fit" framing, an implementer can argue every new helper as "no primitive fit" and the rule becomes a permission slip rather than a constraint. Mitigation: keep the "the host codebase does not already provide a primitive that fits" phrasing, which forces the implementer to name what they considered. Reviewers should be told to flag deviation reasons that do not name a specific candidate primitive.
2. **High — wording drift between Claude and Codex copies.** Each skill has two source files with near-identical text plus one preexisting asymmetry (the reviewer identity fields). It is easy to land slightly different wording in the two `implement-issue` copies or the two `check-issue` copies. Mitigation: the implementation phase should write the canonical paragraph once, then paste the same text into all four files, then diff.
3. **Medium — accidental rewrites of surrounding rules.** The minimal-insertion constraint is strict. Risk: while inserting at the top of `## Editing Standard`, the implementer reflows surrounding numbered rules. Mitigation: pure insertion only; do not renumber existing items. The rule paragraph sits above the numbered list.
4. **Medium — reviewer over-eagerness flagging legitimate new work.** With the new rule live, `check-issue` may start flagging every new file, name, or folder as drift even when the implementer surfaced a defensible reason. Mitigation: the rule wording explicitly requires the reviewer to check whether the implementer surfaced a defensible reason, and to apply the same severity discipline used for regressions and net complexity growth (not a higher one).
5. **Medium — durability of the deviation reason.** The "no new artifact" constraint pushes the reason into the terminal summary, which is ephemeral. If `check-issue` runs in a later session, the terminal summary may be gone. Mitigation: when a deviation creates a durable repo artifact, ask the implementer to also record one short sentence inside the existing implementation `plan.md`. This uses an existing surface, not a new one.
6. **Low — readers misreading the rule as "scan everything before any edit".** The rule's intent is "scan enough to know the conventions relevant to the work", not "audit the entire codebase". Mitigation: the canonical paragraph already says "scan the host codebase enough to understand its naming conventions, abstraction types, and placement patterns" — "enough to understand" caps the scope.
7. **Low — surrounding rules in `## Editing Standard` already overlap with the new rule (rule 3 on parallel codepaths, rule 4 on consolidation).** The new rule subsumes part of those, but they are still right. Mitigation: do not delete or rewrite them; the new paragraph sits on top as a more general posture.

# Simpler Alternative

A strictly minimal version is: add only the canonical paragraph to `## Editing Standard` for `implement-issue` and only the single bullet to `## Review Contract` for `check-issue`. No mirrored bullets in `## Execution Workflow`, `## Mandatory QA Reviewer Pass`, or `## Review Standard`.

Why I do not recommend it as the primary path: the simpler alternative fails the explicit acceptance criterion that "the rule visibly applies across all phases of the workflow, not just one." A reader landing inside `## Mandatory QA Reviewer Pass` would not see the QA pass being told to check for drift, even though the seed report's acceptance criteria require that to be explicit. The mirror bullets are one line each — the cost is small enough that buying the every-pass visibility is the right tradeoff.

The simpler alternative is on the table if Codex argues the mirror bullets are net complexity growth; in that case the fork resolves to which side weighs the "every pass" criterion higher.

# Checklist

### Workstream A — Wording authorship for `implement-issue`

- [ ] Draft the canonical paragraph for `## Editing Standard` per the recommended direction above.
  - [ ] Confirm wording requires an active scan of host-codebase naming conventions, abstraction types, and placement patterns for documents, scripts, and code.
  - [ ] Confirm wording requires implementing using those same conventions, abstraction types, and placement patterns where a host-codebase primitive fits.
  - [ ] Confirm carve-out uses "the host codebase does not already provide a primitive that fits".
  - [ ] Confirm the deviation reason is to be surfaced in the implementation summary and, when durable, in the implementation `plan.md`.
  - [ ] Confirm wording references "every execution pass below — start gate, execution workflow, editing, and the mandatory QA reviewer pass" so the reader sees the rule governs all of them.
- [ ] Draft the one-line mirror bullet for `## Execution Workflow` step 3.
- [ ] Draft the new bullet for `## Mandatory QA Reviewer Pass` step 3's check list.

### Workstream B — Wording authorship for `check-issue`

- [ ] Draft the canonical bullet for `## Review Contract`'s prioritized list.
  - [ ] Confirm wording requires the reviewer to scan host-codebase naming conventions, abstraction types, and placement patterns for documents, scripts, and code.
  - [ ] Confirm wording requires invented naming, invented abstraction types, and misplaced documents/scripts/code to be treated as findings unless the implementer surfaced a defensible reason.
  - [ ] Confirm wording sets severity discipline equal to regressions and net complexity growth.
- [ ] Draft the mirror sentence for `## Review Standard` step 2.

### Workstream C — Symmetry and minimality bar

- [ ] Plan to write each canonical paragraph once and paste into both Claude and Codex copies of the relevant skill, then diff to confirm equivalence.
- [ ] Plan to leave preexisting Codex-only reviewer identity fields in `check-issue`'s `## Review Addendum Format` unchanged.
- [ ] Plan to verify no surrounding numbered rules are renumbered or rewritten in the four target sections.
- [ ] Plan to verify no new heading, section, state prefix, or required artifact is introduced.
- [ ] Plan to verify the rule's wording does not name any specific framework, stack, repo, or directory layout.

### Workstream D — Verification plan

- [ ] Read each updated skill file end-to-end and confirm the canonical paragraph reads as a natural extension of the existing complexity-minimal posture, not as a new ceremony.
- [ ] Confirm in `implement-issue` that the canonical paragraph plus the two mirror bullets together make the rule visible at the start gate, execution workflow, editing, and mandatory QA reviewer pass.
- [ ] Confirm in `check-issue` that the canonical bullet plus the mirror sentence make the rule visible in both the review contract and the review standard.
- [ ] Confirm legitimate new work (where no existing primitive fits) is not blocked or framed as a finding by default — a careful read of the rule should make it clear that new work plus a defensible reason is normal, not an exception.
- [ ] Confirm wording across the Claude and Codex copies of each skill is equivalent for the new rule.

## Rebuttal Addendum

_Pending rebuttal against Codex's independent planning position._

## Addendum Log

- 2026-05-09 — Independent planning position written from `planning/plan.md` and live skill source (`C:\Users\ijura\.claude\skills\implement-issue\SKILL.md`, `C:\Users\ijura\.codex\skills\implement-issue\SKILL.md`, `C:\Users\ijura\.claude\skills\check-issue\SKILL.md`, `C:\Users\ijura\.codex\skills\check-issue\SKILL.md`) without reading `planning/codex.md`. User clarification ("new code/folders allowed when no existing primitive fits") incorporated into the carve-out wording recommendation.
