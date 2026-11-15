# Fork notes: rule-shape (slot D)

Blind. HEAD `25067ae595`. Paths under `.claude/` unless stated. Evidence tiers: T1 inspected file or command here, T2 named practitioner, T3 primary doc, MK model knowledge. Outside sources read 2026-11-14 (see map-merged Outside evidence for URLs).

## Q1 Rule home

- Pick: (a) a section of arch-create-ia `kit/contracts.md`. I change my map position. Reason: it already reaches every route with no new part. `_shared/scripts/context-build.ts` `buildContext` emits `kit.quickref` and `kit.contracts` before any route-selected library, and `contracts.md` already owns a comparable rule (section Keyword Ownership). The audit reads it by path when `target_skill = arch-create-ia`. Cost: the "URL Depth Rules" table and both registry notes in the same file must be replaced, not kept beside the new section, and the rule's home is inside one skill.
- Rejected: (b) new `_shared/libraries` file. It adds a file and a frontmatter entry to get what (a) already gives. Its one advantage, a neutral home for dev-build-astro and write-content, is not needed: those skills must follow the IA's routes, never the rule (see pitfall 2).
- Evidence: T1 `context-build.ts` `buildContext` (kit quickref and contracts sections unconditional), arch-create-ia `SKILL.md` frontmatter `kit:` and `context_loading.always.libraries: []`, `kit/contracts.md` Keyword Ownership. T1 my map F16 said no file reaches all four routes. That was wrong for `contracts.md`.
- Pitfalls:
  - The rule drifts back into `url-design.md`, `process-*.md`, mapping files and `location-page-guide.md`. Removed by deleting every number and pattern there and leaving a pointer, and by removing the `max_depth` input from `url-design.md` and its two callers.
  - Downstream skills restating the rule. Removed by having them say "use the IA route as written" only.
  - Examples with full URLs act as copies. Removed by one worked example per scope inside the rule section.
- Unasked: should `url-design.md` survive at all? After the rule moves, it holds slug format, the uniqueness prose and hub lists. Folding the remainder into the rule section and dropping the subroutine from three routes is fewer parts, but it changes route arrays, so it needs a look at what else reads them.

## Q2 `/services/` and category hubs

- Pick: (a) `/services/` stays as a one-segment hub page, nothing under it, category hubs at root `/<category>/`. Reason: the operator's record says "`/services/` stays as the hub page URL", and a hub keeps one nav target and one internal-link source for all services. Cost: the hub has no path children, so `has_child_pages` (path descent) goes false and its Overview copy disappears until build-routes fixes the derivation.
- Sub-question pick: no, a service does not sit under its category hub by default. `/<category>/<service>/` uses the second segment, which the rule reserves for the town page the operator prefers. Allowed only when a business record asks for it (Buffalo D18 did, for facility pages), and then that service's town pages use the hyphen form.
- Rejected: (b) no `/services/` page. It removes a page with a function (listing, nav target) to save nothing. The hub is not redundant.
- Evidence: T1 consumer `goals/url-structure-existing-urls.md` Facts. T1 consumer IA D18, D20 (`/commercial-pest-control/` hub with 8 pages under it). T1 `write-content/scripts/map-unit-types.ts` `mapRows` (`has_child_pages` from `strictDescendant`), `write-content/subroutines/units/custom-page.md` Step 6. T2 Ahrefs (Gavoyannis 2023-12-22): parent and child pages over one flat level.
- Pitfalls:
  - Category hub slug equals a service slug (a category "Pest Control" and a service "Pest Control"). Removed by the uniqueness step over the whole route set (blocks fork).
  - An agent reads "nothing under `/services/`" as "delete the hub". Removed by the worked example showing the hub row.
  - CUSTOM page count: `contracts.md` caps CUSTOM at 5 to 7 with a category-hub exception. Root category hubs keep that exception as written, the rule section must not restate it.
- Unasked: when `category_hub_pages = false`, categories are nav groupings only. That stays unchanged and should be said in one line so nobody adds root hubs by default.

## Q3 Geo prefixes

- Pick: (a) keep `/locations/<city>/`, `/service-areas/<area>/`, and a consumer's `/near/<town>/`. Reason: the operator kept them, they are already 2 segments, and they keep place names out of the root namespace where services now live. Cost: none.
- Rejected: (b) flatten to `/<city>/`. It moves URLs that already follow the rule, adds root collisions, and makes `/<town>/` and `/<service>/<town>/` share a slug with different meanings.
- Evidence: T1 consumer record ("`/locations/<city>-ny/` and `/near/<town>-ny/` keep their prefixes"). T2 Marcus Miller (Bowler Hat 2015, via map-merged, slot B's read): `/locations/city/`.
- Pitfalls: an agent generalizes "no `/services/` prefix" to "no prefixes". Removed by the rule naming the prefixes that stay.
- Unasked: `/near/` is consumer-only (0 hits in framework skills). The rule should say "a geo prefix a business record defines is kept", not name `/near/`.

## Q4 Service-in-town spelling and parent

- Pick: (a) `/<service>/<town>/` whenever `/<service>/` is a root page, the hyphen form only when the service is not at root (a kept old URL, or nested under a category hub by record) or a business record picks it. Sub-question: yes, `/<service>/` must exist as a page whenever a new `/<service>/<town>/` is created. Reason: one deterministic answer per site, matching the operator's stated preference. Cost: a site that keeps `/services/<service>/` and adds new town pages gets hyphen-form town pages, which differs from what Buffalo D20 did by hand (4 pages at `/<service>/<town>-ny/` with no parent page).
- Rejected: (b) writer picks per site: invites mixed spellings on one site and a different answer per run. (c) operator picks at the checkpoint: a question on every build for a preference already stated.
- Evidence: T1 intake Source point 3. T1 consumer IA D20 and my route parse (root single-segment routes do not include the four services whose town pages are new). T2 disagreement recorded: Hawkins flat hyphen, Ahrefs nested for single-area businesses. T3 Google and Mueller 2021: neither ranks better.
- Pitfalls:
  - Parent path 404 on mixed sites. Removed by the parent-exists rule, with the hyphen form as the way out.
  - Buffalo's 4 existing new-shape pages contradict the parent rule. Removed by Q8: they are live URLs now and are kept.
  - Town slug format (`amherst-ny` versus `amherst`). Not this rule's. It stays wherever geo slugs are defined.
- Unasked: for a kept old service at `/services/<service>/`, is the hyphen town page `/<service>-<town>/` at root, or does the operator prefer the Buffalo shape for consistency with other new pages? One line from the operator settles it.

## Q5 National 3-segment shapes

- Pick: (a) keep `/solutions/<s>/` and `/industries/<i>/`. Features are sections of the solution page by default, `/solutions/<s>-<feature>/` only when a feature has its own query. Articles at `/blog/<slug>/` or `/resources/<slug>/`, pillars at the same level. Reason: these prefixes are already within the cap, and only the third segment breaks the rule. Cost: a feature URL no longer shows its solution, so the link lives in breadcrumbs and nav.
- Rejected: (b) drop type prefixes. It moves every national page into the root namespace for no gain under the rule, and `/<pillar>/<article>/` puts article slugs under pillar slugs that then collide with solutions and standard pages.
- Evidence: T1 `kit/process-national.md` URL patterns, `mapping/solution-hierarchy.md` (sub-solutions), `mapping/content-hub.md` (`/blog/[slug]` already the listed alternative). T1 `map-unit-types.ts` `TYPE_RULES`: RESOURCE under `/case-studies/` maps by prefix, which (a) keeps working. T3 Mueller 2024: "Make a useful structure. Make it easy for you to monitor."
- Pitfalls:
  - The operator's "no `/services/` prefix" may mean "no type prefix anywhere". Removed by asking once (below).
  - Deep resource hierarchies (old exception, 4 levels) have no successor. Removed by saying topic grouping is a hub page plus links.
- Unasked: does "no `/services/` prefix" extend to `/solutions/` on national sites? My pick assumes no, since the operator kept `/locations/` and `/near/`.

## Q6 E-commerce catalog

- Pick: (a) `/products/<slug>/` for every catalog size, every taxonomy level as its own flat slug under `/shop/<category>/`, hierarchy in breadcrumbs and nav, Hybrid and Hierarchical strategies deleted. Reason: one product URL regardless of category, and it removes a three-way decision table. Cost: a subcategory slug must be unique across the whole taxonomy ("accessories" under two departments needs two names).
- Rejected: (b) `/<category>/<product>/`: a product in two categories gets two URLs, and recategorizing moves the URL. (c) root `/<product>/`: products collide with category and standard-page slugs, the case ecommerce-keywords (#603) met with a category named like its only product.
- Evidence: T1 `kit/process-ecommerce.md` (flat option exists today), `mapping/product-catalog.md` URL strategy table, `kit/process-ecommerce-addon.md` (`/shop/[category]/[product]`, 3 segments). T3 Google e-commerce URL page: no depth guidance, examples use `/product/<words>`. MK: Shopify fixes `/products/<handle>` and `/collections/<handle>`. The ecommerce blueprint names no platform (0 "shopify" hits), so this is unverified here and matters only for a consumer on that platform.
- Pitfalls:
  - Duplicate subcategory slugs. Removed by the uniqueness step, plus a naming line in the rule (prefix the parent word).
  - `/collections/`, `/brands/`, `/guides/`, `/compare/` in `url-design.md` are already 2 segments and stay.
  - `ecommerce-ia-guide.md` says breadcrumb levels must be real pages. That still holds, since each level is a flat `/shop/<slug>/` page.
- Unasked: one category prefix or two? `url-design.md` has both `/shop/` and `/collections/`. Keep both meanings (taxonomy versus curated) or the rule section must say which is which.

## Q7 Count and coverage

- Pick: (a) non-empty path segments, home = 0, at most 2. Covers local-business, national-brand and ecommerce IA routes including targeted edits. Satellite, landing-page offers and technical-seo-fix out. `site-architecture-guide.md` separates click depth from path depth and stops counting home as level 1. Reason: it is the count arch-create-ia already uses and equals the satellite count, so only two prose files change convention. Cost: technical-seo-fix audits will not flag 3-segment URLs on existing sites.
- Rejected: (b) same cap for technical-seo-fix. It would report an existing site's ranking URLs as defects, against Q8 and the outside evidence.
- Evidence: T1 `test-audit-deliverable/libraries/rules/architecture.md` URL Depth ("Count forward slashes"), `test-audit-technical-seo/libraries/site-architecture-guide.md` Site Depth (home = Level 1), `arch-differentiate-satellite-anatomy/url-rules.md` Depth (home = 0, cap 3, enforced in `generate-sitemap.ts`), `_shared/scripts/offer-routes.ts` `offerRoutes` (`/<slug>/v/<variant>`). T3 Mueller 2018: slashes are not counted, click depth matters.
- Pitfalls:
  - "Count forward slashes" with a trailing slash gives 3 for a 2-segment URL. Removed by the blocks fork citing the rule's count.
  - Offers share the root namespace with services. Removed by the reserved-root list naming offer slugs as a source (blocks fork).
- Unasked: the `mini-blueprint` and any other route that dispatches arch-create-ia get the rule too, since it travels with the skill. Worth one line in the fork so "covers three blueprints" is not read as a scope check.

## Q8 Existing URLs on a rebuild

- Pick: (a) a URL live on the client's current site keeps its path and the rule governs new URLs. Reason: it is the operator's decision for the one real case, and every outside source agrees. Cost: rebuilt sites carry two shapes for years, and the IA needs a source of existing URLs.
- Rejected: (b) move everything with 301s. It spends rankings and redirect work for no gain, and the operator refused it on 64 URLs.
- Evidence: T1 consumer `url-structure-existing-urls.md` Facts. T1 `workspaces/website/blueprints/local-business-website.md` frontmatter `extension_points`: redirect-continuity attaches after `development-page-assembly`, so its inventory does not exist when the IA phase runs. T1 arch-create-ia has no existing-URL input (grep "existing", "redirect": 0 relevant hits). T2 Hawkins thread (jeff_taylor 2020-11-12): no reason to change a URL that ranks. T3 Mueller 2021: no benefit to an artificially flat structure.
- Pitfalls:
  - "From the redirect-continuity inventory when present" will almost never be true at IA time. Removed by making a business record the source (as Buffalo did under `goals/`), with the inventory as a fallback only when it already exists.
  - No record means the IA treats the site as new and moves everything silently. Removed by the IA asking at its checkpoint when the business records name a current site but list no URLs. That is a question, not a block.
  - Kept rows look like violations to the audit and to a later targeted edit. Removed by marking kept rows in the IA (a decision row, as D20 did) and by the blocks fork honouring that mark.
  - A kept URL whose page is dropped from the new site. Not this rule's. redirect-continuity owns it.
- Unasked: who writes the existing-URL record, and when? Options: info-gathering writes it from the current site, the operator supplies it through admin-add-business-records, or the redirect inventory script runs earlier. This decides whether Q8a works without a human step.

## Questions the fork does not ask (collected)

- U1 Does "no `/services/` prefix" extend to national type prefixes (Q5)?
- U2 Who writes the existing-URL record before the IA runs (Q8)?
- U3 On a site that keeps `/services/<service>/`, are new town pages hyphen-form at root or `/<service>/<town>/` without a parent page, as Buffalo has now (Q4)?
- U4 Does `url-design.md` survive once the rule leaves it (Q1)?
