# Fork notes: build-routes (slot C)

Blind notes, written before reading any other slot's build-routes file. Rule as locked (rule-shape Taken 1a to 8a): downstream skills use the IA route as written and never restate the rule. This file answers how the build delivers that.

Evidence tiers used below: T1 = ran it locally 2026-11-14. T2 = read the named source at HEAD 2026-11-14 (path plus function or section). T3 = carried chart record (map-merged.md, rule-shape Taken, operator record in Buffalo Exterminators `.spec/shared/business/goals/url-structure-existing-urls.md` Facts, 2026-11-12). No web search was run. Anything not at T1 or T2 is marked unverified and no pick rests on it.

## Q1: How the Astro build puts each named-family member at its exact IA route

### Pick: (a) one root `src/pages/[...route].astro`

Reason: (a) is the only option where no route is derived. The exact route already reaches the build: writer manifest units carry `route` (T2 `_shared/scripts/family-membership.ts` `loadWriterManifest` reads `unit_id` and `route`; template composition `pages[]` holds unit ids only). So the build joins `pages[]` to the manifest and emits each member at its `route`. One mechanism serves `/<service>/`, `/<service>/<town>/`, `/products/<slug>/`, `/locations/<city>/` and a kept 3-segment URL on a rebuild (Taken 8a), because depth and prefix stop mattering. Signpost 3a (fewer parts, remove the duplicate derivation) and 7a (one record per fact: the IA route).

Shape, exactly:

1. One `src/pages/[...route].astro` per site. Its `getStaticPaths` imports a generated member list (`{route, family, unit_id}` per resolved member) and emits `params.route` = the IA route without its outer slashes, `props` = family and unit id. It renders through the family's template component (steps 4 to 7 of Named Template Types move into that component unchanged). `getStaticPaths` cannot read a frontmatter variable (T1: first scratch build failed with `MEMBERS is not defined`), so the list must be an imported module in the built site, written once by the single-writer step that already runs `family-membership.ts check` before page enumeration (`prep/compute-batch-assignments.md`).
2. `dev-build-astro/subroutines/phases/page-assembly.md` Named Template Types step 2: replace `src/pages/[collection]/[...slug].astro` with the one root route. Step 8: `route` is the member's IA route, not "from the entry slug under the collection route prefix". This also removes a present contradiction: the same file's Output section already says the binding `route` "is the page's IA url" (T2).
3. Page File Strategy Gate table in the same file: the named-family row points at the one root route. The CUSTOM violation text and Check 18 stay as they are (T2 `scripts/lib/architecture/composition-checks.js` `checkCustomPageFileStrategy` reads the page map and requires a static file per custom composition; it never inspects family routes).
4. Content Collections stay as the data layer per family (step 3, 5.1a schemas). A collection name becomes a data name only. Nothing reads a URL from it.
5. `phases/whole-skill-default.md` Service Page Template: delete the link builder `<a href={/services/${slug}}>` (T2, Related Services in that section). Related-service links come from the `service-family-routes` projection hrefs, which page-assembly Route projection consumption already mandates ("components never synthesize sibling-family URLs from slugs", T2). The example as written teaches a pattern the architecture verifier already fails in built sites (T2 `scripts/verify-astro-architecture.js` `checkInlineUrlSynthesis`, fixture `fail-template-href-from-slug` in `scripts/verify-route-source-fixtures.js`). Fix the example to carry hrefs; add no new builder.
6. `kit/README.md`: no change for this shape. Its route-file notes cover `page-template.astro` (dedicated pages, still right) and the EmDash entry route (Q2 below). No new kit pattern file for `[...route].astro`: page-assembly shows the file inline today for `[collection]/[...slug].astro` and can show the new one the same way. A kit pattern would be a second copy of the shape.

Cost: page-assembly, its gate table, whole-skill-default's membership-branching line ("use `[slug].astro` with Content Collections", Development Sub-Phase DAG, T2) and the Service Page Template example all change in one leaf. Built sites gain one generated member-list module. A template error in any family fails the one route file's build, but an Astro build is all-or-nothing today, so no page that built before is lost.

### Rejected

(b) Per-family files at a shared prefix plus a root catch-all for the rest. Two route shapes and two step-8 rules stay forever. The SERVICE family has no shared prefix under Taken 2a and 4a (members at `/<service>/` and `/<service>/<town>/`, T2 `write-content/scripts/map-unit-types.ts` TYPE_RULES maps SERVICE, SERVICE-LOCATION and SERVICE-AREA-COMBO to one unit type), so the catch-all exists anyway. Prefixed families keep deriving route from slug under prefix, so one off-pattern member (a kept URL under Taken 8a, a renamed prefix in a business record) rebuilds at the wrong route or needs a third rule for which file emits it. That is the derivation M4 names as the producer of the old shape, kept.

(c) Keep `[collection]/[...slug].astro` and name collections after the IA prefix. For SERVICE the prefix is each service's own slug, so either the collection is `services` and the banned `/services/` prefix returns, or there is one collection, schema and template copy per service, with `[collection]` meaning service slug and an empty rest segment for `/<service>/` itself. That is (a) rebuilt with worse names and duplicated schemas. It also keeps M4 whole: route from slug under prefix.

### Evidence

- T1, scratch Astro build, 2026-11-14, `/tmp/claude-1000/astro-catchall-C` on the framework repo's astro 7.3.3 (`node_modules/astro/package.json`), no network: one `src/pages/[...route].astro` emitting `/bed-bugs/`, `/bed-bugs/amherst-ny/`, `/ants/amherst-ny/` (no `/ants/` parent, per Taken 4a), `/products/widget/`, `/locations/summit-nj/` and kept `/services/old-service/old-town/`, dispatching to three template components by family prop, alongside dedicated `index.astro`, `about.astro` and `services.astro` (hub). All 9 dist pages built; each dist file carried its family's template marker; the hub and custom pages served from their dedicated files.
- T2 `dev-build-astro/subroutines/phases/page-assembly.md`: Named Template Types steps 2 and 8 (route file and route derivation), Page File Strategy Gate table, Output section (binding route is the IA url), Route projection consumption paragraphs. Read 2026-11-14.
- T2 `_shared/scripts/family-membership.ts` (manifest units carry `route`; check output `families` maps template type to unit ids; a unit claimed by both a custom composition and a family is an error) and `dev-build-astro/scripts/extract-template-family.ts` `discoverPages` (route resolves as `unit.route ?? frontmatter.route`). Read 2026-11-14.
- T2 `dev-build-astro/subroutines/phases/whole-skill-default.md` Service Page Template (`/services/${slug}`) and Development Sub-Phase DAG membership branching; `kit/README.md` sections page-template.astro, page-url.ts, emdash/pattern-emdash-entry-route.astro. Read 2026-11-14.
- T3 map M4 (build re-creates the old shape; a built route that differs from the IA route stops late at the href gate) and M8; rule-shape Taken 2a, 4a, 8a.

### Pitfalls

- P1: Astro does not fail when the catch-all emits a route a static file also owns; it warns and silently drops the member (T1: adding `/about/` to the member list gave `Could not render /about from route /[...route] as it conflicts with higher priority route /about`, exit 0, dedicated file served). Removed for unit overlap by `family-membership.ts check`, which already errors when a custom composition and a family claim one unit, so the catch-all never emits a CUSTOM, HOME or SECONDARY unit. Not removed for two different units sharing one route: that is the duplicate-route question in forks/blocks.md, and any new refusal is the operator's (signpost 4a). The build leaf must not rely on the Astro build failing here.
- P2: Parallel page batches cannot all write one route file. Removed by writing `[...route].astro` and the member list once, before batches, from the resolver output that `prep/compute-batch-assignments.md` already requires before page enumeration (T2). Batches keep writing family template components and data only, and still record one binding per member (step 8).
- P3: A root catch-all looks like the banned CUSTOM-in-dynamic-route shape. Removed by wording, not code: the gate keeps the CUSTOM rule and Check 18 keeps enforcing it from the page map (T2 above); the catch-all emits resolved named-family members only. Precedent exists for one file serving two families (T2 `dev-build-astro/test/composition-page-map.test.ts` criterion 1: shared `[hub]/[slug].astro` serves two families, checks 16 to 18 pass).
- P4: Offer pages also live at root (`src/pages/<slug>/...`, Offer-Scoped Paths, T2). Removed by scope: offer runs are a separate family-membership mode (landing census, no template families), so an offer run writes no member list and no catch-all. The leaf states this in page-assembly so nobody emits offer routes from the member list.
- P5: Trailing-slash spelling of `params.route` versus the IA route. Removed by normalizing once when the member list is written (strip outer slashes for the param, keep the IA route verbatim in props and bindings). Built sites run `trailingSlash: 'never'` (T2 `kit/pattern-astro-config-template.mjs`), which my scratch build did not exercise; the leaf's build proof should use the kit config spelling, not Astro defaults.

### Question the fork does not ask

Which existing gate, if any, compares the dist route list against `.page-bindings.json` routes? P1 shows a member can vanish from dist while its binding remains. If no existing gate compares them, closing that hole is a blocks-fork decision, not a build-leaf add-on.

## Q2: EmDash-converted sites

### Pick: in scope, but only the route-source half; already-converted sites out

Reason: two different things share the EmDash label. The kit sitemap pattern and entry route are copied into a site at conversion and then belong to that site; changing the kit does not rebuild converted sites (T2 `kit/README.md` pattern-emdash-sitemap-route.ts: "Copy byte-unchanged"). Those sites keep working and stay out. What is in scope is the route source for future conversions, because Q1(a) removes the files conversion keys on today, and because one default in the kit invents a route nobody recorded.

In scope, exactly:

1. `kit/emdash/pattern-emdash-sitemap-route.ts` `resolveEntryPath`: when `url_pattern` is null it falls back to `/${collection}/{slug}` (T2). That default is the same derivation class as step 8: an entry with no recorded pattern gets a sitemap URL under a prefix no entry route may serve. Remove the invention: no pattern means the entry is non-canonical here (the function already returns null for patterns with unresolved tokens). Cost: a collection seeded without a pattern drops from the sitemap instead of appearing at a guessed URL; see pitfall P2.
2. `dev-build-emdash` conversion inputs that hardcode the old shape: `scripts/lib/route-families.ts` classifies families from `src/pages/<family>/[slug].astro` files (T2, file header and `scanRouteFamilies`), and `scripts/build-seed.ts` seeds each family collection with `urlPattern: "/" + template.templateType + "/{slug}"` (T2). After Q1(a), a new site has neither per-family route files nor a prefix pattern that fits `/<service>/<town>/`. The conversion already reads `.page-map.json` for data files (T2 build-seed, `dataFileFor` by entry route); family classification and the seeded pattern need to read routes from that same record (bindings now carry exact IA routes per Q1) instead of from `src/pages` folder names. This is dev-build-emdash work, and it can be its own leaf sequenced after the build leaf; naming it here keeps Q1 from silently breaking the next conversion.

The entry-route pattern itself stays per-collection: it loads one entry by slug for one `[COLLECTION]` (T2 `kit/emdash/pattern-emdash-entry-route.astro`), and `kit/README.md`'s usage note already allows root placement for a `/{slug}` pattern. Where a converted SERVICE collection lands (`/{slug}` at root) follows from the seeded pattern above, not from a new pattern file.

### Rejected

Fully out, with the reason "EmDash is a different lane": false for future conversions. route-families would find no `<family>/[slug].astro` on a catch-all-built site and report `TEMPLATE_NO_ROUTE` findings (T2 `dev-build-emdash/subroutines/convert.md` finding table), so every later conversion starts broken. Leaving it out does not keep parts fewer; it moves the break to conversion day.

Fully in, with converted sites migrated to new patterns: signpost 6a and Taken 8a refuse migrating live sites for structure alone, and kit edits do not reach copied files anyway. No gain, real risk.

Same route source in the strong sense (sitemap reads the IA route per entry): a converted site has no IA at request time; its recorded route source is the collection `url_pattern` seeded at conversion. Making that pattern truthful at seed time (item 2) is the same principle, one record per fact, without inventing a runtime IA lookup.

### Evidence

- T2 `dev-build-astro/kit/emdash/pattern-emdash-sitemap-route.ts` `resolveEntryPath` (null pattern falls back to `/${collection}/{slug}`; unresolved tokens return null) and its GET handler (pattern read from `_emdash_collections.url_pattern`). Read 2026-11-14.
- T2 `dev-build-astro/kit/emdash/pattern-emdash-entry-route.astro` (one collection per copy, `Astro.params.slug`, placement note in header) and `pattern-emdash-sitemap-collection-route.ts` (flat sitemap owns the path). Read 2026-11-14.
- T2 `dev-build-emdash/scripts/lib/route-families.ts` header and `RouteFamily` type (family = directory under `src/pages` with `[slug].astro`); `dev-build-emdash/scripts/build-seed.ts` family plans (`urlPattern` from template type; `.page-map.json` read for data files); `dev-build-emdash/subroutines/convert.md` (`TEMPLATE_NO_ROUTE`, `SSR_FAMILY_TEMPLATED`). Read 2026-11-14.
- T3 signposts 6a, 3a; rule-shape Taken 8a; map M4 (sitemap default named as part of the old-shape producer).

### Pitfalls

- P1: A combo member's route (`/<service>/<town>/`) cannot be expressed as one collection `urlPattern` plus a one-segment slug. Under a `/{slug}` pattern it needs a two-segment entry slug. Whether EmDash entry slugs may contain a slash is unverified (no local source read answers it, no web search run). Removed only by answering it in the conversion leaf before seeding patterns; if slugs cannot carry a slash, the leaf needs a per-entry route source for that collection, which is a bigger change and should be reported, not worked around with hyphenated URLs (Taken 4a fixes the spelling).
- P2: Dropping the `resolveEntryPath` default changes sitemap output for any future collection seeded with a null pattern (entries drop out). Removed by item 2: seeding always writes a pattern from recorded routes, so null means "not routable", consistent with the `routable = 1` filter the sitemap query already applies (T2 GET handler).
- P3: Sequencing. If the build leaf lands and a conversion runs before the dev-build-emdash leaf, the fit check fails loudly with `TEMPLATE_NO_ROUTE` (T2 convert.md). That is a stop, not silent damage; the chart should still sequence the conversion leaf before the next planned conversion.

### Question the fork does not ask

Can an EmDash entry slug contain `/`? The whole Q2 shape for the SERVICE family turns on it (see P1).

## Q3: `has_child_pages` from tree nesting, path descent, or both

### Pick: (a) IA Site Tree nesting, replacing path descent

Reason: the contract already defines the field by placement, not by path. `write-content/kit/contracts.md` says "true when the IA places other pages under this route" (T2), and `custom-page.md` Step 6 writes Overview copy about "the pages under this one" (T2). Path descent in `mapRows` was a proxy for placement; under Taken 2a the proxy breaks for the main hub (M5). The tree is the one record of placement (signpost 7a); the ecommerce IA template already places `/products/<slug>/` rows under category rows in the tree while their routes sit outside the category path (T2 `arch-create-ia/kit/architecture-template-ecommerce.md`), so placement and path were never the same fact. Rule-shape Taken 4a also says breadcrumb and link parents come from the IA, never from truncating the URL; the same applies here.

Mechanics: `parseIaRows` in `write-content/scripts/map-unit-types.ts` currently strips the tree prefix (`line.replace(/^[\s│├└─-]+/, '')`, T2) and returns flat rows. Carry depth from that prefix instead (count the tree columns before the branch marker; the site-tree format is fixed by `arch-create-ia/subroutines/output/site-tree-diagram.md`). `mapRows` then sets `has_child_pages` when a later row sits deeper before the next row at the same or shallower depth. Output field, callers and `custom-page.md` do not change. `strictDescendant` stays for its other use in `classify` (RESOURCE under `/case-studies/`, T2).

Cost: `IaRow` gains a depth field and `parseIaRows` a prefix measurement; every caller of `parseIaRows` sees the new field (it is additive). One behavior change outside the hub case: a row in a flat Page Inventory has no nesting, so it gets false where path descent would have given true for a prefixed hub. That is the honest reading of the contract (no record places pages under it), and the arch-create-ia deliverable is the tree format.

### Rejected

(b) Path descent or tree nesting: two derivations of one fact. The path half reintroduces lexical parenthood that Taken 4a rejects, and it can disagree with placement (a kept 3-segment URL under a root service marks the service a parent even when the tree places the town page under the hub). Each future non-path placement reopens M5. Its only gain is covering inventory-only inputs, where the contract has no placement record to read.

(c) Leave it: the `/services/` hub is a CUSTOM page whose job under Taken 2a is listing the root services; with `has_child_pages` false its writer skips the Overview framing section permanently (T2 custom-page Step 6). That sacrifices working copy to keep a proxy, against signpost 3a.

### Evidence

- T1, ran the real script 2026-11-14: `bun .claude/skills/write-content/scripts/map-unit-types.ts /tmp/claude-1000/ia-tree-C.md LOCAL` on a scratch IA with `/services` as a CUSTOM hub nesting `/bed-bugs`, `/bed-bugs/amherst-ny` and `/ants`. Output: `services` `has_child_pages: false`; `/locations` (prefixed children) true; `/bed-bugs` true. The defect is exactly the hub case.
- T2 `write-content/scripts/map-unit-types.ts`: `parseIaRows` (tree prefix stripped; hierarchy and inventory candidates merged, deduped by route plus TYPE), `strictDescendant`, `mapRows` (`has_child_pages` from `strictDescendant` over all rows), TYPE_RULES in `classify`. Read in full 2026-11-14.
- T2 `write-content/subroutines/units/custom-page.md` Step 6 and its Input table; `write-content/kit/contracts.md` `has_child_pages` definition; `write-content/subroutines/prep/extract-unit-specs.md` (field emitted by the script at Step 4, route used verbatim). Read 2026-11-14.
- T2 `arch-create-ia/subroutines/output/site-tree-diagram.md` worked trees and `arch-create-ia/kit/architecture-template-ecommerce.md` (product rows nested under category rows, routes outside the category path). Read 2026-11-14.
- T3 map M3 (route readers work for any route; probed root routes map to service pages) and M5.

### Pitfalls

- P1: Depth parsing breaks if a written IA varies tree spacing. Removed by measuring whole tree columns (`│   `, spaces, branch markers) as produced by the site-tree format, and by the leaf testing `parseIaRows` against the architecture templates' own trees (they are the format's source examples, T2 above). A row with no branch marker is depth 0, matching the home row today.
- P2: Hierarchy and inventory both present: `candidates` merges both, dedupe keeps the first row per route plus TYPE, and hierarchy lines come first (T2 `parseIaRows`). Removed by keeping that order, so the depth that survives is the tree's.
- P3: Home (`/`) gets true under both derivations today (T1 output). Only `custom-page` reads the field (T2 grep over write-content: contracts, extract-unit-specs, custom-page), and home is `core-homepage`, so no copy changes. No removal needed; stated so the leaf does not "fix" it.
- P4: Deeper-row rule versus direct-child rule: a hub with only grandchildren deeper through an intermediate row still gets true under "a row with deeper rows under it". That matches Step 6 framing copy (it never enumerates children, T2). No removal needed.

### Question the fork does not ask

Does any live producer feed write-content prep an inventory-only IA (no Page Hierarchy)? `Page Inventory` appears in design-create-mockup contracts (T2 grep) but the IA deliverable for write-content comes from arch-create-ia's tree output. If an inventory-only path exists, its hubs lose Overview under (a) and the leaf should name that acceptance in its criteria.

## Q4: Which examples change, which stay

### Pick: change every example that teaches a route shape or a built href; keep data names, fixtures and recordings

Reason: downstream skills must "use the IA route as written and never restate the rule" (Taken 1a), so examples may keep concrete slugs but must stop modeling `/services/<x>` child routes, 3-segment routes, or hrefs built from slugs. One test decides each example: would an agent copying it produce a route or href the IA did not write? Counts below are T2 greps I ran 2026-11-14 over each named file.

Change:

1. write-content: `kit/templates.md` (`route: /services/[service-slug]`, 1 hit) and `kit/quickref.md` (same, 1). `subroutines/prep/init-manifest.md` (`route: /services/[slug]`, 1). `subroutines/prep/extract-unit-specs.md` (`route: "/services/[slug]"`, `to_route: "/services/[related]"`, 2). Replacement shape: root service examples (`/bed-bugs`, `/[service-slug]`) with the hub shown once at `/services`. The same files' `/products/[slug]`, `/solutions/[slug]`, `/locations/[slug]` examples stay (Taken 3a, 5a, 6a).
2. design-create-compositions: `SKILL.md` and `kit/contracts.md` nav href examples (`/services/plumbing`, `/services/electrical`, 3 and 4 hits) and `subroutines/prep/page-planner.md` route examples (4 hits) become root hrefs. The dropdown parent href `/services` without a child segment is the hub and stays wherever it appears.
3. dev-build-astro: `subroutines/phases/whole-skill-default.md` (Q1 item 5, plus a data example carrying `route: /services/exhaust-fan-installation`, 8 `/services/` hits total). `libraries/content-separation-patterns.md` (9 hits, including "dynamic route families (`/services/[slug]/`)" and nav href examples): the route-family wording becomes the root catch-all; hrefs become root routes. `subroutines/prep/shared-data-prepass.md` (2 hits, nav example JSON): hrefs only. The projections themselves read hrefs from the navigation spec and forbid guessing URL transforms from slugs (T2 shared-data-prepass production projections 4 to 8), so no mechanism changes there.
4. test-audit-technical-seo `kit/schema-recommendations-template.md` (4 hits): `[site-url]/services/[service-slug]` and the 3-segment `[site-url]/services/[service-slug]/[city-slug]` `@id` and `url` templates become `[site-url]/[service-slug]` and `[site-url]/[service-slug]/[city-slug]`. This template is filled into client output, so it teaches URLs, not just agents.
5. arch-create-ia: `kit/architecture-template-service-area-business.md` and `kit/architecture-template-physical-location-business.md` (`/services/[slug]` rows, 1 each): rows keep nesting under the `/services` hub row, routes become `/[slug]` (this pairs with Q3a: nesting holds placement while routes flatten). `kit/architecture-template-b2b.md`: `/resources/[pillar]/[slug]` rows become `/resources/[slug]` (Taken 5a); its 2-segment rows stay. `kit/architecture-template-ecommerce.md`: `/shop/[dept]/[cat]` rows become one flat slug per taxonomy level under `/shop/` (Taken 6a); `/products/[slug]` stays. `subroutines/output/site-tree-diagram.md` worked examples (`/services/drain-cleaning`, `/services/botox` and similar, 4 hits): root routes, same tree nesting. (The rule text, mappings and blueprints are rule-shape's leaf, not this fork.)

Stay, verified no change needed:

1. design-create-components `kit/`: its only non-fixture files are `kit/contracts.md` and `kit/quickref.md`, zero route hits (T2 grep). The rest is `kit/fixtures/…`, off route.
2. `docs/`: the framework `docs/` holds only `docs/reference-index.md`, zero route hits (T2). No docs leaf.
3. arch-create-ia `kit/architecture-template-b2c.md`: all rows already 2 segments or fewer, no `/services/` (T2 route listing).
4. Fixtures, recordings and proof-harness seed routes everywhere (T3 M8: no code checks depth or prefix, so seeds stay valid data). Includes dev-build-astro test fixtures that seed `/services/…` routes and the route-source fixtures (their fail fixtures must keep failing for slug-built hrefs; changing their seed routes is not needed for the rule to hold).
5. Data directory and collection names: `src/data/services/` in built-site examples (whole-skill-default `_registry` imports, page-assembly Vocabulary Contract `src/data/services/_section-map`, 9 hits in whole-skill-default are mostly this), `map-unit-types.ts` OUTPUT_DIRS (`service-pages` and siblings), content-collection names. These are file paths in generated projects, not URLs; renaming buys nothing and churns every recorded project import. Review each hit individually: fix the href and route hits, leave `data/services` hits.
6. Hub and kept-prefix examples: `/services` as a page href, `/locations/<city>`, `/products/<slug>`, `/shop/<category>`, `/solutions/<s>`, `/blog/<slug>` in every file above (Taken 2a, 3a, 5a, 6a).

### Rejected

Global search-and-replace of `/services/` across skills: it corrupts the hub's own hrefs where a trailing slash is written, the `src/data/services/` file paths (stay item 5), and fixture seeds that must stay (stay item 4). The change set is per-file example edits chosen by the one test above.

Examples-only leaf with no mechanism edits (treat page-assembly step 8 and the whole-skill-default link builder as "examples"): rejected as a scope dodge. They are the producer M4 names; Q1 items 2 and 5 are mechanism, and splitting them from the example cleanup is what map pitfall "build re-creates `/services/`" warns about.

Leaving the schema template (change item 4) because audits only report: the template text is pasted into client-facing schema with example URLs; a wrong-shape `@id` teaches the client site a URL shape the IA never wrote. It is one file, four hits.

### Evidence

- T2 per-file greps 2026-11-14 for `/services/`, `/services/${`, `services/[`, `data/services`, `[collection]` and `[...slug]`, `[slug]`, and 3-segment service examples over all files named in Q4 plus `design-create-components/kit/contracts.md`, `kit/quickref.md`, the five arch-create-ia architecture templates and `docs/reference-index.md`. Counts and sample lines recorded in the pick above.
- T2 route listings of `architecture-template-b2b.md`, `-b2c.md`, `-ecommerce.md` and `site-tree-diagram.md` (full Page Hierarchy rows). Read 2026-11-14.
- T2 `dev-build-astro/subroutines/prep/shared-data-prepass.md` production projections (hrefs sourced from the navigation spec; "Do not guess URL transforms from titles or slugs alone"). Read 2026-11-14.
- T3 map M8 (fixtures need no change), rule-shape Taken 1a (one worked example per scope in the rule home; other files keep no number or pattern), CHART off-route list (fixtures and recordings, `routeParent`) carried in forks/build-routes.md Carries.

### Pitfalls

- P1: Example edits drift into restating the rule ("services now live at root because…"). Removed by Taken 1a wording rule: examples show routes, the arch-create-ia `kit/contracts.md` URL Rule section is the only prose home; downstream files that need to say why cite it.
- P2: A changed example silently changes a block (for example an audit or writer check keyed to example text). Removed by keeping this pass to example routes and hrefs only; any wording that changes what blocks goes to forks/blocks.md per signpost 4a (map pitfall: smuggling new blocks through example cleanup).
- P3: Mixed hits in one file (whole-skill-default holds the `/services/${slug}` builder, a `/services/<slug>` route example, and `src/data/services/` paths that stay). Removed by deciding per hit with the one test in the pick, not per file.
- P4: Recording or fixture suites that prove these skills re-run against changed examples and fail on text match. Unverified which suites pin example text (no such suite read). Removed by the leaf re-running each touched skill's local verification named in its own docs; if a suite pins a service route example, that suite's fixture is proof data and stays unless it asserts the old shape as expected output, which the leaf then reports instead of editing silently.

### Question the fork does not ask

Do the design-create-compositions and build proof harnesses assert on the nav-example hrefs being changed (for example a recorded composition containing `/services/plumbing` as expected output)? If yes, those recordings are the one fixture class that may need re-recording, and M8's "none must change" was scoped to depth and prefix checks, not to example-text assertions.

## Summary of picks

- Q1 (a): one root `[...route].astro` emitting every resolved named-family member at its IA route from the manifest; step 8 records the IA route; the `/services/${slug}` link builder is deleted in favor of projection hrefs; no new kit pattern.
- Q2: kit sitemap default and dev-build-emdash conversion inputs in scope for the route record; converted sites and the entry-route pattern stay.
- Q3 (a): `has_child_pages` from Site Tree nesting depth, replacing path descent.
- Q4: change route and href examples in the 11 files named above plus 3 arch-create-ia files; no change to design-create-components `kit/`, `docs/`, fixtures, recordings, proof seeds, or `src/data/services/` names.
