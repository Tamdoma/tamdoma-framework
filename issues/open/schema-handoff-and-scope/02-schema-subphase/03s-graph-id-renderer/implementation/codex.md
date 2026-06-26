# Position

Codex recommends treating this implementation as a narrow framework-contract patch, not a runtime-code expansion. The execution plan should touch only the three consumer surfaces the planning synthesis selected: reshape the inline Phase 12 SEO JSON-LD instruction, add `libraries/schema-graph-rendering.md`, and register that library in the `dev-build-astro` `libraries:` manifest (`.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`, `.claude/skills/dev-build-astro/SKILL.md`).

The implementation should not create a new SEO subroutine, state-machine lane, producer template copy, input manifest change, or phase 5.1a edit. SEO exists as an inline orphan state in `whole-skill-default`, while 5.1a is Content Collection schema setup, so the smallest host-shaped change is to rewrite the existing Phase 12 item and point it at a library contract (`.claude/skills/dev-build-astro/state-machine.json`, `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`, `.claude/skills/dev-build-astro/SKILL.md`).

# Recommended Direction

Start with a preflight that confirms the inherited facts the implementation depends on: `schema_recommendations_path` is present on the parent skill input list, absent from the `whole-skill-default` local input manifest, the fallback banner already exists in `seo-structured-data.md`, and Phase 12 still references that fallback library (`.claude/skills/dev-build-astro/SKILL.md`, `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`, `.claude/skills/dev-build-astro/libraries/seo-structured-data.md`).

Then make the implementation in this order:

1. Add `libraries/schema-graph-rendering.md` with a render contract, not a copied producer catalog. The new library should say that the bound `schema_recommendations_path` artifact owns `@graph` content, while `dev-build-astro` owns page-to-artifact selection, token resolution, same-page `@id` preservation, optional-token omission, single-script emission, fallback suppression, HALT behavior, and JSON-LD string safety (`.claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md`).
2. Register the new library in `.claude/skills/dev-build-astro/SKILL.md` under `libraries.required`, using the same `path`, `default_load`, and `purpose` shape as the existing library entries (`.claude/skills/dev-build-astro/SKILL.md`).
3. Rewrite only the Phase 12 JSON-LD bullet in `whole-skill-default.md`: when a schema recommendations artifact is bound, render one resolved `@graph` block per page from it and skip generic library JSON-LD; when the active handoff expects the artifact but the path is absent or unreadable, HALT; when no schema binding exists, use `seo-structured-data.md` as fallback (`.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`, `.claude/skills/dev-build-astro/libraries/seo-structured-data.md`).

The HALT wording should be explicit but prose-level, because this leaf is updating the skill contract rather than adding an executable validator. It should preserve the planning decision's behavior: declared binding plus missing/unreadable artifact stops the build for operator repair; no binding keeps the existing fallback path (`.claude/skills/dev-build-astro/SKILL.md`, `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`).

# Risks

- The main implementation risk is inventing a dispatched SEO implementation surface. The live state machine has a `seo` state, but `SKILL.md` does not expose a `phases/seo` subroutine; adding one would create a parallel path the host does not currently dispatch (`.claude/skills/dev-build-astro/state-machine.json`, `.claude/skills/dev-build-astro/SKILL.md`).
- A second risk is freezing the producer's page templates inside the builder library. The producer contract already contains the self-contained `@graph` shapes and JSON safety requirements, so the builder library should cite that contract and document consumption mechanics instead of becoming another source of schema truth (`.claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md`).
- The HALT signal can be mis-specified if implementation keys only off `whole-skill-default` inputs. The parent skill input carries `schema_recommendations_path`, while the consuming phase file does not list it locally, so implementation prose must describe the active handoff or blueprint expectation as the signal (`.claude/skills/dev-build-astro/SKILL.md`, `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`).
- Verification can become too generic. The review should check for the actual preservation constraints: no phase 5.1a edits, no state-machine edits, no producer edits, no copied template catalog, no double JSON-LD emission path, and library-manifest registration (`.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`, `.claude/skills/dev-build-astro/SKILL.md`, `.claude/skills/dev-build-astro/state-machine.json`).

# Simpler Alternative

The only simpler implementation is to put the entire render contract inline under Phase 12 and skip the new library. I do not recommend it: the render rules are larger than the current Phase 12 section, and the host already uses manifest-registered `libraries/*.md` files for reusable skill guidance (`.claude/skills/dev-build-astro/SKILL.md`, `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`).

# Checklist

- [ ] Re-confirm the implementation preflight against the live files before editing: parent input, local input absence, fallback banner, Phase 12 reference, and lack of SEO subroutine dispatch.
- [ ] Add `.claude/skills/dev-build-astro/libraries/schema-graph-rendering.md` as the consumption and token-resolution contract only.
- [ ] Include token sources for homepage/site URL, current/page/service/location URLs, business/NAP fields, and per-route service or area labels, while preserving the homepage URL invariant for organization `@id` (`.claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md`).
- [ ] Include JSON-LD emission requirements: one `<script type="application/ld+json">` per page, one `@graph`, same-page `@id` resolution, no residual tokens, HTML-safe JSON strings, and final JSON parse validation (`.claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md`).
- [ ] Register the new library in `.claude/skills/dev-build-astro/SKILL.md` under `libraries.required`.
- [ ] Rewrite the Phase 12 JSON-LD bullet in `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` without touching 5.1a or adding a new subroutine.
- [ ] Keep `seo-structured-data.md` as fallback-only guidance and do not remove its existing examples (`.claude/skills/dev-build-astro/libraries/seo-structured-data.md`).
- [ ] Verify the diff is limited to the planned documentation surfaces plus issue artifacts, then run `bun run hooks:verify`.

## Rebuttal Addendum

Claude's implementation position is directionally aligned with Codex's position and improves the execution preflight in one important way: before writing the HALT language, implementation should name the live `01p` binding signal it is relying on, not merely say "active handoff or blueprint expectation" in the abstract. The current live tree has `schema_recommendations_path` on the parent `dev-build-astro` input list and in all three website blueprint development handoff sections, while `whole-skill-default` still lacks the local optional-input entry (`.claude/skills/dev-build-astro/SKILL.md`, `.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/website/blueprints/national-brand-website.md`, `.claude/workspaces/website/blueprints/ecommerce-website.md`, `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`). I accept Claude's stricter Step 1 as a read-only gate: confirm those parent-manifest and blueprint keys, then phrase the HALT predicate as declared blueprint/handoff binding plus absent or unreadable path.

That refinement should not expand this leaf's edit surface. The implementation still should not add a new input key, add a `whole-skill-default` manifest entry, touch the three blueprints, or repair `01p`; those edges are already live, and this leaf owns the consumer rendering contract only (`.claude/skills/dev-build-astro/SKILL.md`, `.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/website/blueprints/national-brand-website.md`, `.claude/workspaces/website/blueprints/ecommerce-website.md`). The absence of `schema_recommendations_path` from `whole-skill-default` is a diagnostic fact for the HALT signal, not a new 03s deliverable (`.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`).

I also accept Claude's warning about double JSON-LD emission and would make it explicit in synthesis: the bound-spec branch must suppress only the fallback library's JSON-LD examples, while preserving the same library's meta, OpenGraph, sitemap, and robots guidance (`.claude/skills/dev-build-astro/libraries/seo-structured-data.md`). This fits Codex's original "fallback suppression" point, but Claude states the failure mode more usefully: two `<script type="application/ld+json">` blocks would let the flat fallback shadow the connected `@graph`.

The only place I would narrow Claude's plan is verification wording. Its sample, national/e-commerce, and string-safety cases are the right acceptance examples, but they should not force this documentation-contract leaf to create new executable fixtures unless synthesis explicitly decides that the implementation phase includes fixture authoring. The core implementation remains three documentation surfaces: new `schema-graph-rendering.md`, one `libraries.required` registration, and the Phase 12 item rewrite. Verification should prove the diff did not wander into 5.1a, state-machine dispatch, producer templates, input boundaries, or blueprint edges (`.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`, `.claude/skills/dev-build-astro/SKILL.md`, `.claude/skills/dev-build-astro/state-machine.json`, `.claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md`).

Net: adopt Claude's sharper HALT-preflight and double-emission framing, keep Codex's narrower edit boundary, and carry both into synthesis as one converged implementation plan.

## Addendum Log

- Scaffold created during series materialization from parent seed `issues/open/fix-upgrade-schema.md`.
- Codex independent implementation position written from the synthesized planning brief and live `dev-build-astro` surfaces.
- Codex rebuttal addendum written after reading the implementation brief, inherited planning synthesis, Codex's independent implementation position, and Claude's independent implementation position only up to its rebuttal heading.
