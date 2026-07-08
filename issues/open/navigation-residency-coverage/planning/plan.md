# Planning Brief

Seed: `issues/open/navigation-residency-coverage.md`
Issue root: `issues/open/navigation-residency-coverage/`

## User Intent Snapshot

Requested change: Add a global, build-time navigation-closure invariant to the framework: every routable, indexable, non-utility page must be resident in (reachable from) the canonical navigation inventory, and every navigation entry must resolve to a route that actually builds.
Outcome sought: Orphaned pages and dangling navigation targets HALT the build with named, reviewable failures instead of shipping green and being caught only by a human clicking through the live site.
Why this matters now: A consumer website shipped a routable page that no navigation container reached, and a page expected from source content was missing entirely — every existing blocking gate passed. The only detector was manual scrubbing.
Constraints and exclusions: No external-site parity oracle; no content-depth/word-count heuristics; no consumer file paths as contract; intentionally non-navigable routes stay shippable via explicit, auditable exclusion.
Decision trigger: Operator locked (grill round 1): residency counts all nav-spec containers including footer columns; closure is enforced spec-level against the built dist route set; noindex routes are auto-exempt with a new explicit exclusion declaration for indexable-but-non-navigable pages; dangling-target validation covers all internal hrefs in all containers; the check is a new standalone blocking gate; blocking from day one; HALT codes are `NAV_CLOSURE_ORPHAN_PAGE` and `NAV_CLOSURE_DANGLING_TARGET`. Consultants settle the remaining fork (exclusion-declaration location and gate internals); implementation follows once the synthesis is approved.

## Observed Symptom

A routable page was generated and shipped while resolved by zero navigation containers. No build gate failed; a human manual scrub was the only detector. Two shapes:

- A built page existed (even present in a secondary directory listing) but was not present in — or not reachably linked from — the header navigation inventory, so menu traversal could not arrive at it.
- The navigation model (`_navigation-spec.json`, `$schema: navigation-spec-v1`) treats itself as the authoritative source of routable families, but nothing forces an authored/generated page **into** that model, so a page can be silently orphaned from navigation without any HALT.

## Expected Behavior

The build refuses to pass when the routable-built-page set and the navigation-resident set diverge. Closure is asserted spec-level: `_navigation-spec.json` entries are compared against the built dist route set (the meta-slice enumeration `verify-sitemap.js` already uses), not via a dist-HTML anchor scan — typed-nav rendering contracts already guarantee spec entries render as links.

- Every routable, indexable, non-excluded page resolves to at least one navigation container in the canonical navigation inventory; residency counts every container kind — header links, CTAs, dropdown `groups[]`, mega-menu `categories[]`, and `footer.columns[]` — matching the existing `related-page-routes` container-resolution order.
- Every internal (same-site, path-style) navigation href in any container resolves to a page that actually builds; external URLs, anchors, `tel:`, and `mailto:` entries are skipped.
- Divergence surfaces at build time as `NAV_CLOSURE_ORPHAN_PAGE:<route>` and `NAV_CLOSURE_DANGLING_TARGET:<href>`, following the `FINDING:detail` style of the `SITEMAP_*` codes.
- Routes stamped noindex through the existing archetype manifest are automatically exempt from the orphan check; indexable-but-intentionally-non-navigable pages pass only through a new explicit, auditable exclusion declaration.

## Violated Framework Intent

`.claude/docs/canonical-data-sources.md` designates `navigation-spec-v1` / `_navigation-spec.json` as a Canonical Data Source — the single authority pages derive inventories and cross-links from. Canonical-source coverage is already fail-closed per-section (`verify-composition-coverage.js` HALTs on orphan datasets, non-resident pages via the `related-page-routes` projection, and empty canonical slices), and `sitemap-shape` enforces indexable-route parity between built routes and the sitemap. The implied promise of a canonical navigation authority — a complete, closed traversal graph — is enforced only per-section, on opt-in, never globally across the page set.

## Scope

In scope (framework):

- A new standalone blocking gate script (working name `scripts/verify-nav-closure.js`) that computes the routable-page set and the navigation-resident set and HALTs on divergence, registered as its own `blocking: true` entry in `.claude/skills/dev-build-astro/verification-gates.json` alongside the existing canonical/sitemap gates — not an extension of `verify-composition-coverage.js`.
- The HALT vocabulary `NAV_CLOSURE_ORPHAN_PAGE` and `NAV_CLOSURE_DANGLING_TARGET`.
- A Phase Contract entry so downstream phases can rely on the closed-graph guarantee.
- An explicit, auditable exclusion affordance for legitimately non-navigable routes, mirroring the existing non-indexable-archetype pattern (`kit/nonindexable-archetypes.json`, `.indexability-intent.json`, `archetype-intent` gate).
- Fixture coverage mirroring the existing canonical-coverage fixture pattern.

## Non-Goals

- External-site parity: diffing a consumer's prior, non-framework live site against the new build is app-local tooling; the framework takes no dependency on a legacy site as truth.
- Content-depth floors: word-count/thinness heuristics are editorial and consumer-specific.
- Consumer file paths as contract: the consumer symptom is evidence only; fix and tests live against framework fixtures and the framework gate registry.
- Forcing utility/conversion routes into navigation: they remain shippable through explicit exclusion.

## Deliverables

- Gate script (placement per Decision Framing) computing both sets and asserting closure.
- Registration entry in `verification-gates.json` with `blocking: true`.
- HALT vocabulary + Phase Contract classification documented on the canonical-data-sources / validation doc surfaces.
- Exclusion-declaration surface for intentionally non-navigable routes.
- Fixture corpus: orphaned-page HALT, dangling-target HALT, declared-exclusion pass, fully-closed-graph pass.

## Inputs Reviewed

- Seed report: `issues/open/navigation-residency-coverage.md` (imported; also recorded as `seed_path` in `state.yaml`).
- `.claude/docs/reference-index.md` (Skills section rows for dev-build-astro gates and verifiers).
- `.claude/skills/dev-build-astro/verification-gates.json` (live).
- `.claude/skills/dev-build-astro/scripts/verify-sitemap.js` (live, route-enumeration slice).
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` (live, orphan/canonical slices).
- `.claude/skills/dev-build-astro/scripts/lib/composition/canonical-data-source.js` (live).
- `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js` (live, `projectRelatedPageRoutes` reference implementation and non-resident fixture).
- `.claude/skills/dev-build-astro/kit/nonindexable-archetypes.json` (live).
- `.claude/docs/canonical-data-sources.md` (projection table, residency semantics, fixture inventory).

## Findings

- `verification-gates.json` is confirmed as the blocking gate registry; every gate is a standalone script with `${project_path}`-style args and a 15–30s timeout. A new closure gate fits this pattern directly.
- Built-route enumeration exists in production script code: `verify-sitemap.js` derives `expected` and `noindex` route sets from `extractMetaSlice(distPath)` over `dist/**/*.html`. This is the routable-page-set input.
- Navigation-residency resolution does **not** exist as shared production script code. `projectRelatedPageRoutes(navigationSpec, pageHref)` — container resolution order dropdown `groups[]` → mega-menu `categories[]` → `footer.columns[]`, with normalized-href self-exclusion — lives only as an inline reference implementation inside the fixture runner `verify-canonical-data-source-fixtures.js`; production projection is an agent-mediated content-extraction step (Step 2.6). A closure gate needs this resolution promoted to (or reimplemented as) real script code.
- The per-section residency HALT is real but opt-in: a page is checked for navigation residency only when it declares a `dataSource`-fed `related-page-routes` rail; non-resident then HALTs as `CANONICAL_VARIANT_UNKNOWN`.
- The non-navigable-route concept already exists: `kit/nonindexable-archetypes.json` (terminal-segment-exact match: `thank-you`, `confirmation`, `order-received`, `order-confirmation`, `search`, `search-results`) drives noindex stamping via page-assembly finalize, recorded in `.indexability-intent.json` and enforced by the `archetype-intent` gate. This is the natural seam for exempting utility routes from the orphan check.
- `verify-sitemap.js` already excludes `noindex` routes from sitemap parity, so "indexable" is an established, machine-readable predicate over dist output (robots meta via meta-slice).

## Decision Framing

Settled by operator (grill round 1, not to be re-opened): residency = all nav-spec containers including footer columns; enforcement = spec-level against the built dist route set; exclusions = noindex auto-exempt plus a new explicit declaration for indexable non-navigable pages; dangling-target check = all internal hrefs in all containers, skipping external/anchor/tel/mailto; placement = new standalone blocking gate script; posture = blocking from day one; HALT codes = `NAV_CLOSURE_ORPHAN_PAGE` / `NAV_CLOSURE_DANGLING_TARGET`.

Open forks for the consultant round:

1. **Exclusion-declaration location** — where does the explicit indexable-non-navigable declaration live: a field inside `_navigation-spec.json` itself, a sidecar manifest (mirroring `.indexability-intent.json`), or an entry in the gate's registry args? Must be auditable and named in gate output.
2. **Residency-resolution code sharing** — how the `projectRelatedPageRoutes` container-resolution semantics get promoted into shared production code without desyncing the fixture-runner reference implementation.
3. **Route-set sourcing** — whether the gate re-runs meta-slice extraction itself or shares/reuses the enumeration slice with `verify-sitemap.js` (e.g. via a shared lib like `sitemap-slice.js`).

## Detailed Checklist

### Workstream A — Residency resolution as production code
- [ ] Promote `projectRelatedPageRoutes`-equivalent container-resolution logic out of the fixture runner into a shared script library consumable by the closure gate (single-sourced with the fixture reference implementation).
- [ ] Define href normalization rules identical to the existing self-exclusion normalization.
- [ ] Handle all `navigation-spec-v1` entry kinds: plain links, CTAs, dropdown `groups[]`, mega-menu `categories[]`, `footer.columns[]`.

### Workstream B — Closure gate (`scripts/verify-nav-closure.js`, standalone)
- [ ] Compute routable-page set (reuse/share the meta-slice route enumeration used by `verify-sitemap.js`; sourcing approach is open fork 3).
- [ ] Compute navigation-resident set from `_navigation-spec.json` across all container kinds including `footer.columns[]`.
- [ ] Emit `NAV_CLOSURE_ORPHAN_PAGE:<route>` for each routable, indexable, non-excluded page resolved by zero containers.
- [ ] Emit `NAV_CLOSURE_DANGLING_TARGET:<href>` for each internal nav href with no built route; skip external URLs, fragment anchors, `tel:`, `mailto:`.
- [ ] Auto-exempt routes carrying robots noindex in dist (consistent with `verify-sitemap.js` noindex handling).
- [ ] Register in `verification-gates.json` as a new `blocking: true` gate with description and timeout, following the sibling gate shape.

### Workstream C — Exclusion affordance
- [ ] Implement the explicit declaration surface for intentionally non-navigable, indexable routes (location is open fork 1).
- [ ] Name every applied exclusion in gate output so exclusions are auditable, never silent.

### Workstream D — Contracts and docs
- [ ] Add HALT codes to the canonical HALT vocabulary documentation.
- [ ] Add the Phase Contract classification for the closed-graph guarantee.
- [ ] Update `reference-index.md` rows for the new/changed surfaces at merge time.

### Workstream E — Fixtures and verification
- [ ] Fixture: orphaned-page HALT.
- [ ] Fixture: dangling-nav-target HALT.
- [ ] Fixture: declared-exclusion pass.
- [ ] Fixture: fully-closed-graph pass.
- [ ] Regression: existing `sitemap-shape`, `composition-coverage`, `archetype-intent` fixtures still pass.
- [ ] `bun run hooks:typecheck` / existing verify entry points remain green.

## Acceptance Criteria

- A new standalone blocking gate fails with `NAV_CLOSURE_ORPHAN_PAGE:<route>` when a routable, indexable, non-excluded page is resident in zero navigation containers (all container kinds counted, footer included).
- The same gate fails with `NAV_CLOSURE_DANGLING_TARGET:<href>` when an internal navigation href in any container references a route that does not build; external/anchor/tel/mailto entries never trigger it.
- Closure is asserted spec-level (`_navigation-spec.json` vs built dist route set); no dist-HTML anchor scanning.
- Noindex-stamped routes pass the orphan check automatically; indexable non-navigable routes pass only via the explicit exclusion declaration, and every applied exclusion is named in gate output.
- The gate is registered `blocking: true` in `verification-gates.json` from day one and carries a Phase Contract classification.
- Fixture coverage mirrors the existing canonical-coverage fixture pattern: orphaned-page HALT, dangling-target HALT, declared-exclusion pass, fully-closed-graph pass.

## Done Means

A framework build with an unreachable shipped page or a dead navigation entry HALTs with a named finding, and deliberately non-navigable routes ship only through a declared, auditable exclusion.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup map used to narrow the verifier and gate surfaces (Skills section consulted; remainder not needed for this issue).
- `.claude/skills/dev-build-astro/verification-gates.json` - blocking gate registry; registration surface and gate-shape pattern.
- `.claude/skills/dev-build-astro/scripts/verify-sitemap.js` - built-route/indexable-route enumeration the closure gate can reuse.
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` - existing canonical-coverage and orphan HALT owner.
- `.claude/skills/dev-build-astro/scripts/lib/composition/canonical-data-source.js` - canonical dataSource validation (`navigation-spec-v1` literal).
- `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js` - `projectRelatedPageRoutes` reference implementation; non-resident → `CANONICAL_VARIANT_UNKNOWN` semantics.
- `.claude/skills/dev-build-astro/kit/nonindexable-archetypes.json` - existing utility-route exclusion concept.
- `.claude/docs/canonical-data-sources.md` - vocabulary source for canonical data sources, projections, and residency semantics.

## Doc/Code Tensions

- Seed claim "the two inputs a bijection check needs are already produced by framework code" is only half-true on the live surface: built-route enumeration is production script code (`verify-sitemap.js` via meta-slice), but navigation-residency resolution exists in script form only as the inline reference implementation `projectRelatedPageRoutes` inside `verify-canonical-data-source-fixtures.js` — production projection is an agent-mediated extraction step per `canonical-data-sources.md`. The closure gate must promote that resolution into shared production code, not merely "intersect" two existing outputs. (diverged, recorded)
- `canonical-data-sources.md` frames navigation as the authoritative traversal inventory while the enforced surface is per-section opt-in residency — this is the scope gap the seed captures; confirmed against `verify-canonical-data-source-fixtures.js` non-resident fixture semantics. (confirmed)
- `reference-index.md` rows for `verification-gates.json`, `verify-sitemap.js`, and `verify-composition-coverage.js` spot-checked against the live files this pass; no drift observed.

## Addendum Log

- 2026-07-08: Issue imported from seed `issues/open/navigation-residency-coverage.md` via consult-issue portable-seed import flow; planning grill pass requested by operator.
- 2026-07-08: Grill round 1 — operator locked residency scope, spec-level enforcement, dual exclusion surface, all-container dangling check, standalone gate placement, day-one blocking, and NAV_CLOSURE_* HALT codes.
