# Position

Codex recommends implementing this leaf as a tightly scoped prose-only skill edit, but not directly from the current `implementation/plan.md` scaffold. The implementation synthesis should first rewrite that scaffold into a concrete execution contract that carries forward the synthesized planning checklist, because the live `implement-issue` runner explicitly stops when an implementation plan is too vague to execute safely. `C:/Users/ijura/.codex/skills/implement-issue/SKILL.md`

The implementation should treat the planning decision as authoritative: all eleven approved techniques land, the mirror contract binds, lifecycle scripts and locked templates stay untouched, and every edit should be an in-place addition or reshape inside existing sections. The codebase already establishes `SKILL.md` as the right home for skill-wide behavior, so no new subroutine, schema, script, or template surface is needed for this leaf. `.claude/workflow/skill-shape-contract.md`

The highest-risk part is `consult-issue`, because items 1, 2, 4, and 5 all touch the same dense planning grill paragraph plus termination wording. I would implement those as one coherent rewrite of the affected prose, preserving the existing default-off trigger, category-batched `request_user_input`/`AskUserQuestion` delivery, free-text escape, recommended-option-first rule, and no-new-subheading constraint. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`; `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`

For the remaining surfaces, the host shapes are small and clear: `implement-issue` already has exactly one material-deviation sentence in `## Editing Standard`; `explain-issue` already has a default output shape and beginner-safe explanation rules but no quiz mode; `broadcast-issue` already has a compact `## Message Rules` section with a sub-200-character summary contract and `whats_new` bullets. Those existing homes should be reshaped or extended instead of adding parallel sections. `C:/Users/ijura/.codex/skills/implement-issue/SKILL.md`; `C:/Users/ijura/.codex/skills/explain-issue/SKILL.md`; `C:/Users/ijura/.codex/skills/broadcast-issue/SKILL.md`

# Recommended Direction

Implementation synthesis should turn the current placeholder implementation brief into a four-workstream execution plan:

1. `consult-issue` pair first: edit `.claude` and `.codex` together, or edit one then immediately apply the documented role swap. Keep the gate additions bundled: architecture-weighted ordering, blindspot pass with live-surface fence, reference-anchored options, and quadrant-aware termination. Put the assumption-ledger tags exactly once near the binding planning-rewrite rules, add volatile-decisions-first to the checklist quality bar, and add synthesis-residue language to the synthesis rules.
2. `implement-issue` pair second: reshape the existing material-deviation sentence in place into the tagged convention. The new wording should preserve the current obligation to record material deviations in the implementation plan, add the conservative-choice rule, require one tagged addendum-log line, and say check-issue consumes those entries. It should not create a second deviation rule.
3. `explain-issue` pair third: add opt-in quiz mode as an operator self-check before merge approval. The text should make clear that this is output-only and not a lifecycle gate.
4. `broadcast-issue` pair last: add one sentence to `## Message Rules` telling the broadcast to lead with the outcome and unknowns found-and-resolved. If that cannot stay one sentence, implementation should record a deferral instead of expanding the surface.

The verification plan should be document-focused: compare each mirror pair after normalizing the documented Claude/Codex role and path swaps, grep for forbidden regressions (`self-rate`, per-question delivery language, new lifecycle fields, new payload fields), confirm locked template blocks and the five consequence surfaces were not changed, and re-run a scoped diff review with `git --no-pager diff`.

# Risks

The current implementation brief is not executable. If implementation runs before synthesis rewrites it, the active `implement-issue` Start Gate would correctly treat the plan as too vague and route back to consult. `C:/Users/ijura/.codex/skills/implement-issue/SKILL.md`

The main regression risk is accidental workflow drift in the grill gate. The implementation must preserve batched delivery and default-off activation while adding blindspot and ordering guidance; changing those mechanics would violate the planning non-goals.

The second risk is duplicated instruction. The quality standards favor one term per concept and single-source wording, so the assumption-ledger vocabulary and deviation-log rule should each be stated once in their binding home, with cross-reference wording only where needed. `.claude/docs/quality-standards.md`

The third risk is mirror skew. Since these are global mirrored skills outside the repo tree, verification must inspect both `C:/Users/ijura/.claude/skills/...` and `C:/Users/ijura/.codex/skills/...`, not only the checked-out issue artifact.

# Simpler Alternative

The simplest safe variant is to skip no approved item, but keep every item to the smallest existing home:

- one integrated consult-gate rewrite plus three small consult-rule additions
- one implement-issue sentence reshape
- one explain-issue opt-in mode paragraph or compact rule block
- one broadcast message-rule sentence

That alternative still satisfies the planning decision while avoiding new files, new modes beyond the opt-in quiz phrase, new scripts, new schema fields, and new lifecycle semantics.

# Checklist

- [ ] Rewrite `implementation/plan.md` during synthesis before execution; carry forward the planning decision and replace all `Pending planning synthesis` placeholders.
- [ ] Confirm `polish-issue-lifecycle` remains at `D-merge` before execution.
- [ ] Confirm the already-landed beginner-first grill sentence remains present in both mirrors before editing.
- [ ] Edit `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` and `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md` with one coherent gate rewrite.
- [ ] Add consult assumption-ledger, volatile-decisions-first, and synthesis-residue wording in their binding host sections.
- [ ] Reshape the existing `implement-issue` deviation sentence in both mirrors; verify exactly one deviation rule remains.
- [ ] Add explain-issue quiz mode in both mirrors as an opt-in self-check, not a lifecycle gate.
- [ ] Add item 11 to broadcast-issue as one `## Message Rules` sentence, or record a deferral if one sentence proves impossible.
- [ ] Verify mirror parity with documented role/path swaps only.
- [ ] Verify no locked template, forbidden-term scan list, consequence-surface list, lifecycle state field, CLI verb, or repo `issues/.scripts/` file changed.
- [ ] Verify no per-question loop, design-tree walking, operator self-rating, new broadcast payload field, or extra broadcast logging was introduced.
- [ ] Review final changes with `git --no-pager diff`.

## Rebuttal Addendum

Claude's independent implementation position is directionally right and should materially shape synthesis. Its strongest contribution is turning my broader four-workstream plan into a safer execution cadence: edit and verify one skill pair at a time, not all `.claude` files first and all `.codex` mirrors afterward. That is a better fit for the mirror-risk profile because each pair can be normalized before the next surface is touched. `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`; `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

I also accept Claude's concrete placement map with one refinement. `## Plan Editing Rule` is the best single home for the assumption-ledger tags because it binds every `plan.md` update, while `## Synthesis Rule` should only cross-reference unresolved or single-read claims as residual risk. That matches the quality-standard preference for one term per concept and avoids restating the ledger in multiple rule sections. `.claude/docs/quality-standards.md`

My main pushback is against Claude's Step 0 wording: "If the pair is already dirty, stop and report." The safer implementation contract is not an unconditional stop; it is "inspect the scoped dirt, identify whether it is expected issue work or unrelated drift, then stop only when the existing changes make a mirror-safe edit impossible." This repo's workflow explicitly allows already-landed edits such as the beginner-first sentence, and the implementer should work with relevant existing changes instead of treating any dirt as a blocker. The synthesis plan should require a pre-edit scoped diff and a reconciliation note, not a blanket halt.

I would also soften "draft against the `.claude` copy first" from a rule into an allowed default. The real invariant is pairwise parity after documented Claude/Codex role swaps; editing `.claude` first is convenient, but synthesis should not make `.claude` textual primacy part of the issue contract. The contract should say to edit one mirror, immediately role-swap-apply the same change to the other, and verify the pair before moving on. `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`; `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

Finally, Claude's target map reinforces my earlier warning that the current `implementation/plan.md` scaffold is not executable. Synthesis should merge our positions by rewriting that placeholder into a concrete execution plan before any implement-issue run, with Claude's per-skill cadence, frozen-sentence byte checks, and exact placement map folded in. `C:/Users/ijura/.codex/skills/implement-issue/SKILL.md`

## Addendum Log

- Scaffold created at leaf materialization (2026-07-05); no Codex pass has run yet.
- Codex independent implementation position written 2026-07-05 from `implementation/plan.md`, sibling `planning/plan.md`, configured grounding, and live skill surfaces only; implementation peer file not read.
- Codex implementation rebuttal written 2026-07-05 from Claude's independent implementation position only; Claude's rebuttal addendum was not read.
