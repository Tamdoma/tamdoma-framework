# Seeded Issue

## User Intent Snapshot

While wiring a lead form to a post-submission thank-you page on a
framework-built site, the operator found the new confirmation page was both
search-indexable and listed in the sitemap by default. Fixing the one site was
trivial, but the operator wants the framework itself to guarantee that a page
declared "do not index" is coherently non-indexable across every signal — its
robots meta *and* its sitemap membership — for every site the build skill
produces, not just this one.

## Observed Symptom

A conversion page (a form thank-you / confirmation page) added to a
framework-built Astro site is emitted as a fully indexable page: it carries no
`robots` noindex directive and it appears as a `<url>` entry in the generated
sitemap. Two contributing facts:

1. The site's generated base layout exposed **no** way to mark a page
   non-indexable — the layout had no `noindex` prop and emitted no robots meta,
   even though the build skill's own layout kit template ships exactly that
   capability. The capability was silently lost between the kit template and the
   assembled layout.
2. Even once a page *is* marked noindex, the sitemap integration is wired with a
   bare default call and still lists that page. Nothing excludes non-indexable
   routes from the sitemap.

The result is a page that (once locally patched to noindex) simultaneously says
"do not index me" in its head and "here is a URL to index" in the sitemap — a
self-contradictory signal the framework produces by default.

## Expected Behavior

A framework-built site should treat a page's indexability as a single declared
fact that drives **all** downstream indexability signals coherently:

- A page declared non-indexable emits the robots noindex directive, and
- the same declaration excludes that page from the sitemap, and
- the two can never diverge.

Conversion/utility page archetypes that should never be indexed (thank-you,
confirmation, order-received, search-results and similar) should default to
non-indexable, the same way the framework already special-cases the 404 page.
The assembled base layout must always retain the non-indexable capability the
kit template provides — it must not be droppable during page assembly.

## Violated Intent

The build skill's purpose is to produce production-ready sites whose SEO surfaces
are correct and internally consistent by default. The framework's own
technical-SEO audit already treats "sitemap includes noindex pages" and
"noindex/canonical conflict" as defects to be found and fixed. The build side
therefore ships, by default, exactly the defect the audit side is designed to
catch. Correctness that the framework knows how to *detect* is not *prevented* at
the point of construction.

## Why This Is Systemic

The failure is fixed by shared, cross-site contract surfaces, not by one page:

- The **layout kit template** offers a per-page non-index capability, but the
  page-assembly step that materializes the real base layout does not guarantee
  that capability survives. When it is dropped, no page on the site can be marked
  noindex at all. This affects any site whose assembled layout diverges from the
  template.
- The **astro config kit template** wires the sitemap integration with a bare
  default and no non-index-aware exclusion. The SEO library documents the
  sitemap `filter` option only as an optional "exclude `/admin/`" example, never
  as a required coupling to page indexability. So no framework-built site excludes
  its non-indexable pages from the sitemap unless someone hand-writes a filter.
- The **page-assembly finalize** step is the only place the framework makes a
  page non-indexable, and it does so for the 404 page alone — through the head
  slot, explicitly avoiding the layout's own non-index prop. There is no general
  notion of "this archetype of page is non-indexable," so every other utility or
  conversion page is indexable by default.

Because all three surfaces are shared kit/subroutine contracts consumed by every
blueprint (national-brand, local-business, ecommerce — the last of which routinely
produces cart/checkout/order-confirmation pages), the gap reproduces on every site
the build skill scaffolds.

## Broken Systemic Contract

There is no single source of truth for a page's indexability that drives both its
robots directive and its sitemap membership. Indexability is instead expressed
ad hoc and incompletely: a layout prop that may or may not exist in the assembled
layout, a hardcoded 404-only noindex, and a sitemap that lists everything. The
contract that should exist — *"a page's declared indexability governs its robots
meta and its sitemap inclusion together, and non-indexable archetypes default to
non-indexable"* — is absent, so the build routinely emits contradictory
robots-vs-sitemap signals that the framework's own audit is built to flag.

## Scope Of The Problem

- The build skill's shared kit layout template and astro-config template.
- The page-assembly / finalize contract that decides which pages are
  non-indexable and how the assembled layout carries that capability.
- The SEO guidance library that documents sitemap filtering and robots handling.
- The build skill's verification gates, which do not currently assert
  robots-vs-sitemap coherence (the assertion exists only downstream, in the
  separate technical-SEO audit).

## Recommended Direction

Introduce one indexability declaration as the source of truth and make every
signal derive from it:

1. Give pages/routes a single way to declare non-indexability (e.g. an
   `indexable: false` / `noindex` signal on the page or its archetype).
2. Make the assembled base layout *always* honor that declaration by emitting the
   robots noindex directive — the capability must be non-droppable in page
   assembly, not an optional template feature.
3. Drive the sitemap integration's `filter` from the same declaration so every
   non-indexable route is excluded from the sitemap automatically. Document this
   coupling in the SEO library as required, not optional.
4. Default the known non-indexable archetypes (thank-you/confirmation,
   order-received, search-results, and the existing 404) to non-indexable through
   this one mechanism, generalizing the current 404-only special case.
5. Add a build-time verification gate that fails if any non-indexable route
   appears in the generated sitemap, or if any sitemap URL carries a noindex
   directive — shifting the existing audit check left into the build.

## Acceptance Criteria

- A page declared non-indexable emits the robots noindex directive **and** is
  absent from the generated sitemap, from a single declaration, with no
  hand-written per-site filter required.
- The assembled base layout always supports the non-index directive; it cannot be
  produced without it.
- Conversion/utility page archetypes are non-indexable by default via the shared
  mechanism, not by per-page hand-editing.
- A build verification gate fails the build when a non-indexable route is present
  in the sitemap or a sitemapped URL is noindex.
- On a fresh framework build, the technical-SEO audit checks "No noindex pages
  included" and "Noindex/canonical conflict" pass by construction.

## Constraints And Exclusions

- Excludes the one-off local remediation already applied to the site that
  surfaced this (adding a `noindex` prop to that site's base layout, a sitemap
  `filter` to its config, and `noindex` on its thank-you page). That is local
  cleanup, deliberately out of systemic scope.
- Does not change the existing behavior of noindexing the 404 page; it only
  generalizes the mechanism so other archetypes are covered coherently.
- Distinct from the separate sitemap-*shape* concern (flat `/sitemap.xml` vs a
  chunked sitemap index); this issue is about *which* pages the sitemap lists
  relative to their robots directive, not the sitemap's file layout.

## Sanitized Evidence Summary

On a framework-built site, a newly added conversion page was indexable and
sitemap-listed by default. The build skill's layout kit template provides a
per-page non-index capability, but the assembled layout had dropped it; the
config kit template wires the sitemap with a bare default that lists every page;
and the only framework-applied noindex is a hardcoded 404 special case routed
through the layout head slot rather than a shared indexability declaration.
Meanwhile the framework's technical-SEO audit explicitly enumerates "sitemap
includes noindex pages" and "noindex/canonical conflict" as defects — so the
build side ships, by default, the very inconsistency the audit side exists to
detect. The missing contract is a single indexability declaration that governs
both the robots directive and sitemap membership, with non-indexable archetypes
non-indexable by default.

## Grounding Anchors

- issues/config.yaml
- .claude/skills/dev-build-astro/kit/pattern-layout-template.astro
- .claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs
- .claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md
- .claude/skills/dev-build-astro/libraries/seo-structured-data.md
- .claude/skills/test-audit-technical-seo/libraries/crawling-indexation-guide.md

## Doc/Code Tensions

- The build skill's layout kit template documents and provides a per-page
  `noIndex` prop (emitting `noindex, nofollow`), but the page-assembly contract
  does not guarantee the assembled layout carries it — an assembled layout that
  omits it satisfies no contract check, so the template's promised capability is
  not honored on the live surface.
- The SEO guidance library presents the sitemap `filter` purely as an optional
  `/admin/` example and never couples it to page indexability, while the
  technical-SEO audit library requires "No noindex pages included" in the
  sitemap. The build-side guidance and the audit-side requirement disagree.
- The page-assembly finalize step deliberately routes the 404's noindex through
  the head slot and explicitly avoids the layout's own `noIndex` prop, confirming
  there is no single indexability mechanism the framework relies on end to end.

Grounding: issues/config.yaml (read), .claude/skills/dev-build-astro/kit/pattern-layout-template.astro (confirmed), .claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs (confirmed), .claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md (confirmed), .claude/skills/dev-build-astro/libraries/seo-structured-data.md (confirmed), .claude/skills/test-audit-technical-seo/libraries/crawling-indexation-guide.md (confirmed); index .claude/docs/reference-index.md (not consulted — navigated by direct source search)
