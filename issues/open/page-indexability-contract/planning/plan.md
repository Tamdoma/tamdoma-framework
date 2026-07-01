# Planning Brief — page-indexability-contract

## User Intent Snapshot

- **Requested change:** Give the `dev-build-astro` framework a single per-page
  indexability declaration that coherently drives every downstream indexability
  signal — the page's `robots` meta directive and its sitemap membership — so a
  page declared non-indexable can never simultaneously say "do not index me" in
  its head and "here is a URL to index" in the sitemap.
- **Outcome sought:** Every site the build skill scaffolds is coherent by
  construction: non-indexable pages emit `noindex` and are absent from the
  sitemap from one declaration, the assembled base layout always retains the
  non-index capability, and known conversion/utility archetypes
  (thank-you/confirmation, order-received, search-results, plus the existing
  404) default to non-indexable through that one mechanism.
- **Why this matters now:** The build side ships, by default, exactly the defect
  the framework's own technical-SEO audit is built to detect
  ("sitemap includes noindex pages", "noindex/canonical conflict"). Correctness
  the framework can *detect* is not *prevented* at construction, and the gap
  reproduces on every blueprint (national-brand, local-business, ecommerce).
- **Constraints and exclusions:** Do not touch the one-off local remediation
  already applied to the site that surfaced this. Do not change existing 404
  noindex behavior — only generalize the mechanism. Distinct from the separate
  sitemap-*shape* concern (flat vs chunked sitemap index); this issue is about
  *which* pages the sitemap lists relative to their robots directive.
- **Decision trigger:** Planning is ready to synthesize once the mechanism forks
  (how the sitemap couples to indexability; how the layout capability is made
  non-droppable; how archetypes are declared) are resolved against the live
  build-skill surfaces.

## Scope

- The build skill's shared kit **layout template**
  (`kit/pattern-layout-template.astro`) and its scaffolding contract into the
  assembled `src/layouts/BaseLayout.astro`
  (`subroutines/phases/whole-skill-default.md`).
- The build skill's shared kit **astro-config template**
  (`kit/pattern-astro-config-template.mjs`) sitemap wiring.
- The **page-assembly finalize** contract
  (`subroutines/finalize/page-assembly-finalize.md`) that decides which pages are
  non-indexable and how the assembled layout carries that capability.
- The **SEO guidance library** (`libraries/seo-structured-data.md`) that
  documents sitemap filtering and robots handling.
- The build skill's **verification gates**
  (`verification-gates.json`, `scripts/verify-sitemap.js`) — see Findings: a
  robots-vs-sitemap coherence gate already exists; this issue must reconcile the
  new mechanism with it, not re-invent it.

## Non-Goals

- No change to the flat-vs-chunked sitemap file layout (`single-sitemap-output`
  hook stays as-is).
- No change to the 404 page's current noindex behavior or wording.
- No per-site hand-editing as the delivery mechanism; the fix is in shared
  kit/subroutine contracts consumed by every blueprint.
- No new canonical-tag behavior beyond what indexability coherence already
  implies.

## Deliverables

- A single per-page indexability declaration surface, defined once and consumed
  by both the robots directive and sitemap membership.
- An assembled-layout contract (and/or verification) guaranteeing the non-index
  capability survives page assembly — it cannot be dropped silently.
- Sitemap wiring in the config template that excludes non-indexable routes from
  the same declaration, with no hand-written per-site filter required.
- A generalized non-indexable-archetype default in page-assembly finalize that
  supersedes the current 404-only special case.
- SEO-library documentation that records the sitemap↔indexability coupling as
  required, not optional.
- Reconciliation with the existing `sitemap-shape` gate so a fresh build passes
  by construction, plus any residual assertion needed to cover archetype intent.

## Inputs Reviewed

- Seed report: `issues/open/page-indexability-contract.md` (imported source).
- `kit/pattern-layout-template.astro`
- `kit/pattern-astro-config-template.mjs`
- `subroutines/finalize/page-assembly-finalize.md`
- `subroutines/phases/whole-skill-default.md` (layout + config scaffolding)
- `subroutines/phases/page-assembly.md`
- `libraries/seo-structured-data.md`
- `test-audit-technical-seo/libraries/crawling-indexation-guide.md`
- `verification-gates.json`, `scripts/verify-sitemap.js`,
  `_shared/libraries/meta-slice/`

## Findings

1. **The layout capability exists but is droppable.** The kit layout template
   provides `noIndex?: boolean` (default `false`) and emits
   `{noIndex && <meta name="robots" content="noindex, nofollow" />}`, and also
   exposes a `<slot name="head" />`. The scaffolding step that materializes
   `BaseLayout.astro` (`whole-skill-default.md`) only instructs "Load the
   template" plus font/nav wiring — no contract or gate guarantees the `noIndex`
   prop or its robots emission survive into the assembled layout. An assembled
   layout that omits it satisfies no check. (Seed contributing fact #1: confirmed.)
2. **The config template lists every page in the sitemap.** `sitemap()` is wired
   with a bare default and no `filter`; a separate `single-sitemap-output`
   post-build hook only flattens `sitemap-0.xml` → `sitemap.xml`. Nothing
   excludes non-indexable routes. (Seed contributing fact #2: confirmed.)
3. **Non-indexability is applied 404-only, through the head slot.** Page-assembly
   finalize writes the default 404 with
   `<meta name="robots" content="noindex" slot="head" />` and *explicitly* avoids
   `noIndex={true}` because the prop emits `noindex, nofollow` while the 404 wants
   bare `noindex`. There is no general "this archetype is non-indexable" notion.
   (Seed contributing fact #3: confirmed.)
4. **The SEO library and the audit library disagree.** The build-side SEO guide
   presents the sitemap `filter` only as an optional `/admin/` example and never
   couples it to indexability; the audit-side guide requires "No noindex pages
   included" in the sitemap. (Confirmed.)
5. **DIVERGENCE — a build-time robots-vs-sitemap coherence gate ALREADY exists.**
   The seed asserts the build verification gates "do not currently assert
   robots-vs-sitemap coherence (the assertion exists only downstream)", and its
   recommended direction #5 / acceptance criterion #4 call for *adding* such a
   gate. This is false against the live surface. `verification-gates.json` wires a
   **blocking** `sitemap-shape` gate running `scripts/verify-sitemap.js`, which
   extracts each built route's robots meta (via `_shared/libraries/meta-slice`),
   splits routes into indexable vs noindex, and emits `SITEMAP_NOINDEX_LISTED`
   when a noindex route appears in the sitemap (and `SITEMAP_MISSING_ROUTE` for an
   indexable route absent from it). A `noindex-listed` self-test fixture is
   expected to fail. **The shift-left gate is already built.**
   - *Consequence:* With today's bare `sitemap()`, if a page IS marked noindex it
     appears in the sitemap → the gate FAILS the build. So the framework already
     cannot ship a site with a noindex conversion page unless a sitemap filter is
     hand-added. The observed symptom arises precisely because the assembled
     layout dropped the noindex capability (finding 1): the conversion page is
     indexable, the sitemap listing it is "coherent", the gate passes — but the
     page is *wrongly* indexable.
   - *Residual:* the gate is a **coherence** gate, not an **intent** gate. It
     cannot know a thank-you page *should* be noindex. Nothing asserts "known
     non-indexable archetypes carry noindex."
6. **The sitemap `filter` cannot read per-page robots meta.** `@astrojs/sitemap`'s
   `filter: (page) => boolean` receives only the page URL string, not frontmatter,
   props, or robots meta. "Drive the filter from the same declaration" therefore
   cannot literally inspect per-page robots at config time; it must couple through
   either (a) shared non-indexable route/URL patterns, or (b) a post-build
   `astro:build:done` rewrite that reads built-dist robots meta (reusing
   `meta-slice`) and drops noindex routes from the sitemap.

## Decision Framing

The recommended-direction items are largely sound, but finding 5 collapses one of
them and finding 6 forces a mechanism choice. The real forks planning must
resolve:

### Fork A: How does the sitemap couple to the indexability declaration?

Options: (a) **URL-pattern `filter`** in the config template driven by a shared
non-indexable-archetype route list; (b) **post-build sitemap rewrite** hook that
reads built-dist robots meta (reuse `meta-slice`) and removes noindex routes,
making robots the true single source of truth and the sitemap derive from it. (b)
makes the existing `sitemap-shape` gate pass by construction and reuses the
existing post-build-hook + meta-slice primitives; (a) is simpler config but needs
the archetype→URL mapping shared into config scope.

### Fork B: How is the layout non-index capability made non-droppable?

Options: (a) a **source-level verification gate** asserting the assembled
`BaseLayout.astro` still carries the robots-noindex emission; (b) **canonicalize
the head-slot mechanism** the 404 already uses (any non-indexable page injects
`<meta name="robots" content="noindex" slot="head">`) and stop depending on the
layout prop, so "droppable prop" stops being the contract surface. (b) aligns with
the existing 404 pattern and the dist-based gate that already reads built HTML
regardless of how noindex got there.

### Fork C: How is a non-indexable archetype declared and defaulted?

There is no conversion/utility archetype today; page assembly keys on
`pageType` (HOME, CUSTOM, SERVICE, LOCATION, PRODUCT). Options: extend the
single-writer finalize step (which already owns the 404 special case) to stamp
head-slot noindex for a defined archetype set, versus a per-page frontmatter
declaration surfaced during assembly. Either way the archetype set
(thank-you/confirmation, order-received, search-results, 404) must live in one
shared place that both the noindex emission and the sitemap coupling consume.

### Fork D: What remains of recommended direction #5 given finding 5?

Reframe from "add a gate" to "the coherence gate exists; ensure the new mechanism
makes it green by construction, and decide whether to add an *intent* assertion
that known non-indexable archetypes actually carry noindex."

## Detailed Checklist

### Workstream 1 — Single indexability declaration
- [ ] Define the one declaration surface (per-page signal and/or archetype set)
      and where it lives so both robots emission and sitemap coupling consume it.
- [ ] Decide bare `noindex` vs `noindex, nofollow` semantics (the 404 uses bare
      `noindex`; the layout prop emits `noindex, nofollow` — reconcile so the
      declaration is unambiguous).

### Workstream 2 — Non-droppable assembled-layout capability (Fork B)
- [ ] Choose source-gate vs head-slot-canonicalization.
- [ ] If source-gate: add/extend a `dev-build-astro` verification gate asserting
      the assembled `BaseLayout.astro` retains robots-noindex support; add pass/
      fail fixtures.
- [ ] If head-slot: document the canonical injection and remove reliance on the
      droppable prop as the contract surface.

### Workstream 3 — Sitemap coupling (Fork A)
- [ ] Choose URL-pattern filter vs post-build robots-derived rewrite.
- [ ] Implement in `kit/pattern-astro-config-template.mjs` (and/or a post-build
      hook alongside `single-sitemap-output`).
- [ ] Confirm interaction with `trailingSlash: 'never'` + `build.format: 'file'`
      route normalization already handled by `verify-sitemap.js`.

### Workstream 4 — Archetype defaults (Fork C)
- [ ] Define the non-indexable archetype set in one shared location.
- [ ] Generalize `page-assembly-finalize.md` beyond 404 to stamp noindex for the
      archetype set through the chosen mechanism.
- [ ] Preserve existing 404 behavior exactly.

### Workstream 5 — Documentation
- [ ] Update `libraries/seo-structured-data.md` to record the
      sitemap↔indexability coupling as required, not an optional `/admin/`
      example.

### Workstream 6 — Verification reconciliation (Fork D)
- [ ] Confirm a fresh build with a noindex conversion page passes `sitemap-shape`
      by construction under the chosen mechanism.
- [ ] Decide whether to add an archetype-intent assertion (known non-indexable
      archetypes carry noindex) and, if so, where.
- [ ] Re-run `scripts/verify-sitemap.js --self-test` and any new fixtures.

## Acceptance Criteria

- A page declared non-indexable emits the robots noindex directive **and** is
  absent from the generated sitemap, from a single declaration, with no
  hand-written per-site filter.
- The assembled base layout always supports the non-index directive; it cannot be
  produced without it (enforced by contract or gate, per Fork B).
- Conversion/utility archetypes are non-indexable by default via the shared
  mechanism, not per-page hand-editing.
- On a fresh framework build, the technical-SEO audit checks "No noindex pages
  included" and "Noindex/canonical conflict" pass by construction, and the
  existing build `sitemap-shape` gate stays green.
- The already-existing robots-vs-sitemap build gate is reconciled, not
  duplicated; any added assertion covers archetype *intent*, not coherence the
  gate already checks.

## Done Means

Every framework-built site treats a page's indexability as one declared fact that
drives its robots meta and its sitemap membership together; non-indexable
archetypes are noindex by default; the assembled layout can't drop the capability;
and the build's own gates prove it — with no per-site hand-editing.

## Grounding Anchors

- issues/config.yaml
- .claude/skills/dev-build-astro/kit/pattern-layout-template.astro
- .claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs
- .claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md
- .claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md
- .claude/skills/dev-build-astro/subroutines/phases/page-assembly.md
- .claude/skills/dev-build-astro/libraries/seo-structured-data.md
- .claude/skills/dev-build-astro/verification-gates.json
- .claude/skills/dev-build-astro/scripts/verify-sitemap.js
- .claude/skills/dev-build-astro/_shared/libraries/meta-slice/
- .claude/skills/test-audit-technical-seo/libraries/crawling-indexation-guide.md

## Doc/Code Tensions

- **Layout prop is real but unguarded (confirmed → diverged on enforcement).**
  `pattern-layout-template.astro` provides `noIndex` and emits
  `noindex, nofollow`, but `whole-skill-default.md` scaffolding does not enforce
  the prop survives into `BaseLayout.astro`; the promised capability is not
  honored on the live assembled surface.
- **SEO library vs audit library (confirmed).** `seo-structured-data.md` presents
  the sitemap `filter` only as an optional `/admin/` example; the audit
  `crawling-indexation-guide.md` requires "No noindex pages included". Build-side
  guidance and audit-side requirement disagree.
- **404 deliberately avoids the layout prop (confirmed).**
  `page-assembly-finalize.md` routes the 404 noindex through the head slot and
  explicitly avoids `noIndex={true}` (nofollow difference), confirming no single
  end-to-end indexability mechanism exists.
- **Seed vs live: the shift-left gate already exists (diverged).** The seed's
  Scope bullet, recommended direction #5, and acceptance criterion #4 assert the
  build has no robots-vs-sitemap gate and one must be added. Live surface:
  `verification-gates.json` wires a blocking `sitemap-shape` gate and
  `verify-sitemap.js` already emits `SITEMAP_NOINDEX_LISTED` with a failing
  `noindex-listed` fixture. Direction #5 is reframed (Fork D), not implemented
  from scratch.
- **Seed vs live: "drive the filter from the declaration" is not literally
  possible at config time (diverged).** `@astrojs/sitemap`'s `filter` sees only
  the URL string, so coupling must go through shared URL patterns or a post-build
  robots-derived rewrite (Fork A), not direct per-page robots inspection.

## Addendum Log

- Imported from portable seed `issues/open/page-indexability-contract.md`;
  translated into canonical planning brief. Grounding anchors re-resolved against
  live build-skill surfaces; recorded the divergence that a blocking
  robots-vs-sitemap `sitemap-shape` gate already exists (seed direction #5 /
  acceptance #4 reframed to Fork D).
