# Implementation Brief — page-indexability-contract

## Inherited Intent Snapshot

- **Requested change:** Inherited from `planning/plan.md` — give the
  `dev-build-astro` framework one per-page indexability declaration that
  coherently drives both the `robots` meta directive and sitemap membership, so
  a non-indexable page can never be simultaneously noindex-in-head and
  listed-in-sitemap, and conversion/utility archetypes default non-indexable
  through that one mechanism.
- **Execution outcome sought:** Finalize stamps bare `noindex` via the head slot
  for a bounded archetype set and records what it stamped; a skill-side
  post-build prune derives sitemap membership from built robots meta; the
  assembled base layout cannot drop the non-index carrier; and two gates
  (existing coherence + one new intent assertion) prove the contract on every
  fresh build — with no per-site hand-editing and the site-context sitemap hook
  left as-is.
- **Why this implementation matters now:** The build ships, by default, the exact
  defect the framework's own technical-SEO audit is built to catch; the fix
  belongs in shared kit/subroutine/skill-script contracts, not per-site.
- **Constraints and exclusions:** No change to 404 noindex behavior or wording;
  no change to the flat-vs-chunked sitemap file layout; the site-context
  `single-sitemap-output` hook stays as-is; no per-site hand-editing as the
  mechanism; reconcile with the existing `sitemap-shape` gate rather than
  duplicating it; bare `noindex` (not `noindex, nofollow`) is the contract path.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies
  the issue. Reuse, reshape, or remove existing code when safe instead of layering
  parallel paths — reuse `_shared/libraries/meta-slice` (`extractMetaSlice`), the
  existing head-slot noindex mechanism the 404 already uses, the existing
  `sitemap-shape` gate, and the existing skill-local shared-helper and
  script-to-gate handoff-artifact patterns.
- **Execution trigger:** This brief is the synthesized execution contract for
  forks A–D. Execute once the issue is marked execution-ready (`I-synth` →
  `I-ready`).

## Implementation Scope

- `.claude/skills/dev-build-astro/scripts/sitemap-slice.js` — **new** skill-local
  shared reader module (factored out of `verify-sitemap.js`).
- `.claude/skills/dev-build-astro/scripts/verify-sitemap.js` — imports the shared
  readers and re-exports `normalizePathname`; no CLI/behavior change.
- `.claude/skills/dev-build-astro/kit/nonindexable-archetypes.json` — **new**
  archetype-segment constant, dev-build-astro-scoped.
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`
  — generalize the 404-only stamp to the archetype set; write the intent manifest.
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` — add the
  head-slot carrier check.
- `.claude/skills/dev-build-astro/scripts/prune-sitemap-noindex.js` — **new**
  mutating post-build sitemap prune.
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` —
  wire the prune into Phase 15, after build, before the `sitemap-shape` gate.
- `.claude/skills/dev-build-astro/scripts/verify-archetype-intent.js` — **new**
  single-concern intent verifier.
- `.claude/skills/dev-build-astro/verification-gates.json` — register the intent
  gate with a literal manifest-path argument.
- `.claude/skills/dev-build-astro/libraries/seo-structured-data.md` and
  `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md` —
  documentation: make the coupling required; fix the filter-hand-edit remediation.
- Fixtures under `.claude/skills/dev-build-astro/scripts/` for the prune, the
  intent gate, the carrier check, and archetype recognition.

## Non-Goals

- No change to the flat-vs-chunked sitemap file layout; the site-context
  `single-sitemap-output` hook stays byte-for-byte.
- No change to the 404 page's noindex behavior or wording; its dedicated writer
  and `verify-404.js` remain authoritative.
- No forced `nofollow`; the contract path is bare `noindex`. The layout prop's
  `noindex, nofollow` output is documented as off-contract, not changed.
- No edit to `test-audit-technical-seo/libraries/crawling-indexation-guide.md`:
  it states the correct requirement and carries no filter-hand-edit remediation
  to unwind; editing it is unauthorized scope.
- No new canonical-tag behavior beyond what indexability coherence implies.
- No `${archetype_manifest_path}` handoff-input placeholder (see Ordered
  Execution step 6 for the grounded reason).

## Deliverables

- One skill-local shared reader (`sitemap-slice.js`) consumed by both the prune
  and the verifier; the verifier's public `module.exports = { normalizePathname,
  verifyDist }` surface preserved via re-export; `--self-test` green.
- One archetype-segment constant (`kit/nonindexable-archetypes.json`) with
  documented exact terminal-segment match semantics, consumed only by finalize.
- Generalized finalize stamp (bare `noindex` via head slot) for the archetype set
  with a project-override escape hatch; the 404 preserved exactly.
- A project-root `.indexability-intent.json` manifest finalize writes, schema
  `{ schemaVersion, routes: [{ route, reason }] }`.
- A mutating post-build prune (`prune-sitemap-noindex.js`) that derives sitemap
  membership from built robots meta, handling flat and legitimate multi-file
  shapes, wired before the `sitemap-shape` gate.
- A head-slot carrier check in `verify-astro-architecture.js`
  (`LAYOUT_HEADSLOT_MISSING`).
- A single-concern intent gate (`verify-archetype-intent.js`) registered as a
  blocking `development` gate with a literal manifest-path arg.
- Build-side documentation updates (`seo-structured-data.md`,
  `verification-gates.md`) that make the coupling required and remove
  filter-hand-edit remediation.
- Positive/negative fixtures for prune (flat + multi-file), intent, carrier, and
  archetype recognition.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape,
or remove existing code when safe instead of layering parallel paths.

## Merged Execution Decisions

The two implementation consultant positions converged on the load-bearing shape.
Synthesis resolved the residual mechanics against live host surfaces:

1. **Shared readers → skill-local `scripts/sitemap-slice.js`, not `_shared`.**
   `_shared/libraries/` holds only genuinely cross-skill parsers (`meta-slice`,
   `markdown-leak-walker`); the sitemap XML readers have exactly two consumers,
   both inside `dev-build-astro`. The host models this skill-local shared-helper
   case with `analytics-id-rules.js`. Descriptive name mirroring `meta-slice`
   (`sitemap-slice.js`), never a `*-utils` name.
2. **Archetype set → `kit/nonindexable-archetypes.json`**, dev-build-astro-scoped,
   exact terminal-segment equality (never substring). Consumed only by finalize's
   defaulting; the prune never reads it.
3. **Fork A prune → mutating Phase 15 post-build step**, after the untouched
   `single-sitemap-output` hook, before the `sitemap-shape` gate. Derives from
   built robots meta, so any non-indexable route (archetype, 404, or future
   explicit declaration) is pruned regardless of why it is non-indexable.
4. **Fork B carrier check → a numbered check in `verify-astro-architecture.js`**,
   asserting the assembled `src/layouts/BaseLayout.astro` carries
   `<slot name="head" />`; emit `LAYOUT_HEADSLOT_MISSING`. Do not gate the
   `noIndex` prop.
5. **Fork C finalize → generalize the 404 stamp** to the archetype set using the
   same bare-`noindex` head-slot mechanism; project override wins; 404 preserved.
6. **Intent manifest → project-root `.indexability-intent.json`**, schema
   `{ schemaVersion, routes: [{ route, reason }] }`. Project-root machine artifact
   on the `.render-coverage-report.json` precedent; general `indexability-intent`
   name (the `reason` field already anticipates non-archetype sources), not an
   archetype-only name.
7. **Fork D gate → standalone `verify-archetype-intent.js`** reading the manifest
   via a **literal** project-relative arg, not a `${...}` handoff placeholder.
8. **Docs → `seo-structured-data.md` + `verification-gates.md`** only (build-side
   filter-hand-edit remediation); the audit guide is out of scope.

Fork D is kept. The considered simpler alternative (drop Fork D, rely on the Fork
B carrier check + `sitemap-shape`) is declined: the carrier check catches a
*dropped carrier* but structurally cannot catch a *recognition miss* (finalize
never classifies a thank-you page as an archetype). The intent gate — reading a
manifest finalize wrote, not inferring intent from route names — is the only
machine check for that failure.

## Risks

1. **Recognizer tuning (central).** Terminal-segment matching too broad wrongly
   noindexes a legitimately indexable page; too narrow misses a real conversion
   page. Mitigate with exact-segment equality (never substring), the
   project-override escape hatch mirroring the 404 override, and positive/negative
   fixtures.
2. **Prune XML correctness.** Removing a `<loc>` must keep each `<urlset>` valid,
   must not empty a multi-file chunk into a malformed artifact or trigger
   `SITEMAP_MALFORMED` / `SITEMAP_EMPTY_URLSET`, must preserve the flat rename, and
   must never re-emit `sitemap-index.xml` for a flat build. Idempotent; no-op when
   nothing is noindex.
3. **Normalization drift.** The prune's route↔`<loc>` matching must use the same
   `normalizePathname` as the verifier (trailing-slash + `.html` stripping under
   `trailingSlash: 'never'` / `build.format: 'file'`), which is the entire reason
   for the shared `sitemap-slice.js` module.
4. **Mutating step among read-only gates (new pattern).** The pipeline must invoke
   the prune before the `sitemap-shape` gate; if ordering is wrong the gate fails
   loud (safe, never silent), but the step must be documented as pipeline
   sequencing, not a gate.
5. **Manifest fidelity depends on finalize (an LLM step).** If finalize omits a
   stamped route from the manifest, the intent gate under-checks. Fixtures pin the
   manifest shape; finalize already writes deterministic artifacts (the 404), so
   the variance is bounded.
6. **Public-surface preservation.** Moving `normalizePathname` out of the verifier
   risks breaking `--self-test` or importers; the re-export keeps the surface
   stable and must be verified green before anything downstream is built.
7. **Gate-arg resolution.** A `${archetype_manifest_path}` placeholder would
   resolve to `''` unless threaded through the skill handoff-input contract
   (`resolveTemplateValue` returns `''` for unknown keys). Mitigated by passing the
   manifest path as a literal gate argument.

## Ordered Execution Structure

1. **Factor the shared readers (enabling, no behavior change).**
   - Create `scripts/sitemap-slice.js` exporting `normalizePathname`,
     `sitemapArtifacts`, `readUrlset`, `LOC_PATTERN`, `URLSET_PATTERN`.
   - Rewrite `scripts/verify-sitemap.js` to import those from `sitemap-slice.js`
     and **re-export** `normalizePathname` so
     `module.exports = { normalizePathname, verifyDist }` is preserved.
   - Re-run the verifier self-test (all fixtures incl. `noindex-listed`,
     `over-limit-multifile-pass`) → green.

2. **Add the archetype constant (Fork C source).**
   - Write `kit/nonindexable-archetypes.json` with the conversion/utility archetype
     segments (thank-you, confirmation, order-received, order-confirmation, search,
     search-results) and documented **exact terminal-segment** match semantics
     (segment equality, never substring). The 404 keeps its dedicated writer and is
     not driven by this constant.

3. **Generalize finalize + emit the manifest (Fork C + intent-artifact interface).**
   - Extend `subroutines/finalize/page-assembly-finalize.md`: after the 404 writer,
     for each built page in `src/pages/` whose terminal route segment matches the
     constant, stamp `<meta name="robots" content="noindex" slot="head" />` — the
     same bare-noindex head-slot mechanism the 404 uses. Do **not** use the
     `noIndex` prop (it emits `noindex, nofollow`).
   - Respect a project override exactly as the 404 step already does: an explicit
     per-page indexability declaration wins; do not overwrite.
   - Write `.indexability-intent.json` at the project root with schema
     `{ schemaVersion, routes: [{ route, reason }] }`, listing the routes finalize
     stamped through this mechanism, each with a `reason`. Match the field casing of
     the existing `.render-coverage-report.json` machine artifact so the two are
     casing-consistent.
   - Preserve the 404 path and wording byte-for-byte.

4. **Carrier preservation check (Fork B).**
   - Add a numbered check to `scripts/verify-astro-architecture.js`: assembled
     `src/layouts/BaseLayout.astro` must contain `<slot name="head" />`; emit
     `LAYOUT_HEADSLOT_MISSING`. Add one passing and one missing-slot fixture. Do not
     assert the `noIndex` prop's `noindex, nofollow` line — it is off-contract.

5. **Sitemap prune (Fork A).**
   - Add `scripts/prune-sitemap-noindex.js` (mutating): `extractMetaSlice(dist)` →
     compute the noindex route set with the same rule as the verifier's
     `expectedRoutes` (normalize, `robots_content` includes `noindex`, skip `/404`);
     read each artifact via `sitemap-slice.js`; drop `<loc>` blocks whose normalized
     pathname is in the noindex set; rewrite each artifact well-formed. Handle both
     flat `sitemap.xml` and legitimate multi-file (`sitemap-index.xml` +
     `sitemap-N.xml`) shapes; never resurrect the index for a flat build (respect
     `single-sitemap-output`). Idempotent; no-op when nothing is noindex.
   - Wire it into `subroutines/phases/whole-skill-default.md` Phase 15 after
     `npm run build` (after the untouched hook), before the `sitemap-shape` gate,
     documented as pipeline sequencing. If a resume path skips Phase 15, the prune
     is skipped and `sitemap-shape` fails loud on `SITEMAP_NOINDEX_LISTED` — safe.

6. **Intent gate (Fork D).**
   - Add `scripts/verify-archetype-intent.js` (single concern): read the manifest
     at the project-relative path, validate schema (halt on `schemaVersion`
     mismatch or malformed manifest), and assert each listed route (a) has a built
     HTML record in dist and (b) carries `noindex` in its dist robots meta (reuse
     `extractMetaSlice`). Emit `ARCHETYPE_NOINDEX_MISSING:<route>` for a listed
     route lacking noindex, plus distinct errors for missing/malformed manifest and
     route-not-built. Do not derive intent from URL substrings or the pruned sitemap.
   - Register it in `verification-gates.json` as a blocking `development` gate with a
     **literal** manifest path argument, e.g.
     `"args": ["${project_path}", "--indexability-intent-path", ".indexability-intent.json"]`
     — mirroring the literal-arg precedent `data-granularity` uses
     (`"--max-json-kb", "200"`). Do not add a `${archetype_manifest_path}`
     placeholder: `resolveTemplateValue` resolves unknown `${...}` keys to `''`, so a
     new placeholder would silently drop unless threaded through the skill
     handoff-input contract and every blueprint edge.
   - Leave `sitemap-shape` unchanged; it passes by construction under the prune.

7. **Docs (Workstream 5, build-side only).**
   - `libraries/seo-structured-data.md`: record the sitemap↔indexability coupling as
     required (replace the optional `/admin/` `filter` framing); note the layout prop
     is off the contract path.
   - `subroutines/phases/verification-gates.md`: fix the `SITEMAP_NOINDEX_LISTED`
     recovery row that tells agents to hand-edit
     `sitemap({ filter: (page) => !page.endsWith('/your-path') })`; the framework now
     prunes automatically, so the remediation becomes "the prune removes noindex
     routes; do not hand-edit the site filter."

8. **Verification pass.**
   - New fixtures: prune (flat + multi-file, with and without a noindex route),
     intent gate (stamped-and-noindex pass; stamped-but-indexable fail; manifest
     missing; manifest schema mismatch; listed route not in dist), carrier check
     (slot present pass; slot missing fail), archetype recognition (positive +
     negative segments).
   - Full fresh build containing a `thank-you` page → finalize stamps it and records
     it in the manifest, the prune removes it from the sitemap, `sitemap-shape` green,
     intent gate green, carrier check green.
   - Re-run `scripts/verify-sitemap.js --self-test` and the new fixture suites.

## Review Addendum

### Review - Codex

- Last review date: 2026-07-01
- Checked by agent: Codex
- Checker LLM: Codex (GPT-5)
- Addendum authored by: Codex
- Issue state: I-ready
- Merge readiness: not yet merge-ready
- Summary: QA found and fixed one public import regression in `verify-sitemap.js`.
  Remaining full development-gate coverage is left unchecked below until verified
  with a complete site build and all handoff artifacts.

#### Fix Checklist

- [x] `verify-sitemap.js` no longer executes its CLI path when imported, preserving
      the public `module.exports = { normalizePathname, verifyDist }` surface.
  - [x] `verify-sitemap.js --self-test` rerun after the fix.
  - [x] Direct import smoke confirmed the exported keys and `normalizePathname`.

## Regression Checklist

- [x] `verify-sitemap.js --self-test` green after the reader extraction (public
      `module.exports` surface unchanged; `normalizePathname` re-exported).
- [x] 404 page output and wording unchanged; `verify-404.js` green.
- [x] `single-sitemap-output` hook unchanged; flat builds still rename
      `sitemap-0.xml` → `sitemap.xml` and drop the index.
- [x] `sitemap-shape` gate stays green by construction on a build with a noindex
      archetype page (flat branch).
- [x] Prune is idempotent and a no-op when no route is noindex; multi-file output
      stays well-formed; the index is never re-emitted for a flat build.
- [x] A legitimately indexable page whose terminal segment is not in the archetype
      constant is neither stamped nor pruned.
- [x] A project override keeps an archetype-named page indexable end to end (not
      stamped, present in sitemap, absent from the manifest, not false-failed).
- [ ] Existing `development` gates (`composition-coverage`, `architecture-compliance`,
      `h1-meta-content`, analytics, schema) still pass; the new carrier check does not
      regress `verify-astro-architecture.js`.

## Rollout Notes

- Land step 1 (reader extraction) first and confirm `--self-test` green before
  building anything on top; it is a no-behavior-change enabling refactor whose only
  risk is the verifier's public surface.
- The mutating prune is a new pattern among read-only gates; its correctness is
  fail-safe (a skipped prune fails `sitemap-shape` loud), so ordering bugs surface as
  build failures, never as a silently wrong sitemap.
- The intent gate is additive and blocking; ship it only after finalize reliably
  writes the manifest, or fresh builds will fail on a missing manifest.

## Done Means

Every framework-built site treats a page's indexability as one declared fact that
drives its robots meta and its sitemap membership together: finalize stamps bare
`noindex` through the head slot for the archetype set and records what it stamped in
`.indexability-intent.json`, a skill-side post-build step prunes those routes from the
sitemap by reading built robots meta, the assembled layout cannot drop the head-slot
carrier, and the build's own gates prove both coherence (`sitemap-shape`) and archetype
intent (`verify-archetype-intent.js`) — with no per-site hand-editing and the
site-context sitemap hook left as-is.

## Grounding Anchors

- issues/config.yaml
- .claude/skills/dev-build-astro/verification-gates.json
- .claude/skills/dev-build-astro/scripts/verify-sitemap.js
- .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js
- .claude/skills/dev-build-astro/scripts/verify-composition-coverage.js
- .claude/skills/dev-build-astro/scripts/analytics-id-rules.js
- .claude/skills/dev-build-astro/scripts/verify-analytics-id.js
- .claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md
- .claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md
- .claude/skills/dev-build-astro/subroutines/phases/verification-gates.md
- .claude/skills/dev-build-astro/kit/pattern-layout-template.astro
- .claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs
- .claude/skills/dev-build-astro/libraries/seo-structured-data.md
- .claude/skills/_shared/libraries/meta-slice/index.js
- .claude/skills/test-audit-technical-seo/libraries/crawling-indexation-guide.md
- .claude/hooks/posttool/posttool-skill.ts

## Doc/Code Tensions

- **Gate placeholder args resolve unknown keys to empty string (confirmed on live
  surface).** `resolveTemplateValue` in `.claude/hooks/posttool/posttool-skill.ts`
  (lines 48–62) resolves `${key}` from `handoff.inputs[key]` and returns `''` for any
  key it does not recognize. Existing placeholder args (`${analytics_config_path}`,
  `${composition_maps_path}`, `${schema_recommendations_path}`,
  `${component_library_path}`) are handoff-input contract keys. Resolved: the intent
  gate uses a literal manifest-path argument (precedent: `data-granularity`'s literal
  `--max-json-kb 200`), not a new `${archetype_manifest_path}` placeholder.
- **Skill-local shared-helper precedent (confirmed).**
  `.claude/skills/dev-build-astro/scripts/analytics-id-rules.js` is a skill-local
  helper `require`d by `verify-analytics-id.js`; `_shared/libraries/` holds only
  cross-skill parsers (`meta-slice`, `markdown-leak-walker`). Resolved: the sitemap
  readers go skill-local as `scripts/sitemap-slice.js`.
- **Script-to-gate handoff-artifact precedent (confirmed).**
  `verify-composition-coverage.js` writes `.render-coverage-report.json` at the project
  root and `verify-astro-architecture.js` reads it. Resolved: the intent manifest is a
  project-root `.indexability-intent.json` on that precedent, not Astro source under
  `src/data/shared/`.
- **Layout prop is real but unguarded (confirmed → diverged on enforcement).**
  `pattern-layout-template.astro` provides `noIndex` and emits `noindex, nofollow`, but
  scaffolding does not enforce the prop or the head slot survive into
  `BaseLayout.astro`. Resolved: gate the head-slot carrier, not the prop.
- **SEO library vs audit library (confirmed).** `seo-structured-data.md` frames the
  sitemap `filter` as an optional `/admin/` example; the audit
  `crawling-indexation-guide.md` requires "No noindex pages included". Resolved: make
  the coupling required in the SEO guide and fix the `verification-gates.md`
  remediation row; the audit guide needs no edit (it carries the correct requirement
  and no filter-hand-edit remediation).
- **404 deliberately avoids the layout prop (confirmed).** `page-assembly-finalize.md`
  routes the 404 noindex through the head slot and avoids `noIndex={true}`. Resolved:
  bare `noindex` via head slot is the canonical contract path; the generalized stamp
  reuses it.
- **Robots-derived rewrite cannot run in the site-context hook (diverged, inherited).**
  meta-slice is skill-side and `single-sitemap-output` runs in the site build context
  with only `node:fs`. Resolved: the prune runs skill-side, post-build, sharing the
  readers with the verifier; the hook stays as-is.

## Addendum Log

- 2026-07-01 Codex QA reviewer pass (Codex / Codex (GPT-5)): reviewed the active
  worktree against the implementation plan, fixed `verify-sitemap.js` so its public
  exports are importable without running the CLI, reran the affected sitemap tests
  plus prune, intent, architecture head-slot, markdown-field, 404, JSON, docs, and
  index checks. Left full development-gate regression checklist item unchecked
  pending direct evidence from a complete site build with all handoff artifacts.
- 2026-07-01 Codex follow-up verification: added multi-file prune collapse coverage
  for the case where pruning leaves one sitemap chunk, reran prune and sitemap
  self-tests, and ran temporary dist-level simulations for the flat noindex
  archetype, non-archetype lookalike, and project-override indexable routes.
  Full existing development-gate coverage remains unchecked pending a complete
  site build with all handoff artifacts.
- Implementation synthesis: evaluated both independent implementation positions and
  both rebuttal addendums. The positions converged on the load-bearing shape;
  synthesis resolved the residual mechanics against live host surfaces — skill-local
  `sitemap-slice.js` (analytics-id-rules precedent), `kit/nonindexable-archetypes.json`
  with exact-segment match, the Phase 15 mutating prune, the carrier check in
  `verify-astro-architecture.js`, a project-root `.indexability-intent.json` with
  `{ schemaVersion, routes: [{ route, reason }] }`, and a standalone
  `verify-archetype-intent.js`. Adjudicated the gate-arg fork against
  `posttool-skill.ts`: unknown `${...}` keys resolve to `''`, so the gate takes a
  literal manifest-path arg (precedent: `data-granularity`), not a new placeholder.
  Kept Fork D; recorded the drop-Fork-D alternative as considered and declined.
- Scaffold created during seed import materialization; awaiting planning synthesis and
  approval before population.
