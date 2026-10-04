# Routeless phases: slot A view

1. Fix shape. Name a `route:` on every blueprint phase and add the missing skill routes. Reject "scope is the route key": scope and route names already differ (seo-spider-crawl scope `crawl` matches, redirect-inventory-crawl scope `redirect-inventory` has no route), and an implicit rule hides which docs load. Explicit routes keep the conditionals visible in one place (SKILL.md `routes:`), which is what the operator asked to keep.

2. Prevention, removes the class. A commit-time blueprint test: every phase whose skill declares `routes:` must name `route:`. `route: default` stays allowed when written explicitly. Today the runtime validator only checks that the resolved route exists (`validate-handoff-schema.ts:1376-1378`), so a missing `route:` silently becomes `default`. Rejected: banning whole-skill defaults outright, because direct mode needs them (item 4).

3. This is a behaviour bug, not only a size bug. Route entries run in order with no substitution (`dev-build-astro/SKILL.md` "Dispatch and Local Planning"). The `default` route carries `phases/whole-skill-default`, whose process is the full 18-phase build: setup, extraction, components, layouts, pages, build, verify (`whole-skill-default.md:114-126`). It never reads `scope`. So `development-component-build`, which runs parallel with `development-data-extraction` (`national-brand-website.md:134-138`), is told to run extraction and page assembly too, work owned by other phases. Same for redirect-rebuild (scope build-verify). `phases/component-build.md` and `phases/build-verify.md` exist and the SKILL.md subroutine table (:391, :393) advertises them, but no route uses them.
   Proposed routes, each needing a per-route check that the phase subroutine holds what the whole-skill text gives that phase:
   - dev-build-astro `component-build`: phases/component-build (+ its 4 mapped libraries), about 79K. Whether mockup-analysis, component-library-analysis and plugin-dependency-setup belong in it is open.
   - dev-build-astro `build-verify`: phases/build-verify (+ verification-gates?).
   - test-audit-technical-seo: seo-spider-crawl uses the existing `crawl` (50K). redirect-inventory-crawl needs a route chosen from the skill's subroutines.
   - design-create-components design-components (local-business): which route national-brand and ecommerce use for the same phase is the model.
   - test-audit-design-impeccable audits: 15K, under the limit. Same bug class, low size impact.

4. Direct mode (no blueprint) still resolves `default`, and local planning uses whole-skill paths there. Keep whole-skill defaults for direct mode only.

5. Pitfalls. Splitting the 208K route can drop a rule that only the whole-skill text carries: each new route needs a ledger of what moved. Blueprint phase changes touch extension-inserted phases and `_template.md`. A phase-subset route changes worker behaviour on live builds, so the acceptance run (fork 3) should include one component-build phase. Boundary with skill-model-rewrite: this fork adds routes and wires existing subroutines, it does not rewrite text.
