# Position

Codex's implementation position is that this issue should be executed as a
small framework-contract repair, not as a broad SEO refactor. The planning
decision is sound, but the current implementation brief is still a scaffold, so
the implementation synthesis should populate it with a concrete sequence before
any code work is run.

The most important implementation constraint is placement: the sitemap prune
must run in the `dev-build-astro` skill after the generated site's build, not
inside the generated site's Astro config hook. The generated config hook runs in
site context and currently only uses `node:fs`/`node:url`, while rendered HTML
robots extraction lives in the framework-side `meta-slice` library used by skill
scripts. `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`;
`.claude/skills/_shared/libraries/meta-slice/index.js`

The second constraint is source of truth: the sitemap rewrite should read built
robots meta for every route, while the archetype-intent verifier should read an
explicit intent artifact written by page-assembly finalize. That keeps the
sitemap derived from the rendered page output and keeps "which routes were meant
to be non-indexable archetypes" from being guessed later by a verifier.
`.claude/skills/dev-build-astro/scripts/verify-sitemap.js`;
`.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`

# Recommended Direction

1. Add a project-local indexability intent artifact emitted by page-assembly
   finalize, preferably `src/data/shared/indexability-intent.json`, with a small
   schema version and a list of `{ route, reason }` records. Finalize already
   owns the single-writer page-assembly completion lane and the current 404
   noindex stamp, so it is the right place to record the routes it stamped.
   `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`

2. Generalize finalize from the 404-only special case to a bounded archetype
   stamp. It should emit the exact head-slot form already required for 404,
   `<meta name="robots" content="noindex" slot="head" />`, and it should not use
   the `noIndex` prop because that prop emits `noindex, nofollow`.
   `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`;
   `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`

3. Add a source-level assembled-layout carrier check for `<slot name="head" />`.
   This belongs with the existing architecture/verification surface, because the
   carrier can be dropped while the generated pages still look valid.
   `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`;
   `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`

4. Factor sitemap XML/path helpers out of `verify-sitemap.js` into a reusable
   helper consumed by both the existing verifier and the new prune script. I
   would use a local `dev-build-astro/scripts/sitemap-utils.js` helper rather
   than a new global `_shared` package, because the current consumers are both
   inside `dev-build-astro` and the skill already has precedent for local script
   helpers such as `analytics-id-rules.js`. `.claude/skills/dev-build-astro/scripts/verify-sitemap.js`;
   `.claude/skills/dev-build-astro/scripts/analytics-id-rules.js`

5. Add `dev-build-astro/scripts/prune-sitemap-noindex.js`. It should read
   `dist` with `extractMetaSlice`, remove every sitemap `<loc>` whose normalized
   route has robots content containing `noindex`, and preserve both supported
   sitemap shapes: the below-limit flat `sitemap.xml` and the legitimate
   `sitemap-index.xml` plus `sitemap-N.xml` multi-file shape. The current verifier
   checks robots-vs-sitemap coherence only in the flat branch, so the prune should
   handle multi-file output even if the verifier remains structural there.
   `.claude/skills/dev-build-astro/scripts/verify-sitemap.js`;
   `.claude/skills/_shared/libraries/meta-slice/index.js`

6. Wire the prune as an explicit post-build normalization step in the skill prose,
   after Phase 15 build and before post-build verification. Do not register the
   mutating prune as a `verification-gates.json` gate: the hook-enforced gates are
   blocking checks that run before phase advance, and the existing gate registry
   is a verifier surface, not a mutation pipeline. `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`;
   `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`;
   `.claude/skills/dev-build-astro/verification-gates.json`

7. Add a verifier for archetype intent, either as a new script or as a tightly
   scoped mode of the sitemap verifier. It should fail if
   `src/data/shared/indexability-intent.json` is missing, malformed, references a
   route with no built HTML record, or references a route whose rendered robots
   meta does not contain `noindex`. It should not derive archetype intent from URL
   substrings in `dist` or from the already-pruned sitemap.
   `.claude/skills/_shared/libraries/meta-slice/index.js`;
   `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`

8. Update the SEO guidance and verification prose so remediation advice no longer
   tells agents to hand-edit `sitemap({ filter })` for `SITEMAP_NOINDEX_LISTED`.
   The current SEO guide frames sitemap filtering as an optional `/admin/`
   example, while the audit guide requires no noindex pages in sitemaps.
   `.claude/skills/dev-build-astro/libraries/seo-structured-data.md`;
   `.claude/skills/test-audit-technical-seo/libraries/crawling-indexation-guide.md`;
   `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`

# Risks

- The largest risk is wiring the prune too late. If the posttool verification
  gates run before the prune, a correctly noindexed page will still be listed in
  the generated sitemap and `sitemap-shape` will fail on flat builds.
  `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`;
  `.claude/skills/dev-build-astro/verification-gates.json`

- The second risk is making archetype recognition a verifier concern. That would
  recreate the original problem: the page could fail to receive `noindex`, and a
  later verifier would be asked to infer authorial intent from route names after
  the fact. The route-intent artifact keeps that responsibility with finalize.
  `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`

- The third risk is over-expanding the shared library surface. A local sitemap
  helper is enough for the current producer/checker pair; a global `_shared`
  package is only justified if another skill consumes the sitemap XML helpers.
  `.claude/skills/dev-build-astro/scripts/verify-sitemap.js`

- The fourth risk is changing 404 behavior while generalizing the mechanism. The
  existing 404 wording and bare `noindex` directive should remain the preserved
  baseline. `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`

# Simpler Alternative

The smallest acceptable implementation is:

- leave `astro.config.mjs` and `single-sitemap-output` unchanged;
- add finalize stamping plus `src/data/shared/indexability-intent.json`;
- add the post-build prune script;
- refactor only the sitemap helpers needed by `verify-sitemap.js` and the prune;
- add the carrier check and intent verifier;
- update the SEO/verification prose to make the contract required.

This is simpler than teaching `@astrojs/sitemap` URL filters about every
non-indexable archetype, and it is more robust because any rendered `noindex`
route is pruned regardless of why it became non-indexable.
`.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`;
`.claude/skills/dev-build-astro/scripts/verify-sitemap.js`

# Checklist

- [ ] Populate `implementation/plan.md` with this issue's concrete execution
      contract before running implementation.
- [ ] Add a bounded indexability intent artifact under the generated project,
      emitted by page-assembly finalize.
- [ ] Generalize finalize to stamp bare head-slot `noindex` for the archetype set
      while preserving the 404 exact behavior.
- [ ] Add an assembled-layout source check for `<slot name="head" />`.
- [ ] Extract sitemap XML/path helpers from `verify-sitemap.js` into a local
      reusable helper.
- [ ] Update `verify-sitemap.js` to consume that helper without changing its CLI
      behavior or existing `module.exports`.
- [ ] Add `prune-sitemap-noindex.js` and fixtures for flat sitemap pruning and
      multi-file pruning.
- [ ] Wire the prune in the post-build skill instructions before post-build
      verification runs.
- [ ] Add the archetype-intent verifier and fixtures for missing manifest,
      malformed manifest, listed route missing from dist, listed route without
      `noindex`, and passing stamped routes.
- [ ] Update `seo-structured-data.md` and verification recovery prose so the
      required path is framework pruning, not per-site filter hand-editing.
- [ ] Run `node .claude/skills/dev-build-astro/scripts/verify-sitemap.js --self-test`
      and the new prune/intent fixture tests.
- [ ] Run the framework verification commands required by `dev-build-astro`
      after the implementation changes.

## Rebuttal Addendum

Claude's implementation position is strongest on sequencing. I agree with three
core refinements: the prune is a mutating post-build step, not a verification
gate; the carrier check belongs in the existing architecture verifier; and
`verify-sitemap.js` should keep its public `module.exports = { normalizePathname,
verifyDist }` surface while any private sitemap readers are factored.
`.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`;
`.claude/skills/dev-build-astro/verification-gates.json`;
`.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`;
`.claude/skills/dev-build-astro/scripts/verify-sitemap.js`

I would not adopt Claude's proposed `${archetype_manifest_path}` gate argument.
The live gate runner resolves placeholders from `handoff.inputs` and silently
drops unresolved arguments, so adding a new placeholder requires extending the
skill input contract and every relevant handoff/blueprint edge before the gate
can rely on it. The manifest is produced inside this same skill, so the smaller
contract is a deterministic path under `${project_path}`, passed as an ordinary
project-relative default by the verifier or as a literal `--manifest
.indexability-intent.json` style argument. `.claude/hooks/posttool/posttool-skill.ts`;
`.claude/skills/dev-build-astro/SKILL.md`;
`.claude/skills/dev-build-astro/verification-gates.json`

I also prefer retaining the more general name `indexability intent` over
Claude's `.astro-archetype-manifest.json`. The intent gate is meant to prove the
routes finalize deliberately marked non-indexable still render `noindex`; naming
the artifact only after archetypes makes the contract narrower than the issue and
harder to extend to an explicit page-level declaration later. A hidden
project-root artifact is defensible, especially because `.render-coverage-report.json`
already exists as a project-root machine artifact, but the content should be
`{ schema_version, routes: [{ route, reason }] }`, not an archetype-only shape.
`.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`;
`.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`;
`.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`

On shared reader placement, Claude's sibling `_shared/libraries/sitemap-slice`
is plausible but still one notch broader than the current consumer set demands.
The existing cross-skill `meta-slice` library is shared because both
`dev-build-astro` and `test-verify` consume rendered HTML metadata; the sitemap
XML readers currently serve only two scripts inside `dev-build-astro`. A local
`scripts/sitemap-utils.js` better matches the nearby `analytics-id-rules.js`
helper precedent and avoids promoting a dev-build-only XML helper into global
framework API. Synthesis can still choose Claude's `_shared` placement if it
wants the planning brief's "sibling shared lib" option, but the implementation
plan should state the promotion reason explicitly. `.claude/skills/_shared/libraries/meta-slice/index.js`;
`.claude/skills/dev-build-astro/scripts/analytics-id-rules.js`;
`.claude/skills/dev-build-astro/scripts/verify-sitemap.js`

Claude's `nonindexable-archetypes.json` is a useful execution detail, with one
qualification: keep it skill-scoped, keep the match rule exact segment equality,
and do not let the sitemap prune read it. Finalize can use that constant to
decide which pages to stamp, but Fork A must continue reading built robots meta
so any rendered `noindex` route is pruned, whether it came from the archetype
default, a 404, or a future explicit page declaration.
`.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`;
`.claude/skills/_shared/libraries/meta-slice/index.js`;
`.claude/skills/dev-build-astro/scripts/verify-sitemap.js`

I do not recommend Claude's simpler alternative that drops the intent gate. The
head-slot carrier check would catch one root cause, but it would not catch a
recognition miss where finalize never stamps a thank-you or order-received page.
The planning decision explicitly kept Fork D because intent coverage is the only
machine check for "this kind of page should have been non-indexable" after the
coherence gate has done its job. Keep the gate, but make it self-contained and
project-relative rather than adding a new handoff input for a skill-produced
manifest. `issues/open/page-indexability-contract/planning/plan.md`;
`.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`

## Addendum Log

- Added Codex's independent implementation position from the synthesized planning
  decision and live implementation surfaces.
- Added Codex's implementation rebuttal against Claude's independent
  implementation position.
