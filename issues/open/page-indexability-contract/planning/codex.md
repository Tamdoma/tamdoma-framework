# Position

Codex recommends treating rendered robots metadata as the enforceable indexability boundary, while still defining the page-assembly declaration that decides which pages must emit that metadata. The live build skill already has the right low-level primitives: the layout template exposes a head slot and a `noIndex` prop, the default 404 already injects bare `noindex` through that head slot, the config template already owns a post-build sitemap hook, and the blocking `sitemap-shape` verifier already derives sitemap expectations from built HTML robots metadata through `meta-slice` rather than from source declarations. `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`; `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`; `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`; `.claude/skills/dev-build-astro/scripts/verify-sitemap.js`; `.claude/skills/_shared/libraries/meta-slice/index.js`

The planning brief should choose the path that makes those primitives one coherent contract instead of adding a parallel source of truth. Page assembly should own the default non-indexable archetype declaration, pages should emit bare `<meta name="robots" content="noindex" slot="head" />` from that declaration, the layout contract should require the head slot to survive assembly, and sitemap output should be normalized after build by reading the built robots metadata and removing noindex routes. This keeps the sitemap tied to the actual shipped HTML, which is the same surface the existing verifier already trusts. `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`; `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`; `.claude/skills/dev-build-astro/scripts/verify-sitemap.js`

I would not make `@astrojs/sitemap`'s `filter` the primary contract. The config template can only receive URL strings from that hook, so a filter would need a second route-pattern or route-list interpretation that can drift from the page's actual robots output. The existing dist-side verifier avoids that problem by reading the built HTML and classifying routes by `robots_content`. `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`; `.claude/skills/dev-build-astro/scripts/verify-sitemap.js`; `.claude/skills/_shared/libraries/meta-slice/index.js`

# Recommended Direction

Resolve the forks this way:

1. Choose the post-build robots-derived sitemap rewrite for Fork A. Extend the existing `single-sitemap-output` hook or add a sibling hook in `pattern-astro-config-template.mjs` that runs after the sitemap files are present, reads built HTML metadata through the same route-normalization rules as `verify-sitemap.js`, and removes noindex routes from sitemap URL sets. This makes `sitemap-shape` green by construction rather than duplicating it. `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`; `.claude/skills/dev-build-astro/scripts/verify-sitemap.js`
2. Choose head-slot canonicalization plus a head-slot preservation assertion for Fork B. The framework should stop relying on the layout `noIndex` prop as the cross-skill contract because it emits `noindex, nofollow`, while the established 404 contract intentionally uses bare `noindex` through the head slot. Keep or de-emphasize the prop as template convenience, but make `<slot name="head" />` and bare robots injection the required mechanism. `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`; `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`
3. Define the non-indexable archetype set in the page-assembly/finalize contract for Fork C, not in a separate SEO guide first. The current assembly vocabulary has `CUSTOM`, named template types, and route files; there is no dedicated conversion/utility page type, so the initial implementation should classify by explicit route/archetype evidence available during page assembly and finalize: 404, thank-you/confirmation, order-received, and search-results. `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`; `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`
4. Reframe Fork D as an intent-verification gap, not a coherence-verification gap. Keep `sitemap-shape` as the coherence gate and add only the missing assertion that known non-indexable archetypes actually emit noindex in built output. `.claude/skills/dev-build-astro/verification-gates.json`; `.claude/skills/dev-build-astro/scripts/verify-sitemap.js`

The implementation brief should explicitly preserve 404 behavior: `/404` stays noindex, remains excluded from sitemap parity, and does not become `noindex, nofollow`. `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`; `.claude/skills/dev-build-astro/scripts/verify-sitemap.js`

# Risks

- A post-build rewrite that hand-parses XML could become another fragile parser. The safer contract is to factor the existing sitemap URL extraction and route-normalization logic out of `verify-sitemap.js` only as much as needed, then use that same logic from the hook and verifier tests. `.claude/skills/dev-build-astro/scripts/verify-sitemap.js`
- Multi-file sitemap output must stay legitimate for over-limit builds. The existing verifier recognizes valid index-plus-chunk output, so the rewrite must handle both flat and chunked sitemap artifacts instead of assuming only `sitemap.xml`. `.claude/skills/dev-build-astro/scripts/verify-sitemap.js`
- Archetype detection can overreach if it treats any route containing a word like `confirmation` as non-indexable without a bounded rule. The planning brief should require exact route-segment or declared-archetype matching and fixture coverage for positive and negative cases. `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`
- The layout preservation assertion should target the real contract, the head slot, rather than the `noIndex` prop. Verifying the prop alone would miss the existing 404 path and keep the nofollow mismatch alive. `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`; `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`
- The SEO library currently presents sitemap filtering as optional `/admin/` guidance, while the audit library requires no noindex URLs in the sitemap. Documentation must be updated after the implementation decision so build guidance and audit expectations stop disagreeing. `.claude/skills/dev-build-astro/libraries/seo-structured-data.md`; `.claude/skills/test-audit-technical-seo/libraries/crawling-indexation-guide.md`

# Simpler Alternative

The simpler acceptable alternative is a shared URL-pattern sitemap filter in `pattern-astro-config-template.mjs`, fed by the same non-indexable archetype list page assembly uses. This is easier to implement than an XML rewrite, but it is weaker because it proves only that the route-list interpretation matched the sitemap filter, not that the shipped page's robots metadata and sitemap membership are coupled. `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`; `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`

I would use that alternative only if the post-build rewrite becomes too invasive during implementation. The planning brief should prefer the robots-derived rewrite because it follows the live verifier's model and makes the shipped HTML the common truth surface. `.claude/skills/dev-build-astro/scripts/verify-sitemap.js`; `.claude/skills/_shared/libraries/meta-slice/index.js`

# Checklist

- [ ] Update the planning decision to choose robots-derived sitemap pruning and head-slot canonicalization.
- [ ] Define the non-indexable archetype set in the page-assembly/finalize contract, including 404, thank-you/confirmation, order-received, and search-results.
- [ ] Preserve bare `noindex` semantics for the existing 404 path.
- [ ] Add or extend a verification gate that proves generated `BaseLayout.astro` preserves `<slot name="head" />`.
- [ ] Add an intent assertion, separate from `sitemap-shape`, that known non-indexable archetype routes emit robots noindex in built output.
- [ ] Extend the sitemap post-build behavior to remove noindex routes from flat and legitimate multi-file sitemap artifacts.
- [ ] Reuse or factor the existing route-normalization and metadata extraction behavior from `verify-sitemap.js`/`meta-slice` rather than introducing a second normalization model.
- [ ] Update `seo-structured-data.md` so sitemap membership is documented as coupled to rendered indexability, not as an optional `/admin/` filter example.
- [ ] Keep `sitemap-shape` as the coherence gate and add fixtures only for the new intent and rewrite behavior.

## Rebuttal Addendum

Pending rebuttal addendum from Codex against Claude's independent position.

## Addendum Log

- Replaced the placeholder with Codex's independent planning position after re-checking the configured grounding index/docs and the live `dev-build-astro` sitemap, layout, page-assembly, finalize, SEO, verifier, and `meta-slice` surfaces.
