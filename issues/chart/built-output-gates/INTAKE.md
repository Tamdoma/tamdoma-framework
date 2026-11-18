# Intake: built-output-gates

## Scope

Website gates that judge source patterns, declared files or the wrong time instead of the built site, so they fail correct builds or pass broken ones; the nav and sitemap orphan rule shared with the audit side.

Grouped by A (door t1xr) by root mechanism from the 44 seeds pulled 2026-11-17, after the session's systems pass (issues/chart/state-field-bugs/slots/systems-*.md). Destination: registered repo framework.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#646 (mirrored seed issues/seeds/646-nav-closure-gate-exits-0-with-closure.md)
- GitHub: Tamdoma/tamdoma-framework#647 (mirrored seed issues/seeds/647-verify-astro-architecture-js-pre-page.md)
- GitHub: Tamdoma/tamdoma-framework#651 (mirrored seed issues/seeds/651-render-paragraph-coverage-will-halt.md)
- GitHub: Tamdoma/tamdoma-framework#654 (mirrored seed issues/seeds/654-verify-href-gate-js-crashes-with-babel.md)
- GitHub: Tamdoma/tamdoma-framework#655 (mirrored seed issues/seeds/655-verify-schema-conformance-js-reports.md)
- GitHub: Tamdoma/tamdoma-framework#657 (mirrored seed issues/seeds/657-dev-build-astro-kit-layout-and-check-23.md)
- GitHub: Tamdoma/tamdoma-framework#660 (mirrored seed issues/seeds/660-ecommerce-schema-plan-declares-site-url.md)
- GitHub: Tamdoma/tamdoma-framework#662 (mirrored seed issues/seeds/662-nav-closure-flags-every-grid-linked.md)
- GitHub: Tamdoma/tamdoma-framework#683 (mirrored seed issues/seeds/683-map-sitemap-membership-misses-sitemap.md)
- Operator: door session 2026-11-17, four messages in terminal t1xr

## Source: Tamdoma/tamdoma-framework#646

# nav-closure gate exits 0 with "closure not asserted" when a site has no _navigation-spec.json, so a site with 22 indexable sitemap-only pages linked from nowhere passes

Source: Tamdoma/tamdoma-framework#646
URL: https://github.com/Tamdoma/tamdoma-framework/issues/646

Origin repo: MDConsultingNY/my-aesthetic-doctor

Unverified intake.

## Observation

An existing client Astro site, built with dev-build-astro in May 2026, shipped 22 indexable pages that no page on the site linked to: 21 `/services/<service>/<area>/` pages plus `/service-areas/`. All 22 were in `sitemap.xml`. The technical-seo-audit blueprint flagged them after launch (W1, 22 sitemap-only orphans) and they were fixed by hand.

Running the current gate (release `cdaafb3cab4e60e5fc8a8ced5746d9c368924b52`) on a rebuild of the pre-fix site still passes:

```
$ node .claude/skills/dev-build-astro/scripts/verify-nav-closure.js <site> --composition-maps-path <site>/src/data --navigation-closure-intent-path .navigation-closure-intent.json --dist-root <site>/dist
nav-closure: no _navigation-spec.json at <site>/src/data/_navigation-spec.json; closure not asserted
exit 0
```

In the same build, zero HTML files other than the page itself contain `href="/services/botox/larchmont/"`.

## Location

`dev-build-astro` blocking gate `nav-closure` (`scripts/verify-nav-closure.js`, `verification-gates.json`), routes default, build-verify, page-assembly-finalize. Affects sites with no `_navigation-spec.json`: sites built before the gate landed (2026-07-08) and sites whose pages are added outside the IA/compositions flow.

## Reproduction

1. Take a dev-build-astro site with no `_navigation-spec.json` in its composition maps path.
2. Build it with at least one indexable route that no other page links to.
3. Run `verify-nav-closure.js` as above. It prints "closure not asserted" and exits 0.

Frequency: every run on such a site. The self-test case `spec-absent` expects this pass.

## Expected behavior

Per `design-create-compositions/SKILL.md:343`, when `navigation.md` is absent "downstream blueprint flows must decide behavior explicitly (default fail-closed, legacy flat fallback only with explicit override)". The reporter expects the gate either to fail closed or to check the built link graph, flagging indexable routes with zero inbound internal links.

## Urgency

Medium. Orphan pages ship to production in the sitemap with no internal links, which weakens their ranking. Nothing in the build path catches it. The technical-seo-audit blueprint catches it after launch. Workaround: run the technical SEO audit and add links by hand.

## Suspected cause

Supported hypothesis: `verify-nav-closure.js:121-123` returns 0 before reading the dist when `_navigation-spec.json` is absent, so closure is never asserted for those sites. The gate only measures residency in the navigation spec, not links in the built HTML, so with no spec there is nothing left to check. Contributing: the gate description in `verification-gates.json` explicitly accepts "a project with no `_navigation-spec.json`, where closure is not asserted", and the `spec-absent` self-test (`:246`) pins that pass. That is an implicit fail-open, contrary to the "default fail-closed, legacy fallback only with explicit override" rule in `design-create-compositions/SKILL.md:343`. Original incident: the site predates the gate (added in `ebcf3741e`, 2026-07-08), so at build time nothing checked closure at all. For new sites built through arch-create-ia, `navigation.md` is produced (`arch-create-ia/SKILL.md:143`), so the spec and gate apply. The gap remains for spec-less sites.

Whose view: both (reporter observed the incident, agent read the gate code and reran it).

Files read: `.claude/skills/dev-build-astro/scripts/verify-nav-closure.js`, `.claude/skills/dev-build-astro/verification-gates.json`, `.claude/skills/design-create-compositions/SKILL.md`, `.claude/skills/arch-create-ia/SKILL.md`. These are the vendored copies in the consumer repo at release `cdaafb3c`, not the destination source.

Not inspected or would disprove: whether any other blueprint phase (for example technical-seo-fix verify or render-verify) checks inbound links on spec-less sites. A gate found there would narrow this report to dev-build-astro only.

Related reports: #484 (verify-nav-closure, different defect: action-link shape in the nav spec). #330 (spider triage fixability for sitemap-only orphan URLs, the audit side of the same symptom). Searched `Tamdoma/tamdoma-framework` all states: `verify-nav-closure` (limit 10), `orphan` (limit 15), and own reports since 2026-11-15 (limit 20).

## Source: Tamdoma/tamdoma-framework#647

# verify-astro-architecture.js pre-page-gate fails 7 blocking checks on a correct ecommerce build before page assembly (checks 8, 10, 12, 13, 16, 18, 19), so page-assembly-prep can never reach compute-batch-assignments

Source: Tamdoma/tamdoma-framework#647
URL: https://github.com/Tamdoma/tamdoma-framework/issues/647

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

On the `page-assembly-prep` route, `phases/pre-page-gate` runs `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` (on a throwaway probe build) and stops the route when any blocking check fails, so `prep/compute-batch-assignments` never runs. On an ecommerce site (194 pages, 81 components) after a targeted fix walk the gate still fails 7 checks, and every remaining hit was judged a verifier mismatch:

- **Check 8 (24 hits):** `<p set:html={mdInline(...)}>`, which the dev-build-astro quickref and content-rendering-helpers allow.
- **Check 10 (4):** intended caps and splits flagged as truncation: `BlockCompleteSet` `items.slice(0, 2)` (at most 2 cross-sell products by design), `SectionBuyingAdvice` main/overflow split (nothing dropped), `SiteHeader` `slice(0,-1)` (moves the last row), `BlockCategorySidebar` first-paragraph lead (the rest renders in the band below the grid).
- **Check 12 (6):** prose classes reported missing although the component map declares them. The map is keyed by `astroComponent` path but looked up by file basename. The check also reads Fragment tags and rejects imported class constants such as `contentAreaClassesTight` from `src/utils/inner-content-styles.ts`.
- **Check 13 (38):** markdown props reported as rendered bare although each goes through a markdown helper. It rejects `mdLinked`/`mdInlineLinked`, values held in variables (for example a body split into paragraphs then `mdInlineLinked(paragraph)`), child-component delegation, and reads prop passes as bare text.
- **Checks 16 and 18 (7 each):** the 7 custom pages have no page file, which is expected before page assembly. Pre-page-gate runs before the pages exist.
- **Check 19 (231):** unlayered selectors in `src/styles/variant.css`, which `app.css` imports as `@import "./variant.css" layer(components);`. The check reads the file on its own, not the import.

Also seen: the probe `astro build` exits 1 with `PAGE_MAP_BINDINGS_INVALID` because `.page-bindings.json` does not exist before page assembly. The verifiers still had a build record because earlier hooks had written `dist/`.

## Location

- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` (checks 8, 10, 12, 13, 16, 18, 19; check 8 at line 733)
- `.claude/skills/dev-build-astro/subroutines/phases/pre-page-gate.md`, route `page-assembly-prep`, blueprint `ecommerce-website`
- Consumer logs: `.spec/workspaces/website/logs/development/dev-build-astro/2026-11-17-korvat-development-page-assembly-prep.md` (section 8), `.../2026-11-17-korvat-pgf-probe-gate/gate.txt`, plan with per-hit verdicts `.spec/workspaces/website/logs/administration/admin-design-mini-blueprint/2026-11-17-korvat-prep-gate-fixes.md` (F1 to F5), audit `.spec/workspaces/website/deliverables/testing/deliverable-audit/korvat-prep-gate-fixes/2026-11-17-korvat-pgf-final-audit.md` (C2).

## Reproduction

Run `page-assembly-prep` on an ecommerce project whose components use `mdInline` in `<p>`, `mdLinked`/`mdInlineLinked`, imported prose class constants, a CSS file imported with `layer()`, and custom pages not yet assembled. Every run, deterministic.

## Expected behavior

Not provided by the reporter beyond: correct, rule-following component code and not-yet-built pages should not block the pre-page gate.

## Urgency

Blocks `compute-batch-assignments`, and therefore page assembly, on every such site. Workaround: the operator accepts the hits as residue after per-hit review, and the route is rerun with that acceptance stated.

## Suspected cause

Agent view. Checks 16 and 18 assume page files exist, but they run in a gate placed before page assembly. Checks 8, 12 and 13 match literal source patterns narrower than the helpers the skill documents. Check 19 inspects files without resolving `@import ... layer()`.
Files read: consumer logs and plan above, `verify-astro-architecture.js:733`, the component files named. These are installed copies in the consumer repo, not the destination source.
Not inspected: the exact matching code of checks 10, 12, 13 and 19.
Related reports: Tamdoma/tamdoma-framework#452 (check 8 vs mdInline, closed; same mismatch still present), #453 (check 12 basename lookup, closed; still reproduces here), #483 (checks 16/17/18 key on page file names, closed), #643, #644, #645 (finalize checker, same site). Searched Tamdoma/tamdoma-framework, states all: "verify-astro-architecture" (limit 8), "pre-page-gate" (limit 8).

## Source: Tamdoma/tamdoma-framework#651

# render-paragraph-coverage will halt PAIRING_UNMATCHED_FILE on non-page files in src/data/_approved/ (ui/*.json and analytics.public.json): the #458 skip matches only the path outside _approved/

Source: Tamdoma/tamdoma-framework#651
URL: https://github.com/Tamdoma/tamdoma-framework/issues/651

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

Read from code, not run: render coverage (ecommerce-website blueprint, `development-render-verify`) will halt `PAIRING_UNMATCHED_FILE` on a project whose approved data mirror holds files that are not page data.

On Korvat, `website/src/data/_approved/` (saved by `approved-page-data.js save`, 204 files) holds 194 page files plus 10 files no page-map binding can name:

- `_approved/analytics.public.json` (the analytics public-ID sink)
- `_approved/ui/cards.json`, `cart.json`, `chrome.json`, `content.json`, `forms.json`, `layout.json`, `listing.json`, `pdp.json`, `product.json` (UI microcopy consumed by layout and shared components)

`extractDataFiles` uses `_approved/` as the page data root when it exists and treats every `.json` under it as page data except `shared/`, `_`-prefixed files and `.ts`. `pairDataFilesToRoutes` then throws for each file no `.page-map.json` entry names.

The #458 fix is present on `tamdomasource/release` cdaafb3ca but does not cover this case: it compares the repo-relative path to `src/data/analytics.public.json`, and under the mirror the path is `src/data/_approved/analytics.public.json`. No skip exists for `ui/`.

## Location

- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts` `extractDataFiles` (local release 7427df845 lines 56-88; release cdaafb3ca line 49 `ANALYTICS_SINK_PATH = 'src/data/analytics.public.json'` and line 88)
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/route-pairing.ts:20`
- `.claude/skills/dev-build-astro/scripts/approved-page-data.js:34` (`save` mirrors every `.json` except `shared/`, `_approved/`, `_*`)

## Reproduction

Not run. Expected steps:

1. Build an ecommerce site through data extraction finalize so `approved-page-data.js save --root /website/src/data/` writes `_approved/` including `ui/*.json` and `analytics.public.json`.
2. Assemble pages and reach `development-render-verify`.
3. Run render paragraph coverage. Expected halt: `PAIRING_UNMATCHED_FILE ... is not named by any .page-map.json entry` on the first of the 10 files.

## Expected behavior

Render coverage pairs only page data files. Files under `_approved/` that mirror the analytics sink or layout/UI microcopy are skipped, or `approved-page-data.js save` does not mirror them.

## Urgency

Blocks `development-render-verify` on any site that has an analytics config or `src/data/ui/` files and an `_approved/` mirror. A halt is a hard break, so operator residue acceptance does not apply (`residue-triage.md:29-31`). No workaround inside the framework. Korvat reaches this step within about a day and is near its deadline.

## Suspected cause

The #458 skip was written against `src/data/` as the page data root. When `_approved/` exists the root moves one level down and the path comparison no longer matches. Non-page JSON other than the analytics sink (`ui/`) was never excluded in either `approved-page-data.js save` or `extractDataFiles`.
View: agent.
Files read: `data-extractor.ts` and `approved-page-data.js` on local release 7427df845 and on `tamdomasource/release` cdaafb3ca; `route-pairing.ts` (grep for the halt lines); listing of `website/src/data/_approved/`.
Not inspected or would disprove: the coverage CLI was not run; whether a later step filters `dataFiles` before pairing; whether image-slot or other render-verify runners walk the same root.
Related reports: Tamdoma/tamdoma-framework#458 (closed; same halt on `src/data/analytics.public.json`, fix delivered but does not match the `_approved/` path), #145 and #101 (closed; same halt code, different causes). Searched Tamdoma/tamdoma-framework, all states, "PAIRING_UNMATCHED_FILE" and "render-coverage _approved ui", limit 10, plus @me reports since 2026-11-15, limit 30.

## Source: Tamdoma/tamdoma-framework#654

# verify-href-gate.js crashes with Babel UnterminatedString before checking any link when an .astro frontmatter contains a '---' string literal

Source: Tamdoma/tamdoma-framework#654
URL: https://github.com/Tamdoma/tamdoma-framework/issues/654

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

Blueprint `ecommerce-website`, step 34 `development-page-assembly-finalize`, post-build gate G10 (href-gate). `verify-href-gate.js` exits 1 with a Babel `UnterminatedString` SyntaxError before it checks any link. The page that triggers it builds and renders normally (195 pages, `astro check` 0 errors).

The page frontmatter contains a markdown table separator as a string literal:

```ts
// website/src/pages/trgovina.astro:66-67
const tableMarkdown = (columns: string[], rows: string[][]): string =>
  [columns, columns.map(() => '---'), ...rows].map(...).join('\n');
```

## Location

- `.claude/skills/dev-build-astro/scripts/verify-href-gate.js:174-177` `frontmatterPrerendered()`: `const end = source.startsWith('---') ? source.indexOf('---', 3) : -1;` then `babelParser.parse(source.slice(3, end))`.
- Called from line 245 for every page file while collecting routes.
- Still the same in release `cdaafb3ca` (line 253).
- Log: `/.spec/workspaces/website/logs/development/dev-build-astro/2026-11-17-korvat-development-page-assembly-finalize.md` (G10).

## Reproduction

Put any `'---'` string literal in an `.astro` page's frontmatter, build, and run the post-build href gate. It fails every time.

## Expected behavior

The gate finds the closing frontmatter fence on its own line and checks the site's links.

## Urgency

The href gate is blocking and checks no link at all on such a site, so broken internal links pass unnoticed while the phase cannot close. Workaround: write the literal so the page source has no three-dash run.

## Suspected cause

`indexOf('---', 3)` takes the first three-dash run anywhere after the opening fence, including inside string literals, comments or template strings. It does not look for a fence line (`\n---` followed by a newline). The parser then gets the code cut mid-string.
Whose view: both.
Files read: `verify-href-gate.js` (installed consumer copy at release 7427df845, and `tamdomasource/release` cdaafb3ca via git show; not the destination source), `website/src/pages/trgovina.astro`.
Not inspected: other verifiers that may share the same fence detection.
Related reports: none found. Searched Tamdoma/tamdoma-framework, states all: "href-gate frontmatter" (limit 5), "frontmatterPrerendered OR href-gate" (limit 6), plus own reports since 2026-11-10 (limit 40).

## Source: Tamdoma/tamdoma-framework#655

# verify-schema-conformance.js reports SCHEMA_PLANNED_ROUTE_MISSING for 193 of 194 planned routes on a site built with the kit's URL policy, so planned per-route content is never checked

Source: Tamdoma/tamdoma-framework#655
URL: https://github.com/Tamdoma/tamdoma-framework/issues/655

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

Blueprint `ecommerce-website`, step 34 `development-page-assembly-finalize`, post-build gate G11 (schema-conformance). The gate reports 193 `SCHEMA_PLANNED_ROUTE_MISSING`, one for every planned route except `/`, on a site where all 194 planned routes are built and each page emits its planned JSON-LD graph. Because no built route matches a plan route, `verifyPlannedContent` never runs for those 193 routes, so planned entities, properties and ids go unchecked there.

The schema plan keys use a trailing slash (`/trgovina/`), as the IA does. The site uses the kit config: `trailingSlash: 'never'`, `build.format: 'file'`, so dist has `trgovina.html`.

## Location

- `.claude/skills/dev-build-astro/scripts/verify-schema-conformance.js` `inspectRoutes()` lines 258-313: `plan.routes[record.route]` and `seenRoutes.has(route)` compare plan keys and dist routes exactly.
- `record.route` comes from `routeFromFile` (`_shared/libraries/meta-slice/index.js:44`) → `fileRoute` (`_shared/libraries/file-route`): `x/index.html` → `/x/`, `x.html` → `/x.html`.
- `kit/pattern-astro-config-template.mjs:98` sets `trailingSlash: 'never'` with format `file`.
- Same code in release `cdaafb3ca`.
- Log: `/.spec/workspaces/website/logs/development/dev-build-astro/2026-11-17-korvat-development-page-assembly-finalize.md` (G11).

## Reproduction

Build any site from the kit config (format `file`, trailingSlash `never`) with a schema plan whose route keys end in `/`, then run the post-build schema-conformance gate. Every planned route except `/` is reported missing.

## Expected behavior

Plan routes and built routes are compared under the build's URL policy, and planned content is verified on every built planned route.

## Urgency

Blocking gate on a correct build. It also hides real schema defects, because the per-route planned-content checks are skipped. Workaround: build with `trailingSlash: 'always'` and format `directory`, so `fileRoute` yields `/x/`.

## Suspected cause

The verifier keys dist pages by a shape-preserving file route and plan pages by the IA's trailing-slash route, and it never normalises either side. The kit's default URL policy guarantees the two forms differ. `file-route` already exports `fileUrl`, which applies the build record's site, base, format and trailing-slash policy, but this verifier does not use it. The self-test (`planned-route-missing` case `/contact/`) only covers a truly absent route, not a form mismatch.
Whose view: both.
Files read: `verify-schema-conformance.js`, `_shared/libraries/meta-slice/index.js`, `_shared/libraries/file-route/index.js` (header), `_shared/libraries/schema-plan/index.js` route parsing, `kit/pattern-astro-config-template.mjs` (installed consumer copies at release 7427df845, plus `git show tamdomasource/release` cdaafb3ca; not the destination source).
Not inspected: how the seo-planning producer chooses its route key form.
Related reports: Tamdoma/tamdoma-framework#70 (closed; kit layout emitted `.html` canonicals under format `file`, same URL-policy area, different surface). Searched Tamdoma/tamdoma-framework, states all: "SCHEMA_PLANNED_ROUTE_MISSING" (limit 6), "schema-conformance trailing slash" (limit 5), plus own reports since 2026-11-10 (limit 40).

## Source: Tamdoma/tamdoma-framework#657

# dev-build-astro kit layout and check 23 bind pageshow/pagehide on document, where browsers never fire them, so bfcache restore and motion teardown never run

Source: Tamdoma/tamdoma-framework#657
URL: https://github.com/Tamdoma/tamdoma-framework/issues/657

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

The kit layout mounts the motion observer lifecycle like this:

```js
document.addEventListener('DOMContentLoaded', init);
document.addEventListener('pageshow', (event) => { if (event.persisted) { init(); } });
document.addEventListener('pagehide', teardownMotion);
```

Browsers dispatch `pageshow` and `pagehide` on `window`, not on `document`, and the events do not reach `document` listeners. So after a back/forward cache restore, `init()` never re-runs, and `teardownMotion` never runs on navigation away. Korvat's `website/src/layouts/BaseLayout.astro:139-144` copied the kit form because architecture check 23 requires it. The same site's variant and consent scripts use `window` for these events.

## Location

- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro:216-221` (template; the comments at 197-198 describe the intended bfcache re-run and teardown).
- `.claude/skills/dev-build-astro/scripts/lib/architecture/motion-check.js:49` (check 23 regex requires `document.addEventListener('pageshow' ... persisted ... init(`).
- Same string in `verify-astro-architecture.js:431`, `migrate-to-baseline.js:694,700` and the assertion in `verify-mockup-prefix.js:229`.
- Still present in release `cdaafb3ca`.
- First noted in Korvat step 32 log `/.spec/workspaces/website/logs/development/dev-build-astro/2026-11-17-korvat-development-page-assembly-prep.md`, open item 5.

## Reproduction

Build any site from the kit layout. Open a page, navigate away, press Back so the page restores from bfcache. The `pageshow` listener on `document` does not fire. This happens on every kit-built site in browsers that use bfcache.

## Expected behavior

The bfcache re-run and teardown that the layout comments describe actually run.

## Urgency

Affects every site built from the kit: motion state after Back is whatever was frozen, and the teardown never runs. A site that fixes it by listening on `window` then fails blocking check 23. Workaround: none that passes check 23.

## Suspected cause

The kit pattern and its enforcing check (plus the migration script and the mockup-prefix assertion) all use `document` as the target for window-only page lifecycle events, so the check locks the defect in.
Whose view: both.
Files read: `kit/pattern-layout-template.astro`, `lib/architecture/motion-check.js`, a grep of `scripts/` for `pageshow` (installed consumer copies at release 7427df845, template also via `git show tamdomasource/release` cdaafb3ca; not the destination source), `website/src/layouts/BaseLayout.astro`.
Not inspected: no browser run was recorded for this report; the event target claim rests on the HTML spec behaviour that `pageshow`/`pagehide` fire on the Window object.
Related reports: none found. Searched Tamdoma/tamdoma-framework, states all: "addEventListener pageshow" (limit 5), "motion-observer pageshow" (limit 6), "pagehide document window" (limit 5), plus own reports since 2026-11-10 (limit 40).

## Source: Tamdoma/tamdoma-framework#660

# Ecommerce schema plan declares site-url with a known value but sets it in no route binding, and the conformance verifier resolves tokens only per route, so every route reports SCHEMA_MISSING_ID for [site-url]#organization

Source: Tamdoma/tamdoma-framework#660
URL: https://github.com/Tamdoma/tamdoma-framework/issues/660

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

The Korvat ecommerce schema plan (`schema-recommendations.md`, written by test-audit-technical-seo `planning-ecommerce`) does these things:

- lists `site-url` in its machine-plan `tokens`;
- gives the value `https://korvat.eu/` in its Token Sources table (from `business/info.md`);
- uses `[site-url]#organization` (and `[site-url]#website` on HOME) as template ids;
- sets `site-url` in none of its 194 route bindings. The `/` binding sets only current-url, page-name, legal-name, the address fields, vat-id and business-description.

`parseSchemaPlan` accepts the plan. At step 34 (`development-page-assembly-finalize`, gate G11), the conformance verifier reports `SCHEMA_MISSING_ID:/:[site-url]#organization` and `[site-url]#website` on `/`, although the page emits `https://korvat.eu/#organization` and `https://korvat.eu/#website`. The other 193 routes would report the same, but #655 hides them.

## Location

- Plan: `.spec/workspaces/website/deliverables/testing/seo-planning/korvat/schema-recommendations.md` (Token Sources around line 83, `tokens` around 499, `/` binding around 1388-1399, as of the step 34 run; a project fix may have changed these lines since).
- Producer rule: `.claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-schema-recommendation.md:265` ("Where the producer already knows a route's token values ... set them under that route's `tokens`").
- Verifier: `.claude/skills/dev-build-astro/scripts/verify-schema-conformance.js:57-60` (`resolveTokens` reads only `routeTokens`) and `:197-200`.
- Plan parser: `.claude/skills/_shared/libraries/schema-plan/index.js:151` (copies `binding.tokens` per route; no plan-wide values).
- Evidence: `/.spec/workspaces/website/logs/administration/admin-design-mini-blueprint/2026-11-17-korvat-finalize-fixes.md` F3. Step 34 log `/.spec/workspaces/website/logs/development/dev-build-astro/2026-11-17-korvat-development-page-assembly-finalize.md` (G11).

## Reproduction

Produce an ecommerce schema plan whose site-wide token value appears only in Token Sources, then run schema-conformance on the built site. Every route whose template uses `[site-url]` ids reports missing ids.

## Expected behavior

Not provided beyond: a token value the plan already knows reaches the conformance comparison, and a plan that leaves a declared token with a known value unbound is caught when the plan is written.

## Urgency

Blocking gate findings on every route of a correct build. Workaround: add `site-url` (and other site-wide values) to every route binding by hand.

## Suspected cause

The plan has no field for plan-wide token values, so site-wide constants such as `site-url` can only be repeated in each of the 194 route bindings. The producer instruction asks for that, but nothing checks it: `parseSchemaPlan` validates binding shape, not whether every id token has a value. The verifier then compares the unresolved pattern.
Whose view: both.
Files read: `ecommerce-schema-recommendation.md` (rule around 262-265), `verify-schema-conformance.js` (57-60), `schema-plan/index.js` (route parsing), the plan deliverable (installed consumer copies at release 7427df845; `verify-schema-conformance.js` unchanged in `cdaafb3ca`; not the destination source).
Not inspected: whether other producers (local, national) make the same omission.
Related reports: Tamdoma/tamdoma-framework#655 (open; same verifier, route-form mismatch that hides these findings on 193 routes). Searched Tamdoma/tamdoma-framework, states all: "site-url token binding" (limit 5), "SCHEMA_PLANNED_ROUTE_MISSING" (limit 6), plus own reports since 2026-11-10 (limit 40).

## Source: Tamdoma/tamdoma-framework#662

# nav-closure flags every grid-linked ecommerce product page as NAV_CLOSURE_ORPHAN_PAGE because it ignores built links and accepts only nav-spec or intent-file routes

Source: Tamdoma/tamdoma-framework#662
URL: https://github.com/Tamdoma/tamdoma-framework/issues/662

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

Blueprint `ecommerce-website`, post-build gate G9 (nav-closure), on the Korvat finalize-fixes check build. The gate reports 150 `NAV_CLOSURE_ORPHAN_PAGE`, one for every `/proizvodi/*` product route. Each product is linked from the built listing pages: 76 product links on `/trgovina/nozevi/`, 17 on `/brendovi/fox/` and 148 on `/trgovina/`, and every category and brand page links its own products.

The gate treats a route as reachable only when it is in `_navigation-spec.json` or listed in `.navigation-closure-intent.json`. An ecommerce site does not put individual products in its navigation, so the only way to pass is an intent file that lists every product route with a reason. The gate prints those entries as exclusions and does not check that any page links them.

## Location

- `.claude/skills/dev-build-astro/scripts/verify-nav-closure.js:152-158`: `if (!resident.has(route) && !intentRoutes.has(route)) findings.push('NAV_CLOSURE_ORPHAN_PAGE:' + route)`.
- `:184`: intent entries are printed as `exclusion`.
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md:119,301` describe the gate as "navigation-resident or declared in `.navigation-closure-intent.json`".
- The newer release `cdaafb3ca` changes only spec validation (action links) in this file, not route reachability.
- Log: `/.spec/workspaces/website/logs/development/dev-build-astro/2026-11-17-korvat-ff-post-build-check.md` (G9) and its gate output folder.

## Reproduction

Build an ecommerce site whose products are linked only from category or brand grids, with a `_navigation-spec.json` for the menus. Run nav-closure. Every product page is reported as an orphan. This happens on every build.

## Expected behavior

Not provided beyond: a page that built pages actually link counts as reachable, and an ecommerce site does not need a hand-kept exclusion row for each product.

## Urgency

Blocking gate on a correct ecommerce build. The intent-file workaround goes stale whenever the shop adds or removes a product (here the client manages products in Shopify), and because it never checks for a real inbound link, a product that no listing links would still pass. Workaround: generate the intent file on each build from the catalog, which this project is doing.

## Suspected cause

The gate models closure as navigation residency plus declared exclusions, which fits brochure sites with a few deep pages. It never reads the dist link graph, although the same dist is already parsed (`extractMetaSlice`). Listing-reached pages, the normal case for product catalogues, are outside its model.
Whose view: both.
Files read: `verify-nav-closure.js` (130-185, intent parsing around 50-115), `post-build-gate.md` 119 and 301 (installed consumer copies at release 7427df845; diff against `cdaafb3ca` checked; not the destination source).
Not inspected: whether href-gate or another gate already builds a dist link graph that nav-closure could share.
Related reports: Tamdoma/tamdoma-framework#646 (open; nav-closure passes vacuously when `_navigation-spec.json` is absent, same gate, opposite failure: real orphans pass). Searched Tamdoma/tamdoma-framework, states all: "NAV_CLOSURE_ORPHAN_PAGE" (limit 6), plus own reports since 2026-11-10 (limit 40).

## Source: Tamdoma/tamdoma-framework#683

# map-sitemap-membership misses sitemap-only orphan pages that link to themselves: the orphan rule requires Internal:All Inlinks == 0, but a self-link makes Inlinks 1 (7 orphans missed on one site)

Source: Tamdoma/tamdoma-framework#683
URL: https://github.com/Tamdoma/tamdoma-framework/issues/683

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

A `technical-seo-audit` run on https://sorispainvascular.com (crawl `2026-11-17T10-28-07Z-24e65dce`, Screaming Frog 24.3) produced a `sitemap_membership` section with no orphans. But 7 indexable sitemap pages had no inlink from any other page:

- `/conditions/peripheral-artery-disease/tinley-park/`
- `/conditions/varicose-veins/tinley-park/`
- `/conditions/uterine-fibroids/tinley-park/`
- `/conditions/knee-osteoarthritis/tinley-park/`
- `/conditions/spider-veins/tinley-park/`
- `/treatments/interventional-radiology/gae/tinley-park/`
- `/treatments/interventional-radiology/fistulogram/tinley-park/`

Each page's only inlinks in `all_inlinks.csv` were a self-link, its own canonical and the XML sitemap. `Internal:All` reported `Inlinks` = 1 (the self-link) and an empty crawl depth.

The `seo-analysis` triage found them only through separate `inlinks`/`internal-link` findings. Its remediation plan says: "The sitemap mapper's orphan rule needs `Inlinks` 0, so it does not flag these pages. They are still orphans."

## Location

`.claude/skills/test-audit-technical-seo/scripts/map-sitemap-membership.ts`, the orphan branch around line 217 (`if (Number(ic(internal, "Inlinks")) === 0)` → fact `sitemap_only_orphan`). Framework release `cdaafb3cab4e60e5fc8a8ced5746d9c368924b52`.

## Reproduction

1. Crawl a site with an indexable page listed in `sitemap.xml`, linked from no other page, that renders a link to itself (a breadcrumb current item, logo/home pattern or self-referencing nav).
2. Run the crawl and `map-sitemap-membership.ts`.
3. `sitemap_membership.orphans` does not include the page.

Seen on 7 pages of one site. Deterministic given the rule.

## Expected behavior

Not provided as a spec. The reporter expects a sitemap member with no inlink from any other page to be reported as `sitemap_only_orphan`, whether or not the page links to itself.

## Urgency

Medium. Sitemap-only orphans are a crawl-budget and discoverability defect that `sitemap_membership` exists to catch. Pages that self-link, which is common with breadcrumbs and some nav patterns, escape it. The workaround is that triage may still catch them through other inlink findings, as it did here, but only if the reviewer cross-checks.

## Suspected cause

Supported hypothesis (agent view): the orphan test uses Screaming Frog's `Internal:All` `Inlinks` count, which includes self-referencing hyperlinks. A page whose only hyperlink inlink is itself has `Inlinks` = 1, so the `=== 0` test fails. The script already reads the link export (`all_inlinks.csv` / `links_all_inlinks.csv`, `LINK_PATTERNS`), but the orphan decision doesn't use it to exclude source == destination rows.

Whose view: agent, plus the run's triage text.

Files read (the consumer's installed copy at the release above):
- `.claude/skills/test-audit-technical-seo/scripts/map-sitemap-membership.ts` (lines ~10-13 required columns and link patterns, ~180-230 member loop and orphan branch)
- The run's `remediation-plan.md` (W1 and the I7 crawl-depth notes)

Not inspected: whether `Inlinks` in SF 24.3 counts canonical/sitemap rows too. The evidence here (Inlinks = 1 with self, canonical and sitemap rows present) suggests only the self hyperlink counted. Disproof would be an export where a self-linking orphan shows `Inlinks` 0.

Related reports (searched `Tamdoma/tamdoma-framework`, states all, queries "sitemap_only_orphan", "map-sitemap-membership", "orphan sitemap", "self-link orphan", limit 4-6 each):
- #330 (closed): sitemap-only orphan had no fixability row in triage. Same finding type, different defect (classification after detection).
- #538 (closed): ingest treated every `sitemaps_all.csv` row as membership. Same script area, different defect.
- #646 (open): the nav-closure gate passes sites with sitemap-only pages when no nav spec exists. Build-side gate, different component.

## Source: operator door session 2026-11-17

Message 1 (/chart-issues arguments, 2026-11-17 door t1xr):

There are 44 issues that I just pulled. Look into them, consolidate them into their own categories, and then chart them out. Use the following consultants: Slot B should be Pi with GPT 6.2 Astra from OpenAI on high effort. Slot C should be agy with Gemini 4 Carbon on high. Slot D should be Claude Fable 5.2 medium effort and slot E should be Pi with default model (Muse Wonder Full 1.0 high). Full autopilot mode.Even the signposts.

Message 2 (2026-11-17, mid-turn):

When you're done with each chart, nudge the w-framework tab agent so it can start akrogon next.

Message 3 (2026-11-17, mid-turn):

"Standing grant until morning: when a leaf's review asks for more paid recordings, raise its bound up to double the current one, once per leaf.

Message 4 (2026-11-17, after interrupting the signposts wait):

Make the consultants and yourself check if there are systemic issues and if something needs to be simplified Or cut down so that the system could work better. Think about it as a system stinker. Look at all the reinforcing and balancing loops and all of the stock and flow analysis to find the actual problems so the essence gets fixed and these don't pose future problems.

## Agent findings

All nine seeds reproduce at head `def6a2465a` (2026-11-18), checked by A and by B, C, D and E in scratch runs (slots/map-merged.md). #647 is partly fixed: `aef9445676` deleted Checks 10 to 13 and fixed Check 8, and `2eece96b47` dropped the maps flag from the pre-page command. Left: the pre-page command exits `DIST_ROOT_MISSING` before any check, and Check 19 ignores `@import ... layer()`.

Root mechanisms (all seats): (1) orphan rules read a menu inventory or a self-inclusive count instead of built links (#646, #662, #683); (2) the schema verifier ignores the build record's URL policy (#655, #660); (3) a pre-page command requires post-build evidence (#647); (4) the paragraph census walks a folder instead of reading the page map (#651); (5) source-text checks pin the kit's own wrong forms (#657, Check 19, #654).

Systems pass: the loops that grow these defects are exception lists that add one skip per incident, and checks that pin the kit's literal text so the wrong form defends itself. The balancing move is to judge built output with the one shared reader, and delete the pin, not add a new gate. Recorded model inputs (`pre-page-gate.md`, schema producer docs, the triage subroutine) stay unedited so no paid re-record is needed.

Decisions and proofs: forks/gate-evidence.md.
