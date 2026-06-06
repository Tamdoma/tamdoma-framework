# Position

Codex recommends executing the Option Y reconciliation, but not the current implementation brief verbatim. The implementation brief still contains two stale instructions that conflict with the synthesized planning decision: it routes Phase 6 generation into `filled-prompt.md` `Dormant Overlay`, and it says to remove the 15-criterion weighted scale. The planning brief already corrected both points: always-on generation belongs in `angle-options.md` with framing support in `Anti-Index Steering`, and Phase 7 is a criteria-set swap with explicit runtime supersession, not removal of the 1-5 scoring scale. `issues/open/pr-angle-library/planning/plan.md`; `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/filled-prompt.md`; `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md`

The live codebase fit is otherwise straightforward. The target runtime-pack files are markdown templates with stable YAML frontmatter and body-level `<FILL>` placeholders, and `filled-prompt.schema.json` constrains the frontmatter rather than the body prose. The lowest-complexity implementation should therefore edit only body template content in `filled-prompt.md`, `angle-options.md`, and `selected-angle.md`, plus the provenance mapping in `INDEX.md`; it should not touch the blueprint, schemas, lifecycle hooks, `library-injection.ts`, `normalize.ts`, the source master prompt, or open leaf designs. `.claude/workspaces/seo/data-led-pr-campaign/README.md`; `.claude/workspaces/seo/data-led-pr-campaign/schemas/filled-prompt.schema.json`; `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/angle-options.md`; `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/selected-angle.md`

# Recommended Direction

Use implementation synthesis to update `implementation/plan.md` before execution so the ordered checklist matches the planning synthesis. The corrected execution contract should be:

1. Preserve all existing runtime artifact frontmatter and section headings.
2. Edit `angle-options.md` as the main always-on angle review surface.
3. Require at least five candidate angles, not three, because the library requires at least five pitchable cuts before approval. `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md`
4. For each candidate angle, require the library-derived fields: angle/headline, formula used, supporting data, target journalists, why journalists care, reader trigger, visual asset, client expert lens, caveat, risk, kill-rule result, weighted score, and lead/no-lead rationale. `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md`; `.claude/skills/_shared/libraries/digital-pr-angles/pr-angle-agent-checklist.md`
5. Add the extraction algorithm Steps A-E, human-unit conversion, F01-F25 formulas, and high-probability formulas to `angle-options.md`.
6. Add a scoped runtime instruction in `angle-options.md` that the library scorecard supersedes the referenced master prompt's Phase 7 criteria set during angle review, while preserving non-conflicting master-prompt guidance under the mold-don't-destroy rule. `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md`; `issues/open/pr-blueprint-phasing/source-pr-prompt.md`
7. Keep `filled-prompt.md` narrow: `Anti-Index Steering` gets framing-variety guidance that helps avoid over-indexing/ranking-only concepts, and `Dormant Overlay` gets only evidence-gated framing-diversity material that honors its dormant-by-default contract. `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/filled-prompt.md`
8. Edit `selected-angle.md` so the selected angle records the lead claim boundary, evidence requirements, rejected alternatives, and why the selected angle survives kill rules.
9. Correct `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md` so extraction Steps A-E map to `angle-options.md` plus the `Anti-Index Steering` framing slice, not to `Dormant Overlay`.

# Risks

- Highest risk: implementation follows the stale scaffold and parks always-on generation in `Dormant Overlay`, making the generation method dormant by default.
- Second risk: implementation phrases the Phase 7 change as deleting a 1-5 scale, which would be inaccurate because the library scorer also uses 1-5 weighted scoring.
- Third risk: the runtime supersession instruction becomes too broad and appears to override the entire referenced master prompt. It must supersede only the conflicting Phase 7 criteria set and leave non-conflicting master-prompt guidance active.
- Fourth risk: `angle-options.md` becomes a large pasted library dump rather than an operator-usable template. The body should encode the library method, but still read like a runtime artifact scaffold.

# Simpler Alternative

The only viable simplification is to implement the minimum reconciled template bodies now and leave richer examples for a later issue. That still requires the Phase 6 placement correction, the Phase 7 scoped supersession instruction, the five-plus-angle requirement, kill-rule survival, and the `INDEX.md` mapping fix. Anything less preserves the contradictory methodology the issue exists to remove.

# Checklist

- [ ] In synthesis, correct `implementation/plan.md` so it no longer routes always-on generation to `Dormant Overlay`.
- [ ] In synthesis, correct `implementation/plan.md` so it says criteria-set swap plus 80+ gate, not 1-5 scale removal.
- [ ] Preserve frontmatter in `filled-prompt.md`, `angle-options.md`, and `selected-angle.md`.
- [ ] Replace body placeholders in `angle-options.md` with the library-derived angle generation, formula, scorecard, kill-rule, and pick-menu scaffold.
- [ ] Add a scoped Phase 7 supersession instruction in `angle-options.md`.
- [ ] Keep `filled-prompt.md` to framing guidance: `Anti-Index Steering` always-on framing variety, `Dormant Overlay` evidence-gated dormant overlay only.
- [ ] Replace body placeholders in `selected-angle.md` with selected-claim, evidence, rejected-alternative, and kill-rule-survival expectations.
- [ ] Correct the Steps A-E mapping in `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md`.
- [ ] Verify no 15-criterion master-prompt scorer is echoed into runtime-pack surfaces.
- [ ] Verify no client-specific data is introduced.
- [ ] Run `bun issues/.scripts/lifecycle.ts --audit-bridge`.
- [ ] Run a frontmatter schema validation for `filled-prompt.md` against `schemas/filled-prompt.schema.json`, or explicitly record if no existing validator covers markdown-frontmatter extraction.
- [ ] Skip `bun run hooks:typecheck` unless a TypeScript file is touched.

## Rebuttal Addendum

Claude's independent implementation position is correct on the main execution shape: the current `implementation/plan.md` must be realigned before execution, because its Phase 6 and Phase 7 wording is stale against the synthesized planning brief. I agree with Claude that the implementation plan should stop routing always-on extraction Steps A-E into `filled-prompt.md` `Dormant Overlay`, and should stop describing Phase 7 as removal of a 1-5 weighted scale. The live templates confirm this is an additive body-template reconciliation, not a deletion pass: `angle-options.md` has placeholder option bodies and no scorer, `filled-prompt.md` has explicit `Anti-Index Steering` and `Dormant Overlay` placeholder contracts, and `filled-prompt.schema.json` constrains frontmatter rather than body prose. `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/angle-options.md`; `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/filled-prompt.md`; `.claude/workspaces/seo/data-led-pr-campaign/schemas/filled-prompt.schema.json`

The one place I would narrow Claude's recommendation is `Dormant Overlay`. Claude says to leave it untouched. That is safe against the worst failure mode, but it is slightly too conservative for the issue contract because the live surface already contains a `Dormant Overlay` body slot and the planning synthesis says to reserve it for evidence-gated framing-diversity material, not to abandon it. The synthesis should therefore phrase the target as: do not put generation, scoring, formulas, or always-on instructions in `Dormant Overlay`; if the implementation edits that slot at all, edit only enough to encode its dormant-by-default, evidence-gated framing-diversity boundary. This keeps Claude's safety concern intact while still satisfying the runtime-pack surface's own contract. `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/filled-prompt.md`; `issues/open/pr-angle-library/planning/plan.md`

I also agree with Claude that an explicit scorecard surface in `angle-options.md` is worth the small body-structure cost. My independent position warned against turning `angle-options.md` into a pasted library dump, but Claude's proposed distinction is the right one: the scorecard and scoped Phase 7 supersession are load-bearing enough to be hard to miss, while the kill-rule check can remain compact if the template stays readable. The implementation synthesis should preserve the frontmatter and avoid schema churn, but it does not need to forbid body headings if a scorecard heading makes the 80+ gate and supersession instruction clearer. `.claude/workspaces/seo/data-led-pr-campaign/schemas/runtime-artifact-header.schema.json`; `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md`

For verification, I would keep Claude's expected checks but avoid treating "frontmatter unchanged" as a substitute for validation. The execution plan should still run `bun issues/.scripts/lifecycle.ts --audit-bridge`, verify the runtime artifact headers through an available frontmatter/schema path or explicitly record that no repo validator exists, and grep for the two real regression signatures: the master prompt's 15-criterion scorer echoed into the runtime pack, and client-specific facts introduced into framework templates. `issues/.scripts/lifecycle.ts`; `.claude/workspaces/seo/data-led-pr-campaign/README.md`

Net: Claude and Codex are aligned on the critical path. The synthesis should take Claude's pre-flight realignment and explicit scorecard emphasis, keep Codex's tighter rule that `Dormant Overlay` may only contain dormant evidence-gated framing-diversity guidance, and then rewrite `implementation/plan.md` before any implementation begins.

## Addendum Log

- 2026-06-06: Initial independent Codex implementation position added; flagged stale implementation-brief wording and recommended the corrected Option Y execution lane.
- 2026-06-06: Implementation rebuttal addendum added; aligned with Claude on stale-brief correction and explicit scorecard placement, while narrowing the `Dormant Overlay` recommendation to dormant evidence-gated framing-diversity guidance only.
