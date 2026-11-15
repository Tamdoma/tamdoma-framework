# build-routes notes, slot A

Written before reading build-routes-B.md or build-routes-D.md.

## Q1 Route owner

- Pick (a): one root `src/pages/[...route].astro` emits every named-family member at its IA route and renders it through its family template; per-family `[collection]/[...slug].astro` files go; page-assembly step 8 records the member's IA route as the binding `route`; whole-skill-default's Service Page Template links use the IA route (`href` from the member's route), not `/services/${slug}`; `kit/README.md` route-file note follows. Reason: removes the prefix derivation, the fragile part, for every family and every site shape; content collections, family templates and `src/data/<family>/` stay. Cost: one file dispatches members to family templates; a composition's `pages[]` holds unit ids only (design-create-compositions `kit/contracts.md`), so the member's route comes from the unit's IA route already carried in the content manifest.
- Rejected (b): two mechanisms, and two root families cannot both own a root catch-all. Rejected (c): cannot express `/<service>/` beside `/<service>/<town>/`, and keeps the derivation.
- Evidence (better-than-training, measured 2026-11-14): scratch Astro project with the framework's installed astro 7.3.3, `trailingSlash: 'never'`, `build.format: 'file'` (the kit default per url-design Process): one `src/pages/[...route].astro` returning `bed-bug-control`, `bed-bug-control/amherst-ny`, `commercial/office`, `products/blue-widget` built `dist/bed-bug-control.html`, `dist/bed-bug-control/amherst-ny.html`, `dist/commercial/office.html`, `dist/products/blue-widget.html`, beside static `about.astro`, `services.astro`, `index.astro`; build exit 0. Second build with the catch-all also returning `about`: `[WARN] [build] Could not render '/about' from route '/[...route]' as it conflicts with higher priority route '/about'`, `dist/about.html` holds the static page, exit 0. Scratch: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/fb4e3f6e-c00b-43fb-80ed-f535bbc28115/scratchpad/astro-route-probe (to delete).
- Check 18 (`scripts/lib/architecture/composition-checks.js` `checkCustomPageFileStrategy`) reads the page-map entry's actual source file for each CUSTOM route, so a root catch-all does not make a static CUSTOM page fail it.
- Pitfalls: a member route equal to a static page route is dropped with a warning only (measured): removed by the IA's uniqueness step over the whole route set (rule-shape, blocks); whether an existing build check already notices a binding whose route is served by another file is open for the plan. Two members with the same route: the same uniqueness step.

## Q2 EmDash

- Lean out of this chart, with the reason recorded: EmDash routes come from per-collection CMS `url_pattern` with one `{slug}` (`pattern-emdash-sitemap-route.ts` `resolveEntryPath`); root services work today with `/{slug}`; `/<service>/<town>/` needs a two-part pattern, a new emdash-cms feature. Waiting for peers before picking.

## Q3 `has_child_pages`

- Pick (a): derive it from the IA's Site Tree Diagram nesting (a row with deeper rows directly under it), replacing path descent. Reason: the tree is the IA's own hierarchy record (Buffalo's tree nests root-bound services under the `/services/` hub row), it is required on every route (`output/site-tree-diagram` on default, national and ecommerce; audit pack "Site Tree Diagram (REQUIRED)", Critical), and one derivation stays (signpost 7a). Cost: `parseIaRows` must keep each tree line's depth; an IA written only as a table loses the flag; open for the plan: whether any current IA template has no tree.
- Rejected (b): two derivations of one fact. Rejected (c): drops the hub's Overview copy, a lost function.

## Q4 Examples

- Change: write-content route templates (route placeholders say "the IA route"), design-create-compositions `SKILL.md`, `kit/contracts.md` navigation example, `prep/page-planner.md`; dev-build-astro `content-separation-patterns.md`, `shared-data-prepass.md`, `whole-skill-default.md`; test-audit-technical-seo `schema-recommendations-template.md` URL and `@id` patterns. arch-create-ia templates and `site-tree-diagram.md` belong to the rule leaf (they point to the URL Rule).
- Keep: fixtures, recordings, proof-harness seed routes, `src/data/services/` and other data directory names, Astro's own import paths, design-create-components demo hrefs (components consume supplied hrefs).
