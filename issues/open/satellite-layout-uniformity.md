Archived: imported into satellite-render-fidelity/satellite-layout-uniformity on 2026-08-24
# Seeded Issue

## User Intent Snapshot

**Requested change:** A satellite network must be able to produce member sites that are *structurally* distinct from one another — different page skeletons, different header/nav/hero/footer treatments — not merely the same layout recolored and re-hashed.

**Outcome sought:** When an operator reviews a freshly built network, the member sites read as unrelated, independently-built businesses. No two sites share an identical DOM skeleton or an identical chrome arrangement. Structural variety is produced by the pipeline as a first-class output, not left to cosmetic class-name and color differences.

**Why this matters now:** A completed 10-site network reached the pre-go-live human gate and every site was visibly the same site recolored: identical header→nav→hero→sections→footer arrangement, identical hero treatment (a color wash over one shared background image), identical footer structure. The only per-site divergence the pipeline produced was hashed CSS class names, a swapped color palette, and different page inventories. For a satellite network — whose entire reason to exist is that members do **not** look related — a shared structural skeleton is the exact footprint the network is meant to avoid.

## Observed Symptom

Across every site in the built network, the rendered structure is identical: the same `header` with a Primary `nav`, the same hero section built as a gradient wash over one shared background asset, the same alternating content sections, and the same footer with a Footer `nav`. What differs between sites is only: (a) the per-site hashed CSS class namespace, (b) the color-token palette, (c) page copy, and (d) which page kinds each site includes. A human reviewer, and a structural fingerprinting system, sees ten instances of one template.

## Expected Behavior

The build pipeline should be able to assign each site a distinct structural layout archetype — a materially different page skeleton and chrome arrangement (header pattern, navigation pattern, hero pattern, section ordering, footer pattern) — so that structural variety exists between members before any cosmetic anonymization runs. Cosmetic divergence (class hashing, palette) should be an additional layer on top of real structural variety, not the only source of difference.

## Violated Intent

- A satellite network's core promise is that member sites are not fingerprintable as a set. Structural sameness across all members breaks that promise directly; class-name hashing over a shared skeleton is camouflage, not divergence.
- The anonymization stage is intended to remove *build-tool* fingerprints and de-correlate sites. It is not, and cannot be, the source of structural variety — yet it is currently the only stage that introduces any per-site difference in markup.
- The build kit is meant to produce a real business's site. Ten businesses sharing one identical structural skeleton is not a plausible set of independent businesses.

## Why This Is Systemic

The uniformity is produced by two shared, framework-level surfaces, not by any one workspace's inputs:

- The build kit exposes a **single** base layout skeleton with a fixed header/nav/main/footer arrangement. There is no mechanism to select among multiple distinct layout archetypes per site. The kit's only file that uses the word "archetype" scopes it to non-indexable URL segments (thank-you, confirmation, search, etc.), not to structural layouts — so a reader looking for a layout-diversity mechanism finds a naming collision and no actual feature.
- The anonymizer's DOM-permutation stage only shuffles the child order **inside** explicitly tagged container roles (a service grid, a testimonial deck) and is gated behind a config flag. It never alters the header, nav, hero, section ordering, or footer. By construction it cannot introduce structural divergence.

Because both surfaces are shared across every network on every install, any network built through the documented pipeline reproduces the same result: N members, one structural skeleton. The gap is structural, not incidental.

## Broken Systemic Contract

A satellite network promises that following the build pipeline yields members that are mutually non-fingerprintable. The pipeline breaks that promise: no stage produces per-site *structural* variety. The build stage emits one shared skeleton for all sites; the anonymize stage only re-hashes class names, recolors tokens, and optionally reorders cards inside two container roles. The contract "members do not share a structural fingerprint" is required by the network's purpose and satisfied by no stage.

## Scope Of The Problem

In scope (systemic): giving the pipeline a first-class mechanism to produce structurally distinct member sites — a set of genuinely different layout archetypes (distinct header/nav/hero/section/footer patterns) that sites are assigned from, so structural variety exists as a build output rather than as a cosmetic side effect. The mechanism must apply to every network, deterministically.

Out of scope: the specific visual/token content of any one archetype (a design decision, not a systemic contract); the branding-asset gap the same network also hit (placeholder logos/favicons/imagery — tracked separately); the anonymizer's class-hashing and token-recolor behavior, which are correct at what they do and are not the place structural variety belongs.

## Recommended Direction

- Introduce a set of distinct **layout archetypes** in the build kit — materially different page skeletons and chrome arrangements — and a deterministic per-site assignment so members draw from different archetypes across a network. Keep the assignment reproducible from the site's existing deterministic seed inputs (persona/niche/geography), matching how the pipeline already derives per-site determinism.
- Keep cosmetic anonymization (class hashing, token recolor) as a layer *on top of* structural variety, not as a substitute for it. Do not try to bolt structural diversity onto the anonymizer — its DOM stage is scoped to non-semantic child reordering and is the wrong owner.
- Resolve the "archetype" naming collision so a structural-layout archetype concept is not confused with the existing non-indexable-URL-segment list.
- Add a network-level check that member sites do not share an identical structural skeleton, so a regression back to one-template-for-all is caught before the human gate rather than by an operator's eye.

## Acceptance Criteria

- A freshly built N-site network contains members with materially different structural skeletons (header/nav/hero/section-ordering/footer arrangement differ across sites), verifiable without inspecting class names or colors.
- Structural variety is produced by a declared build-side mechanism with deterministic per-site assignment, not by the anonymizer and not by cosmetic recoloring.
- A network-level verification flags the case where all members share one structural skeleton, before go-live.
- The "archetype" term is unambiguous: structural-layout archetypes are distinct from the non-indexable-URL-segment list.

## Constraints And Exclusions

- Do not weaken or repurpose the anonymizer to fake structural variety; its class-hash and non-semantic-permutation scope stay as-is.
- Do not make archetype assignment random/non-deterministic; it must reproduce from the site's existing seed inputs like the rest of the pipeline.
- Do not couple this to the branding-asset issue beyond noting the shared originating network build.
- Do not solve this per-workspace by hand-authoring ten bespoke layouts; the fix is a reusable framework capability.

## Sanitized Evidence Summary

A fully built, fully audited satellite network reached its pre-go-live human gate with all member sites sharing one identical DOM skeleton (header→nav→hero→sections→footer), differing only in hashed class names, color palette, copy, and page inventory. The build kit ships a single base layout skeleton with no layout-archetype selection (its only "archetype" file scopes the word to non-indexable URL segments), and the anonymizer's DOM-permutation stage only reorders children inside two tagged container roles under a config flag and never touches the skeleton. No pipeline stage produces per-site structural variety, so following the documented build yields N members with one structural fingerprint — the precise footprint a satellite network exists to avoid.

## Grounding Anchors

- .claude/skills/dev-build-astro/kit/pattern-layout-template.astro
- .claude/skills/dev-build-astro/kit/nonindexable-archetypes.json
- .claude/skills/dev-anonymize-dom/scripts/permute-non-semantic-dom.ts
- .claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts

## Doc/Code Tensions

- The build kit's `nonindexable-archetypes.json` uses "archetypes" to mean non-indexable URL terminal segments (thank-you, confirmation, search, order-received, etc.), while the network's purpose implies a *structural-layout* archetype concept. A reader searching the kit for layout diversity finds the word "archetype" already taken by an unrelated feature and no actual structural-archetype mechanism.
- The satellite network is described as producing mutually non-fingerprintable member sites, but the only stage that introduces per-site markup difference (`dev-anonymize-dom`) is scoped by its own code to class-name hashing plus non-semantic child reordering inside two container roles — it cannot deliver the structural non-fingerprintability the network's purpose asserts. The purpose and the code's actual divergence capability diverge.
