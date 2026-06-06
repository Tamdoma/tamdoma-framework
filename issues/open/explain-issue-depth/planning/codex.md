# Position

The planning brief is directionally right: this is a shared under-specification in the two live `explain-issue/SKILL.md` bodies, not a variant-drift problem or an adapter problem. The fix should be a small contract edit that makes the three endorsed teaching moves mandatory while preserving the current skill structure and output shape.

The key planning decision is where to place each obligation so the skill gains reliability without becoming a second, longer version of itself. Skills are scoped as specialist workers that produce one class of deliverable, so the edit should strengthen the existing explanation deliverable rather than add new modes, new sections, or new tooling. `.claude/docs/llm-context.md`

The current skill already has natural homes for all three moves:

- `## Explanation Rules` is the right home for domain-primitive grounding because that section already governs how the explanation speaks to the reader.
- `## Default Output Shape` is the right home for the required worked example because that section already governs what the finished explanation contains.
- `## ASCII Mental Model Standard` is the right home for inline failure annotation because that section already governs diagram behavior.
- `## Quality Bar` should gain a compact final-check cluster for all three moves so the requirements are checked before finishing, not only stated earlier.

I would not edit `## Anchor Capture Format` for domain primitives. That section is specifically about pulling canonical framework definitions from configured grounding docs, while the requested gap is about non-framework, real-world concepts such as trackers, consent, orders, requests, or user actions. Keeping domain primitives in `## Explanation Rules` avoids mixing two different kinds of definition work. `C:\Users\ijura\.codex\skills\explain-issue\SKILL.md`

# Recommended Direction

Use a four-section additive patch:

1. Add one bullet to `## Explanation Rules` requiring the explanation to define the issue's non-framework domain primitives from zero before relying on them. The wording should distinguish domain primitives from framework jargon so it extends the existing "Define jargon" rule instead of repeating it. `C:\Users\ijura\.codex\skills\explain-issue\SKILL.md`
2. Add one bullet inside the "Within that structure" list under `## Default Output Shape` requiring at least one concrete end-to-end worked example. It should trace the smallest moving thing through the system and name the exact step where it fails.
3. Add one bullet to `## ASCII Mental Model Standard` requiring the runtime or "before" diagram to annotate the exact failure point inline when the issue is about a broken flow, ownership split, document flow, or process shape.
4. Add three concise `## Quality Bar` questions, one for each move, so a runner must verify that domain primitives, the worked example, and diagram failure markers are actually present before finishing.

The implementation should edit one `SKILL.md` copy, byte-copy the completed file to the other home, then verify parity with:

```powershell
git --no-pager diff --no-index -- C:\Users\ijura\.claude\skills\explain-issue\SKILL.md C:\Users\ijura\.codex\skills\explain-issue\SKILL.md
```

The expected parity result is empty output and exit code `0`. I prefer edit-one-then-copy over applying the same patch twice because this issue explicitly treats byte identity as an acceptance criterion, and a file copy makes drift less likely than two manual edits.

# Risks

The main risk is making the skill verbose by accident. The new rules should require the teaching moves, not prescribe long templates or add extra headings. The worked example can live inside the existing output sections; it does not need a new named section.

A second risk is blurring framework-term definitions with domain-term definitions. Framework terms should continue to come from configured grounding docs; domain primitives should be explained from first principles in plain language. The two obligations are related but not identical. `.claude/docs/llm-context.md`

A third risk is parity drift between the Claude and Codex skill homes. The current files are byte-identical by empty `git diff --no-index`, and the plan should keep that as a hard verification step rather than relying on visual comparison.

A smaller risk is over-testing the change. Re-running `explain-issue` on `consent-lifecycle-gap` is useful acceptance evidence, but the core verification is structural: both skill bodies contain the three required rules in the agreed existing sections and remain byte-identical.

# Simpler Alternative

The simplest acceptable alternative is to add only three bullets: one in `## Explanation Rules`, one in `## Default Output Shape`, and one in `## ASCII Mental Model Standard`, with no `## Quality Bar` changes.

I do not recommend that as the primary path because the current problem is not only missing guidance; it is missing a finish-time guarantee. The `## Quality Bar` already acts as the runner's final self-check, so adding a compact check there is the smallest useful enforcement layer.

# Checklist

## Planning decisions to synthesize

- [ ] Keep the fix surgical and additive: no new top-level sections, no section reordering, no output-shape rewrite.
- [ ] Place domain-primitive grounding in `## Explanation Rules`, not `## Anchor Capture Format`.
- [ ] Place the required worked example in `## Default Output Shape`.
- [ ] Place inline failure annotation in `## ASCII Mental Model Standard`.
- [ ] Add compact enforcement questions for all three moves to `## Quality Bar`.
- [ ] Use edit-one-then-copy as the byte-parity strategy.
- [ ] Verify parity with `git --no-pager diff --no-index -- C:\Users\ijura\.claude\skills\explain-issue\SKILL.md C:\Users\ijura\.codex\skills\explain-issue\SKILL.md`.
- [ ] Treat empty diff output as the parity acceptance signal.

## Implementation constraints to carry forward

- [ ] Do not edit `agents/openai.yaml`; it is an interface adapter, not the skill contract body.
- [ ] Do not add a parity guard, validator, helper script, or new framework tooling under this issue.
- [ ] Do not change other issue lifecycle skills.
- [ ] Do not duplicate the existing jargon rule; extend it to real-world domain primitives.
- [ ] Preserve the current `explain-issue` section order and default output order.
- [ ] Record the parity check in the implementation verification results.

## Rebuttal Addendum

Claude's position confirms the main Codex recommendation and strengthens the enforcement argument. I agree with Claude that the three moves should not live only as descriptive prose: each one needs a natural descriptive home plus a matching `## Quality Bar` check, because the current skill already uses `## Quality Bar` as the final reader-understanding gate. `C:\Users\ijura\.claude\skills\explain-issue\SKILL.md`

The only adjustment I would make is interpret Claude's "two places each" as an enforcement pattern, not as permission to create duplicate phrasing or new output structure. The implementation should keep the descriptive additions short, then use one-line Quality Bar questions that verify the same obligations without turning them into separate sections or a longer template. That preserves the planning brief's surgical constraint while still making the moves mandatory.

I also accept Claude's preference to edit the Claude copy first, then byte-copy the whole file to the Codex copy. Codex's independent position already preferred edit-one-then-copy over applying a manual patch twice; choosing the Claude copy as the source is consistent with Claude's live-surface read and keeps the two homes byte-identical by construction. The lifecycle docs treat skills as specialist workers with one class of deliverable, so this should remain a contract-strengthening edit to the existing `explain-issue` deliverable rather than a new mode, adapter change, or parity tool. `.claude/docs/llm-context.md`

There is no material disagreement to resolve in synthesis. The merged planning brief should choose the stronger shared path: domain primitives in `## Explanation Rules`, the worked example in `## Default Output Shape`, inline failure markers in `## ASCII Mental Model Standard`, three compact verification bullets in `## Quality Bar`, then edit-one-copy-copy-to-other and verify an empty `git --no-pager diff --no-index`.

### Second-Round Addendum

Claude's rebuttal-of-Codex usefully narrows the remaining details rather than reopening the decision. I accept Claude's concessions and would carry them into synthesis as explicit implementation constraints: use `git --no-pager diff --no-index` as the canonical byte-parity check on this Windows/PowerShell repo, record that `## Anchor Capture Format` is not a home for non-framework domain primitives, and keep the edit-one-then-copy strategy. `issues/.scripts/lifecycle.ts`

Claude's refinement on Move 3 is also better than my earlier wording. The live `## ASCII Mental Model Standard` already decides when a diagram is required, so the new inline-failure rule should not restate that trigger list. The cleanest rule is presence-scoped: when a runtime or before diagram is included, it must mark the exact failure point inline. That keeps the rule conditional without duplicating the existing diagram gate. `C:\Users\ijura\.claude\skills\explain-issue\SKILL.md`

The synthesis should therefore treat the second round as a tightening pass, not a new fork. The final planning decision remains the four-section additive patch: domain primitives in `## Explanation Rules`, worked example in `## Default Output Shape`, inline failure annotation in `## ASCII Mental Model Standard` using the presence-scoped wording above, and three one-line `## Quality Bar` checks. This preserves the skill's single explanation deliverable instead of adding a new mode or parallel contract. `.claude/docs/llm-context.md`

## Addendum Log

- 2026-06-06: Placeholder file created during seed import.
- 2026-06-06: Codex independent planning position added after reading the planning brief, configured grounding docs, lifecycle/config surfaces, the seed report, and both live `explain-issue/SKILL.md` copies without reading Claude's planning position.
- 2026-06-06: Codex rebuttal addendum added after reading the planning brief, Codex's independent position, Claude's independent position, configured grounding docs, lifecycle/config surfaces, and the live `explain-issue/SKILL.md` section layout.
- 2026-06-06: Codex second-round rebuttal addendum added after the operator explicitly requested a rebuttal-of-rebuttal pass and after reading Claude's rebuttal addendum.
