# Position

The planning brief is ready to move forward with the standalone nav-closure gate, with three concrete planning decisions: store explicit indexable-non-navigable exceptions in a small project-root sidecar manifest, promote the existing `related-page-routes` residency semantics into shared production script code, and reuse the existing meta-slice plus sitemap route-set helpers for indexable/noindex route classification. `verification-gates.json` already registers blocking dev-build-astro gates as standalone scripts with `${project_path}`-style arguments, so `verify-nav-closure.js` should follow that shape instead of extending composition coverage. `.claude/skills/dev-build-astro/verification-gates.json`

The exclusion declaration should be a sidecar manifest, not a field inside `_navigation-spec.json` and not a gate-registry literal. The closest live pattern is `.indexability-intent.json`: page assembly writes a project-root manifest with `schemaVersion` and route entries, and `verify-archetype-intent.js` validates that each manifest route is built and actually carries `noindex`. `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`; `.claude/skills/dev-build-astro/scripts/verify-archetype-intent.js`

Use a new project-root `.navigation-closure-intent.json` with `schemaVersion: 1` and `routes: [{ "route": "/path", "reason": "..." }]`. This keeps explicit exceptions auditable, keeps `_navigation-spec.json` reserved for actual navigation inventory, and lets the gate name every applied exclusion in output. `.claude/docs/canonical-data-sources.md`; `.claude/skills/dev-build-astro/kit/nonindexable-archetypes.json`

For residency resolution, do not copy the fixture function into the gate. The live docs define `related-page-routes` as resolving the consuming page's container in dropdown `groups[]` -> mega-menu `categories[]` -> `footer.columns[]` order with exact normalized-href self-exclusion, while the executable reference implementation for that behavior currently lives inside the fixture runner. `.claude/docs/canonical-data-sources.md`; `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js`

Promote that behavior into shared production script code, then make both the closure gate and canonical-data-source fixtures consume it. A natural placement is a new `scripts/lib/navigation/` helper because the helper is not composition-only: it must enumerate all internal navigation hrefs for dangling-target checks as well as identify resident route containers for orphan checks. `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js`; `.claude/skills/dev-build-astro/scripts/lib/composition/canonical-data-source.js`

For route-set sourcing, reuse the existing `extractMetaSlice(distPath)` plus `expectedRoutes(records)` path. `verify-sitemap.js` already extracts rendered HTML metadata from `dist`, and `sitemap-slice.js` already normalizes routes and separates `expected` indexable routes from `noindex` routes while skipping `/404`. `.claude/skills/dev-build-astro/scripts/verify-sitemap.js`; `.claude/skills/dev-build-astro/scripts/sitemap-slice.js`

# Recommended Direction

Implement the plan as four bounded surfaces.

1. Add shared navigation-route helpers under `.claude/skills/dev-build-astro/scripts/lib/navigation/`.
   - Export `normalizeRouteHref` using the fixture semantics: trim, drop fragments, lowercase, preserve `/`, and remove a trailing slash for non-root paths. `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js`
   - Export `collectNavigationHrefs(navigationSpec)` that returns every internal same-site path-style href from top-level `link`, top-level `cta`, dropdown group items, dropdown clickable headers when they carry internal hrefs, mega-menu category items, and footer column links. `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md`; `.claude/docs/canonical-data-sources.md`
   - Export `findNavigationContainer(navigationSpec, route)` with the documented container order: dropdown groups, mega-menu categories, then footer columns. `.claude/docs/canonical-data-sources.md`
   - Export `projectRelatedPageRoutes(navigationSpec, pageHref)` from the shared helper and update `verify-canonical-data-source-fixtures.js` to import it, so the fixture reference and new gate cannot drift. `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js`

2. Add `.claude/skills/dev-build-astro/scripts/verify-nav-closure.js` as a standalone blocking gate.
   - Read the project navigation source from the same generated shared navigation surface that typed rendering consumes after content extraction. `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md`
   - Extract built route records from `dist` through `extractMetaSlice`, classify indexable and noindex routes through `expectedRoutes(records)`, and use `normalizePathname` for route equality. `.claude/skills/dev-build-astro/scripts/verify-sitemap.js`; `.claude/skills/dev-build-astro/scripts/sitemap-slice.js`
   - Fail with `NAV_CLOSURE_ORPHAN_PAGE:<route>` for each indexable built route that is not resident in any counted navigation container and is not explicitly excluded. `.claude/docs/canonical-data-sources.md`
   - Fail with `NAV_CLOSURE_DANGLING_TARGET:<href>` for each internal navigation href that does not resolve to a built route; skip external URLs, fragments, `tel:`, and `mailto:`. `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md`
   - Print every applied explicit exclusion by route and reason so the exception path is visible in logs. `.claude/skills/dev-build-astro/scripts/verify-archetype-intent.js`

3. Add `.navigation-closure-intent.json` as the explicit exception manifest.
   - Use the `.indexability-intent.json` shape as the precedent: `schemaVersion: 1`, `routes[]`, route string, reason string. `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`; `.claude/skills/dev-build-astro/scripts/verify-archetype-intent.js`
   - Register the gate with an argument such as `--navigation-closure-intent-path .navigation-closure-intent.json`, matching the existing `archetype-intent` argument style. `.claude/skills/dev-build-astro/verification-gates.json`
   - Treat noindex routes as automatically outside the orphan set through the route classifier, not through this explicit manifest. `.claude/skills/dev-build-astro/scripts/sitemap-slice.js`

4. Register and document the contract.
   - Add a new `nav-closure` entry to `verification-gates.json` with `blocking: true`, `phases: ["development"]`, script path, project path arg, manifest arg, description, and a 15000 ms timeout unless fixture runtime proves it needs more. `.claude/skills/dev-build-astro/verification-gates.json`
   - Update `canonical-data-sources.md` to say global navigation closure is now a blocking build contract, while the existing `related-page-routes` section remains the per-section projection contract. `.claude/docs/canonical-data-sources.md`
   - Update `validation.md` with the new gate and the two operator-locked HALT codes. `.claude/docs/validation.md`
   - Update `reference-index.md` rows for the new script, shared helper, fixtures, and changed docs after implementation. `.claude/docs/reference-index.md`

# Risks

The biggest risk is accidentally creating two definitions of navigation residency. The current fixture function is the only executable implementation of `related-page-routes` container resolution, while the live production composition gate only validates declared datasets after generation. `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js`; `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`

A second risk is treating rendered anchor presence as residency. The typed nav rendering contract verifies that typed navigation renders panels and sampled hrefs, but the planning brief intentionally chose spec-level closure against the built route set, so `verify-nav-closure.js` should not scan dist anchors to infer residency. `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md`; `.claude/skills/dev-build-astro/scripts/sitemap-slice.js`

A third risk is hiding exceptions. A registry-arg-only allowlist would be hard to review as project intent, and a `_navigation-spec.json` field would mix non-navigation intent into the canonical navigation inventory. `.claude/docs/canonical-data-sources.md`; `.claude/skills/dev-build-astro/verification-gates.json`

A fourth risk is over-tightening noindex handling. The existing route classifier already removes `noindex` routes from sitemap parity, and the existing archetype-intent gate validates that manifest-listed routes truly have `noindex`; the closure gate should consume those established route semantics instead of inventing a second indexability detector. `.claude/skills/dev-build-astro/scripts/sitemap-slice.js`; `.claude/skills/dev-build-astro/scripts/verify-archetype-intent.js`

# Simpler Alternative

The simplest acceptable alternative is to implement only the standalone gate and sidecar manifest, with the shared navigation helper added in the same file first and extracted immediately after fixture coverage lands. I do not recommend it because the fixture runner already owns a reference `projectRelatedPageRoutes` implementation, and copying that logic into `verify-nav-closure.js` creates drift on the exact behavior this issue is meant to make reliable. `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js`

Do not put the explicit exclusions in `verification-gates.json`. The gate registry is the skill-level execution registry, while `.indexability-intent.json` demonstrates the project-root manifest pattern for route-specific intent. `.claude/skills/dev-build-astro/verification-gates.json`; `.claude/skills/dev-build-astro/scripts/verify-archetype-intent.js`

# Checklist

Planning decisions to carry into synthesis:

- [ ] Choose `.navigation-closure-intent.json` as the explicit indexable-non-navigable exclusion declaration.
- [ ] Keep `_navigation-spec.json` as the actual navigation inventory, not as a place to store pages that are intentionally absent from navigation.
- [ ] Promote `projectRelatedPageRoutes` semantics into a shared production navigation helper and import it from the fixture runner.
- [ ] Reuse `extractMetaSlice`, `expectedRoutes`, and `normalizePathname` for built route and indexability classification.
- [ ] Register `verify-nav-closure.js` as a standalone blocking `development` gate.
- [ ] Count every nav-spec container family named in the brief, including footer columns.
- [ ] Validate dangling internal hrefs across all counted containers and skip external, fragment-only, `tel:`, and `mailto:` hrefs.
- [ ] Auto-exempt noindex routes through the route classifier.
- [ ] Require explicit route reasons for indexable non-navigable exclusions and print applied exclusions in gate output.
- [ ] Add fixtures for orphan page fail, dangling target fail, declared exclusion pass, closed graph pass, noindex auto-exempt pass, malformed manifest fail, and shared-helper parity with the existing related-page-routes fixture.
- [ ] Update `canonical-data-sources.md`, `validation.md`, and `reference-index.md` to record the new closed-graph contract and surfaces.
- [ ] Verify existing sitemap, composition coverage, canonical data-source, and archetype-intent fixture suites still pass after the new helper and gate are wired.

## Rebuttal Addendum

Claude's position is directionally aligned with mine: the new gate should stay standalone, blocking, spec-level, and backed by an explicit project manifest rather than by stuffing intentional absences into `_navigation-spec.json`. The strongest addition in Claude's position is stale-exclusion validation: the existing `archetype-intent` gate already fails manifest rows whose routes no longer build, so the navigation-closure manifest should also fail stale rows instead of letting exemption intent rot. `.claude/skills/dev-build-astro/scripts/verify-archetype-intent.js`

I would carry that stale-exclusion idea into synthesis, but keep the manifest framed as intent, not just an allowlist. The established adjacent file is `.indexability-intent.json`, written by finalize with `schemaVersion: 1` and `routes[]` entries that include `route` and `reason`; `verify-archetype-intent.js` validates the same shape and route existence. `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`; `.claude/skills/dev-build-astro/scripts/verify-archetype-intent.js`

For that reason I still prefer `.navigation-closure-intent.json` over Claude's `.nav-closure-exclusions.json`. The name is a small thing, but the contract is not just "things to skip"; it is auditable project intent for indexable pages that deliberately do not live in navigation, and the gate should print applied exclusions with reasons. `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`; `.claude/docs/canonical-data-sources.md`

My main disagreement is with keeping the inline `projectRelatedPageRoutes` implementation as a permanent reference copy while adding a new shared library beside it. The live fixture runner currently owns the only executable version of the related-page-routes container order and self-exclusion rules, and the docs explicitly say those seven fixtures exercise an inline reference implementation rather than production Step 2.6. `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js`; `.claude/docs/canonical-data-sources.md`

A parity assertion helps, but it still leaves two bodies of logic to maintain. The lower-drift path is to promote the behavior into one importable navigation helper, then have both the new closure gate and the canonical-data-source fixture runner import it; if the fixture runner needs to preserve "reference" language, it can assert expected fixture outputs through the shared helper instead of retaining a second walk. `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js`; `.claude/docs/canonical-data-sources.md`

I also disagree with re-deriving the indexable/noindex sets independently in the new gate. `sitemap-slice.js` already exports `expectedRoutes(records)` and `normalizePathname(pathname)`, and `verify-sitemap.js` consumes those helpers after `extractMetaSlice(distPath)`; using the same exported helper does not couple the gate to `verify-sitemap.js`, it couples both gates to the existing shared route-classification primitive. `.claude/skills/dev-build-astro/scripts/sitemap-slice.js`; `.claude/skills/dev-build-astro/scripts/verify-sitemap.js`

Claude's root-route warning is worth keeping for implementation planning. The typed navigation contract includes top-level `link` and `cta` entries plus dropdown, mega-menu, and mobile inheritance, while the existing related-page-routes reference only resolves dropdown groups, mega-menu categories, and footer columns; the closure gate's "resident set" and "all internal hrefs" walk must therefore be broader than related-page-routes container resolution. `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md`; `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js`

Net synthesis recommendation: adopt Claude's stale-exclusion and root-route fixtures, keep the sidecar intent-manifest pattern, choose a single shared navigation helper rather than a helper-plus-inline-reference split, and reuse `sitemap-slice.js` route classification directly. That gives the implementation one source for navigation residency, one source for route/indexability classification, and one auditable manifest surface.

Round 2 (operator-requested rebuttal-of-rebuttal):

Claude's counter-rebuttal usefully turns the remaining disagreement into two implementation guardrails, and I would carry both into synthesis. First, if the inline `projectRelatedPageRoutes` fixture implementation is replaced by an imported shared helper, `canonical-data-sources.md` must be updated in the same change because it currently says the seven agent-mediated fixtures exercise an inline reference implementation rather than production Step 2.6. `.claude/docs/canonical-data-sources.md`; `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js`

Second, the shared helper should expose two named walks, not one widened walk reused everywhere. The existing `related-page-routes` projection is specifically the consuming page's container resolved in dropdown `groups[]` -> mega-menu `categories[]` -> `footer.columns[]` order with exact normalized-href self-exclusion, and the fixture runner currently encodes that behavior in `projectRelatedPageRoutes`; the closure gate needs a broader all-internal-href walk because typed navigation also has top-level `link`, top-level `cta`, optional dropdown `headerHref`, and mega-menu entries. `.claude/docs/canonical-data-sources.md`; `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js`; `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md`

That means the synthesis-ready helper shape is: one shared normalization primitive, one `projectRelatedPageRoutes`-equivalent export that preserves the existing projection semantics, and one closure-specific export that enumerates every internal nav href plus container/source metadata for orphan and dangling checks. This keeps Codex's single-implementation preference while satisfying Claude's warning that widening the projection walk would silently change the `related-page-routes` contract. `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js`; `.claude/docs/canonical-data-sources.md`

On the rest, Claude's counter-rebuttal confirms full convergence: `.navigation-closure-intent.json` should mirror the `.indexability-intent.json` intent-manifest shape with `schemaVersion: 1` and route/reason entries; stale manifest rows should HALT by the same built-route validation posture `verify-archetype-intent.js` uses; and the route/indexability classifier should reuse `extractMetaSlice` plus `sitemap-slice.js` exports rather than re-deriving a parallel route set. `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`; `.claude/skills/dev-build-astro/scripts/verify-archetype-intent.js`; `.claude/skills/dev-build-astro/scripts/sitemap-slice.js`; `.claude/skills/dev-build-astro/scripts/verify-sitemap.js`

My final planning position after the deeper debate: no user decision remains. Synthesis should state the gate input as the project's `_navigation-spec.json`, validated as `navigation-spec-v1`; implement the helper under `scripts/lib/navigation/`; preserve old related-page-routes semantics through a dedicated export; add the broader closure walk for top-level and nested navigation hrefs; adopt stale/malformed/nav-resident/noindex exclusion HALTs; and carry the root-route and normalization fixtures forward. `.claude/skills/dev-build-astro/scripts/lib/composition/canonical-data-source.js`; `.claude/skills/dev-build-astro/verification-gates.json`; `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md`

## Addendum Log

- 2026-07-08: Scaffold created at issue import.
- 2026-07-08: Codex independent planning position written from the planning brief and live grounding surfaces; Claude's file was not read in this pass.
- 2026-07-08: Codex rebuttal addendum written against Claude's independent planning position; Claude's rebuttal addendum was not read.
- 2026-07-08: Codex round-2 counter-rebuttal written against Claude's operator-requested rebuttal-of-rebuttal; deeper-debate exception used.
