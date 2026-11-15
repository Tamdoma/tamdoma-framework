# build-routes merged notes

Sources: build-routes-A.md, -B.md, -C.md, -D.md (blind). Tags name the slots that wrote the line. A's checks while merging are marked "A check".

## Q1 Astro route files

- No slot keeps a collection prefix. The route of each named-family member is the IA route carried in the writer manifest (`family-membership.ts` `loadWriterManifest` reads `unit_id` and `route`) (C; D U1 asks the fork to name it; A). Page-assembly step 8 records that route as the binding `route`, matching the Output section that already says so (C). whole-skill-default's `/services/${slug}` link goes; related links use the members' recorded routes or the existing route projection hrefs (A,B,C,D). Content collections and `src/data/<family>/` stay data names only (A,B,C,D). All four probes on astro 7.3.3 built root, `/<service>/<town>`, kept 3-segment and `/products/` members beside static pages (A,B,C,D).
- Route file count: differs.
  - (a) one root `src/pages/[...route].astro` dispatching every family to its renderer (A,B,C). C: written once from a generated member list before page batches, because `getStaticPaths` cannot read a frontmatter variable (C measured `MEMBERS is not defined`) and parallel batches cannot share one file.
  - (d) one root rest file per family, `src/pages/[...<family>].astro`, each emitting its own members' IA routes (D). D measured three such files at root building 9 pages with no warning under the kit config.
- Check consequence: `composition-checks.js` `checkCompositionParity` checks a route file serving several families "for presence only, with a [WARN]" (A check: lines 101–103, 140) (B,D). B ran a deliberately wrong dispatcher: service members rendered with the location renderer, build exit 0, both checks passed. Under (a): B adapts the existing check to validate each family's renderer through the existing `template`/`sources` fields; C does not address it. Under (d): the check keeps one family per file and needs no change (D).
- Collision: a catch-all route equal to a static page only warns and the static page wins, exit 0 (A,C,D measured). `family-membership.ts` `resolveFamilies` already raises `DUPLICATE_ROUTE` over every writer-manifest unit, custom units included (D; A check: lines 93–104, raw string compare, so `/about` and `/about/` are different strings). Whether the IA also refuses is fork blocks (A,B,C,D).
- (b) shared-prefix files plus a catch-all: rejected (A,B,C,D). (c) collections named after prefixes: rejected (A,B,C,D).
- Other pitfalls: hyphenated family names as a param name, untested (D). Offer pages also live at root; offer runs write no member list (C). `trailingSlash: 'never'` spelling of `params.route` (C, D used the kit config). whole-skill-default Membership branching ("use `[slug].astro`") disagrees with step 2 today; one place states it (C,D).

## Q2 EmDash-converted sites

- In the chart in some form (B,C,D); A leaned out. Already converted sites stay as they are (B,C,D).
- Today's conversion keys on `src/pages/<family>/[slug].astro` (`route-families.ts`) and seeds `urlPattern: "/" + templateType + "/{slug}"` (`build-seed.ts`) (B,C,D). On a root-route build `scanRouteFamilies` returns no families and `TEMPLATE_NO_ROUTE` (B measured). That is a loud stop at conversion, not silent damage (C).
- `pattern-emdash-sitemap-route.ts` `resolveEntryPath` falls back to `/${collection}/{slug}` when a collection has no pattern (B,C,D). C removes the fallback; B rejects a sitemap-only change.
- Representation of `/<service>/<town>/` in EmDash is unsettled (B,C,D). EmDash 1.0.1 `compileUrlPattern` matches each placeholder to one segment (B); A check: it allows one placeholder per segment, so `/{a}/{slug}` compiles, but `resolveEmDashPath` looks the entry up by the matched slug (B), so the first segment is not an entry identity.
- Shape: B a dependent outcome with its own measured shape question, not hidden in an example leaf; C route-source half (fallback removal, family classification and seeded pattern from `.page-map.json`) as its own leaf after the build leaf; D its own leaf after a free local probe, with a needs-sheet known limit until it lands.

## Q3 `has_child_pages`

- (a) from IA tree nesting, replacing path descent (A,B,C,D). P2 (B) and C's run of the real script both show `/services` hub false with nested root services. Output field, callers and `custom-page.md` stay (B,C). `strictDescendant` stays for its other use in `classify` (C).
- (b), (c) rejected (A,B,C,D).
- Depth reading: count tree columns of the site-tree format (C); compare each row's prefix length with earlier rows only, never a fixed width (D). Hierarchy rows come before inventory rows in `candidates`, so the tree's depth survives dedupe (C).
- Flat inventory-only input: differs. The tree is required by the IA's audit (Critical), so no new refusal (A,D); accept `false` and name it in the criteria (C); B asks whether the tree is mandatory for every input the leaf promises and keeps any refusal in blocks. The existing unit test asserting path descent changes with the code (B,C,D).
- Dependency: the IA templates must nest root services under the hub row, which is rule-shape's leaf (D).
- Breadcrumbs: D asks who fills `chrome.breadcrumbs` and from what (U3). A check: whole-skill-default renders the `chrome.breadcrumbs` component from the template composition, and no dev-build-astro file names the trail's source.

## Q4 Examples

- Change route and href examples that teach a shape, keep data (A,B,C,D): write-content `kit/templates.md`, `kit/quickref.md`, `prep/init-manifest.md`, `prep/extract-unit-specs.md`; design-create-compositions `SKILL.md`, `kit/contracts.md`, `prep/page-planner.md`; dev-build-astro `content-separation-patterns.md`, `shared-data-prepass.md`, `whole-skill-default.md`, `page-assembly.md`, `kit/README.md` (B,D) and `kit/quickref.md` (D) route-file notes; test-audit-technical-seo `schema-recommendations-template.md` URL and `@id` (A,B,C,D).
- arch-create-ia templates and `site-tree-diagram.md`: rule-shape's leaf (A,D); listed here (B,C). C names the b2b `/resources/[pillar]/[slug]` and ecommerce `/shop/[dept]/[cat]` rows.
- Replacement wording: concrete root examples (C); "the IA route", no new fixed pattern (A,D).
- Stay: fixtures, recordings, proof seeds, `src/data/services/` and other data names (A,B,C,D). design-create-components `kit/` has no route hits (B,C); `docs/` is `docs/reference-index.md` with none (C) or only an unrelated internal browser path in `.claude/docs/` (B).
- One line in page-assembly that data folders say nothing about routes (D).
- Open: do recorded composition or proof harnesses assert on changed example hrefs (C)? A check: `/services/plumbing` hits outside the named instruction files are fixtures, plus `design-create-compositions/scripts/check-candidate-bindings.js` line 251, a code comment.

## Points where slots differ

1. Q1 one root dispatcher (A,B,C) or one root rest file per family (D), and how the order check stays effective (B adapt, D unchanged, A,C silent).
2. Q2 EmDash in this chart as its own leaf (B,C,D) or out (A), and whether its shape is settled now (C) or needs its own measured question (B,D).
3. Q3 flat inventory input: accept false (C), audit already requires the tree (A,D), boundary unresolved (B).
4. Q3 breadcrumbs: in this chart or not (D asks).
