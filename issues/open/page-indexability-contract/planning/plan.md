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
  build-skill surfaces. **Synthesis is complete; see `## Decision`.**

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
- The build skill's **skill-side post-build sitemap step and shared library** —
  a new prune step plus the shared read/normalize logic factored out of
  `scripts/verify-sitemap.js` into `_shared/libraries/meta-slice/` (or a sibling
  shared lib) so producer and checker share one implementation.
- The **SEO guidance library** (`libraries/seo-structured-data.md`) that
  documents sitemap filtering and robots handling.
- The build skill's **verification gates**
  (`verification-gates.json`, `scripts/verify-sitemap.js`) — a robots-vs-sitemap
  coherence gate already exists; this issue reconciles the new mechanism with it
  and adds one archetype *intent* assertion, rather than re-inventing coherence.

## Non-Goals

- No change to the flat-vs-chunked sitemap file layout. The site-context
  `single-sitemap-output` hook in `pattern-astro-config-template.mjs` **stays
  as-is**; the new coherence work runs skill-side, after it (see Findings 7–8).
- No change to the 404 page's current noindex behavior or wording; the 404 keeps
  bare `noindex` through the head slot.
- No per-site hand-editing as the delivery mechanism; the fix is in shared
  kit/subroutine/skill-script contracts consumed by every blueprint.
- No new canonical-tag behavior beyond what indexability coherence already
  implies.
- No forced `nofollow`: the contract path emits bare `noindex`. Changing the
  layout prop's current `noindex, nofollow` output is out of scope for this
  issue beyond documenting that the prop is off the contract path.

## Deliverables

- A single per-page indexability declaration surface — the head-slot
  `noindex` mechanism the 404 already uses — generalized to a defined archetype
  set and consumed by exactly one direct writer (the finalize noindex stamp).
- An assembled-layout preservation check guaranteeing the non-index capability
  survives page assembly: the scaffolded `src/layouts/BaseLayout.astro` retains
  `<slot name="head" />` (the carrier), so it cannot be produced without it.
- A skill-side post-build sitemap prune that reads built-dist robots meta and
  removes noindex routes, making robots the single source of truth and the
  sitemap derive from it — reusing meta-slice + `normalizePathname` + the
  `<loc>` reader, leaving the site-context hook untouched.
- A generalized non-indexable-archetype default in page-assembly finalize that
  supersedes the current 404-only special case, with bounded route recognition
  and positive/negative fixtures.
- SEO-library documentation that records the sitemap↔indexability coupling as
  required, not optional.
- Reconciliation with the existing `sitemap-shape` gate (green by construction
  under the prune) plus one new archetype-*intent* assertion.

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
  `.claude/skills/_shared/libraries/meta-slice/index.js`
- Consultant positions and rebuttals: `planning/claude.md`, `planning/codex.md`
  (including the operator-requested Claude rebuttal-of-rebuttal round).

## Findings

1. **The layout capability exists but is droppable.** The kit layout template
   provides `noIndex?: boolean` (default `false`) and emits
   `{noIndex && <meta name="robots" content="noindex, nofollow" />}` (line 63),
   and exposes a `<slot name="head" />` (line 153). The scaffolding step that
   materializes `BaseLayout.astro` (`whole-skill-default.md`) only instructs
   "Load the template" plus font/nav wiring — no contract or gate guarantees the
   prop or the head slot survive into the assembled layout. (Confirmed.)
2. **The config template lists every page in the sitemap.** `sitemap()` is wired
   with a bare default and no `filter`; the `single-sitemap-output` post-build
   hook only renames a single `sitemap-0.xml` → `sitemap.xml` and removes the
   index. Nothing excludes non-indexable routes. (Confirmed.)
3. **Non-indexability is applied 404-only, through the head slot.** Page-assembly
   finalize writes the default 404 with
   `<meta name="robots" content="noindex" slot="head" />` and *explicitly* avoids
   `noIndex={true}` because the prop emits `noindex, nofollow` while the 404 wants
   bare `noindex` (finalize step 3, line 91). There is no general "this archetype
   is non-indexable" notion. (Confirmed.)
4. **The SEO library and the audit library disagree.** The build-side SEO guide
   presents the sitemap `filter` only as an optional `/admin/` example and never
   couples it to indexability; the audit-side guide requires "No noindex pages
   included" in the sitemap. (Confirmed.)
5. **A build-time robots-vs-sitemap coherence gate ALREADY exists — with a
   flat-only scope.** `verification-gates.json` wires a **blocking**
   `sitemap-shape` gate running `scripts/verify-sitemap.js`, which extracts each
   built route's robots meta (via meta-slice), splits routes into indexable vs
   noindex, and emits `SITEMAP_NOINDEX_LISTED` when a noindex route appears in the
   sitemap (and `SITEMAP_MISSING_ROUTE` for an indexable route absent from it).
   **Refinement from the synthesis grounding pass:** that coherence check
   (`findLocProblems`) runs **only in the flat `sitemap.xml` branch**
   (verify-sitemap.js lines 141–148). The over-limit multi-file branch
   (lines 149–152) performs structural checks only, so robots-vs-sitemap
   coherence is **not** gate-enforced on chunked sitemaps today. The seed's claim
   that no such gate exists is false for below-limit builds; direction #5 is
   reframed to intent coverage (Fork D), not a from-scratch detector.
   - *Consequence:* With today's bare `sitemap()`, a genuinely-noindex page would
     appear in the sitemap → the flat gate FAILS the build. The observed symptom
     arises because the assembled layout dropped the noindex capability
     (Finding 1): the conversion page is *indexable*, the sitemap listing it is
     "coherent", the gate passes — but the page is *wrongly* indexable. The
     coherence gate cannot see that; only an intent gate can.
6. **The sitemap `filter` cannot read per-page robots meta.** `@astrojs/sitemap`'s
   `filter: (page) => boolean` receives only the page URL string, not robots meta.
   Coupling through the filter would require re-encoding indexability as a
   route-pattern list — a second emission of the archetype set — rather than
   deriving from the page's actual robots output.
7. **Execution-context boundary (new, decisive).** meta-slice lives skill-side at
   `.claude/skills/_shared/libraries/meta-slice/index.js`, parses dist HTML with
   `node-html-parser`, and is imported by skill-side scripts
   (`verify-sitemap.js` line 8). The `single-sitemap-output` hook lives **inside
   the config template** and runs during the *generated site's* `astro build`
   with only `node:fs` (lines 55–69). A robots-derived rewrite that reuses
   meta-slice therefore **cannot** live in that hook — the site build context has
   no access to the skill's library. Both consultants' "extend
   `single-sitemap-output` to read robots via meta-slice" is not implementable as
   stated; the rewrite must run skill-side, post-build, like the verify gates.
8. **The rewrite and the verifier are natural skill-side siblings.** Because the
   prune must be skill-side (Finding 7) and the hook must stay as-is (Non-Goal),
   the prune runs after the site build alongside the verify gates and can share
   one implementation with `verify-sitemap.js`: `extractMetaSlice` (records with
   `robots_content` per route), the exported `normalizePathname` (line 229), and
   the `<loc>`/`<urlset>` readers (`LOC_PATTERN`, `URLSET_PATTERN`, `readUrlset`).
   This realizes "factor the normalization out once, don't mirror it": factor the
   shared reading/normalization into `_shared/libraries/meta-slice/` (or a sibling
   shared lib) so the prune and the checker consume the same code, preserving the
   verifier's exported surface and keeping `verify-sitemap.js --self-test` green.

## Judge Synthesis

Both consultants' independent positions, both rebuttals, and the operator-requested
Claude rebuttal-of-rebuttal converge on the same four fork directions. The
synthesis grounding pass then corrected the *placement* of the Fork A mechanism
against the live execution-context boundary (Findings 7–8), overriding the shared
"fold into the existing hook" mechanic — including Claude's own rebuttal
concession — because that mechanic clashes with the host codebase.

- **Fork A — sitemap coupling.** Both preferred a robots-derived rewrite over a
  URL-pattern filter, because the filter re-encodes indexability as a second
  source of truth (Finding 6). That preference holds and is reinforced by intent:
  the user wants *any* declared-non-indexable page excluded, not only archetypes,
  and only a robots-derived rewrite covers that. The correction is *where* it
  runs: skill-side post-build (Findings 7–8), not in the site-context hook, and
  not by modifying `single-sitemap-output` (Non-Goal). This also keeps the
  archetype set a single-consumer concern (see Fork C).
- **Fork B — non-droppable layout capability.** Both landed on canonical
  head-slot injection; the rebuttals sharpened the preservation check to target
  `<slot name="head" />` (the real carrier) rather than the droppable
  `noindex, nofollow` prop. Asserting the slot survives proves the *carrier*
  survived assembly; it does not prove archetypes emit noindex — that is Fork D's
  job. The two checks are complementary, not redundant.
- **Fork C — archetype declaration.** Both agreed the archetype set lives in one
  place and finalize (the single-writer that already owns the 404) stamps it.
  Grounding confirms `page-assembly.md` branches only on `pageType` and carries no
  archetype vocabulary, so the set is net-new and must be recognized by bounded
  route/segment evidence with positive/negative fixtures. Because Fork A is
  robots-derived, the archetype set has **exactly one direct consumer** — the
  finalize noindex stamp — and the sitemap follows downstream from built robots.
- **Fork D — verification.** Both agreed: keep the `sitemap-shape` coherence gate
  (green by construction under the prune) and add one archetype-*intent*
  assertion — the only check that would have caught the original silently
  indexable thank-you page. The intent assertion needs a site-specific source of
  truth for *which* routes should be archetypes; neither position grounded where
  that comes from. That is the one genuinely open item, deferred to
  implementation (see `## Decision`, Open Items).
- **Directive form.** The contract path is bare `noindex` via the head slot
  (matching the 404). The prop's `noindex, nofollow` output is left as-is but
  moved off the contract path; documenting that is a non-blocking note, not a
  behavior sign-off this issue must resolve.
- **Grounding correction.** meta-slice lives at
  `.claude/skills/_shared/libraries/meta-slice/`, not under `dev-build-astro/`;
  the anchor is fixed below and recorded under Doc/Code Tensions.

## Decision

Adopt all four fork directions with the skill-side placement correction:

1. **Fork A → robots-derived skill-side prune.** Add a skill-side post-build step
   that reads built-dist robots meta (via meta-slice) and removes noindex routes
   from the emitted sitemap artifact(s), handling both the flat `sitemap.xml` and
   legitimate multi-file chunk shapes. It runs after the site build and after the
   untouched `single-sitemap-output` hook, and shares its read/normalize logic
   with `verify-sitemap.js`. Robots is the single source of truth; the sitemap
   derives from it; `sitemap-shape` passes by construction.
2. **Fork B → head-slot canonicalization + carrier preservation check.** Make the
   head-slot bare-`noindex` injection the canonical mechanism. Add a check that
   the assembled `src/layouts/BaseLayout.astro` preserves `<slot name="head" />`.
3. **Fork C → one archetype set, stamped once at finalize.** Define the
   non-indexable archetype set (thank-you/confirmation, order-received,
   search-results, 404) in one shared location; generalize finalize beyond the 404
   to stamp head-slot bare `noindex` for bounded archetype route matches; preserve
   the 404 exactly. The set feeds only the noindex stamp.
4. **Fork D → keep coherence, add intent.** Keep `sitemap-shape` as-is; add one
   assertion that known non-indexable archetype routes in the build carry noindex.

**Open items (implementation-phase, non-blocking for approval):**

- **A-open — prune step placement.** The exact wiring of the skill-side post-build
  mutation step (existing gates are read-only verifiers; a mutating step is a new,
  though host-consistent, `scripts/` addition that must run before the
  `sitemap-shape` gate). Resolve against the build/finalize pipeline
  (`whole-skill-default.md`) during implementation.
- **D-open — intent-assertion route source.** Where the intent gate learns which
  routes should be archetypes for a given site (a manifest finalize writes, the
  shared archetype recognizer reused as a module, or a composition/IA input).
  Existing gates already accept site-specific config args, so precedent exists;
  the specific source is an implementation decision.
- **Multi-file coherence gap (optional).** `verify-sitemap.js` does not run
  coherence on multi-file output (Finding 5). The prune covers multi-file on the
  producer side regardless; whether to also extend the gate's multi-file branch is
  an optional enhancement, likely out of scope for the default-coherence goal.

No architectural fork remains that requires a user choice; the phase is awaiting
approval to begin implementation planning.

## Detailed Checklist

### Workstream 1 — Single indexability declaration (Fork C)
- [ ] Define the non-indexable archetype set (thank-you/confirmation,
      order-received, search-results, 404) in one shared kit/subroutine location.
- [ ] Specify the bounded recognition rule (exact route segment or declared
      marker available to finalize per its step-4 signals), not substring matching.
- [ ] Standardize the declaration on bare `noindex` via `slot="head"`, matching
      the existing 404 (finalize line 91).

### Workstream 2 — Non-droppable assembled-layout capability (Fork B)
- [ ] Add a check (source-level) that the assembled
      `src/layouts/BaseLayout.astro` retains `<slot name="head" />`.
- [ ] Add pass/fail fixtures: a layout with the slot (pass) and one missing it
      (fail).
- [ ] Do not gate on the `noIndex` prop's robots line; it is off the contract
      path.

### Workstream 3 — Sitemap coupling (Fork A)
- [ ] Factor the shared readers out of `scripts/verify-sitemap.js` into
      `_shared/libraries/meta-slice/` (or a sibling shared lib): `normalizePathname`,
      the `<loc>`/`<urlset>` extraction, keeping the verifier's exported surface
      and `--self-test` green.
- [ ] Implement the skill-side post-build prune consuming that shared lib +
      `extractMetaSlice`; remove any route whose dist `robots_content` includes
      `noindex` from the sitemap artifact(s).
- [ ] Handle both flat `sitemap.xml` and legitimate multi-file (`sitemap-index.xml`
      + `sitemap-N.xml`) shapes; preserve `trailingSlash: 'never'` +
      `build.format: 'file'` normalization already encoded in `normalizePathname`.
- [ ] Leave the site-context `single-sitemap-output` hook unchanged; run the prune
      after it, before the `sitemap-shape` gate (resolve exact placement — A-open).

### Workstream 4 — Archetype defaults (Fork C)
- [ ] Generalize `page-assembly-finalize.md` beyond the 404 to stamp head-slot
      bare `noindex` for bounded archetype matches, in the single-writer context.
- [ ] Preserve existing 404 behavior and wording exactly.
- [ ] Add positive and negative archetype-recognition fixtures.

### Workstream 5 — Documentation
- [ ] Update `libraries/seo-structured-data.md` to record the
      sitemap↔indexability coupling as required, replacing the optional `/admin/`
      framing; note the prop is off the contract path.

### Workstream 6 — Verification reconciliation (Fork D)
- [ ] Confirm a fresh build with a noindex archetype page passes `sitemap-shape`
      by construction under the prune (flat branch).
- [ ] Add the archetype-intent assertion (known non-indexable archetype routes
      carry noindex); resolve its route source (D-open).
- [ ] Re-run `scripts/verify-sitemap.js --self-test` and add fixtures for the new
      prune and intent behaviors.

## Acceptance Criteria

- A page declared non-indexable emits the robots `noindex` directive **and** is
  absent from the generated sitemap, from a single declaration, with no
  hand-written per-site filter — for any non-indexable page, not only archetypes.
- The assembled base layout always carries the non-index carrier
  (`<slot name="head" />`); it cannot be produced without it (enforced by check
  plus fixtures, per Fork B).
- Conversion/utility archetypes are non-indexable by default via the shared
  finalize stamp, not per-page hand-editing; the 404 is unchanged.
- On a fresh framework build, the technical-SEO audit checks "No noindex pages
  included" and "Noindex/canonical conflict" pass by construction, and the
  existing `sitemap-shape` gate stays green.
- The existing robots-vs-sitemap coherence gate is reconciled, not duplicated; the
  added assertion covers archetype *intent*, not coherence the gate already checks.
- The prune and the verifier share one read/normalize implementation; no second
  normalization model is introduced.

## Done Means

Every framework-built site treats a page's indexability as one declared fact that
drives its robots meta and its sitemap membership together: finalize stamps bare
`noindex` through the head slot for the archetype set, a skill-side post-build step
prunes those routes from the sitemap by reading the built robots meta, the
assembled layout can't drop the head-slot carrier, and the build's own gates prove
coherence and archetype intent — with no per-site hand-editing and the
site-context sitemap hook left as-is.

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
- .claude/skills/_shared/libraries/meta-slice/index.js
- .claude/skills/test-audit-technical-seo/libraries/crawling-indexation-guide.md

## Doc/Code Tensions

- **Layout prop is real but unguarded (confirmed → diverged on enforcement).**
  `pattern-layout-template.astro` provides `noIndex` and emits `noindex, nofollow`
  (line 63), but `whole-skill-default.md` scaffolding does not enforce the prop or
  the head slot survive into `BaseLayout.astro`; the promised capability is not
  honored on the live assembled surface. Resolved: gate the head-slot carrier, not
  the prop.
- **SEO library vs audit library (confirmed).** `seo-structured-data.md` presents
  the sitemap `filter` only as an optional `/admin/` example; the audit
  `crawling-indexation-guide.md` requires "No noindex pages included". Resolved:
  document the coupling as required.
- **404 deliberately avoids the layout prop (confirmed).**
  `page-assembly-finalize.md` routes the 404 noindex through the head slot and
  avoids `noIndex={true}` (nofollow difference). Resolved: bare `noindex` via head
  slot is the canonical contract path.
- **Seed vs live: the coherence gate already exists, flat-only (diverged).**
  `verification-gates.json` wires a blocking `sitemap-shape` gate and
  `verify-sitemap.js` emits `SITEMAP_NOINDEX_LISTED` — but only on the flat
  `sitemap.xml` branch (lines 141–148); multi-file output is structural-only.
  Direction #5 reframed to intent coverage (Fork D).
- **Seed/consultants vs live: "drive the sitemap from robots inside the config
  hook" is not implementable (diverged).** meta-slice is skill-side and the
  `single-sitemap-output` hook runs in the site build context with only `node:fs`
  (Findings 7–8). Resolved: the robots-derived prune runs skill-side, post-build,
  sharing meta-slice with the verifier; the hook stays as-is.
- **meta-slice path (diverged).** The prior `plan.md` anchor and Claude's
  independent position placed meta-slice under
  `.claude/skills/dev-build-astro/_shared/`. Live path:
  `.claude/skills/_shared/libraries/meta-slice/index.js`, imported by
  `verify-sitemap.js` as `require('../../_shared/libraries/meta-slice')`. Anchor
  corrected.

## Addendum Log

- Imported from portable seed `issues/open/page-indexability-contract.md`;
  translated into canonical planning brief. Grounding anchors re-resolved against
  live build-skill surfaces; recorded the divergence that a blocking
  robots-vs-sitemap `sitemap-shape` gate already exists (seed direction #5 /
  acceptance #4 reframed to Fork D).
- Planning synthesis: evaluated both independent positions, both rebuttals, and the
  operator-requested Claude rebuttal-of-rebuttal. Re-grounded the live surfaces and
  discovered the execution-context boundary (Findings 7–8): the robots-derived
  rewrite must run skill-side sharing meta-slice, not inside the site-context
  `single-sitemap-output` hook — overriding the consultants' shared "fold into the
  hook" mechanic and honoring the hook's non-goal. Adopted all four fork directions
  with that placement correction; fixed the meta-slice anchor; recorded two open
  implementation-phase items (prune-step placement; intent-assertion route source).
