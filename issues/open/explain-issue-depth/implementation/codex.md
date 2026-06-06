# Position

Codex's implementation position is that this should remain a documentation-contract edit, not a new workflow, guard, or generated artifact. The planning synthesis already identified the live gap: `## Core Intent` says the skill should assume zero background, while the enforceable sections around `## Explanation Rules`, `## Default Output Shape`, `## ASCII Mental Model Standard`, and `## Quality Bar` do not yet require the three teaching moves that made the endorsed explanation work. `C:\Users\ijura\.claude\skills\explain-issue\SKILL.md`

The implementation should edit the Claude skill body first, then copy that exact file to the Codex skill body and verify byte parity with the planning-approved command. That matches the current install reality: this issue targets two agent-home copies of one logical skill, and they are currently byte-identical by empty `git --no-pager diff --no-index` output. `C:\Users\ijura\.claude\skills\explain-issue\SKILL.md` `C:\Users\ijura\.codex\skills\explain-issue\SKILL.md`

The repo-local issue lifecycle is already in `I-draft`, so the next durable step is implementation-consult completion, not execution. The lifecycle parser defines `I-draft` as the phase before implementation synthesis and only allows `I-draft -> I-synth` after both implementation consultants have substantive independent positions and rebuttal addendums. `issues/.scripts/lifecycle.ts`

# Recommended Direction

Use a surgical four-placement patch with exact insertion points:

1. In `## Explanation Rules`, add one bullet after the existing jargon rule:
   - `- Define the real-world domain primitives the issue depends on from zero before using them; keep this distinct from framework jargon definitions.`

2. In `## Default Output Shape`, add one bullet inside the `Within that structure:` list, after the first-principles bullet or just before the beginner-readability bullet:
   - `- Include at least one concrete end-to-end worked example that follows the smallest moving thing through the system and names the exact step where it fails.`

3. In `## ASCII Mental Model Standard`, add one bullet after the simple-labeling rule:
   - `- When a before or runtime diagram is included, mark the exact failure point inline.`

4. In `## Quality Bar`, add three distinct question bullets after the existing reader-checks:
   - `- What real-world domain concepts does the reader need before the framework terms make sense?`
   - `- Which concrete example shows the smallest moving thing failing end to end?`
   - `- Where does the diagram mark the exact failure point?`

Those insertions satisfy the planning decision without creating a new section, changing the default output order, or duplicating `## Anchor Capture Format`. The framework docs describe skills as specialist workers that produce one class of deliverable, so the edit should strengthen the existing explanation deliverable rather than split behavior into a parallel mode. `.claude/docs/llm-context.md` `.claude/docs/framework-overview.md`

Implementation sequence:

1. Edit `C:\Users\ijura\.claude\skills\explain-issue\SKILL.md`.
2. Copy the whole edited file to `C:\Users\ijura\.codex\skills\explain-issue\SKILL.md`.
3. Run `git --no-pager diff --no-index -- C:\Users\ijura\.claude\skills\explain-issue\SKILL.md C:\Users\ijura\.codex\skills\explain-issue\SKILL.md` and require empty output with exit code `0`.
4. Review the resulting diff against the Claude file to confirm all changes are additive and located only in the four agreed sections.

# Risks

- The main risk is over-wording: long bullets would make the skill harder to follow and would undercut the user's explicit surgical constraint.
- The second risk is accidental drift between the Claude and Codex copies if the same diff is hand-applied twice instead of copying one edited file wholesale.
- The third risk is duplicated semantics: the domain-primitive rule must not become another version of "Define jargon the first time it appears," and the inline-failure rule must not restate the existing diagram trigger.
- The fourth risk is scope creep into `agents/openai.yaml`; that file is only a thin interface stub and does not hold the skill body being repaired.

# Simpler Alternative

The only simpler acceptable alternative is to skip the three `## Quality Bar` bullets and add only the three descriptive rules. I do not recommend it because the planning synthesis deliberately treated quality-bar checks as enforcement, not duplication. The better small patch is still the four-placement patch above.

# Checklist

- [ ] Re-read the four target sections in `C:\Users\ijura\.claude\skills\explain-issue\SKILL.md` immediately before editing.
- [ ] Add the domain-primitive bullet under `## Explanation Rules`, adjacent to the existing jargon rule.
- [ ] Add the worked-example bullet under `## Default Output Shape` in the `Within that structure:` list.
- [ ] Add the inline-failure bullet under `## ASCII Mental Model Standard` rules, without duplicating the line that decides when diagrams are required.
- [ ] Add three distinct reader-check questions under `## Quality Bar`.
- [ ] Confirm no top-level heading was added, removed, renamed, or reordered.
- [ ] Confirm `## Anchor Capture Format` was not changed for domain primitives.
- [ ] Copy the edited Claude file wholesale to the Codex file.
- [ ] Verify byte parity with the planning-approved `git --no-pager diff --no-index` command.
- [ ] Inspect the final diff and confirm it is additive, section-local, and limited to both `explain-issue/SKILL.md` copies.

## Rebuttal Addendum

Claude's position is directionally correct and should carry significant weight in synthesis. The peer read the same live insertion points and treats the implementation as a wording-and-execution-order problem, not a design problem. That matches the planning synthesis and the live skill shape: the target sections already exist, the missing obligations are additive, and the current `## Core Intent` promise is stronger than the enforceable bullets that follow it. `C:\Users\ijura\.claude\skills\explain-issue\SKILL.md`

I agree with Claude on three implementation details that should be adopted:

1. Run a pre-edit byte-parity check before touching either file, not only a post-edit check. That proves the change preserves an already-identical two-home contract instead of accidentally overwriting prior drift. `C:\Users\ijura\.claude\skills\explain-issue\SKILL.md` `C:\Users\ijura\.codex\skills\explain-issue\SKILL.md`
2. Edit only the Claude copy, then byte-copy the whole file to the Codex copy. This is the lowest-drift path and fits the issue's byte-identical acceptance criterion.
3. Keep the worked-example rule as a content requirement with flexible placement inside existing output sections, not as a new heading. That preserves the fixed default section order while still making the example mandatory. `C:\Users\ijura\.claude\skills\explain-issue\SKILL.md`

My only rebuttal is against adopting Claude's proposed wording without a small synthesis pass. The Move 1 draft is accurate but a bit long, and its examples in parentheses risk making the rule feel tied to the current seed's domain examples rather than any issue's real-world primitives. The final implementation plan should keep Claude's distinction between framework jargon and domain primitives, but prefer compact wording closer to the planning contract:

- `Define the real-world, non-framework primitives the issue depends on from zero before relying on them; explain those domain concepts separately from framework jargon.`

The same tightening applies to the Move 2 and Move 3 bullets: Claude's direction is right, but the final text should stay short enough to match the surrounding skill bullets. The live section style is compact imperative guidance, and over-wording is the main remaining implementation risk. `C:\Users\ijura\.claude\skills\explain-issue\SKILL.md`

I also accept Claude's pre-edit parity and structural checks as required verification, but I would leave the optional `explain-issue` rerun as optional, not part of done. The issue's acceptance criteria require the contract text and byte parity; an additional sample rerun is useful confidence, but it should not become a blocker for this surgical documentation-contract edit. `issues\.scripts\lifecycle.ts`

Net: synthesize toward Claude's execution discipline, Codex's compact final wording, and the planning-approved four-placement patch. No new section, no `agents/openai.yaml`, no parity guard, no reopened placement debate.

## Addendum Log

- 2026-06-06: Placeholder file created during seed import.
- 2026-06-06: Codex independent implementation position added from `implementation/plan.md`, inherited `planning/plan.md`, live skill-body sections, and configured grounding surfaces, without reading the peer implementation file.
- 2026-06-06: Codex implementation rebuttal added against Claude's independent implementation position, accepting the execution order and narrowing the final wording preference.
