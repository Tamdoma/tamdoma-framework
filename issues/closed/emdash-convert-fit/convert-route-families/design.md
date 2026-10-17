# Design: convert-route-families

## Binding decisions, verbatim
Source chart: issues/chart/emdash-convert-fit (CHART.md, INTAKE.md sources #186 and #233). Line numbers are from main 35ac65ec9 unless the verbatim text says otherwise.

Exclusions for this leaf: the fit collector, its two call sites, its inputs (composition maps, workspace), its refusal shape and the base checks belong to leaf convert-fit-check, which this leaf is blocked by. This leaf adds findings to that collector and changes no call site or input. Block rows belong to project-block-rows. Headers belong to emdash-header-parity.

### Fork: route families (issues/chart/emdash-convert-fit/forks/route-families.md)

#### Taken
Operator 2026-10-16: "1a |"

Q1, 1a: the tool derives which families become collections from what the site already holds, with no new setting. Reason: no per-site list to keep right on every conversion and rerun, and the fit check already looks inside every route it replaces. Binding:
- One classification, computed once and read by the fit check, write-profile, build-seed and route cache rules (today separate rules at `write-profile.ts:50,526-534` and `build-seed.ts:294-296`). A family with a template composition (`templateType` equal to the family) and a `[slug].astro` route becomes a collection. Products and categories stay the kit's static storefront families. A family whose route is SSR (`prerender = false`) is kept untouched. A templated family whose route is SSR, a `[slug]` family with no template, and a template with no matching route are fit findings. (A, with B's SSR-first rule and C's template rule)
- The plan also covers root `[slug]`, home, sitemap and offer slug collisions (B).
- The staging `put` refuses any write over an existing `src/pages/**` file whose `prerender` is `false` or unreadable, as a backstop to the classification (C).
- A kept static route that imports a replaced file (BaseLayout, chrome) converts only when the converter adapts it (`rewriteStaticRoute` non-null, `write-profile.ts:287-338`) and it is listed in `.page-map.json`, which crawl-compare checks (`crawl-compare.ts:9-28,230-265`); otherwise it is a fit finding naming the route (C, B).
- Foreclosed: directory-name inference; an explicit per-project conversion list (B); a `preserve_families` convert input (C).

### Fork: fit scope (issues/chart/emdash-convert-fit/forks/fit-scope.md), the lines that name this leaf's checks
From Q1, 1a binding: "route families per [route-families](route-families.md)" and "Every file conversion replaces (`src/worker.ts`, BaseLayout, home, 404, sitemap, root and family `[slug]` routes) is checked for components or behaviour the kit replacement would drop, each listed (B)." This leaf owns that check for root and family `[slug]` routes; the other replaced files belong to convert-fit-check.

### Fork: systemic structure (issues/chart/shared-contracts/forks/systemic-structure.md), item 4 only
4. 4a: check everything that exists outside the route before any real change, then each step's output before the next step consumes it. Binding: values created inside the route are checked only once they exist; diagnostic and note writes are not real changes. Foreclosed: 4b check all at step 1.

Here the site's routes and templates exist before conversion, so the classification and its findings run in the fit check before any write.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf:
- No live call, account or credential. Proofs are real CLI runs of write-profile and build-seed on fixture copies (`write-profile.test.ts` `runWriteProfile`, `copyFixture`, `applyNegative`; `build-seed.test.ts` `seedArgs`), plus the fill-local and export tests where those steps read the classification. Site fixtures gain the SSR family, templated SSR family and collision cases as negative overlays in the existing `test/negative/<script>/<CODE>/` form.
- #186 item 4 is a proven bug: criterion 1 is shown failing on the base revision first. The other criteria are new behaviour, each shown by one deliberate break; criterion 8 breaks the classification on purpose to reach the backstop.

## Leaf architecture
Owned surfaces, under `.claude/skills/dev-build-emdash/scripts/` unless named:
- One classification module in `lib/` (name for the plan): input the project dir, the composition maps dir and the collector's offer slug (`string | null`, from convert-fit-check's collector input) (C); output, per family, one of collection, static storefront or kept, plus the root `[slug]` decision, and its findings. It reads `src/pages/` and `templates/*.json` through the composition loaders convert-fit-check moved into the shared module. Order (B): a route's `prerender` is read first from its frontmatter. An SSR family without a template is kept; an SSR family with a template is a finding; a static family with a template is a collection; a static family without a template, other than products and categories, is a finding. A `prerender` value it cannot read counts as SSR (A).
- Fit collector (convert-fit-check's module): calls the classification and appends its findings, including the collision checks: a converter-written path (`src/pages/[slug].astro`, `index.astro`, `404.astro`, `sitemap.xml.ts`, `sitemap-[collection].xml.ts`, offer routes from `offerRouteWrites`) over a site-owned SSR file; a family or root page whose URL equals the offer slug (today skipped silently at `write-profile.ts:529`), and offer route writes from `offerRouteWrites`, both only when the offer slug is not null, so only at write-profile, never at launch-preflight (C); and the kept-static-route rule above.
- `write-profile.ts`: the family loop (`:526-534`), the root `[slug]` decision (`:506-524`), the `rewriteStaticRoute` loop (`:558-568`), the data-import skip for products (`:583`) and the route cache rules read the classification; `STATIC_FAMILIES` (`:50`) leaves this file. `put` (`:467-469`) gains the prerender backstop: any staged write to an existing `src/pages/**` file whose `prerender` is `false` or unreadable throws a named code, before the disk writes at `:614-619`.
- `build-seed.ts` (`:295`, `:558`), `fill-local.ts` (`:45`, `:494`) and `export.ts` (`:35`, `:171`): read the classification instead of their own products/categories rule (A: the binding names write-profile and build-seed; fill-local and export hold the same rule today, so they read the same result or the steps can disagree). fill-local and export take no composition maps today; open for the plan: whether they recompute the classification from inputs they gain or read a record write-profile writes under `.emdash/`. A record must be checked by its reader before use (systemic structure 4a).
- Docs: `subroutines/convert.md` describes the classification, the findings and their fixes.

Consumers of the changed state:
- Every convert step that decides per family. Output for the current fixture is unchanged (criterion 5).
- `add-offer` routes: offer slug collision checks share the same path rule.
- crawl-compare keeps reading `.page-map.json` unchanged; kept static routes stay listed there.
