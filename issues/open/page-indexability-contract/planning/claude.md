# Position

The seed's core contract is right and worth building: indexability should be one
declared fact that drives both the robots directive and sitemap membership. But
grounding against the live build skill changes the shape of the work in two
material ways, and my position is organized around them.

First, the shift-left verification gate the seed asks us to *add* already exists:
`verification-gates.json` wires a blocking `sitemap-shape` gate whose script
already emits `SITEMAP_NOINDEX_LISTED` by cross-referencing each built route's
robots meta against the sitemap (.claude/skills/dev-build-astro/scripts/verify-sitemap.js).
So this is not a "build the detector" job; it is a "make the default coherent so
the existing detector goes green by construction, and add the one thing the
detector *cannot* see" job.

Second, the existing detector is a **coherence** gate, not an **intent** gate: it
proves robots-meta and sitemap agree, but it cannot know that a thank-you page
*should* be noindex. The original symptom — a silently indexable conversion page —
is invisible to the coherence gate and is the highest-value gap left to close
(.claude/skills/dev-build-astro/scripts/verify-sitemap.js).

My recommendation therefore centers the work on **making robots the single source
of truth and deriving the sitemap from it**, generalizing the 404 special case to
an archetype set, and adding an archetype-*intent* assertion rather than
re-inventing the coherence gate.

# Recommended Direction

**Fork A — sitemap coupling: post-build robots-derived rewrite.** Add an
`astro:build:done` hook to `kit/pattern-astro-config-template.mjs` that reads each
built route's robots meta with the existing `_shared/libraries/meta-slice` library
and removes noindex routes from the sitemap, then let the existing
`single-sitemap-output` hook flatten as today
(.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs). This is
the truest expression of "one declaration drives both signals": the sitemap
literally derives from the emitted robots meta, so it can never diverge, and the
`sitemap-shape` gate passes by construction. It reuses two primitives the skill
already owns (the post-build hook pattern and `meta-slice`) instead of maintaining
a parallel hand-kept URL list. I prefer this over a config-time `filter` because
`@astrojs/sitemap`'s `filter` receives only the URL string and cannot inspect
per-page robots, so a filter would have to re-encode indexability as a second
source of truth — the exact divergence the issue exists to kill.

**Fork B — non-droppable layout capability: canonical head-slot mechanism plus a
source assertion.** The 404 already injects noindex through `slot="head"` and
deliberately avoids the layout prop
(.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md).
Make that head-slot injection the canonical mechanism so "a droppable prop" stops
being the fragile contract surface. To satisfy the acceptance criterion that the
assembled base layout *always* supports the directive, keep the `noIndex` prop in
the template and add a small source-level check that the assembled
`src/layouts/BaseLayout.astro` still emits the robots-noindex line — because the
scaffolding step only says "Load the template" and guarantees nothing today
(.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md).

**Reconcile the directive form.** The prop emits `noindex, nofollow` while the 404
emits bare `noindex`; that split is the stated reason finalize avoids the prop
(.claude/skills/dev-build-astro/kit/pattern-layout-template.astro). Standardize on
bare `noindex` (nofollow is a stronger, separate directive the framework has no
reason to force). This unifies the mechanism so the 404 and every archetype can
share one code path — subject to synthesis/user confirmation since it changes the
prop's current output.

**Fork C — archetype declaration: one shared archetype list, stamped at assembly.**
Define the non-indexable archetype set (thank-you/confirmation, order-received,
search-results, 404) in one shared kit location. Generalize the finalize step from
its 404-only special case to stamp head-slot noindex for any page matching that
set, since finalize is already the single-writer that owns shared page outputs
(.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md).
Both the noindex stamping and the Fork A rewrite consume the same archetype
truth, so there is exactly one declaration.

**Fork D — verification: reconcile, don't duplicate; add intent.** Keep the
existing `sitemap-shape` coherence gate as-is; the Fork A rewrite makes it green
(.claude/skills/dev-build-astro/verification-gates.json). Add one new assertion —
known non-indexable archetype routes present in the build must carry noindex —
because that is the only check that would have caught the original silently
indexable thank-you page.

**Docs.** Update `libraries/seo-structured-data.md` so the sitemap↔indexability
coupling is documented as required, replacing the optional `/admin/` framing
(.claude/skills/dev-build-astro/libraries/seo-structured-data.md).

# Risks

- **Post-build rewrite fragility.** The hook must parse the same route
  normalization the gate uses (`trailingSlash: 'never'`, `build.format: 'file'`).
  Mitigation: reuse `meta-slice` and mirror `verify-sitemap.js`'s
  `normalizePathname` so producer and checker share logic.
- **Directive-form change is a behavior change.** Switching the prop from
  `noindex, nofollow` to `noindex` alters current output; must be an explicit,
  confirmed decision, not a silent edit.
- **Archetype classification ambiguity.** "search-results" and "order-received"
  are slug/route conventions, not a typed pageType today; the shared list must
  define how a page is recognized (route pattern vs explicit marker) or it will
  under/over-match.
- **Two hooks, one dist.** The new rewrite and `single-sitemap-output` both run at
  `astro:build:done`; ordering must be deterministic so the rewrite runs before
  the flatten/rename.

# Simpler Alternative

If synthesis wants the smallest possible change: skip the post-build rewrite and
instead ship a config-time `filter` in the template driven by the shared archetype
route list (Fork A option a), and keep the layout prop with only the source
assertion (Fork B). This is less code and no new dist parsing, but it accepts that
per-page noindex on a *non-archetype* page still won't be excluded from the
sitemap (the filter only knows archetype URLs), so "any declared-noindex page" is
not fully covered — only archetypes are. Acceptable if the team scopes the
guarantee to archetypes only.

# Checklist

- [ ] Confirm the directive-form decision (`noindex` vs `noindex, nofollow`).
- [ ] Define the shared non-indexable archetype set + recognition rule, in one
      kit location.
- [ ] Fork A: post-build robots-derived sitemap rewrite reusing `meta-slice`;
      order before `single-sitemap-output`.
- [ ] Fork B: canonical head-slot noindex + source assertion that assembled
      `BaseLayout.astro` retains robots-noindex support; add pass/fail fixtures.
- [ ] Fork C: generalize finalize beyond 404 to stamp the archetype set; preserve
      exact 404 behavior.
- [ ] Fork D: keep `sitemap-shape` gate; add archetype-intent assertion + fixtures.
- [ ] Docs: rewrite the SEO-library sitemap/robots section as required coupling.
- [ ] Re-run `verify-sitemap.js --self-test` and new fixtures; confirm a fresh
      build with a noindex conversion page passes.

## Rebuttal Addendum

Pending rebuttal addendum from Claude against Codex's independent position.

## Addendum Log

- Initial independent planning position written from the imported seed after
  re-resolving all grounding anchors against live build-skill surfaces; centered
  on the divergence that the robots-vs-sitemap coherence gate already exists.
