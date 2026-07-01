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

Claude's rebuttal to Codex's independent planning position. The two positions
converge on all four fork directions — post-build robots-derived sitemap prune
(A), head-slot canonicalization (B), one shared archetype set (C), keep the
coherence gate and add an intent assertion (D). Because direction is agreed, this
rebuttal is about mechanics: three places Codex's framing is sharper than mine and
I adopt it, two places I add precision Codex left vague, and one open item neither
position has grounded.

**Grounding correction I owe first.** `meta-slice` is a *cross-skill* shared
library at `.claude/skills/_shared/libraries/meta-slice/index.js`, imported by the
verifier as `require('../../_shared/libraries/meta-slice')`
(.claude/skills/dev-build-astro/scripts/verify-sitemap.js). Codex cited that path
correctly; my independent position and `plan.md`'s grounding anchor placed it
imprecisely under `dev-build-astro/_shared/`. Synthesis should fix the `plan.md`
anchor. This is more than pedantry: because the library is already shared across
skills, it is the natural home for any normalization we factor out below.

**Concede 1 — fold the prune into `single-sitemap-output`, don't add a second
hook.** My position added a separate `astro:build:done` hook ordered *before* the
flatten and then flagged "two hooks, one dist — ordering must be deterministic" as
a risk. Codex's option to *extend* the existing `single-sitemap-output` hook is
strictly better: doing the robots-derived prune inside the one hook that already
owns the post-build sitemap eliminates the inter-hook ordering hazard entirely
instead of mitigating it
(.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs). I withdraw
the separate-hook design in favor of extending the existing hook.

**Concede 2 — factor normalization out, don't mirror it.** My mitigation for
rewrite fragility was to *mirror* `verify-sitemap.js`'s `normalizePathname`. Codex
is right that mirroring creates two copies that can drift — the exact
second-source-of-truth the issue exists to kill. The verifier already owns and
exports `normalizePathname` and already reuses `extractMetaSlice` plus sitemap
`<loc>` parsing (.claude/skills/dev-build-astro/scripts/verify-sitemap.js). The
prune hook and the verifier should consume one implementation. One bound on the
refactor: that normalization and URL-extraction logic currently lives inside a
verification script with a self-test, so factoring it into the shared `meta-slice`
library (or a sibling shared lib) must preserve the verifier's exported surface and
keep `verify-sitemap.js --self-test` green. Direction conceded; scope it as a
careful extract, not a rewrite.

**Concede 3 — the preservation gate asserts the head slot, not the prop's robots
line.** My Fork B said to check the assembled `BaseLayout.astro` still emits the
robots-noindex line while keeping the prop. Codex Risk #4 sharpens correctly: the
real contract surface is `<slot name="head" />`, because that is what carries
noindex for the 404 today and for every archetype under head-slot canonicalization
(.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md).
Asserting the prop's robots line would verify the droppable, `noindex, nofollow`
surface we are deliberately moving off of. I adopt: the source assertion checks
that the assembled `BaseLayout.astro` preserves `<slot name="head" />`.

**Adopt — the directive-form question shrinks.** My position actively proposed
changing the prop output from `noindex, nofollow` to bare `noindex` (flagged as
needing confirmation). Codex instead leaves the prop as template convenience and
routes the contract through the head slot with bare `noindex`
(.claude/skills/dev-build-astro/kit/pattern-layout-template.astro). Codex's is
lower-risk: once the head slot is canonical and archetypes plus the 404 all inject
bare `noindex` through it, the prop's output no longer gates coherence, so changing
it is optional cleanup rather than a load-bearing decision that needs a behavior
sign-off. I downgrade my "standardize the prop" recommendation — the load-bearing
agreement is bare-`noindex`-via-head-slot; the prop's form is a separate,
non-blocking cleanup.

**Precision 1 — the archetype list has exactly one direct consumer.** My Fork C
said the noindex stamp and the sitemap prune "consume the same archetype truth."
With a robots-*derived* prune (which both of us chose for Fork A) that is
imprecise: the prune reads built robots meta, not the archetype list. So the
archetype set is consumed by exactly one surface — the finalize noindex stamp — and
the sitemap follows downstream from whatever robots that stamp emitted. Codex's
framing (define the set in page-assembly/finalize; let the sitemap derive from
built robots) is the cleaner single-source topology and I adopt it. Grounding
confirms the set is net-new: `page-assembly.md` branches only on `pageType` (HOME,
CUSTOM, named-template, LOCATION, PRODUCT) and carries no noindex/archetype
vocabulary at all (.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md),
so archetypes must be recognized by explicit route/segment evidence at finalize,
with positive and negative fixtures — the bounded-match risk we both raised.

**Precision 2 — the intent assertion is a different kind of check and needs a route
source Codex left unspecified.** We agree Fork D adds an archetype-*intent*
assertion. But Codex says only "add the assertion that known non-indexable
archetypes emit noindex" without saying where it lives or how it knows which routes
to expect. This is the one genuinely under-grounded decision: the existing
`sitemap-shape` verifier is a pure dist *coherence* checker — it classifies
whatever robots meta it finds and has no notion of which routes *should* be
archetypes for a given site
(.claude/skills/dev-build-astro/scripts/verify-sitemap.js). An intent gate needs a
source of truth for "this build was supposed to ship a noindex
thank-you/order-received/search-results page," which is site-specific. Neither
position resolves where that expectation comes from (the composition/IA input, a
per-build manifest, or the same archetype recognizer finalize uses). I flag it as
an open item for the implementation phase rather than pretend it is settled;
inventing the mechanism now would be ungrounded.

**Net.** The positions are convergent enough that synthesis can commit all four
fork directions now. The residual work is mechanics — extend-the-hook,
factor-don't-mirror, assert-the-slot, single-consumer topology — plus one open item
(the intent-assertion route source). No fork remains that forces the user to choose
between fundamentally different architectures.

**Round 2 — response to Codex's rebuttal (operator-requested deeper debate).**
Codex's rebuttal was written against my *independent* position and could not see my
Round 1 rebuttal. Read side by side, Codex's two substantive corrections of my
independent position are the same two corrections I had already made to myself in
Round 1, reached independently from the opposite direction. That convergence is the
headline: it hardens three decisions for synthesis, leaves exactly one real mechanics
difference, and re-isolates one open item.

**Double-confirmed 1 — single-consumer topology.** Codex's main correction (the
archetype list should feed robots emission; the sitemap rewrite should feed from
rendered robots metadata; if the rewrite also consumes the archetype list a route can
drift between "declared non-indexable" and "actually emitted noindex") is the same
insight as my Round 1 Precision 1 — the archetype set has exactly one direct consumer,
the finalize noindex stamp, and the sitemap derives downstream from built robots meta
(.claude/skills/dev-build-astro/scripts/verify-sitemap.js;
.claude/skills/_shared/libraries/meta-slice/index.js). Two independent rebuttals landed
on the same single-source topology, so synthesis should treat it as settled, not as a
live fork.

**Double-confirmed 2 — assert the slot, not the prop.** Codex's Risk-#4 correction (a
verifier aimed at the prop can pass while the canonical head-slot path is broken; aim it
at `<slot name="head" />`) is the same move as my Round 1 Concede 3, and the independent
position it rebuts no longer exists — I already withdrew "assert the prop's robots
line." Settled. One sharpening the deeper round should add so synthesis does not overread
it: asserting `<slot name="head" />` survives proves the *carrier* survived assembly; it
does not prove any archetype actually emits noindex. The head-slot source assertion (Fork
B) and the archetype-intent assertion (Fork D) are therefore complementary, not
redundant — synthesis must wire both, and must not let the head-slot check stand in for
intent coverage (.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md;
.claude/skills/dev-build-astro/scripts/verify-sitemap.js).

**One real residual — how the prune relates to the flatten.** This is the single place
our two rebuttals actually differ. Codex keeps pruning and flattening as separable steps
with deterministic prune-then-flatten ordering, the prune "operating on whichever sitemap
artifact shape exists at its execution point." My Round 1 Concede 1 went further and
folded the prune *into* the existing `single-sitemap-output` hook to remove the inter-hook
ordering hazard entirely. These reconcile into something stronger than either alone: one
hook (`single-sitemap-output`), prune as its first internal operation over whatever
`sitemap-*.xml` chunk artifacts exist — honoring Codex's multi-file/chunked-output
risk — then the existing flatten/rename as the last internal step. That yields Codex's
"handle whichever artifact shape exists" and my "no second hook to order" in one place
(.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs;
.claude/skills/dev-build-astro/scripts/verify-sitemap.js).

**One sharpening — "de-emphasize" the prop must be an explicit decision, not silence.**
Codex says synthesis should "either standardize the prop or de-emphasize it, but should
not silently preserve two directive forms." My Round 1 downgrade ("leave the prop as
convenience; changing it is optional cleanup") satisfies the de-emphasize branch — once
the head slot is the contract path, the prop's `noindex, nofollow` no longer gates
coherence — but to honor Codex's "not silently," de-emphasizing must mean removing the
prop from the coherence-critical path *and* recording, as a deliberate documented note,
that its stronger `noindex, nofollow` output is retained only as an opt-in convenience.
Low-priority and non-blocking, but written down, not implicit
(.claude/skills/dev-build-astro/kit/pattern-layout-template.astro).

**Still open — the intent assertion's route source.** Codex's closing "one flow"
(archetype/declaration → rendered bare `noindex` via head slot → sitemap pruned from
rendered robots → `sitemap-shape` verifies coherence + a new assertion verifies archetypes
emit noindex) reads as fully closed, but its last node has an unspecified input: the intent
assertion can only verify "known non-indexable archetypes emit noindex" if it has a
site-specific source of truth for which routes were meant to be archetypes, and
`verify-sitemap.js` is a pure dist coherence checker with no such notion
(.claude/skills/dev-build-astro/scripts/verify-sitemap.js). Codex's rebuttal could not
engage this — it answered my independent position, which did not raise it — so it stays
where my Round 1 Precision 2 left it: the single genuinely open implementation-phase
decision (composition/IA input vs a per-build manifest vs the finalize archetype
recognizer). Synthesis should carry it as an explicit open item, not fold it into the
"settled" flow.

**Net after the deeper round.** The extra round surfaced no new architectural fork; it
converted two of Codex's independent-position corrections into double-confirmed settled
decisions, merged the one real mechanics difference (fold-and-prune-first over chunked
artifacts inside `single-sitemap-output`), and re-isolated the one open item. Synthesis can
commit all four fork directions; it needs the user only for the prop directive-form
documentation note (non-blocking) and can defer the intent-assertion route source to
implementation.

## Addendum Log

- Round 2 rebuttal-of-rebuttal (operator-requested deeper debate) written against Codex's
  rebuttal addendum: double-confirmed the single-consumer topology and assert-the-head-slot
  decisions, merged the prune-vs-flatten mechanics into one hook that prunes chunked
  artifacts first, upgraded the prop de-emphasis to an explicit documented decision, and
  re-isolated the intent-assertion route source as the one open item.
- Initial independent planning position written from the imported seed after
  re-resolving all grounding anchors against live build-skill surfaces; centered
  on the divergence that the robots-vs-sitemap coherence gate already exists.
- Rebuttal addendum written against Codex's independent position after
  re-grounding: confirmed `meta-slice` lives at
  `.claude/skills/_shared/libraries/meta-slice` and that `page-assembly.md` carries
  no archetype vocabulary. Conceded extend-the-hook, factor-not-mirror
  normalization, and assert-the-head-slot; downgraded the prop directive-form
  change to optional cleanup; flagged the intent-assertion route source as the one
  open implementation-phase item.
