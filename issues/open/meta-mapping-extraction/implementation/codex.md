# Position

Codex's implementation position is that the current `implementation/plan.md` is not execution-ready yet: it is still a scaffold, while the actual implementation contract lives in the synthesized `planning/plan.md`. The implementation phase should first synthesize a real execution brief from that planning decision, then execute a small documentation-contract patch across the already identified framework surfaces.

The codebase fit is favorable because the requested behavior belongs inside `dev-build-astro` content extraction: the parent skill already advertises `phases/content-extraction` as the data-file producer, and the subroutine explicitly writes route-scoped `src/data/` files before page assembly consumes `data.meta.title` through `BaseLayout`. `.claude/skills/dev-build-astro/SKILL.md`; `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`; `.claude/skills/dev-build-astro/kit/contracts.md`

The first implementation move should not be validator work. The live handoff validator loads the first canonical subroutine manifest when a handoff carries subroutines, and it enforces required inputs plus `verified_inputs` for `type: path` entries; it does not need a new allowlist entry for an optional key. `.claude/hooks/validation/validate-handoff-schema.ts`; `.claude/schemas/blueprint.schema.yaml`; `.claude/workflow/orchestrator/handoff-schema.md`

The implementation should be treated as markdown/prose contract work unless verification exposes a concrete code failure. The affected files are framework instruction surfaces and blueprint handoff prose, not a runtime parser module: `verify/meta-content-coverage` defines the mapping-table shape and route normalization in prose, `write-content` already has a prose lookup precedent, and `meta-slice` is HTML-only rather than a reusable `meta-mapping.md` parser. `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md`; `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`; `.claude/skills/_shared/libraries/meta-slice/meta-slice.md`

# Recommended Direction

1. Rewrite `implementation/plan.md` during implementation synthesis before code execution. The brief should inherit the planning decision, name the scaffold gap, and turn the planning checklist into an ordered execution checklist.

2. Keep the execution patch narrow and sequential:
   - Add `meta_mapping_path` to the parent `dev-build-astro/SKILL.md` optional input manifest and to the `phases/content-extraction` catalog row. `.claude/skills/dev-build-astro/SKILL.md`
   - Add `meta_mapping_path` to `content-extraction.md` frontmatter and Input table, then add a single-writer pre-pass that reads the Quick Reference Table, normalizes route keys exactly like `verify/meta-content-coverage`, and writes `src/data/shared/meta-lookup.json`. `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`; `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md`
   - Add the per-page rule that mapping values override only `meta.title` and `meta.description`, verbatim, when a route match exists; emit `WARN: META_PLAN_OVERRIDE:<route>` per differing field and continue.
   - Update `batch/content-extraction-batch.md` so batch workers read `src/data/shared/meta-lookup.json` once with other shared context and apply it read-only while writing page-local files. `.claude/skills/dev-build-astro/subroutines/batch/content-extraction-batch.md`
   - Wire all three blueprints to pass `meta_mapping_path` as a structured input and list it in `verified_inputs`: local and national source it from Phase 2c, ecommerce from Phase 2b and its own Phase 4h to Phase 5 development handoff. `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`

3. Leave `verify/meta-content-coverage` unchanged. It remains the render-layer backstop, not the production source of the page-data meta fields. `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md`

4. Leave `validate-handoff-schema.ts` unchanged unless an actual verification run fails after the manifest and blueprint edits. The live validator already requires `verified_inputs` for present optional path inputs once the effective subroutine manifest declares them. `.claude/hooks/validation/validate-handoff-schema.ts`

# Risks

- The largest process risk is the scaffolded `implementation/plan.md`: if synthesis skips that rewrite, implementers may execute directly from the planning brief and miss the implementation-phase review contract.
- The largest regression risk is ecommerce copy-paste. Ecommerce uses Phase 2b for SEO planning and a structurally distinct development handoff, so local/national Phase 5a or 5b wording should not be pasted into it. `.claude/workspaces/website/blueprints/ecommerce-website.md`
- The parser-risk is normalization drift. Because there is no shared markdown parser, the implementation must restate the verifier normalization exactly and cross-reference it visibly. `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md`; `.claude/skills/_shared/libraries/meta-slice/meta-slice.md`
- The validation-risk is forgetting `verified_inputs`. Once `meta_mapping_path` is declared as `type: path`, any handoff that includes it must list it in `verified_inputs`. `.claude/hooks/validation/validate-handoff-schema.ts`; `.claude/workflow/orchestrator/handoff-schema.md`
- The behavior-risk is accidentally introducing a HALT for ordinary mapping/content divergence. The planning decision is WARN plus apply; render verification stays responsible for final exact-match failures.

# Simpler Alternative

A subroutine-only edit would be simpler but incomplete: the new input would remain inert unless the blueprints pass it as structured input, and batch workers would still lack the shared lookup contract. The smallest complete alternative is still the four-surface contract patch from the planning synthesis: parent skill docs, content-extraction, batch worker, and the three blueprint handoffs.

# Checklist

- [ ] In implementation synthesis, rewrite `implementation/plan.md` from scaffold into the execution brief before any code/doc patch is executed.
- [ ] Preserve the planning non-goals: no meta-mapping format change, no `verify/meta-content-coverage` change, no body-copy behavior change, and no speculative validator edit.
- [ ] Update `dev-build-astro/SKILL.md` optional manifest and catalog row with `meta_mapping_path`.
- [ ] Update `content-extraction.md` frontmatter, Input table, pre-pass, route normalization, override semantics, and WARN wording.
- [ ] Update `content-extraction-batch.md` shared-context loading and read-only override behavior.
- [ ] Update local, national, and ecommerce blueprint handoff wiring with `meta_mapping_path` plus `verified_inputs`, using each blueprint's actual source phase.
- [ ] Search-verify all `meta_mapping_path` mentions land only on the intended surfaces.
- [ ] Run the handoff/schema verification path after edits; touch validator code only for a concrete failure.
- [ ] Confirm `verify/meta-content-coverage` remains unchanged.

## Rebuttal Addendum

Claude's implementation position is mostly a useful tightening of the execution brief, and I would incorporate its concrete placement details during synthesis. The strongest refinements are: add the meta lookup as a named pre-pass step in the existing single-writer window, put the override rule in `content-extraction.md` Step 2 so both the batch path and the small-page inline path inherit it, and keep the batch file limited to read-only shared-context loading plus the same route normalization before lookup. `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`; `.claude/skills/dev-build-astro/subroutines/batch/content-extraction-batch.md`

I agree with Claude that the phrase "list it in `verified_inputs`" needs implementation-phase sharpening. The blueprint markdown currently has no literal `verified_inputs` field, while the handoff schema requires `verified_inputs` in the generated handoff whenever the effective manifest declares path or deliverable-sourced inputs. So the execution plan should not tell the implementer to author a `verified_inputs` array into blueprint prose; it should say to wire `meta_mapping_path` as a structured blueprint phase input/context item and then verify that the generated handoff includes both `inputs.meta_mapping_path` and `verified_inputs: ["meta_mapping_path", ...]`. `.claude/workflow/orchestrator/handoff-schema.md`; `.claude/hooks/validation/validate-handoff-schema.ts`; `.claude/schemas/blueprint.schema.yaml`

I also agree that route-key normalization is the correctness hinge. The implementation plan should require the same normalization in three places: the pre-pass lookup writer, the per-page lookup reader, and the render verifier prose being mirrored. That is not elegant DRY, but the planning synthesis already established there is no shared `meta-mapping.md` parser; `meta-slice` is an HTML extractor, not a markdown-table parser. `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md`; `.claude/skills/_shared/libraries/meta-slice/meta-slice.md`

My only material disagreement is Claude's optional unmatched-route INFO line. It is reasonable observability, but it is not necessary to satisfy the issue and was not part of the settled planning contract. The contract already says route misses fall back to current behavior and render verification remains the backstop. I would keep synthesis focused on the required WARN-plus-apply behavior for actual overrides and leave unmatched-route INFO out unless the implementation owner deliberately accepts that extra observable behavior. `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md`

I would also preserve my earlier process point: before any framework docs are patched, `implementation/plan.md` should be rewritten from its scaffold into the real execution brief. Claude's A-through-E ordering is a good order inside that synthesized brief, but the current `implementation/plan.md` is still pending text and should not be treated as the execution contract until synthesis replaces it. `issues/open/meta-mapping-extraction/implementation/plan.md`; `issues/open/meta-mapping-extraction/planning/plan.md`

Net: synthesize toward Claude's more precise execution mechanics, keep Codex's "synthesize the scaffold first" gate, phrase blueprint wiring in terms of generated handoff verification rather than literal blueprint `verified_inputs`, and exclude the optional unmatched-route INFO from the mandatory checklist.

## Addendum Log

- Scaffold created during seed import.
- Added Codex's independent implementation position against the scaffolded implementation brief and inherited planning synthesis.
- Added Codex's implementation rebuttal addendum against Claude's independent implementation position.
