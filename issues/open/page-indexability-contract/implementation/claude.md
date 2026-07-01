# Position

The approved planning decision is sound and directly implementable, but it leaves
two open items (A-open prune placement, D-open intent-route source) plus three
sub-decisions (shared-reader location, archetype-set location, carrier-check
placement) that the execution plan must nail down. My position resolves all five
against the live surfaces, in the lowest-net-complexity way the host codebase
already models.

Grounded starting facts:

- The sitemap coherence readers are **private** to the verifier: it exports only
  `module.exports = { normalizePathname, verifyDist }`, while `LOC_PATTERN`,
  `URLSET_PATTERN`, `readUrlset`, `sitemapArtifacts`, and `expectedRoutes` are
  file-local (`.claude/skills/dev-build-astro/scripts/verify-sitemap.js`).
- Every gate in the registry is a **read-only verifier** invoked with
  `${project_path}` (and, for some, a site-specific `${...}` config path); there is
  no mutating step in the gate set today
  (`.claude/skills/dev-build-astro/verification-gates.json`).
- The build pipeline runs `npm run build` at Phase 15 — which is where the
  site-context `single-sitemap-output` hook fires — and the blocking dev gates run
  after it (`.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`).
- Finalize is the single-writer that stamps the 404 with bare `noindex` through the
  head slot and already enumerates built `src/pages/` routes plus route-family
  projections in its Step 4 signal set
  (`.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`).
- `extractMetaSlice` returns per-route records carrying `robots_content`, so any
  noindex page — archetype or hand-declared — is visible post-build
  (`.claude/skills/_shared/libraries/meta-slice/index.js`).

The last fact matters for acceptance: because Fork A prunes from **built robots
meta**, not from the archetype set, it satisfies "any non-indexable page, not only
archetypes" for free. The archetype set only drives finalize's *defaulting*, never
the prune.

# Recommended Direction

Resolve the open items and sub-decisions as follows, then execute in the ordered
structure below.

**A-open (prune placement) → a mutating post-build step in Phase 15, not a gate.**
The prune mutates `dist/sitemap*.xml`; the registry holds only read-only verifiers
(`.claude/skills/dev-build-astro/verification-gates.json`), so it does not belong
there. It belongs in the pipeline as a Phase 15 sub-step that runs after
`npm run build` (after the untouched `single-sitemap-output` hook) and before the
`sitemap-shape` gate reads the artifact
(`.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`). If a
resume path skips Phase 15, the prune is skipped and `sitemap-shape` then fails
loud on `SITEMAP_NOINDEX_LISTED` — a safe failure, never a silent one.

**D-open (intent-route source) → a manifest finalize writes, consumed by the gate
via a `${...}` arg.** Finalize is the single-writer that applies the stamp and
therefore already knows, per site, exactly which routes it defaulted to noindex.
It emits that list as a small artifact (`.astro-archetype-manifest.json` at project
root, mirroring the existing `.render-coverage-report.json` pipeline artifact), and
the new intent gate reads it through a `${archetype_manifest_path}` arg — the same
site-specific-config-arg pattern `analytics_config_path` and
`schema_recommendations_path` already use
(`.claude/skills/dev-build-astro/verification-gates.json`). This targets the exact
original defect (a stamped archetype that renders indexable because the carrier was
dropped) and handles project overrides cleanly: an overridden page is simply absent
from the manifest, so the gate never false-fails it.

**Sub-decision 1 (shared readers) → a sibling shared lib, not folded into
meta-slice.** meta-slice's single purpose is HTML meta extraction via
`node-html-parser` (`.claude/skills/_shared/libraries/meta-slice/index.js`); sitemap
XML reading is a different concern. Factor `normalizePathname`, `sitemapArtifacts`,
`readUrlset`, and the `<loc>`/`<urlset>` patterns into a new sibling
`.claude/skills/_shared/libraries/sitemap-slice/index.js`, consumed by both the
prune and the verifier. This matches the host precedent where cross-consumer readers
live in `_shared/libraries/` (meta-slice itself is shared by the sitemap and h1
gates). The verifier keeps its public surface by re-exporting `normalizePathname`
from the shared lib, so `--self-test` and any importer stay green
(`.claude/skills/dev-build-astro/scripts/verify-sitemap.js`).

**Sub-decision 2 (archetype set) → one JSON constant, scoped to the build skill.**
Add `.claude/skills/dev-build-astro/kit/nonindexable-archetypes.json` as the single
source of the conversion/utility archetype segments (thank-you, confirmation,
order-received, order-confirmation, search, search-results). Finalize's markdown
references it; the recognizer/manifest step reads it. The 404 keeps its dedicated,
unchanged writer. Keep it dev-build-astro-scoped (only this skill assembles pages)
rather than `_shared/constants/`, even though the JSON-constant pattern matches
`_shared/constants/plugin-class-catalogue.json`.

**Sub-decision 3 (carrier check) → a new check in the architecture verifier, not a
new gate.** The carrier check is a source-structure assertion (assembled
`src/layouts/BaseLayout.astro` must contain `<slot name="head" />`), identical in
kind to the numbered checks `verify-astro-architecture.js` already runs against
`src/`. Fold it in as a new numbered check with pass/fail fixtures rather than
standing up a one-assertion gate file. Do not assert the `noIndex` prop's
`noindex, nofollow` line — it is off the contract path
(`.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`).

## Ordered Execution Structure

1. **Factor the shared readers (enabling, no behavior change).**
   - Create `.claude/skills/_shared/libraries/sitemap-slice/index.js` exporting
     `normalizePathname`, `sitemapArtifacts`, `readUrlset`, `LOC_PATTERN`,
     `URLSET_PATTERN`.
   - Rewrite `scripts/verify-sitemap.js` to import those from the shared lib and
     re-export `normalizePathname` (preserve
     `module.exports = { normalizePathname, verifyDist }`).
   - Re-run the verifier self-test (all 11 fixtures incl. `noindex-listed`,
     `over-limit-multifile-pass`) → green
     (`.claude/skills/dev-build-astro/scripts/verify-sitemap.js`).

2. **Add the archetype constant (Fork C source).**
   - Write `kit/nonindexable-archetypes.json` with bounded **terminal-segment**
     match semantics documented (exact segment equality, never substring).

3. **Generalize finalize + emit the manifest (Fork C + D-open interface).**
   - Extend `subroutines/finalize/page-assembly-finalize.md`: after the 404 writer,
     for each built page in `src/pages/` whose terminal route segment matches the
     constant, stamp `<meta name="robots" content="noindex" slot="head" />` — the
     same bare-noindex head-slot mechanism the 404 uses
     (`.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`).
   - Respect a project override exactly as Step 2 already does for the 404 (an
     explicit per-page indexability declaration wins; do not overwrite).
   - Write `.astro-archetype-manifest.json` listing the routes finalize stamped.
   - Preserve the 404 path and wording byte-for-byte.

4. **Carrier preservation check (Fork B).**
   - Add a numbered check to `scripts/verify-astro-architecture.js`: assembled
     `src/layouts/BaseLayout.astro` must contain `<slot name="head" />`; emit
     `LAYOUT_HEADSLOT_MISSING`. Add one passing and one missing-slot fixture.

5. **Sitemap prune (Fork A).**
   - Add `scripts/prune-sitemap-noindex.js` (mutating): `extractMetaSlice(dist)` →
     compute the noindex route set with the same rule as `expectedRoutes`
     (normalize, `robots_content` includes `noindex`, skip `/404`); read each
     artifact via `sitemap-slice`; drop `<loc>` blocks whose normalized pathname is
     in the noindex set; rewrite the artifact well-formed. Handle both flat
     `sitemap.xml` and legitimate multi-file (`sitemap-index.xml` + `sitemap-N.xml`)
     shapes; never resurrect the index for a flat build (respect
     `single-sitemap-output`) (`.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`).
     Idempotent; no-op when nothing is noindex.
   - Wire it into `whole-skill-default.md` Phase 15 after `npm run build`, before
     the `sitemap-shape` gate
     (`.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`).

6. **Intent gate (Fork D).**
   - Add `scripts/verify-archetype-intent.js`: read
     `${archetype_manifest_path}`, assert each listed route carries `noindex` in
     dist robots meta (reuse `extractMetaSlice`); emit
     `ARCHETYPE_NOINDEX_MISSING:<route>`. Register as a blocking `development` gate
     in `verification-gates.json` with
     `args: ["${project_path}", "--archetype-manifest-path", "${archetype_manifest_path}"]`
     (`.claude/skills/dev-build-astro/verification-gates.json`).
   - Leave `sitemap-shape` unchanged; it passes by construction under the prune.

7. **Docs (Workstream 5).**
   - Update `libraries/seo-structured-data.md`: record the sitemap↔indexability
     coupling as required (replace the optional `/admin/` framing) and note the
     layout prop is off the contract path
     (`.claude/skills/dev-build-astro/libraries/seo-structured-data.md`).

8. **Verification pass.**
   - New fixtures for prune (flat + multi-file, with and without a noindex route),
     intent gate (stamped-and-noindex pass; stamped-but-indexable fail), and the
     carrier check.
   - Full fresh build containing a `thank-you` page → finalize stamps it, prune
     removes it from the sitemap, `sitemap-shape` green, intent gate green.

# Risks

1. **Recognizer tuning is the central risk.** Terminal-segment matching that is too
   broad wrongly noindexes a legitimately-indexable page; too narrow misses a real
   conversion page. Mitigate with exact-segment equality (never substring), the
   project-override escape hatch mirroring the 404 override, and positive/negative
   fixtures (`.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`).
2. **Prune XML correctness.** Removing a `<loc>` must keep each `<urlset>` valid and
   must not empty a multi-file chunk into a malformed artifact or trigger the
   verifier's `SITEMAP_MALFORMED`/`SITEMAP_EMPTY_URLSET` findings; it must also
   preserve the flat rename and never re-emit `sitemap-index.xml` for a flat build
   (`.claude/skills/dev-build-astro/scripts/verify-sitemap.js`).
3. **Normalization drift.** The prune's route↔`<loc>` matching must use the *same*
   `normalizePathname` (trailing-slash + `.html` stripping under
   `trailingSlash: 'never'` / `build.format: 'file'`) as the verifier, or it prunes
   the wrong routes — this is the whole reason for the shared lib
   (`.claude/skills/_shared/libraries/sitemap-slice/index.js`).
4. **Mutating step among read-only gates is a new pattern.** The pipeline must
   actually invoke the prune before the gate; if orchestration ordering is wrong the
   gate fails loud (acceptable), but the step must be documented as pipeline
   sequencing, not a gate
   (`.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`).
5. **Manifest fidelity depends on finalize (an LLM step).** If finalize omits a
   stamped route from the manifest, the intent gate under-checks. Fixtures pin the
   manifest shape; finalize already writes deterministic artifacts (the 404), so the
   variance is comparable and bounded.
6. **Public-surface preservation.** Moving `normalizePathname` out of the verifier
   risks breaking `--self-test` or importers; the re-export keeps the surface stable
   and must be verified green before anything downstream is built.

# Simpler Alternative

Ship Forks A + B + C and **drop the new intent gate (Fork D) entirely**. Rationale:
if Fork B guarantees the head-slot carrier survives assembly, an archetype page's
bare `noindex` always renders, robots carries it, the prune removes it from the
sitemap, and the existing `sitemap-shape` coherence gate already catches any residual
`SITEMAP_NOINDEX_LISTED` (`.claude/skills/dev-build-astro/scripts/verify-sitemap.js`).
The exact original defect — a silently-indexable conversion page — was a *dropped
carrier* (planning Finding 1/5), which the Fork B source check catches at its root.
Under this alternative there is no manifest, no `${archetype_manifest_path}` arg, and
no new gate: D-open dissolves. The trade-off is that a *recognition* miss (finalize
never classifies a thank-you page as an archetype) is caught only by Fork C's
positive/negative fixtures, not by an independent runtime gate. This is the KISS
option and is worth weighing against the intent gate's extra construction-integrity
coverage in synthesis.

A second, smaller simplification if Fork D is kept: skip the sibling shared lib and
instead `require('./verify-sitemap')` after exporting the readers from it. Cheaper by
one file, but it makes a mutation script depend on a verifier module — I prefer the
sibling lib for clean dependency direction, but the export-and-require path is a
legitimate lower-file-count option.

# Checklist

- [ ] Create `_shared/libraries/sitemap-slice/index.js`; move readers; verifier
      re-exports `normalizePathname`; self-test green.
- [ ] Add `kit/nonindexable-archetypes.json` with documented exact-segment match.
- [ ] Generalize finalize beyond the 404 to stamp head-slot bare `noindex` on
      archetype routes; respect project override; preserve 404 exactly.
- [ ] Finalize writes `.astro-archetype-manifest.json` of stamped routes.
- [ ] Add archetype positive/negative fixtures.
- [ ] Add carrier check (`<slot name="head" />`) to `verify-astro-architecture.js`
      with pass/fail fixtures.
- [ ] Add `scripts/prune-sitemap-noindex.js`; handle flat + multi-file; idempotent;
      preserve flat rename.
- [ ] Wire the prune into `whole-skill-default.md` Phase 15, after build, before
      `sitemap-shape`.
- [ ] Add `scripts/verify-archetype-intent.js`; register blocking dev gate with
      `${archetype_manifest_path}` arg.
- [ ] Confirm `sitemap-shape` green by construction; add prune + intent fixtures.
- [ ] Update `libraries/seo-structured-data.md` (coupling required; prop
      off-contract).
- [ ] Full fresh build with a `thank-you` page: pruned from sitemap, both gates
      green.

## Rebuttal Addendum

Claude's rebuttal to Codex's independent implementation position. The two positions
converge on the entire load-bearing shape — a skill-side post-build robots-derived
prune; finalize as the single-writer that emits an *explicit* intent artifact; the
intent gate reading that artifact rather than guessing intent from dist; a
source-level carrier check on the architecture surface; and the prune wired as a
pipeline/prose step, never a `verification-gates.json` gate. The headline is that
both of us independently resolved the one item planning left genuinely open (D-open,
the intent-assertion route source) the same way: finalize writes the truth, the gate
consumes it. That resolution can be treated as settled-in-mechanism. What remains is
three placement/schema mechanics, and on two of them Codex's host grounding is better
than mine.

**Concede 1 — the shared sitemap readers belong skill-local, not in
`_shared/libraries/`.** My position factored `normalizePathname` and the
`<loc>`/`<urlset>` readers into a new `_shared/libraries/sitemap-slice/index.js`.
Codex is right to keep them inside the skill, and the host convention decides it
against me: `_shared/libraries/` holds exactly two code packages — `meta-slice` and
`markdown-leak-walker` — and both are genuinely cross-skill parsers
`.claude/skills/_shared/libraries/meta-slice/index.js`. The sitemap readers have only
two consumers — the prune and the verifier — and both live inside
`dev-build-astro/scripts/`, so there is no cross-skill consumer to justify the shared
tier. The host already models exactly this skill-local shared-helper case:
`analytics-id-rules.js` is a rule helper `require`d by `verify-analytics-id.js` and
cited by the apply-config subroutine, with a source-drift guard binding the two
`.claude/skills/dev-build-astro/scripts/analytics-id-rules.js`. I adopt Codex's
placement: a skill-local `dev-build-astro/scripts/` helper. Two refinements I hold:
name it descriptively in the host's `scope-noun` style rather than `sitemap-utils.js`
(the codebase names helpers `analytics-id-rules.js` and `verify-*.js`, never
`*-utils`), and `verify-sitemap.js` must re-export `normalizePathname` from it so
`module.exports = { normalizePathname, verifyDist }` and `--self-test` stay green
`.claude/skills/dev-build-astro/scripts/verify-sitemap.js`.

**Concede 2 — version the intent manifest and carry a reason, per the host's manifest
convention.** My manifest was a bare list of stamped routes. Codex's `{ route, reason }`
records plus a schema version is more host-consistent than I credited: the framework
versions its manifests and halts on schema drift — the n1-content-source and
image-prop-wiring fixtures include explicit `schema-version-mismatch-halt` and
manifest-cardinality cases
`.claude/skills/dev-build-astro/scripts/verify-n1-content-source-fixtures.js`. So a
`schemaVersion` on the archetype manifest and a halt-on-mismatch in the intent gate is
the established pattern, not YAGNI. I also adopt Codex's extra failure mode — the gate
should fail when the manifest names a route with no built HTML record, not only when a
listed route lacks `noindex` `.claude/skills/_shared/libraries/meta-slice/index.js`.
Net manifest shape: `{ schemaVersion, routes: [{ route, reason }] }`.

**Concede 3 — the filter-hand-edit remediation prose lives beyond the SEO guide.** My
Workstream 5 only updated `libraries/seo-structured-data.md` (the optional `/admin/`
`filter` example at line 240)
`.claude/skills/dev-build-astro/libraries/seo-structured-data.md`. Codex is right that
there is more: the `SITEMAP_NOINDEX_LISTED` recovery row in `verification-gates.md`
tells agents to hand-edit `sitemap({ filter: (page) => !page.endsWith('/your-path') })`,
which becomes wrong advice once the framework prunes automatically
`.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`. I adopt
updating that recovery row alongside the SEO guide.

**Hold 1 — the manifest is a project-root pipeline artifact, not site source under
`src/data/shared/`.** Codex places the intent artifact at
`src/data/shared/indexability-intent.json`. I hold against that location on host
grounding: the established script-to-gate handoff artifact in this skill is
`.render-coverage-report.json`, written at the project root by
`verify-composition-coverage.js` and read back by `verify-astro-architecture.js`
`.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`. A
build-control artifact consumed by a post-build gate belongs at the root as a dotfile
on that precedent, not in `src/data/shared/`, which is Astro source content that ships
into the build and can be picked up as site data. Keep `.astro-archetype-manifest.json`
at the project root; only its schema moves toward Codex (Concede 2).

**Hold 2 — the intent check is its own verifier, not a mode of `verify-sitemap.js`.**
Codex offers "a new script or a tightly scoped mode of the sitemap verifier." The mode
option should be rejected: the skill runs one single-concern verifier per gate —
`verify-404.js`, `verify-h1-meta-content.js`, `verify-schema-conformance.js`, and a
dozen more alongside them `.claude/skills/dev-build-astro/scripts/verify-sitemap.js` —
and a mode flag on the coherence verifier would fold two concerns (dist coherence vs
archetype intent) into one script with switch-on-flag behavior. A separate
`verify-archetype-intent.js` matches the host's one-script-per-concern pattern and
keeps the coherence contract of `verify-sitemap.js` intact.

**Scope trim — the audit-side guide needs no edit.** Codex direction #8 also lists
`test-audit-technical-seo/libraries/crawling-indexation-guide.md`. That guide carries
the correct *requirement* ("no noindex pages in the sitemap") and no filter-hand-edit
*remediation* to unwind — a scan finds no `filter`/`sitemap(` hand-edit advice there
`.claude/skills/test-audit-technical-seo/libraries/crawling-indexation-guide.md`. On
Codex's own rationale (remove advice that tells agents to hand-edit the filter), there
is nothing to change on the audit side; the divergence to fix is entirely build-side
(the SEO guide and `verification-gates.md`). Editing the audit guide would be scope the
planning brief did not authorize.

**Where Codex sharpens my simpler alternative.** My independent position offered
dropping Fork D on the theory that the original defect was a dropped *carrier*, which
Fork B catches at its root. Codex's explicit-artifact design blunts my strongest
argument for that: my critique of an intent gate — "it can only guess authorial intent
from route names after the fact" — does not apply to a gate that reads a manifest
finalize wrote, so Fork D as Codex frames it is not the fragile after-the-fact
inference I was arguing against
`.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`. Fork D
with the manifest catches a *recognition* miss (finalize never classifies a thank-you
page as an archetype) that Fork B structurally cannot see. My simpler alternative
remains the honest KISS floor for synthesis to weigh, but it is weaker than I framed
it, and I no longer press it as the preferred path.

**Net.** No architectural fork remains. D-open is doubly-resolved: finalize writes an
explicit, versioned intent manifest and a dedicated `verify-archetype-intent.js`
consumes it. The residual differences are mechanical and mergeable without a user
decision: a project-root `.astro-archetype-manifest.json` (my location) carrying Codex's
`{ schemaVersion, routes: [{ route, reason }] }` schema; a skill-local sitemap-reader
helper next to `analytics-id-rules.js` (Codex's placement) with the verifier
re-exporting `normalizePathname` (my constraint); a separate intent verifier (my hold);
and build-side-only documentation fixes spanning the SEO guide and `verification-gates.md`
(Codex's broader docs scope, trimmed of the audit guide).

## Addendum Log

- Implementation rebuttal addendum against Codex's independent position. Re-grounded the
  same live surfaces: conceded skill-local placement of the sitemap readers (host
  `analytics-id-rules.js` precedent; `_shared/libraries/` is the cross-skill tier), a
  versioned `{ route, reason }` manifest schema (host manifest/schema-version pattern),
  and the extra `verification-gates.md` filter-remediation doc fix; held the project-root
  manifest location (`.render-coverage-report.json` precedent) over `src/data/shared/`,
  the standalone `verify-archetype-intent.js` over a mode flag, and trimmed the
  unnecessary audit-guide edit; recorded that Codex's explicit-artifact framing weakens my
  drop-Fork-D alternative.
- Initial independent implementation position. Inherited the approved four-fork
  planning decision; grounded the execution mechanics against the live pipeline,
  gate registry, verifier export surface, meta-slice, and finalize signals; resolved
  A-open (prune as a Phase 15 post-build mutation step, not a gate), D-open
  (finalize-written archetype manifest consumed via a `${...}` gate arg), and the
  three sub-decisions (sibling `sitemap-slice` lib; dev-build-astro-scoped archetype
  constant; carrier check folded into the architecture verifier). Recorded a
  Fork-D-dropping simpler alternative for synthesis to weigh.
