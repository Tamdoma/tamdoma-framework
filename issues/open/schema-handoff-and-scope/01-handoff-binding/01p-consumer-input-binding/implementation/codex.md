# Position

Implement this leaf as a bounded contract-wire edit, not as renderer work. The planning decision already settled the shape: `schema_recommendations_path` becomes a declared optional path input, the three website blueprint handoffs carry that key beside `meta_mapping_path`, and the internal SEO structured-data library becomes the JSON-LD fallback only when no schema spec is bound. `dev-build-astro` already declares `meta_mapping_path` in the parent skill manifest, but it has no schema recommendation input today. `.claude/skills/dev-build-astro/SKILL.md`

The enforcement-sensitive part is the subroutine manifest. The handoff validator resolves the selected subroutine manifest first and falls back to the parent skill manifest only when that subroutine has no declared inputs, so adding the key only to `SKILL.md` can leave the real development handoff parsed but not provenance-enforced when `phases/whole-skill-default` is the effective target. `.claude/hooks/validation/validate-handoff-schema.ts` The `phases/whole-skill-default` manifest already declares its own required and optional inputs and is the live full-skill path containing Phase 12 SEO, while Phase 5.1a is Content Collection schema definition, not JSON-LD consumption. `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`

Therefore the implementation should add `schema_recommendations_path` to both `dev-build-astro/SKILL.md` and `subroutines/phases/whole-skill-default.md`, and should not edit `phases/content-extraction.md`. `content-extraction` is useful only as the mirror proof for `meta_mapping_path`: it shows how an optional path becomes enforceable when the consuming subroutine manifest owns the key. `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`

The blueprint changes should be textual and local to the existing handoff sections. Local and national websites already name `meta_mapping_path` in the Phase 4e to Phase 5a/5b handoff, while schema recommendations remain prose-only; e-commerce has the same missing typed edge in its Phase 4h to Phase 5 handoff with Phase 2b as the producer. `.claude/workspaces/website/blueprints/local-business-website.md` `.claude/workspaces/website/blueprints/national-brand-website.md` `.claude/workspaces/website/blueprints/ecommerce-website.md`

# Recommended Direction

Use the `meta_mapping_path` pattern as the edit shape, but keep the semantic scope narrower than meta mapping. The new key should be an optional `path` input named exactly `schema_recommendations_path`, described as the SEO planning `schema-recommendations.md` artifact that supplies authoritative JSON-LD structured-data recommendations when present. `.claude/skills/dev-build-astro/SKILL.md`

In `phases/whole-skill-default.md`, add the same optional key near the other planning and composition path inputs, preferably after `composition_maps_path` or near the SEO-relevant inputs. This makes the real full-build handoff enforce `verified_inputs` for the optional path when the handoff includes it, matching the validator's subroutine-first manifest rule. `.claude/hooks/validation/validate-handoff-schema.ts` `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`

In each blueprint, add one typed context line:

```markdown
- `schema_recommendations_path`: `/.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/schema-recommendations.md`
```

Place it immediately after `meta_mapping_path`. Then adjust only the nearby prose bullets that currently say "Schema recommendations from Phase 2c/2b" so they no longer imply a prose-only edge. Keep the local and national producer label as Phase 2c and the e-commerce producer label as Phase 2b. `.claude/workspaces/website/blueprints/local-business-website.md` `.claude/workspaces/website/blueprints/national-brand-website.md` `.claude/workspaces/website/blueprints/ecommerce-website.md`

In `seo-structured-data.md`, add a short banner near the top stating that the JSON-LD structured-data examples are fallback guidance when no `schema_recommendations_path` artifact is supplied, while meta tags, OpenGraph, sitemap, and robots.txt guidance remain primary. Do not remove or rewrite the example schema blocks in this leaf. `.claude/skills/dev-build-astro/libraries/seo-structured-data.md`

Do not add validator code, a central allowlist, a startup-contract line, phase-5.1a prose, producer-skill edits, renderer logic, HALT emission, or `@graph` rendering. The validator is already manifest-driven, and this leaf only needs to put the new key on the manifests and handoffs that already exist. `.claude/hooks/validation/validate-handoff-schema.ts`

# Risks

The main implementation risk is a false sense of enforcement. If `schema_recommendations_path` lands only in `SKILL.md`, the parent manifest will look correct in isolation, but a full-build handoff selecting `phases/whole-skill-default` can be validated against the subroutine manifest instead. That would leave the key outside `verified_inputs` enforcement for the real path this issue cares about. `.claude/hooks/validation/validate-handoff-schema.ts`

A second risk is touching the wrong phase text. Phase 5.1a uses "schema" to mean Astro Content Collection schema definitions; the JSON-LD work is Phase 12 SEO. Implementation should avoid adding explanatory prose to 5.1a because that would preserve the terminology confusion planning already resolved. `.claude/skills/dev-build-astro/state-machine.json` `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`

A third risk is over-demoting the SEO library. `seo-structured-data.md` covers meta tags, OpenGraph, JSON-LD, sitemaps, and robots.txt; only JSON-LD structured-data generation should become fallback-scoped. `.claude/skills/dev-build-astro/libraries/seo-structured-data.md`

A fourth risk is accidentally changing the working `meta_mapping_path` edge while using it as the model. The implementation should inspect the final diff to confirm existing `meta_mapping_path` lines in the parent skill, content-extraction manifest, and three blueprints remain byte-for-byte semantically unchanged. `.claude/skills/dev-build-astro/SKILL.md` `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`

# Simpler Alternative

The simplest acceptable implementation is: add the optional input to `SKILL.md`, add it to `phases/whole-skill-default.md`, add one typed line in each of the three blueprint handoff blocks, and add one scoped fallback banner to `seo-structured-data.md`. This is enough because the existing input-manifest and handoff-validator infrastructure already validates declared path inputs and verified-input provenance. `.claude/workflow/orchestrator/input-manifest.md` `.claude/hooks/validation/validate-handoff-schema.ts`

Do not create tests or fixtures unless the existing verification suite fails or the implementer needs a tiny local handoff fixture to prove the subroutine manifest now enforces the optional key. If a fixture is added, it should exercise only the existing `validate-handoff-schema.ts` behavior for `phases/whole-skill-default`; it should not introduce a new validation layer. `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`

# Checklist

1. Edit `.claude/skills/dev-build-astro/SKILL.md`.
   - Add `schema_recommendations_path` under `inputs.optional` immediately after `meta_mapping_path`.
   - Use `type: path`.
   - Describe it as the SEO planning `schema-recommendations.md` artifact and authoritative JSON-LD recommendations when supplied.
   - Do not add variants.
   - Do not edit the Startup Contract.
   - Do not edit `parallel_notes`.

2. Edit `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`.
   - Add the same optional `schema_recommendations_path` input to the frontmatter manifest.
   - Keep the body untouched unless formatting requires no-op whitespace.
   - Do not add Phase 5.1a prose.
   - Preserve the existing Phase 12 SEO body for renderer-leaf work.

3. Leave `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` unchanged.
   - Use it only as the regression comparison for `meta_mapping_path`.
   - Confirm its `meta_mapping_path` declaration remains unchanged.

4. Edit `.claude/workspaces/website/blueprints/local-business-website.md`.
   - Add `schema_recommendations_path` beside `meta_mapping_path` in the Phase 4e to Phase 5a/5b development handoff.
   - Keep the path template under `/.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/schema-recommendations.md`.
   - Reconcile the nearby "Schema recommendations from Phase 2c" prose so the key is the actual carried edge.
   - Preserve existing validation criteria except where wording should point at the typed key.

5. Edit `.claude/workspaces/website/blueprints/national-brand-website.md`.
   - Apply the same typed key in the Phase 4e to Phase 5a/5b handoff.
   - Preserve Phase 2c as the producer label.
   - Do not alter unrelated content-cluster or analytics handoff wording.

6. Edit `.claude/workspaces/website/blueprints/ecommerce-website.md`.
   - Apply the same typed key in the Phase 4h to Phase 5 development handoff.
   - Preserve Phase 2b as the producer label.
   - Do not rename the e-commerce development phase or split it into local/national-style subphases.

7. Edit `.claude/skills/dev-build-astro/libraries/seo-structured-data.md`.
   - Add a concise fallback-scope banner near the top.
   - State that JSON-LD structured-data examples are fallback guidance only when no `schema_recommendations_path` artifact is supplied.
   - State that meta tags, OpenGraph, sitemap, and robots.txt guidance remain primary.
   - Remove no examples.

8. Verify with existing tooling.
   - Run `bun .claude/hooks/infrastructure/skill-registry.ts manifest dev-build-astro` and confirm the parent manifest includes `schema_recommendations_path`.
   - Run or inspect the existing subroutine manifest path so `phases/whole-skill-default` includes the key.
   - Run `bun run hooks:verify`.
   - Confirm `meta_mapping_path` declarations and blueprint key lines are not semantically changed.
   - Confirm no producer files under `test-audit-technical-seo` changed.

## Rebuttal Addendum

Claude's implementation position catches a real problem in my independent pass: `whole-skill-default.md` should not be treated as the required enforcement manifest for the website blueprint split-development phases. The live blueprints split development into `development-data-extraction`, `development-component-build`, and `development-page-assembly`, while `whole-skill-default.md` describes the omitted-target / whole-skill local-planning path. `.claude/workspaces/website/blueprints/local-business-website.md` `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` That correction should survive synthesis: do not require `schema_recommendations_path` in `whole-skill-default.md` as the blueprint-edge fix.

I do not fully accept the next step of Claude's argument: that the blueprint handoff's effective manifest is "provably" `content-extraction.md` because `development-data-extraction` has scope `data-extraction`. The live blueprint YAML does not put `subroutines: [phases/content-extraction]` on the development phases; those phases carry `scope` only. `.claude/workspaces/website/blueprints/local-business-website.md` `.claude/workspaces/website/blueprints/national-brand-website.md` `.claude/workspaces/website/blueprints/ecommerce-website.md` The dispatch contract says a blueprint phase without `subroutines:` delegates target choice to `SKILL.md`, and the handoff field remains omitted/empty unless the controller selected exact targets. `.claude/workflow/skill-shape-contract.md` The validator only loads a subroutine manifest when `handoff.subroutines` has entries; otherwise it falls through to the parent skill manifest. `.claude/hooks/validation/validate-handoff-schema.ts` The resolver follows the same shape: with no selected subroutines, it loads `getSkillInputs(skillName)`, not `content-extraction.md`. `.claude/hooks/infrastructure/handoff-resolver.ts`

So the narrow implementation correction is: parent `dev-build-astro/SKILL.md` is the required enforcement surface for today's blueprint first-spawn handoff, because the handoff has no selected subroutine entries. `.claude/skills/dev-build-astro/SKILL.md` Adding the key only to `content-extraction.md` would not bind that handoff; it would bind only an explicit `subroutines: ["phases/content-extraction"]` handoff. `.claude/hooks/validation/validate-handoff-schema.ts`

There is still a reasonable synthesis path that includes `content-extraction.md`, but it must be described honestly. `content-extraction.md` is the best second-manifest candidate if the plan wants parity for explicit data-extraction dispatches, because it already declares and consumes `meta_mapping_path`. `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` That edit should be optional explicit-target parity or entry-edge pass-through, not proof of the current blueprint handoff's effective manifest and not a claim that schema recommendations are consumed during content extraction. The actual JSON-LD render consumer remains downstream page assembly / SEO work owned by `03s`; `page-assembly.md` currently does not declare this input, and adding renderer-consumption semantics belongs to that leaf. `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`

My revised recommendation for synthesis is therefore:

1. Keep the required parent `SKILL.md` optional path input.
2. Keep the three blueprint typed handoff keys and JSON-LD-scoped fallback banner.
3. Drop `whole-skill-default.md` as a required manifest target for this leaf.
4. Either leave subroutine manifests untouched, or add `schema_recommendations_path` to `content-extraction.md` as explicit-target parity only, with no body prose and no claim that the subroutine consumes JSON-LD recommendations.
5. Do not add validator code, `page-assembly.md` consumption, Phase 12 rendering, HALT emission, or producer changes in this leaf.

The verification should prove the distinction rather than blur it: validate an omitted-`subroutines` blueprint-shaped handoff to confirm parent-manifest enforcement, and only if `content-extraction.md` is edited, validate an explicit `subroutines: ["phases/content-extraction"]` handoff to confirm the optional parity surface. `.claude/workflow/orchestrator/input-resolution.md` `.claude/hooks/validation/validate-handoff-schema.ts`

## Addendum Log

- Codex initial independent implementation position written from the implementation scaffold, approved planning synthesis, configured grounding docs, and live manifest/validator/blueprint surfaces. Peer implementation position was not read.
- Codex rebuttal addendum written after reading the implementation brief, inherited planning synthesis, Codex's independent implementation position, and Claude's independent implementation position only up to its rebuttal heading. The addendum accepts Claude's correction against `whole-skill-default.md` as the required blueprint target, but rejects the stronger claim that `content-extraction.md` is the current blueprint handoff's effective manifest unless `handoff.subroutines` explicitly selects it.
