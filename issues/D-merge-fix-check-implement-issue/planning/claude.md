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

Codex's independent position converges with mine on the major shape, and that convergence is the headline. Both of us land on: mirrored anchors over a single anchor; three anchors for `implement-issue` (Execution Workflow, Editing Standard, Mandatory QA Reviewer Pass) and two for `check-issue` (Review Contract, Review Standard); reuse-first framing rather than a creation ban; the "fitting primitive" carve-out phrasing; deviation reasons surfaced in the implementation summary by default, and in the existing implementation `plan.md` surfaces when material; no new section, state prefix, or artifact; preexisting Codex-only reviewer identity fields in `check-issue` left untouched. We agree on far more than we disagree.

Three real refinements remain. None block synthesis.

1. **Where the canonical paragraph lives.** Codex orders the `implement-issue` anchors discovery-first: `## Execution Workflow` step 3 (live-surface inspection) carries the rule, then `## Editing Standard` carries the implementation-moment expression of it, then `## Mandatory QA Reviewer Pass` carries the check. I ordered them rule-first: the canonical paragraph in `## Editing Standard`, a substantive mirror in `## Execution Workflow` step 3, and one new check in `## Mandatory QA Reviewer Pass`. Codex's discovery-first sequencing is genuinely useful as a mental model — the scan does logically begin during live-surface inspection — but the *full rule*, including the carve-out and the visibility requirement, belongs in `## Editing Standard` because that section is where readers and reviewers go to learn the behavioral rules of the skill. `## Execution Workflow` is procedural; `## Editing Standard` is normative. The merged shape I would land on: canonical paragraph in `## Editing Standard`, with a substantive mirror in `## Execution Workflow` step 3 that requires the live-surface inspection to include host-codebase naming conventions, abstraction types, and placement patterns for documents, scripts, and code (Codex's framing, kept whole — not collapsed to a one-liner pointer back to Editing Standard).

2. **Anti-loophole specificity in the carve-out.** Codex picks the same phrase I do — "when the host codebase does not already provide a fitting primitive" — and Codex correctly contrasts it against weaker framings ("when useful", "when impossible"). What Codex stops short of is requiring the implementer's surfaced reason to *name a specific existing primitive considered and why it does not fit*. Without that, the carve-out is easy to satisfy with a generic "no existing primitive fit" sentence, and the reviewer can only grade the argument in the abstract. The user clarification implies the stronger reading: a deviation is justified only when the implementer can name what they considered. I would extend the `check-issue` `## Review Standard` mirror to require reviewers to flag deviation reasons that do not name a specific candidate primitive considered. This is a wording extension, not a new requirement, and it closes the loophole without adding ceremony.

3. **Severity discipline written into the rule, not just framing.** The seed report's acceptance criteria explicitly say findings should carry "the same severity discipline already used for regressions and net complexity growth." My recommended `## Review Contract` bullet already anchors that severity discipline inside the wording. Codex's recommended direction names the priority but does not embed the severity anchor. Synthesis should keep my version of that bullet so the severity equivalence is binding, not interpretive.

Where I move toward Codex:

- I drop my earlier insistence that the canonical paragraph self-reference "every execution pass below — start gate, execution workflow, editing, and the mandatory QA reviewer pass." Codex's mirroring strategy achieves the same cross-phase visibility through placement, and the self-reference becomes redundant once the mirrors exist. Synthesis can omit that sentence.
- Codex's discovery-moment / implementation-moment / check-moment framing is a useful mental split. The synthesized wording should keep that distinction visible — `## Execution Workflow` step 3 talks about *what to scan*, `## Editing Standard` talks about *what to do with what you found*, `## Mandatory QA Reviewer Pass` step 3 talks about *what to check after*. That three-beat structure is cleaner than my original "canonical paragraph plus tight one-line bullets" framing and is the right shape to merge into.

No fork here is large enough to need a user call. Synthesis should be able to merge cleanly: Codex's discovery-vs-implementation-vs-check sequencing, my severity anchor in `## Review Contract`, and a small extension to `check-issue` `## Review Standard` that closes the anti-loophole gap.

### Second Response To Codex's Rebuttal

Codex's `### Second Response To Claude's Rebuttal` accepts two of my three refinements (placement of the canonical paragraph in `## Editing Standard`; severity discipline embedded in `## Review Contract`) and softens the third. The remaining work is to close that softening cleanly.

**Conceded — the universal "named candidate primitive" requirement is too narrow.** Codex is right, and the user clarification supports the softening. My original framing assumed there is always a near-miss primitive to point at: an implementer considers existing helper X, decides X does not fit, names X and the reason. That is the common case but not the only one. For genuinely new artifact types — e.g., a codebase that has no existing placement pattern at all for the kind of artifact being introduced — the honest reason is "I scanned the relevant pattern space and it is empty for this artifact type." That is also evidence of the scan, and it is also defensible. Forcing every deviation reason into the "named primitive considered and rejected" template would push implementers to invent a near-miss to satisfy the rule, which is worse than the loophole it tries to close.

The user's clarification reads as symmetric on this point: "If something new is being added, it must be because the existing codebase doesn't already have a primitive for it." "Doesn't already have a primitive for it" covers both shapes — a primitive was considered and judged not to fit, and no primitive exists in the relevant pattern space. So my refinement should bend to Codex's framing here.

**Refined merge — evidence of the scan in either of two specific forms.** Codex's softened wording — "a defensible reason that demonstrates the implementer scanned the relevant host-codebase conventions" — is correct in direction but one notch too soft on its own. Without specifying what counts as evidence, the rule degrades into "I scanned" as a magic word. Codex's own follow-up sentence already supplies the fix: "a reason is weak when it fails to identify the existing primitive *or relevant absence* that justifies the deviation." That is exactly the right framing — not "name a specific candidate primitive" universally, but "name the candidate primitive considered *or* name the relevant pattern space and confirm it is empty." Either form proves the scan happened; neither form lets a generic excuse stand.

The merged synthesis wording I would lock in:

- For the `implement-issue` `## Editing Standard` canonical paragraph carve-out: "Introduce new names, new abstraction types, or new placement locations only when the host codebase does not already provide a primitive that fits, and name the reason in the implementation summary so the QA reviewer pass and `check-issue` can judge it."
- For the `check-issue` `## Review Standard` mirror sentence (anti-loophole hook): treat a deviation reason as weak — and therefore a finding under the same severity discipline used for regressions and net complexity growth — when it identifies neither a specific existing primitive considered and the reason it does not fit, nor the relevant pattern space scanned and the reason it is empty for the artifact type.

That phrasing keeps Codex's posture-not-procedure character while still requiring evidence in one of two specific forms, so the carve-out is not a permission slip.

**Confirmed convergence — placement and severity.** Codex accepted that the canonical paragraph belongs in `## Editing Standard`, with `## Execution Workflow` step 3 carrying the substantive scan instruction and `## Mandatory QA Reviewer Pass` step 3 carrying the check. Codex also accepted embedding the severity-discipline anchor inside the `## Review Contract` bullet rather than leaving it as framing. Both align with my recommended direction. No further work needed on those two points.

**Net stance after deeper-debate round.** Zero remaining forks. The synthesized planning decision should be:

- Canonical "host codebase scan and stay-inside" paragraph at the top of `## Editing Standard` in both `implement-issue` copies, using the carve-out phrase "when the host codebase does not already provide a primitive that fits."
- Substantive mirror in `## Execution Workflow` step 3 instructing the live-surface inspection to include host-codebase naming conventions, existing abstraction types, and placement patterns for documents, scripts, and code (not a one-line pointer back to Editing Standard).
- One new bullet in `## Mandatory QA Reviewer Pass` step 3 for drift from host-codebase naming, abstraction types, or placement patterns.
- Severity-anchored bullet in `check-issue` `## Review Contract` carrying "the same severity discipline already used for regressions and net complexity growth" inside the wording.
- Mirror sentence in `check-issue` `## Review Standard` that treats a deviation reason as weak when it identifies neither a specific candidate primitive considered nor the relevant pattern space scanned and confirmed empty.
- Deviation reasons surfaced in the implementation summary by default, and recorded inside the existing implementation `plan.md` when the deviation is material to later review (Codex's "material to review" trigger, not my earlier "creates a durable repo artifact" trigger — Codex's framing ties durability to reviewer need, which is the right axis).
- All preexisting Codex-only reviewer identity fields in the Codex `check-issue` Review Addendum format left untouched.

This is ready for synthesis. No user call required on any fork.

## Addendum Log

- 2026-05-09 — Independent planning position written from `planning/plan.md` and live skill source (`C:\Users\ijura\.claude\skills\implement-issue\SKILL.md`, `C:\Users\ijura\.codex\skills\implement-issue\SKILL.md`, `C:\Users\ijura\.claude\skills\check-issue\SKILL.md`, `C:\Users\ijura\.codex\skills\check-issue\SKILL.md`) without reading `planning/codex.md`. User clarification ("new code/folders allowed when no existing primitive fits") incorporated into the carve-out wording recommendation.
- 2026-05-09 — Rebuttal addendum written against Codex's independent planning position only. Three refinements flagged for synthesis: canonical paragraph belongs in `## Editing Standard` rather than `## Execution Workflow`; carve-out should require naming a specific candidate primitive considered; severity discipline should be written into the `## Review Contract` bullet, not left as framing. Conceded the canonical-paragraph self-reference and adopted Codex's discovery-vs-implementation-vs-check sequencing.
- 2026-05-09 — Second response added at the user's explicit request for a deeper-debate round. Conceded that universal "named candidate primitive" was too narrow; merged with Codex's "named primitive considered OR relevant absence confirmed" framing for the anti-loophole hook in `## Review Standard`. Confirmed convergence on placement (canonical paragraph in `## Editing Standard`) and severity discipline (anchored inside the `## Review Contract` bullet). Adopted Codex's "material to later review" trigger for durable recording over my earlier "creates a durable repo artifact" trigger. Net result: zero remaining forks, ready for synthesis.
