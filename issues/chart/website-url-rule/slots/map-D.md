# Map D: website-url-rule (#620)

Slot D, blind. HEAD `25067ae595` (`git log -1`, 2026-11-14). All paths under `.claude/` unless stated. "Segments" = path segments, home = 0.

## Summary

The old rule is prose in about 12 files, and no website code checks depth or the `/services/` prefix. Delivering the rule is a text change plus four code behaviours that shift with route shape (F9 to F12). The operator's own consumer record already answers three open points for one site (F14). The biggest unasked question is a rebuilt site's existing URLs (Q11).

## Findings

### (a) Rule text an agent follows (all confirmed at HEAD)

- F1 `skills/arch-create-ia/kit/contracts.md`, "URL Depth Rules" table (Local 2 with 3 for combos, National 3 to 4, E-commerce 3 to 5) and "Local Scope" registry rows "(PLB, 3-level URL)", "(SAB, 3-level URL)".
- F2 `skills/arch-create-ia/kit/process-local.md`: PLB-2 and SAB-3 "Category Pages Rule" (services are children of `/services`, hubs at `/services/<category>`), PLB-3, PLB-4, SAB-4, SAB-5 ("3-level URL"), Common Steps 3 ("max 2 levels except combo pages"), "Validation Checklist" Common and "Category Hub Validation".
- F3 `skills/arch-create-ia/subroutines/structure/url-design.md`: "URL Depth Rules by Scope", "Hub Pages" (`/services` lists all services), "E-commerce URL Patterns", category hub block, "Validation", and an input `max_depth` that the national kit sets to 4 and the e-commerce kit to 5.
- F4 `subroutines/mapping/plb-locations.md` and `sab-service-areas.md` (8 `/services` matches each, "3-level URL allowed"), `libraries/location-page-guide.md` "When to Create SERVICE-LOCATION Pages".
- F5 National: `kit/process-national.md` ("IA Depth: 3-4 levels", `max_depth: 4`, checklist "max 3 levels (exception ... 4)"), `mapping/solution-hierarchy.md` (`/solutions/[solution]/[feature]`, 3 segments), `mapping/content-hub.md` (`/resources/[pillar]/[article]`, 3 segments, with `/blog/[slug]` already offered as the alternative). `/industries/[slug]` is already 2.
- F6 E-commerce: `kit/process-ecommerce.md` ("IA Depth: 3-5 levels", `max_depth: 5`, `/shop/[department]/[category]/[subcategory]`), `mapping/product-catalog.md` (Flat, Hybrid, Hierarchical table), `libraries/ecommerce-ia-guide.md`, `kit/process-ecommerce-addon.md` (`/shop/[category]/[product]`). Flat `/products/[slug]` already exists as one option.
- F7 Blueprints: `workspaces/website/blueprints/national-brand-website.md` ("Deeper URL hierarchy (3-4 levels vs 2-3)"), `ecommerce-website.md` (two lines, "max 3-5 levels"). `local-business-website.md` has no depth number.
- F8 Checker and audit prose:
  - `skills/test-audit-deliverable/libraries/rules/architecture.md` "URL Depth": "max 2 levels (except combo pages = 3 levels allowed)", check "Count forward slashes", High. No website blueprint dispatches test-audit-deliverable (grep `test-audit-deliverable` under `workspaces/website`: 0 hits). It runs only when the orchestrator routes to it (`workflow/orchestrator/delegation.md`, `domain-routing.md`).
  - `skills/test-audit-technical-seo/libraries/site-architecture-guide.md` "Site Depth": most pages within 4 levels, flag 5+, and it counts home as Level 1 (`/services/plumbing` = Level 3). It lists `/services/plumbing/drain-cleaning` as a good URL.
  - `skills/_shared/libraries/r1-r7-execution-method.md` "Information architecture", "URL depth" bullet. Its only consumers are test-audit-journey-strategy and the strategy workspace (grep, 15 files). The website IA writer never reads it.

The report said "5 places". At HEAD the rule or a depth number is stated in 17 files (F1 to F8).

### (b) Examples and templates that only show the old pattern

`/services` match counts per file (grep -c): arch-create-ia `kit/architecture-template-physical-location-business.md` 2, `architecture-template-service-area-business.md` 2, `subroutines/output/site-tree-diagram.md` 6; test-audit-technical-seo `kit/schema-recommendations-template.md` 4; write-content `kit/templates.md` 1, `kit/quickref.md` 1, `subroutines/prep/init-manifest.md` 1, `extract-unit-specs.md` 2; design-create-compositions `SKILL.md` 4, `kit/contracts.md` 5, `subroutines/prep/page-planner.md` 4; dev-build-astro `libraries/content-separation-patterns.md` 10, `subroutines/prep/shared-data-prepass.md` 4, `subroutines/phases/whole-skill-default.md` 11; design-create-components `kit/` 9 files; `docs/` 1 file. `kit/quickref.md` and `subroutines/targeted/apply-change.md` of arch-create-ia have none.

### (c) Code that derives from route shape

No website code depends on the `/services/` literal, and none compares a segment count to a number (my greps plus an Explore pass over dev-build-astro, design-create-compositions, test-audit-technical-seo, test-verify, write-content, `_shared/scripts`, dev-build-redirects, `workflow/scripts`, `hooks`; cited lines spot-checked). No code builds breadcrumbs; they come from composition data (`whole-skill-default.md`, `chrome.breadcrumbs`). Four behaviours change:

- F9 `skills/_shared/scripts/batch-size-fit.ts` `routeParent`, used only by `siblingHeroes` in the same file (grep: one file). Depends on the parent path, not on a literal. Today `/about/`, `/contact/` and the `/services/` hub already share parent `/`. Under the rule every service joins that group, and `/<service>/<town>/` pages group per service.
- F10 `skills/write-content/scripts/map-unit-types.ts` `has_child_pages` (`strictDescendant`): derived from path descent. If `/services/` stays as a hub while services sit at root, the hub gets `has_child_pages: false` and `write-content/subroutines/units/custom-page.md` Step 6 writes no Overview section. `/<service>/` gains `true` when it has town pages, which only matters for CUSTOM rows.
- F11 `map-unit-types.ts` `unitId` = last segment. `/botox/summit-nj/` and `/locations/summit-nj/` both want `summit-nj`, and `mapRows` renames the later one to its joined segments. Same as today, it only changes the fallback names. `URL_RULES` bind exact `/about`, `/contact`, `/privacy`, `/terms`, `/pricing` before TYPE, so a root service with one of those slugs is typed as a core page. `TYPE_RULES` use the TYPE column and work for any route.
- F12 dev-build-astro route files, prose not code: `subroutines/phases/page-assembly.md` says a family goes to `src/pages/<collection>/[...slug].astro` and takes "`route` from the entry slug under the collection route prefix". `kit/README.md` (Usage, "Copy once per routable collection") allows `./src/pages/[slug].astro` for a `/{slug}` pattern, with no guidance when two families both sit at root or for `/<service>/<town>/` where the first segment varies. `kit/emdash/pattern-emdash-sitemap-route.ts` `resolveEntryPath` defaults to `/${collection}/{slug}` and substitutes only `{slug}`.

Works for any route: `arch-create-ia/scripts/check-keyword-duplicates.ts`, `dev-build-astro/scripts/verify-nav-closure.js`, `verify-href-gate.js` (exact built file), `verify-page-map.js`, `_shared/scripts/family-membership.ts`, `extract-template-family.ts`, dev-build-redirects scripts. `verify-nonindexable-archetypes.js` matches the last segment against `kit/nonindexable-archetypes.json` (`search`, `confirmation`, `thank-you`, ...), so a root slug with one of those names is treated as non-indexable.

Proof scripts with `/services/` seed routes (`workflow/scripts/run-batch-lane-trace.ts` including its writer prompt text, `run-unit-outcome-proof.ts`, `run-extract-worker-reads-proof.ts`, `run-internal-gate-function-proof.ts`, `test-verify/scripts/test-meta-content-coverage-cases.ts`) use them as arbitrary data. None asserts on the prefix.

### (d) Fixtures and tests

- F13 `grep -rlE '/services/' .claude`: 766 files, 723 of them under test or fixture paths (hooks/tests/fixtures 427, of which client-voice-spine 234, finished-site-review 62, composition-spine 32, technical-seo-crawl 23, schema-spine 18; dev-build-astro/test 150). 18 fixture files carry a 3-segment `/services/x/y/` route. No fixture must change for the rule to hold, because no code checks depth or prefix. Fixtures change only if code changes: the four test files asserting `sibling_heroes` grouping (`hooks/tests/batch-lane-rewrite.test.ts`, `website-rewrite.test.ts`, `output-dir-identity.test.ts`, `client-voice-spine.test.ts`) if `routeParent` changes, and the two IA fixtures (`keyword-intent`, `apply-change-routes`) if an IA check is added. Recordings are recorded real replies (5a) and should not be rewritten.

### Consumer record

- F14 `goals/url-structure.md` holds the rule as locked. `goals/url-structure-existing-urls.md` (operator, 2026-11-12) narrows it for that site: existing URLs keep their place (12 at `/services/<service>/`, 52 at `/services/<service>/<town>-ny/`), the rule applies to new URLs only, "`/services/` stays as the hub page URL", and `/locations/<city>-ny/` and `/near/<town>-ny/` keep their prefixes. Stated reason: moving 64 ranking URLs adds redirects for no gain.
- F15 The approved IA (`deliverables/architecture/ia/buffalo-exterminators.md`, decision D20): my route count gives 52 three-segment URLs, all under `/services/`, and 52 two-segment. New pages follow the rule: hub `/commercial-pest-control/` with 8 pages at `/commercial-pest-control/<slug>/`, and 4 at `/<service>/<town>-ny/`. Those 4 have no page at their parent path, because the service itself stays at `/services/rat-exterminator/` (root single-segment routes: about-us, commercial-pest-control, contact-us, form-error, locations, privacy-policy, services, thank-you).

### How the rule reaches an IA

- F16 Routes (`arch-create-ia/SKILL.md` frontmatter `routes`): `default`, `ecommerce` and `national-brand` all run `structure/url-design`. `targeted` runs only `targeted/apply-change`, which loads all 7 libraries, including `location-page-guide.md` with the 3-level instruction. Step 2 loads `kit/quickref.md` and the scope's `process-*.md`. `always.libraries` is empty. No single file is read on all four routes today.
- F17 A shared home exists as a mechanism: test-audit-design-impeccable and test-audit-journey-strategy load `../_shared/libraries/...` in their frontmatter. One `_shared/libraries` file can be loaded by arch-create-ia on every route and by test-audit-deliverable.
- F18 URL uniqueness is prose only: url-design "URL Uniqueness" (an illustrative JS snippet), process checklists, `extract-unit-specs.md`. `parseIaRows` drops a second row with the same route and TYPE silently. Two rows with one route and different TYPEs both pass through. `family-membership.ts` `DUPLICATE_ROUTE` fires later, at composition, on the raw string. The IA already runs one blocking script on every route (`check-keyword-duplicates.ts`, same parser).
- F19 Root names a `/<service>/` slug can hit: `/about`, `/contact`, `/privacy`, `/terms`, `/pricing` (`URL_RULES`), hubs named in url-design (`/locations`, `/service-areas`, `/services`, `/solutions`, `/industries`, `/resources`, `/blog`, `/shop`, `/collections`, `/guides`, `/products`, `/brands`, `/compare`), `/thank-you`, `/form-error`, `/search` (non-indexable list), `/cart`, `/checkout`, `/account`, `/images/`, `/_emdash`, `/admin`, `/api/`, category hub slugs, and landing-page offers, which live at root `/<slug>` (`_shared/scripts/offer-routes.ts`). `reserve-offer.ts` `routeInBuiltSite` sees only static page files, so it would miss a service served by `[slug].astro`. `/near/` exists only in the consumer.
- F20 Three counting conventions exist: arch-create-ia counts segments, the audit pack says "count forward slashes" (a trailing slash adds one), site-architecture-guide counts home as Level 1. Satellite code counts home = 0, which equals segments.
- F21 Satellite: `arch-differentiate-satellite-anatomy/url-rules.md` "must not exceed depth 3", enforced by `generate-sitemap.ts` (`depth exceeds maximum`), and proof tooling requires a depth-2 page (`workflow/scripts/lib/satellite-trial-cases.ts`). It is the only numeric depth check in the repo. Landing-page offers use `/<slug>/v/<variant>` (3 segments). Both are outside the website blueprints.
- F22 Open leaves (`akrogon status`): none touches arch-create-ia, write-content mapping or the audit pack. Charts that touch the same files: rewrite-sibling-check (`routeParent`), ecommerce-keywords (IA check script), link-final-url (route spelling), redirect-continuity (old URLs).

### Outside evidence (all read 2026-11-14)

- F23 Google, "URL structure best practices for Google Search" (developers.google.com/search/docs/crawling-indexing/url-structure): simple, logical, readable words, hyphens. Nothing on depth. The e-commerce URL page (developers.google.com/search/docs/specialty/ecommerce/designing-a-url-structure-for-ecommerce-sites) also gives no depth guidance.
- F24 John Mueller, hangout 2021-03-26, reported by Search Engine Journal 2021-03-28 (searchenginejournal.com/google-no-benefit-to-an-artificially-flat-url-structure/400609/): "You don't have to have kind of an artificially flat directory structure", "we treat URLs as identifiers of content". SEJ 2018-06-09 (.../google-click-depth-matters-more-than-url-structure-for-seo/256779/): "we don't count slashes", click depth matters. LinkedIn, reported by Search Engine Roundtable 2024-11-13 (seroundtable.com/google-over-focus-on-url-structure-38398.html): "Make a useful structure. Make it easy for you to monitor."
- F25 Joy Hawkins (Sterling Sky), Local Search Forum thread "What URL Structure to Use for Local SEO" (localsearchforum.com/threads/...52374/), posts 2020-11-11 to 2021-01-25: flat `domain.com/brooklyn-leaks`, and leave the service word out when the domain has it. Same thread, jeff_taylor: no reason to change a URL that ranks.
- F26 Ahrefs, Despina Gavoyannis, 2023-12-22 (ahrefs.com/blog/location-pages): warns that everything one level under home is hard to manage, recommends parent and child pages, `/service/location` for a small single-area business and `/location/service` for multi-location or franchise.
- F27 Whitespark, Miriam Ellis, 2025-12-18 (whitespark.ca/guides/guide-to-the-perfect-service-area-landing-page/): put city and key phrase in the URL, no structure advice.
- Disagreement: Hawkins prefers the flat hyphen form, Ahrefs the nested form, and Ahrefs puts location first for multi-location businesses. Google says neither ranks better. All sources agree on not moving ranking URLs for structure alone, which matches F14.
- Not verified: two Search Engine Land pages returned 403. The "Mueller 2021 and 2022" line in the consumer record: I confirmed 2021 only. Searches run: 5 (Google URL structure, Mueller flat versus nested, local practitioners, Sterling Sky service area pages, Mueller keep URLs).

## Forks

- Q1 Where does the one rule live?
  - a (recommended) One `_shared/libraries` file holding the rule, the count convention, the reserved root names and the patterns per scope. arch-create-ia loads it on all four routes (`always.libraries`), test-audit-deliverable loads it, and every file in F1 to F8 stops stating numbers or patterns. Could invite: a sixth copy if examples keep full URLs, so examples carry slugs only.
  - b Keep it in `structure/url-design.md`. The targeted route and the audit do not read it (F16).
  - c Constants in a script with generated text. More parts, and it makes a new blocking check the default.
- Q2 What does `/services/` become, and where do category hubs go?
  - a (recommended, matches F14) `/services/` stays as a hub page only. No page sits under it. Category hubs are root pages `/<category>/`.
  - b `/services/` is gone. Services are listed from home and nav only.
  - Sub-question: may a service nest under its category hub (`/<category>/<service>/`, as Buffalo D18 did)? If yes, its town pages cannot nest and must use `/<service>-<town>/`.
  - Either way F10 applies: the hub loses its Overview copy unless `has_child_pages` stops reading path descent (for example from the TYPE of the rows a hub lists).
- Q3 Do `/locations/<city>/`, `/near/<town>/`, `/service-areas/<area>/` keep their prefixes?
  - a (recommended, matches F14) Keep. They are 2 segments and keep place names out of the service namespace.
  - b Flatten to `/<city>/`. Invites root collisions and makes `/<service>/<town>/` versus `/<town>/` ambiguous.
- Q4 `/<service>/<town>/` or `/<service>-<town>/`, and who picks?
  - a (recommended) The rule fixes it: `/<service>/<town>/` whenever `/<service>/` is a root page, the hyphen form only when the service is not at root (nested under a category hub, or a kept old URL) or a business record says so.
  - b The IA agent picks per site. Invites mixed forms on one site.
  - c The operator picks at the IA checkpoint.
  - Sub-question: must `/<service>/` exist whenever `/<service>/<town>/` does? F15 shows 4 pages whose parent path is a 404.
- Q5 National: how do 3-segment pages flatten?
  - a (recommended) Keep `/solutions/<solution>/` and `/industries/<industry>/`. Features become `/solutions/<solution>-<feature>/` or sections of the solution page. Articles go to `/blog/<slug>/` or `/resources/<slug>/`, with pillars as hub pages at the same level.
  - b Drop the prefixes too (`/<solution>/<feature>/`, `/<pillar>/<article>/`), mirroring local.
  - Ask the operator whether "no `/services/` prefix" means "no type prefix anywhere" or only local services.
- Q6 E-commerce: product under category or flat?
  - a (recommended) `/products/<slug>/` for every catalog size and `/shop/<category>/` with every taxonomy level as its own flat slug. Hierarchy lives in breadcrumbs and nav. This keeps the existing flat option and deletes the Hybrid and Hierarchical rows.
  - b `/<category>/<product>/`. A product in two categories gets two URLs, and a category rename moves every product URL.
  - c Root `/<product>/`. Collides with category slugs, the case #603 already hit (a single-product category named like its product).
- Q7 What counts as a level, and is the satellite network in scope?
  - a (recommended) Path segments, home = 0, cap 2, written once in the Q1 file. Satellite and landing-page offers stay out (F21): they are other blueprints with their own enforced cap.
  - b One count and one cap across satellite too. Breaks the depth-2 and depth-3 assumptions in satellite code and proofs.
- Q8 Audit rule pack "URL Depth": what does it say and how severe? Changes what blocks.
  - a (recommended) It cites the Q1 file, drops the combo exception, stays High, and gains the kept-URL exception from Q11.
  - b Delete it. The IA writer's own checklist and the IA checkpoint cover it, and no blueprint runs this audit (F8).
  - c Raise to Critical.
- Q9 Uniqueness and root collisions: prose or code? Changes what blocks.
  - a (recommended) Extend the IA's existing blocking script step with exact-route duplicates and the reserved root names, since `parseIaRows` drops duplicates silently today (F18) and the root namespace makes collisions more likely (F19). Depth stays with the producer text.
  - b Prose only, as today.
  - c Also check depth in code. Needs the kept-URL exception as data, which is more parts.
- Q10 Templates, examples, fixtures, proof scripts?
  - a (recommended) Change arch-create-ia templates and every example an agent may copy as a pattern (F12 guidance, write-content `route:` templates, schema-recommendations-template, site-architecture-guide levels). Leave fixtures, recordings and proof seed data, which are arbitrary routes (F13). Fix the `run-batch-lane-trace.ts` prompt text only if its leaf is touched anyway.
  - b Rewrite all 766 files. No behaviour gain, and it breaks recordings.
- Q11 (not in the intake) A rebuild of a site with existing URLs: keep or move?
  - a (recommended, F14, F24, F25) Existing URLs stay where they are and the rule applies to new URLs. The rule file says so, and the IA marks kept rows so Q8 and Q9 do not flag them.
  - b Move everything and 301. Needs redirect-continuity on every rebuild and risks rankings.
  - Without an answer, the first rebuild after this lands either moves ranking URLs or fails the audit.
- Q12 #617 coupling through `routeParent`.
  - a (recommended) Wait for rewrite-sibling-check's `sibling-owner` fork. If `sibling_heroes` goes whole, `routeParent` has no other user (F9) and this chart owes nothing.
  - b If it stays, group siblings by unit type or family instead of route parent, in that chart's leaf. Otherwise a rewrite of one service compares it against about, contact and every hub.
- Q13 How many leaves? See Split.

## Changes to what blocks (operator, 4a)

- B1 Q8: the audit stops passing 3-segment combo URLs, or the rule is deleted, or its severity changes.
- B2 Q9a or Q9c: a new refusal in the IA script step (duplicate route, reserved root name, optionally depth).
- B3 Q11: a kept-URL exception is a mask by design and needs the operator's wording.
- B4 Q12b: the rewrite lane's sibling grouping changes what `SIBLING_HERO_MISSING` can refuse on. It belongs to rewrite-sibling-check.
- Not a change to what blocks: all producer text (F1 to F7), examples, the Q1 file.

## Pitfalls

- P1 Root slug collisions (F19): a service named like a standard page, a hub, a non-indexable name (`search`, `confirmation`) or an offer slug. `URL_RULES` would silently retype `/pricing`.
- P2 Two families at root need one `src/pages/[slug].astro` serving both, plus `src/pages/[service]/[town].astro`. The kit covers neither (F12). Astro's handling of two dynamic routes at one level is model knowledge, not tested here, so the build leaf must prove it with a real build.
- P3 The EmDash sitemap default `/${collection}/{slug}` re-creates `/services/<slug>` for a collection named `services` unless `url_pattern` is set (F12).
- P4 Hub pages lose "children by path" (F10): Overview copy, and any breadcrumb or child listing an agent infers from the path. Breadcrumb data must name the hub explicitly.
- P5 Drift back into many copies: examples with full URLs are copies. Keep one worked example per scope in the Q1 file.
- P6 Built sites (6a): no leaf migrates them. The carrying path is `framework:update` plus the next IA run. A later targeted IA edit on an old-rule site must not "correct" existing URLs (Q11).
- P7 Mixed sites have town pages with no parent page (F15), so a visitor trimming the URL gets a 404.
- P8 `/<service>/<town>/` and `/locations/<town>/` share the last segment, so unit ids fall back to joined names (F11). Harmless, but file names differ from older builds.
- P9 Multi-location businesses: Ahrefs recommends location first (F26). The rule is service first for all. Recorded as a disagreement, not reopened.
- P10 A paid IA recording made before Q2 to Q6 are answered pins the wrong patterns.

## External operations and cheapest proof

- E1 Paid model run of arch-create-ia (one recorded session per scope: local with service-in-town, national with features, e-commerce with a 3-level taxonomy), under the session's paid budget row, run limit 1 per scope, to show the IA follows the Q1 file. Cheapest real observation before handoff, free: count segments and root names over the consumer's real IA with the existing `parseIaRows` (done here by grep: 52 three-segment rows, all kept old URLs, 8 real root pages). It proves the parser and the count convention on a real artifact.
- E2 Paid model run of test-audit-deliverable on a 3-segment IA, only if Q8a. Free observation first: none, the rule is prose. Use the consumer's pre-D20 IA text as input if it is recoverable from that repo's history (the path showed no git log from my read, so unconfirmed).
- E3 Local Astro build of a fixture with two root families and `/[service]/[town]` (free, no network), then `verify-page-map.js`, `verify-href-gate.js` and `verify-nav-closure.js` on the output. Proves P2.
- E4 EmDash sitemap route with a root `url_pattern` (free, local) for P3.
- No DNS, registrar, deploy or redirect call is needed. No leaf touches a live site.

## Split

Three leaves, in order:

1. `url-rule-record`: the Q1 file, arch-create-ia text on all four routes (F1 to F6, templates, Q11 wording), blueprints (F7), r1-r7 and site-architecture-guide lines reduced to a pointer. Proof E1. Depends on Q1 to Q7 and Q11.
2. `url-rule-ia-check`: only if the operator takes B1 or B2. Audit pack rule (Q8) and the IA script step (Q9). Free proof on the two IA fixtures plus the consumer IA. Depends on leaf 1.
3. `url-rule-build-shapes`: dev-build-astro route-file guidance and EmDash pattern for root families and `/<service>/<town>/` (F12), `has_child_pages` for hubs (F10), reserved-name handling in `reserve-offer.ts` if Q9a names offers, copied examples in write-content, design-create-compositions and technical-seo templates (Q10a). Proof E3, E4. Depends on leaf 1.

`routeParent` stays with rewrite-sibling-check (Q12). Satellite and landing-page offers are out (Q7a).

## Not inspected

Bodies of the 723 fixture files, `skills/_shared/libraries/page-map`, `verify-sitemap.js` and `sitemap-slice.js` bodies (function lists only), the `schema-recommendation.md` BreadcrumbList template body, `data/parent-child-rules.json` (satellite, out of scope), the consumer repo beyond the three named files. No `.env` file was read.
