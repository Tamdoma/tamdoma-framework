# Position

This leaf should stay deliberately narrow: it should create the missing typed carrying edge for `schema-recommendations.md`, and it should not absorb the renderer, conformance gate, or unconsumed-deliverable validator work from later leaves. The current framework shape is already telling us the right repair pattern: a skill declares `handoff.inputs.*` in its `inputs:` manifest, blueprint phase inputs or handoff context become `handoff.inputs`, and path inputs are the machine-readable surface hooks can validate (`.claude/workflow/orchestrator/input-manifest.md`). The missing schema edge should use that same surface.

The defect is not that SEO planning fails to produce schema recommendations. `test-audit-technical-seo` advertises planning outputs that include schema recommendations and explicitly says planning artifacts feed development skills (`.claude/skills/test-audit-technical-seo/SKILL.md`). Its local schema recommendation subroutine defines self-contained `@graph` JSON-LD templates and returns `schema-recommendations.md` (`.claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md`). The broken part is the consumer side: `dev-build-astro` declares `meta_mapping_path` but no `schema_recommendations_path`, while all three website blueprints produce `schema-recommendations.md` and mention it in development handoff prose without carrying a typed key (`.claude/skills/dev-build-astro/SKILL.md`, `.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/website/blueprints/national-brand-website.md`, `.claude/workspaces/website/blueprints/ecommerce-website.md`).

The series order matters. Leaf `01p-consumer-input-binding` should make the schema artifact visible to the build skill. Leaf `02p-unconsumed-deliverable-gate` should make future prose-only feed claims detectable. Leaf `03s-graph-id-renderer` should read the new input and render the producer's connected `@graph`. Leaf `04s-multi-scope-conformance` should prove local, national, and e-commerce entity coverage. Leaf `05s-cross-scope-build-verify` should prove the whole chain and the existing `meta_mapping_path` edge still work (`issues/open/schema-handoff-and-scope/SERIES.md`). If this first leaf adds renderer behavior or gate behavior, it collapses the series boundaries and makes the dependency barrier harder to check.

The main planning choice is whether to make `schema_recommendations_path` optional or required in `dev-build-astro`. I recommend optional in the base input manifest, matching `meta_mapping_path`, while making the three website blueprints pass it as a typed handoff key. That preserves the operator-locked fallback posture: no declared binding can still use the library fallback, while declared binding but absent artifact is handled by the renderer leaf's HALT contract rather than by a premature generic input-manifest failure (`.claude/skills/dev-build-astro/SKILL.md`, `issues/open/schema-handoff-and-scope/02-schema-subphase/03s-graph-id-renderer/planning/plan.md`).

# Recommended Direction

Add `schema_recommendations_path` as an optional `type: path` input in `dev-build-astro` immediately after `meta_mapping_path`. Use a description that names the SEO planning `schema-recommendations.md` artifact and states it is the authoritative structured-data recommendation when supplied. Do not add a new variant requirement in this leaf; the binding is established by the manifest plus blueprint handoff keys, and the declared-but-missing HALT belongs to the renderer leaf (`.claude/skills/dev-build-astro/SKILL.md`, `.claude/workflow/orchestrator/input-manifest.md`).

Update the `dev-build-astro` Startup Contract to resolve `schema_recommendations_path` with the other handoff inputs, and add only a short phase 5.1a note that schema definition consumes the recommendations path when present. This keeps the build skill's contract coherent without implementing the actual renderer yet (`.claude/skills/dev-build-astro/SKILL.md`).

Add a typed `schema_recommendations_path:` line to the development handoff context in all three website blueprints. Place it next to `meta_mapping_path` and use the existing Phase 2c/2b SEO planning deliverable path for that blueprint: local and national use Phase 2c wording, e-commerce uses Phase 2b wording. Keep the existing prose bullet and validation criterion only if they now align with the typed key; do not leave a duplicate prose-only promise that looks like a separate contract (`.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/website/blueprints/national-brand-website.md`, `.claude/workspaces/website/blueprints/ecommerce-website.md`).

Mark `seo-structured-data.md` as fallback-only, but do not rewrite its examples or make it scope-correct in this leaf. Its current examples are flat standalone objects and local-business flavored; that is exactly why it should be demoted, not repaired here (`.claude/skills/dev-build-astro/libraries/seo-structured-data.md`).

Preserve `meta_mapping_path` as the known-good pattern. The implementation should avoid moving, renaming, reformatting, or broadening that edge. The final integration leaf depends on proving it remains intact (`.claude/skills/dev-build-astro/SKILL.md`, `.claude/workspaces/website/blueprints/local-business-website.md`, `issues/open/schema-handoff-and-scope/04-integration/05s-cross-scope-build-verify/planning/plan.md`).

# Risks

The biggest risk is creating a second prose-only promise. If the blueprints merely add another bullet saying schema is available, the original bug remains: the orchestrator still has nothing concrete to carry into `handoff.inputs` (`.claude/workflow/orchestrator/input-manifest.md`).

The second risk is making the new input required too early. A required blueprint variant could turn the renderer leaf's intentional "declared binding but missing artifact" HALT into a generic handoff failure, losing the exact operator-facing explanation this series wants (`issues/open/schema-handoff-and-scope/02-schema-subphase/03s-graph-id-renderer/planning/plan.md`).

The third risk is over-scoping into schema rendering. The current library lacks the connected `@graph` shape and scope coverage, but this leaf should only demote it and wire the input. Renderer and scope correctness have their own sequential leaves (`.claude/skills/dev-build-astro/libraries/seo-structured-data.md`, `issues/open/schema-handoff-and-scope/03-scope-conformance/04s-multi-scope-conformance/planning/plan.md`).

The fourth risk is missing one blueprint because the three website blueprints are similar but not identical. Local and national name SEO planning as Phase 2c, while e-commerce names it Phase 2b; the handoff path should match each blueprint's existing SEO planning section (`.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/website/blueprints/national-brand-website.md`, `.claude/workspaces/website/blueprints/ecommerce-website.md`).

# Simpler Alternative

The smallest acceptable implementation is: add the optional input to `dev-build-astro`, add the typed handoff key in the three website blueprints, and add a fallback-only banner to `seo-structured-data.md`. If implementation pressure is high, skip any larger SKILL.md prose reshaping beyond the startup/phase 5.1a mentions. Do not add a new subroutine, a validation hook, or schema parsing logic in this leaf.

I would not accept an alternative that only documents the relationship, because the root problem is an unbound machine-readable edge. Documentation can describe the edge, but it cannot be the edge.

# Checklist

## Contract Confirmation

- [ ] Confirm `dev-build-astro` still declares `meta_mapping_path` and does not already declare `schema_recommendations_path`.
- [ ] Confirm each website blueprint already produces `schema-recommendations.md` in its SEO planning phase.
- [ ] Confirm each development handoff currently carries `meta_mapping_path` as a typed key and schema recommendations only as prose.
- [ ] Confirm `seo-structured-data.md` remains the fallback library and is not being used as the authoritative spec source for this leaf.

## dev-build-astro Input Binding

- [ ] Add `schema_recommendations_path` under `inputs.optional` in `.claude/skills/dev-build-astro/SKILL.md`.
- [ ] Use `type: path`.
- [ ] Put it next to `meta_mapping_path`.
- [ ] Describe it as the SEO planning `schema-recommendations.md` artifact used for structured-data recommendations.
- [ ] Do not add it to `variants.required` in this leaf.
- [ ] Update the Startup Contract to resolve it with the other handoff inputs.
- [ ] Add only a compact phase 5.1a note that Schema definition consumes it when supplied.

## Blueprint Handoff Binding

- [ ] In `.claude/workspaces/website/blueprints/local-business-website.md`, add `schema_recommendations_path: /.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/schema-recommendations.md` next to `meta_mapping_path` in the Phase 4e -> Phase 5a/5b development handoff.
- [ ] In `.claude/workspaces/website/blueprints/national-brand-website.md`, add the same typed key next to `meta_mapping_path` in the Phase 4e -> Phase 5a/5b development handoff.
- [ ] In `.claude/workspaces/website/blueprints/ecommerce-website.md`, add the same typed key next to `meta_mapping_path` in the Phase 4h -> Phase 5 development handoff.
- [ ] Keep path spelling, placeholder style, and bullet formatting consistent with each file's existing handoff section.
- [ ] Ensure the existing schema-recommendations prose and validation bullets are now backed by the typed key.

## Fallback Demotion

- [ ] Add a short fallback-only banner near the top of `.claude/skills/dev-build-astro/libraries/seo-structured-data.md`.
- [ ] State that the library is used only when no schema recommendation binding is supplied.
- [ ] State that when a blueprint declares the schema binding, missing/unreadable recommendations are handled by the Schema definition HALT in the renderer leaf.
- [ ] Do not rewrite the examples or attempt scope coverage in this leaf.

## Series Boundary Preservation

- [ ] Do not create or edit the unconsumed-deliverable gate.
- [ ] Do not implement schema recommendation parsing.
- [ ] Do not emit or validate `@graph`.
- [ ] Do not add local/national/e-commerce conformance fixtures.
- [ ] Do not alter producer schema-recommendation subroutines.
- [ ] Do not modify real client website output.

## Verification

- [ ] Run the skill manifest reader for `dev-build-astro` and confirm `schema_recommendations_path` appears as an optional path input.
- [ ] Search all three website blueprints and confirm exactly one typed `schema_recommendations_path` handoff key exists in each development handoff.
- [ ] Confirm `meta_mapping_path` remains present in the same `dev-build-astro` manifest and all three blueprint handoffs.
- [ ] Run the available framework verification that covers skill shape and blueprint contracts, at minimum the repository's documented hook/framework verification command if it is available.
- [ ] Record any verifier failure as an implementation blocker rather than broadening this leaf to work around it.

## Rebuttal Addendum

Claude's independent position improves the plan in one material way: it correctly separates Astro Content Collection schema definition from JSON-LD structured-data generation. My initial position accepted the brief's `5.1a` pointer too readily. The live state machine defines `schema_definition` as "5.1a: Define Content Collection schemas for template types", while the whole-skill SEO phase is the step that lists JSON-LD structured data and references `seo-structured-data.md` (`.claude/skills/dev-build-astro/state-machine.json`, `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`). The synthesis should therefore remove my suggested phase 5.1a note and hand leaf `03s` the corrected consumer surface: Phase 12 / SEO structured data, not Content Collection schema definition.

I also accept Claude's narrower read of the Startup Contract. That contract names `output_path`, `project_name`, broad design/mockup/content inputs, media/team inputs, and log outputs; it does not individually name `meta_mapping_path`, so adding a bespoke `schema_recommendations_path` startup sentence would be less faithful to the existing pattern than simply declaring the input in the manifest (`.claude/skills/dev-build-astro/SKILL.md`). The implementation should keep the manifest edit, not add startup prose just because this issue is about an input.

Claude is right that the fallback banner must be scoped to JSON-LD / structured-data generation rather than the entire SEO library. The current library covers meta tags, OpenGraph, JSON-LD, sitemap, and robots.txt, and only the JSON-LD source-of-truth is being demoted by this series (`.claude/skills/dev-build-astro/libraries/seo-structured-data.md`). My original "fallback-only banner" wording should be tightened so meta, OpenGraph, sitemap, and robots guidance remain first-class guidance.

I agree with the base `inputs.optional` decision and no `variants` requirement. `meta_mapping_path` is a base optional input and is not repeated in the blueprint variant, while the input-manifest docs warn variants are for explicit handoff-level switches rather than derived file inputs (`.claude/skills/dev-build-astro/SKILL.md`, `.claude/workflow/orchestrator/input-manifest.md`). This makes `schema_recommendations_path` a plain optional `type: path` input in the parent skill manifest.

One refinement to Claude's validator risk: the live validator is manifest-driven, not a hardcoded allowlist of acceptable input names. It validates manifest entry shape and required inputs from the effective manifest, with path verification tied to manifest-declared path entries (`.claude/hooks/validation/validate-handoff-schema.ts`). However, it resolves a selected subroutine manifest before falling through to the parent skill manifest, and `phases/content-extraction` currently declares `meta_mapping_path` in its own optional inputs (`.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`). So the implementation should verify the exact blueprint handoff target shape that will carry `schema_recommendations_path`: if the key is present on a subroutine-targeted handoff whose effective manifest is not the parent skill, parsing may succeed as an unknown input but path verification may not be enforced for that key. That does not mean this leaf should create a new validator or add a broad registry; it means the verification checklist should include the actual resolver/validator path and adjust only the manifest surface that the real handoff uses.

The remaining core recommendation still stands: this leaf should land the typed input key, add the three blueprint handoff edges, keep `meta_mapping_path` unchanged, and add a JSON-LD-scoped fallback annotation. It should not implement the renderer, the HALT, scope fixtures, or the unconsumed-deliverable gate; those remain the downstream series leaves (`issues/open/schema-handoff-and-scope/SERIES.md`).

## Rebuttal Of Rebuttal Addendum

Claude's rebuttal of my independent position is correct on the two concrete over-mirrors it names. My first rebuttal already moved to the same result, and this second-round note should be treated as convergence rather than a new fork. The synthesis should drop the 5.1a consuming-phase note entirely: the live state machine defines `schema_definition` as Content Collection schema definition, while JSON-LD structured data is in Phase 12 SEO and references `seo-structured-data.md` (`.claude/skills/dev-build-astro/state-machine.json`, `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`).

The synthesis should also drop the named Startup Contract edit. The Startup Contract resolves broad input categories and does not name `meta_mapping_path`; the machine-readable edge is the input manifest plus the blueprint handoff key (`.claude/skills/dev-build-astro/SKILL.md`, `.claude/workflow/orchestrator/input-manifest.md`). Adding a bespoke startup sentence for `schema_recommendations_path` would make the new edge less like the reference edge, not more like it.

Claude's scoped-library point also wins. `seo-structured-data.md` is a broader SEO guide covering meta tags, OpenGraph, JSON-LD, sitemaps, and robots.txt, so this leaf should demote only the JSON-LD / structured-data source-of-truth behavior when a schema recommendations binding exists (`.claude/skills/dev-build-astro/libraries/seo-structured-data.md`).

The one nuance I still want carried into synthesis is validator precision. Claude's risk wording says to register the key if the validator enumerates allowed keys, but the live validator is manifest-driven: it validates the effective manifest, enforces path security for declared `type: path` entries, and resolves a subroutine manifest before falling back to the parent skill manifest (`.claude/hooks/validation/validate-handoff-schema.ts`). Because `phases/content-extraction` has its own inputs manifest that includes `meta_mapping_path`, the implementation should verify which effective manifest owns the actual development handoff before deciding whether the parent skill manifest alone is enough (`.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`). That is not a call for a new validator or registry in this leaf; it is a call to run the real handoff validator and adjust only the manifest surface that the handoff actually uses.

Net: accept Claude's two trims, preserve the optional base input and the three typed blueprint keys, keep the fallback banner JSON-LD-scoped, and keep `schema_recommendations_path` as the canonical token the downstream leaves reference. There is no remaining Codex-vs-Claude planning fork that needs operator choice before synthesis.

## Addendum Log

- Codex independent planning position written for `01p-consumer-input-binding`, grounded against the series index, parent seed, sibling leaf briefs, configured framework docs, and live consumer/producer/blueprint surfaces.
- Codex rebuttal addendum written after reading Claude's independent planning position and re-checking the dev-build-astro phase, library, blueprint, and handoff-validator surfaces.
- Codex rebuttal-of-rebuttal addendum written after reading Claude's rebuttal addendum; it records convergence on dropping the 5.1a note and Startup Contract edit, while preserving the validator-manifest nuance for synthesis.
