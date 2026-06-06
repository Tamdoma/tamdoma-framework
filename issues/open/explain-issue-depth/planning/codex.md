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

Pending rebuttal against Claude's independent planning position.

## Addendum Log

- 2026-06-06: Placeholder file created during seed import.
- 2026-06-06: Codex independent planning position added after reading the planning brief, configured grounding docs, lifecycle/config surfaces, the seed report, and both live `explain-issue/SKILL.md` copies without reading Claude's planning position.
