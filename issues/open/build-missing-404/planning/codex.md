# Position

Codex agrees with the locked planning direction: the default 404 belongs in `dev-build-astro` page assembly, not in the monolithic SEO path, because the website blueprints dispatch `development-page-assembly` after data/component readiness and before render verification. `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`

The one material design choice left is how to make the default type-aware without adding a new handoff field or parallel per-blueprint branch. The safest path is to have page assembly derive the 404 content from data it already owns: the page list, `pageType`, generated route families, and the shared navigation artifacts. Page assembly is already the route-prop broker for `service-family-routes` and `location-family-routes`, and canonical navigation-resident inventories already flow through `navigation-spec-v1` rather than writer-authored duplicate lists. `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`; `.claude/docs/canonical-data-sources.md`; `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md`

The implementation plan should also account for parallelism. `page-assembly.md` is parallelizable by page batch, while `src/pages/404.astro` is one shared file. The default 404 should therefore be generated in a single-writer page-assembly prep/finalization step, or otherwise explicitly outside cross-batch page writes, not inside each independent page batch. `.claude/skills/dev-build-astro/SKILL.md`; `.claude/skills/dev-build-astro/subroutines/batch/page-assembly-batch.md`; `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md`

# Recommended Direction

Implement the plan as a small extension to the existing page-assembly contract:

1. Add a single-writer "default 404 page" step to `phases/page-assembly.md`.
2. Skip the step when `src/pages/404.astro` already exists.
3. Generate `src/pages/404.astro` with `BaseLayout`, a page-level `<meta name="robots" content="noindex">`, one clear H1, a homepage link, and inherited Header/Footer chrome. `BaseLayout` currently exposes `title` and optional `description`, so no layout prop should be added for this issue. `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`
4. Select best-practice links from existing route/navigation data:
   - Local business: homepage, contact, and service-family links when `service-family-routes` or navigation entries exist.
   - National brand: homepage plus primary navigation links from the typed navigation data.
   - Ecommerce: homepage, category/product navigation when present, and a search affordance only when the built site already has a search route or component pattern available.
5. Treat type-specific extras as opportunistic, not mandatory inputs. The universal floor is `BaseLayout`, noindex, friendly copy, one H1, homepage link, and inherited nav.
6. Add a new blocking gate in `verification-gates.json` backed by a dedicated script, rather than overloading `h1-meta-content`. Existing dev-build-astro gates are JSON-registered blocking scripts, so a focused `404-html` gate fits the current verification model. `.claude/skills/dev-build-astro/verification-gates.json`
7. Make the gate fail when `dist/404.html` is missing or when it is a refresh-redirect stub instead of real 404 page content.

This keeps the change where the live blueprints actually run, uses existing navigation/data contracts, avoids a new user-facing configuration surface, and prevents batch races.

# Risks

- The 404 page is a shared output in a parallel phase. If implementation puts the write inside every page batch, batches can race or emit divergent files. The plan should name a single-writer location before execution. `.claude/skills/dev-build-astro/subroutines/batch/page-assembly-batch.md`
- "Per-business-type best practice" can turn into speculative content if the generator invents unavailable service, category, product, or search links. It should only use existing route families, navigation data, or known page routes. `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`; `.claude/docs/canonical-data-sources.md`
- A page-level `noindex` meta tag inside the slot may end up in `<body>` if emitted as normal page markup. The implementation plan should specify the Astro-supported head injection shape used by the generated page, or another concrete mechanism that lands the robots tag in document head without modifying `BaseLayout`.
- A presence-only verifier would miss the known catch-all overwrite failure. The gate must inspect content enough to distinguish a real page from a refresh redirect stub.
- Adding a new gate requires registering the script and fixture coverage so framework verification does not drift from the new contract. `.claude/skills/dev-build-astro/verification-gates.json`; `.claude/docs/framework-overview.md`

# Simpler Alternative

The simplest acceptable alternative is a universal branded 404 with homepage plus inherited site navigation only, backed by the blocking `dist/404.html` real-content gate. This would satisfy the structural regression and avoid type-aware branching, but it would underserve the operator-locked content requirement for ecommerce and local-business best-practice navigation.

Codex does not recommend that alternative unless implementation discovers that page assembly has no reliable signal for blueprint type or route families. The current live contracts suggest there is enough existing route/navigation data to avoid a new handoff input. `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`; `.claude/docs/canonical-data-sources.md`

# Checklist

- [ ] Keep placement in `dev-build-astro/subroutines/phases/page-assembly.md`.
- [ ] Specify the default 404 write as single-writer despite page-batch parallelism.
- [ ] Preserve override safety: do not overwrite an existing `src/pages/404.astro`.
- [ ] Use `BaseLayout` without adding a new `noIndex` prop.
- [ ] Put the robots noindex tag in the generated document head through a concrete Astro mechanism.
- [ ] Use existing navigation and route-family artifacts for type-aware links.
- [ ] Make ecommerce search/category affordances conditional on existing site data or components.
- [ ] Add a dedicated blocking verification gate for real `dist/404.html` output.
- [ ] Include verifier coverage for missing 404 and refresh-redirect stub cases.
- [ ] Preserve existing page routes, component imports, data extraction, and composition authority.

## Rebuttal Addendum

Codex agrees with Claude on three important corrections to the implementation shape. First, `page-assembly` does not receive a literal blueprint identity, so type-aware 404 content should not branch on a blueprint name or require a new handoff field. `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`; `.claude/docs/llm-context.md` Second, the 404 write must have one owner because page assembly is parallelized by page batch and each batch is otherwise independent. `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`; `.claude/skills/dev-build-astro/subroutines/batch/page-assembly-batch.md` Third, the blocking gate is not just a JSON row; the existing registry delegates real checks to scripts, so this issue needs a dedicated verifier script plus registration. `.claude/skills/dev-build-astro/verification-gates.json`

Where Codex diverges is the proposed HOME-batch ownership. Binding `404.astro` to the batch that contains `HOME` is better than letting every batch race, but it still puts a shared, non-IA output into a worker whose contract is "write Astro page files, one per page route" and forbids cross-batch coordination. `.claude/skills/dev-build-astro/subroutines/batch/page-assembly-batch.md` The cleaner implementation contract is to make 404 generation a named single-writer step in page assembly prep or finalization, adjacent to batch assignment or after batches complete, rather than treating the homepage batch as a special hidden owner. `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md`; `.claude/skills/dev-build-astro/SKILL.md`

Codex also disagrees that the universal floor alone should be considered fully sufficient for the locked plan. The plan explicitly says the default content is per-business-type best practice, with ecommerce search/category and local contact/service affordances as the desired extras when feasible. `BaseLayout` header/footer inheritance is a strong floor, but calling it complete would silently downgrade the operator-locked content decision. `planning/plan.md`; `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`

The right synthesis is close to Claude's "presence-driven enhancement," with two constraints. Use existing route/navigation evidence rather than a blueprint label, and do not invent route families that the framework has not documented. Current canonical route projections explicitly cover service and location families; ecommerce category/product links should therefore come from actual navigation entries, known pages, or existing project data/components, not from a presumed product/category shared projection. `.claude/docs/canonical-data-sources.md`; `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md`

So Codex would carry forward Claude's no-new-handoff-input rule, Claude's verification-script clarification, and the shared single-owner concern, but resolve ownership as explicit page-assembly single-writer work outside independent page batches. Type-specific extras should remain required when the signal exists and safe to omit only when the build lacks the route, navigation, search, or contact evidence needed to generate them honestly.

### Second-Round Rebuttal Addendum

Codex accepts Claude's main rebuttal correction: the HOME batch should not own `404.astro`. The batch contract says each page batch executes `phases/page-assembly` logic inline, forbids cross-batch coordination, and updates page status independently, so a shared once-per-build file should not live inside one page batch by convention. `.claude/skills/dev-build-astro/subroutines/batch/page-assembly-batch.md`

Codex also accepts the noindex head-placement correction. The generated `BaseLayout` template owns `<head>`, exposes only `title` and optional `description`, and places ordinary page children inside `<main><slot /></main>`. A robots tag emitted as normal 404 body markup would not satisfy the page-level noindex requirement. `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` This is not a reason to drop noindex; it is a reason for synthesis to make the head mechanism explicit.

Where Codex pushes back is on jumping straight from "not HOME batch" to "new dedicated single-writer subroutine" without naming the registration cost. `dev-build-astro` executes explicit `handoff.subroutines` in array order with no substitution, and its advertised subroutine table is the contract surface. `.claude/skills/dev-build-astro/SKILL.md` If implementation creates a new phase-boundary writer, it should be registered explicitly, and the closest existing pattern is finalization after batched work, not batch prep. `.claude/skills/dev-build-astro/SKILL.md`; `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md` So the synthesis should prefer a page-assembly phase-boundary finalization step, documented from `phases/page-assembly.md`, and only materialized as a new registered `finalize/*` subroutine if that is how the parent skill can execute it deterministically after all page batches.

Codex also keeps one constraint from the first rebuttal: "best-practice navigation" should not collapse to the universal floor when real signals exist. The live canonical projections cover service and location families, and typed navigation preserves dropdown and mega-menu links from `navigation-spec-v1`; ecommerce category/search affordances still need actual nav, page, component, or data evidence rather than a guessed route family. `.claude/docs/canonical-data-sources.md`; `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md` The synthesis should therefore require signal-backed enhancements, not branch-on-blueprint logic and not invented links.

The unresolved point is Fork D wording. "Page-level noindex" remains the right SEO behavior, but "BaseLayout unchanged" appears unsupported by the live template unless an existing Astro head-injection path is confirmed during implementation. If no such path exists, the smallest honest change is a narrow generated-layout head surface, such as a named head slot, and the plan should call that out rather than let the robots tag silently render in the body.

## Addendum Log

- Scaffold created during issue import from seed `issues/open/P-draft-build-missing-404.md`.
- Codex independent planning position added from `planning/plan.md` and live grounding of dev-build-astro page assembly, dispatch, batching, verification gates, and website blueprints.
- Codex rebuttal addendum added against Claude's independent planning position.
- Codex second-round rebuttal addendum added against Claude's rebuttal addendum at operator request.
