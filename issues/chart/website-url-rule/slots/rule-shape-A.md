# rule-shape notes, slot A

Written before reading rule-shape-B.md or rule-shape-D.md.

## Q1 Rule home

- Pick (a): one section `URL Rule` in arch-create-ia `kit/contracts.md`, replacing its URL Depth Rules table and the "(3-level URL)" registry notes. Reason: `context-build.ts` `buildContext` already injects `kit.contracts` on every route (arch-create-ia SKILL.md frontmatter `kit: contracts: kit/contracts.md`), targeted included, so no new loading part. Every other IA file (url-design, process-local/national/ecommerce/addon, mapping files, location-page-guide, ecommerce-ia-guide, site-tree-diagram, templates) and both blueprints say "follow contracts.md URL Rule" and keep no number or pattern; url-design's `max_depth` input goes (no upward override). Cost: a skill outside arch-create-ia that needs the rule cites a path inside it.
- Rejected (b): a `_shared/libraries` file needs a new `always.libraries` entry on a skill whose always list is empty, one more part for the same reach.
- Evidence: better-than-training, arch-create-ia/SKILL.md frontmatter `kit`, `_shared/scripts/context-build.ts` sections "Quick reference" and "Contracts", read 2026-11-14.
- Pitfall: drift back into copies through full-URL examples; removed by one worked example per scope inside the URL Rule section and slugs-only examples elsewhere.

## Q2 `/services/` and category hubs

- Pick (a): `/services/` is a one-segment hub page only; every SERVICE page sits at root `/<service>/`; a category hub sits at root `/<category>/` and links to root services. A hub's own non-service children that never get town pages (Buffalo's facility pages) may sit at `/<category>/<child>/`. Sub-question: a SERVICE never sits under its category hub, so its URL does not move when it later gets town pages. Reason: the operator's words ("/services/ stays as the hub page URL", Buffalo record) and a stable service URL.
- Rejected (b): drops a hub the operator kept.
- Pitfall: hub Overview copy lost because `has_child_pages` reads path descent (map M5); goes to build-routes.

## Q3 Geo prefixes

- Pick (a) keep `/locations/<city>/`, `/service-areas/<area>/`, `/near/<town>/`. Reason: operator's Buffalo words; already 2 segments; keeps place names out of the root where services live.
- Rejected (b): spends the root namespace and makes `/<town>/` and `/<service>/` ambiguous.

## Q4 Combo spelling and parent

- Pick (a): new service-in-town and service-in-area pages are `/<service>/<town>/`; the hyphen form only when a business record picks it. Sub-question: for a new service the parent `/<service>/` exists; on a rebuild whose service keeps an old URL, its new town pages still use `/<service>/<town>/` (the operator's approved Buffalo pages), a trimmed URL there answering 404 being the accepted cost.
- Rejected (b): mixed forms on one site; (c): asks the operator something the rule already answers.

## Q5 National

- Pick (a): `/solutions/<s>/` and `/industries/<i>/` stay (2 segments, the operator named only `/services/`); a feature is a section of its solution page, or `/solutions/<s>-<feature>/` when it has its own search demand; articles at `/resources/<slug>/` (content-hub already offers `/blog/<slug>/`), pillars as hub pages at the same level. Reason: the cap forces only the 3-segment shapes to change; keeping type prefixes keeps the root small.
- Rejected (b): extends the operator's words to every type prefix and adds root collisions.

## Q6 E-commerce

- Pick (a): `/products/<slug>/` for every catalog size; each category and subcategory its own unique slug under `/shop/`; hierarchy in breadcrumbs and nav; the Hybrid and Hierarchical URL strategies in `product-catalog.md` and `process-ecommerce.md` go; addon's `/shop/[category]/[product]` goes. Reason: product URL stable across recategorization, one URL for a multi-category product, the existing flat option.
- Rejected (b) moves on recategorization; (c) collides with category slugs (the #603 case).
- Evidence: model knowledge, Shopify serves `/products/<handle>` and `/collections/<handle>`; Google ecommerce structure doc (map, B, D) says structure comes from links.

## Q7 Count and scope

- Pick (a): non-empty path segments, home = 0, at most 2, stated once in the URL Rule; covers local-business, national-brand and ecommerce IAs and targeted edits; satellite, landing-page offers and technical-seo-fix are out; `site-architecture-guide.md` (existing-site audit, flags 5+) is left as it is, since sites built under the rule pass it.
- Rejected (b): technical-seo-fix audits a live site, where restructuring costs redirects the operator did not ask for.

## Q8 Rebuilt site's existing URLs

- Pick (a): a page that replaces a live page keeps its live URL; the rule governs new URLs. The IA reads live URLs from the business records it already loads; redirect-continuity (which runs after assembly, extension.md) still maps any URL that moves. Reason: the operator's 2026-11-12 Buffalo decision and its reason; Mueller (map evidence) and Hawkins agree ranking URLs should not move for structure alone.
- Rejected (b): every rebuild moves ranking URLs.
- Pitfall: an IA with no record of live URLs cannot keep them; the rule says to ask for the list at the IA checkpoint when the client has a live site and no record lists its URLs. Cost: one question on rebuilds.

## Questions the fork does not ask

- Reserved root names (standard pages, hubs, non-indexable archetypes, offer slugs): belong in the URL Rule so the IA's uniqueness step avoids them; the check side is fork blocks.
