# Fork notes: build-routes (slot D)

Blind. HEAD `25067ae595`. Paths under `.claude/skills/` unless stated. Tiers: T1 inspected file, T1m measured here (scratch Astro 7.3.3 builds under `/tmp/claude-1000/astro-routes/`, static output, this session, scratch deleted), MK model knowledge.

## Measurements (T1m)

- B1 Per-family files of different shapes at one level build together with no warning: `[service].astro`, `[combo].astro`, `[service]/[town].astro`, `[...kept].astro`, `locations/[slug].astro`, plus static `services.astro`, `about.astro`. 11 pages, each rendered by the right file.
- B2 One root `[...route].astro` emitting every member builds the same routes. A static `services.astro` wins over the catch-all for `/services`.
- B3 Three rest routes at root, one per family (`[...service].astro`, `[...service_location].astro`, `[...location].astro`), each emitting its members' full routes, build 9 pages with no warning under the kit's default policy (`trailingSlash: 'never'`, `build.format: 'file'`). Covered in one run: root services, `/<service>/<town>`, a hyphen town page, kept `/services/...` URLs of both families, `/locations/<slug>`.
- B4 Two route files emitting the same path, or a route file emitting a path a static page owns, only warn ("Could not render ... conflicts with higher priority route") and the build exits 0. One page wins silently.

## Q1 Astro route files

- Pick: neither offered option as written. One rest route file per family at the pages root, `src/pages/[...<family>].astro`, whose `getStaticPaths` emits each resolved member with its IA route as the param. The binding's `route` is that same value. It is option (a)'s route source with one file per family instead of one file for all. Reason: no prefix is derived anywhere, so kept URLs, hyphen forms, hub children and root services need no special case, and one family per file keeps the blocking render-order check. Cost: every family file sits at the pages root, and a duplicate route is no longer prevented by folder layout (B4).
- Rejected:
  - (a) one file for every family. Check 16 checks a route file serving several families "for presence only, with a [WARN]", so every template family would lose its render-order check. That sacrifices a function to save files.
  - (b) per-family files at a shared prefix, catch-all otherwise. Two placement modes, and "shared prefix when it has one" is still a derivation. A family flips mode when one kept URL joins it, and the families without a prefix (SERVICE, SERVICE-LOCATION) land together in the catch-all and hit the same WARN.
  - (c) collections named after the IA prefix. It keeps the derivation that caused the problem and cannot express `/<service>/<town>/`.
- Evidence:
  - T1m B1 to B3.
  - T1 `dev-build-astro/scripts/lib/architecture/composition-checks.js` `checkCompositionParity` header comment (one family: presence and render order; several: presence only).
  - T1 `composition-page-map-resolver.js` `routeFileFor`, `routeFamilies`: the route file comes from the page-map entry's sources, so file placement is free.
  - T1 `subroutines/phases/page-assembly.md` Named Template Types step 2 (`src/pages/[collection]/[...slug].astro`) and step 8 ("`route` from the entry slug under the collection route prefix").
  - T1 `subroutines/phases/whole-skill-default.md` Membership branching ("use `[slug].astro`") and Service Page Template (`getStaticPaths` from `listServiceSlugs()`, link `/services/${slug}`).
  - MK: Astro route priority is static, then named params, then rest params. B2 and B4 agree with it. No search run.
- Pitfalls:
  - Duplicate route builds green (B4). Removed by a refusal before the build: `_shared/scripts/family-membership.ts` `resolveFamilies` already raises `DUPLICATE_ROUTE` over the writer manifest on the raw string. Whether that is enough, or the IA step also refuses, is the blocks fork.
  - Family names with a hyphen (`SERVICE-LOCATION`) as a param name. I tested an underscore, not a hyphen. Removed by the leaf's build proof, or by a fixed spelling rule for the file name.
  - The Service Page Template builds related links by string. Removed by reading each related member's route from the registry, the same value `getStaticPaths` emits.
  - Step 2 and Membership branching disagree today (`[collection]/[...slug]` versus `[slug]`). Removed by one sentence in one place, the other pointing to it.
  - Import depth changes (`../../data/...` becomes `../data/...`). Removed by the leaf updating the template example once.
  - Non-prerendered pages: `verify-href-gate.js` `routePattern` turns a dynamic segment into `.+`, so a server-rendered rest route would mark missing links `unproven`. Static builds prerender, so this applies to EmDash only (Q2).
- Unasked: where does the build read a member's IA route? The binding and `getStaticPaths` need one named source (the writer manifest's `route`, already read by `family-membership.ts`). The fork should name it so the leaf does not add a second lookup.

## Q2 EmDash-converted sites

- Pick: in the chart, same route source (`.page-map.json`), but its own leaf after a free local probe, not part of the Astro leaf. Reason: the constraint is the CMS's URL pattern contract, which the framework does not own. Cost: until that leaf lands, a converted rule-built site gets `/<templateType>/<slug>` URLs, which goes on the needs sheet as a known limit.
- Rejected: "out, no leaf". The conversion has a code derivation that rewrites URLs, so leaving it means a silent URL change on conversion. "In the Astro leaf": it mixes a framework-owned change with an unmeasured outside contract.
- Evidence:
  - T1 `dev-build-emdash/scripts/build-seed.ts` family plan: `urlPattern: "/" + template.templateType + "/{slug}"`. This is code that derives a prefix. It corrects map-merged M3 ("no website code depends on a prefix") for the conversion path. The `pages` collection uses `/{slug}`.
  - T1 `dev-build-astro/kit/emdash/pattern-emdash-sitemap-route.ts` `resolveEntryPath`: default `/${collection}/{slug}`, only `{slug}` substituted, a pattern with any other token drops out of the sitemap.
  - T1 `kit/emdash/pattern-emdash-entry-route.astro`: one copy per collection, loads one fixed collection by `slug`.
  - Not measured: whether an EmDash entry slug may contain `/`, and whether `url_pattern` accepts a second token. Both decide if `/<service>/<town>/` is expressible.
- Pitfalls:
  - Root services and the `pages` collection both want `/{slug}`, and the entry route serves one collection. On a server-rendered route the first matching file wins (MK), so the B1 result does not carry over. Removed by the probe, then one root entry route that resolves the slug across collections.
  - Today's 3-segment combos are equally inexpressible in the pattern, so this gap predates the rule. The leaf should say so, to keep its scope honest.
- Unasked: does any check compare a converted site's routes with the static build's routes? `add-offer.ts` mentions a "static build of the same routes" base URL. If a parity check exists, it is the proof for this leaf. I did not read it.

## Q3 `has_child_pages`

- Pick: (a) derive it from the Site Tree Diagram nesting, replacing path descent. Reason: rule-shape Q4 already says parents come from the IA, never from truncating the URL, and the tree is where the IA records parents. Cost: the IA parser must keep each row's tree depth, which it strips today.
- Rejected:
  - (b) path descent or tree nesting. Two sources for one fact, and they disagree on exactly the new shapes.
  - (c) leave it. Every hub over root pages loses its Overview copy, which is a lost function.
- Evidence:
  - T1 `write-content/scripts/map-unit-types.ts` `parseIaRows` (strips the tree characters before splitting fields) and `mapRows` (`has_child_pages` from `strictDescendant`).
  - T1 `write-content/subroutines/units/custom-page.md` Step 6 (Overview only when true).
  - T1 real IA, Buffalo Exterminators `deliverables/architecture/ia/buffalo-exterminators.md` Site Tree Diagram: 112 tree rows, and the root-shaped town page `/rat-exterminator/north-buffalo-ny/` is nested under the Rat Exterminator row at `/services/rat-exterminator/`. The tree carries a parent the path does not.
  - T1 the same IA uses the heading "Site Tree Diagram". `parseIaRows` looks for "Page Hierarchy" or "Page Inventory" and otherwise scans the whole text, so it already reads this IA through the fallback.
- Pitfalls:
  - Indent widths vary between agents. Removed by comparing each row's prefix length with the previous rows only (deeper than the row above means child), never against a fixed width.
  - An IA with no tree rows (flat inventory) gives every page `false`. Removed by the IA's own audit rule that the tree is required (architecture pack, Site Tree Diagram, Critical). No new check.
  - The arch-create-ia templates must nest root services under the Services hub row, or the derivation has nothing to read. Removed by the rule-shape leaf's worked example showing that nesting. This ties the two leaves: the template change must land first.
  - The existing unit test for `has_child_pages` asserts path descent. It changes with the code, which the chart allows for tests of changed code.
- Unasked: breadcrumbs need the same parent. `whole-skill-default.md` renders `chrome.breadcrumbs` from the composition. Who fills it, and from what? If an agent infers it from the URL, the same tree parent should feed it, in the same leaf.

## Q4 Examples

- Pick: change every example that tells an agent how to form or place a route, and replace it with "the IA route", not with a new fixed pattern. Leave everything that is data. Reason: a new fixed pattern in ten files is ten new copies of the rule, which rule-shape Q1 forbids. Cost: examples read less concretely.
- Change:
  - write-content: `kit/templates.md`, `kit/quickref.md`, `prep/init-manifest.md`, `prep/extract-unit-specs.md` (`route:` lines).
  - design-create-compositions: `SKILL.md`, `kit/contracts.md`, `prep/page-planner.md`.
  - dev-build-astro: `page-assembly.md` steps 2 and 8, `whole-skill-default.md` Membership branching and Service Page Template, `kit/README.md` and `kit/quickref.md` route-file notes, `libraries/content-separation-patterns.md`, `prep/shared-data-prepass.md` where they show a route.
  - test-audit-technical-seo `kit/schema-recommendations-template.md` (URL and breadcrumb placeholders take the IA route and the IA parent).
  - arch-create-ia templates and `output/site-tree-diagram.md` belong to the rule-shape leaf, with the nesting Q3 needs.
- Stay: fixtures, recordings, proof-harness seed routes, `src/data/services/` and other family data directory names, collection and family names, registry import names. design-create-components `kit/` and `docs/` stay unless a line instructs route formation. I did not open those 10 files, so that split is unverified.
- Rejected: change all matches (breaks recordings, no behaviour gain). Change nothing downstream (page-assembly and the EmDash seed re-create the old shape).
- Evidence: T1 map-merged M4, M8. T1 match counts from my map (write-content 5, design-create-compositions 13, dev-build-astro 25 across the three named files).
- Pitfalls:
  - Example cleanup touching a file that also holds a check's wording. Removed by keeping check text out of this leaf (blocks fork).
  - A directory name `services` read as a URL prefix by an agent. Removed by one line in page-assembly: data folders are named by family and say nothing about routes.
- Unasked: should the four proof harnesses that seed `/services/` routes get one case in the new shape? They stay as data, but none proves a root family or `/<service>/<town>/` end to end. The Astro leaf's build proof may be enough.

## Questions the fork does not ask (collected)

- U1 Which named record gives the build a member's IA route (Q1)?
- U2 Is there a converted-versus-static route parity check to reuse as the EmDash proof (Q2)?
- U3 Who fills `chrome.breadcrumbs`, and does it take the tree parent (Q3)?
- U4 Does the duplicate-route refusal at `family-membership.ts` cover B4, or does the IA step also refuse (blocks fork)?
