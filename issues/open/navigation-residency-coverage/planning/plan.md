# Planning Brief

Seed: `issues/open/navigation-residency-coverage.md`
Issue root: `issues/open/navigation-residency-coverage/`

## User Intent Snapshot

Requested change: Add a global, build-time navigation-closure invariant to the framework: every routable, indexable, non-utility page must be resident in (reachable from) the canonical navigation inventory, and every navigation entry must resolve to a route that actually builds.
Outcome sought: Orphaned pages and dangling navigation targets HALT the build with named, reviewable failures instead of shipping green and being caught only by a human clicking through the live site.
Why this matters now: A consumer website shipped a routable page that no navigation container reached, and a page expected from source content was missing entirely — every existing blocking gate passed. The only detector was manual scrubbing.
Constraints and exclusions: No external-site parity oracle; no content-depth/word-count heuristics; no consumer file paths as contract; intentionally non-navigable routes stay shippable via explicit, auditable exclusion.
Decision trigger: Operator locked (grill round 1): residency counts all nav-spec containers including footer columns; closure is enforced spec-level against the built dist route set; noindex routes are auto-exempt with a new explicit exclusion declaration for indexable-but-non-navigable pages; dangling-target validation covers all internal hrefs in all containers; the check is a new standalone blocking gate; blocking from day one; HALT codes are `NAV_CLOSURE_ORPHAN_PAGE` and `NAV_CLOSURE_DANGLING_TARGET`. The consultant round (two positions, two rebuttals, one operator-requested deeper round) resolved all remaining forks; this brief is the synthesized decision awaiting approval to advance to implementation planning.

## Observed Symptom

A routable page was generated and shipped while resolved by zero navigation containers. No build gate failed; a human manual scrub was the only detector. Two shapes:

- A built page existed (even present in a secondary directory listing) but was not present in — or not reachably linked from — the header navigation inventory, so menu traversal could not arrive at it.
- The navigation model (`_navigation-spec.json`, `$schema: navigation-spec-v1`) treats itself as the authoritative source of routable families, but nothing forces an authored/generated page **into** that model, so a page can be silently orphaned from navigation without any HALT.

## Expected Behavior

The build refuses to pass when the routable-built-page set and the navigation-resident set diverge. Closure is asserted spec-level: the project's `_navigation-spec.json` (validated as `navigation-spec-v1`) is compared against the built dist route set (the meta-slice enumeration `verify-sitemap.js` already uses), not via a dist-HTML anchor scan — typed-nav rendering contracts already guarantee spec entries render as links.

- Every routable, indexable, non-excluded page resolves to at least one navigation entry in the canonical navigation inventory; residency counts every entry kind — top-level `link` and `cta` anchors, dropdown `groups[]` items and clickable group `headerHref`s, mega-menu `categories[]` items, and `footer.columns[]` links. Mobile navigation inherits `desktop.items` at spec level, so no separate mobile walk is needed.
- Every internal (same-site, path-style) navigation href in any container resolves to a page that actually builds; external URLs, fragment anchors, `tel:`, and `mailto:` entries are skipped.
- Divergence surfaces at build time as `NAV_CLOSURE_ORPHAN_PAGE:<route>` and `NAV_CLOSURE_DANGLING_TARGET:<href>`, following the `FINDING:detail` style of the `SITEMAP_*` codes.
- Routes carrying robots noindex in dist are automatically exempt from the orphan check; indexable-but-intentionally-non-navigable pages pass only through the explicit `.navigation-closure-intent.json` declaration, and every applied exclusion is named (route + reason) in gate output.

## Violated Framework Intent

`.claude/docs/canonical-data-sources.md` designates `navigation-spec-v1` / `_navigation-spec.json` as a Canonical Data Source — the single authority pages derive inventories and cross-links from. Canonical-source coverage is already fail-closed per-section (`verify-composition-coverage.js` HALTs on orphan datasets, non-resident pages via the `related-page-routes` projection, and empty canonical slices), and `sitemap-shape` enforces indexable-route parity between built routes and the sitemap. The implied promise of a canonical navigation authority — a complete, closed traversal graph — is enforced only per-section, on opt-in, never globally across the page set.

## Scope

In scope (framework):

- A new standalone blocking gate script `scripts/verify-nav-closure.js` (dev-build-astro skill) that computes the routable-page set and the navigation-resident set and HALTs on divergence, registered as its own `blocking: true` entry in `.claude/skills/dev-build-astro/verification-gates.json` alongside the existing canonical/sitemap gates — not an extension of `verify-composition-coverage.js`.
- A shared navigation helper module under `.claude/skills/dev-build-astro/scripts/lib/navigation/` that becomes the single executable owner of navigation-spec walking and href normalization, imported by both the closure gate and the canonical-data-source fixture runner.
- The HALT vocabulary `NAV_CLOSURE_ORPHAN_PAGE` and `NAV_CLOSURE_DANGLING_TARGET`, plus manifest-integrity HALTs for stale or malformed exclusion declarations.
- A Phase Contract entry so downstream phases can rely on the closed-graph guarantee.
- The explicit, auditable exclusion manifest `.navigation-closure-intent.json` for legitimately non-navigable indexable routes, mirroring the `.indexability-intent.json` pattern.
- Fixture coverage mirroring the existing canonical-coverage fixture pattern.
- Doc updates in the same change: `canonical-data-sources.md` (global closure contract; removal of the now-false "inline reference implementation" sentence), `validation.md` (gate + HALT codes), `reference-index.md` rows at merge time.

## Non-Goals

- External-site parity: diffing a consumer's prior, non-framework live site against the new build is app-local tooling; the framework takes no dependency on a legacy site as truth.
- Content-depth floors: word-count/thinness heuristics are editorial and consumer-specific.
- Consumer file paths as contract: the consumer symptom is evidence only; fix and tests live against framework fixtures and the framework gate registry.
- Forcing utility/conversion routes into navigation: they remain shippable through explicit exclusion.
- Widening `related-page-routes` projection semantics: the existing three-container resolution contract must survive the code promotion byte-for-byte; the broader closure walk is a separate, closure-only predicate.

## Deliverables

- `scripts/lib/navigation/` shared helper: one href-normalization primitive; a `projectRelatedPageRoutes`-equivalent export preserving the existing three-container projection semantics; a closure-specific export enumerating every internal nav href with container/source metadata.
- `scripts/verify-nav-closure.js` standalone gate consuming the helper plus `extractMetaSlice` and the `sitemap-slice.js` route classifiers.
- `.navigation-closure-intent.json` manifest contract (`schemaVersion: 1`, `routes: [{route, reason}]`) with gate arg `--navigation-closure-intent-path`.
- Registration entry `nav-closure` in `verification-gates.json` with `blocking: true`, `phases: ["development"]`, `${project_path}` args, 15s timeout (sibling-shaped).
- Fixture runner update: `verify-canonical-data-source-fixtures.js` imports the shared projection export; inline copy removed.
- HALT vocabulary + Phase Contract classification documented; doc surfaces updated as scoped above.
- Fixture corpus: orphaned-page HALT, dangling-target HALT, declared-exclusion pass, fully-closed-graph pass, noindex-auto-exempt pass, trailing-slash normalization pass, stale-exclusion HALT, malformed-manifest HALT, root-route case.

## Inputs Reviewed

- Seed report: `issues/open/navigation-residency-coverage.md` (imported; also recorded as `seed_path` in `state.yaml`).
- Consultant round: `planning/claude.md` and `planning/codex.md` — independent positions, one rebuttal each, and one operator-requested round-2 counter-rebuttal each.
- `.claude/docs/reference-index.md` (Skills section rows for dev-build-astro gates and verifiers).
- `.claude/skills/dev-build-astro/verification-gates.json` (live).
- `.claude/skills/dev-build-astro/scripts/verify-sitemap.js` and `scripts/sitemap-slice.js` (live; route enumeration and classification exports).
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` (live, orphan/canonical slices).
- `.claude/skills/dev-build-astro/scripts/lib/composition/canonical-data-source.js` (live).
- `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js` (live, `projectRelatedPageRoutes` reference implementation).
- `.claude/skills/dev-build-astro/scripts/verify-archetype-intent.js` and `kit/nonindexable-archetypes.json` (live; intent-manifest precedent).
- `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md` (live; nav entry kinds and mobile inheritance).
- `.claude/docs/canonical-data-sources.md` (projection table, residency semantics, fixture inventory).

## Findings

- `verification-gates.json` is confirmed as the blocking gate registry; every gate is a standalone script with `${project_path}`-style args and a 15–30s timeout. A new closure gate fits this pattern directly.
- Built-route enumeration and indexability classification exist as shared production code: `extractMetaSlice(distPath)` (shared meta-slice library) plus `sitemap-slice.js` exports `expectedRoutes(records)` and `normalizePathname(pathname)`, consumed today by `verify-sitemap.js`. The closure gate reuses these exports; nothing needs extraction.
- Navigation-residency resolution does **not** exist as shared production script code. `projectRelatedPageRoutes(navigationSpec, pageHref)` — container resolution order dropdown `groups[]` → mega-menu `categories[]` → `footer.columns[]`, with normalized-href self-exclusion — lives only as an inline reference implementation inside the fixture runner `verify-canonical-data-source-fixtures.js`; production projection is an agent-mediated content-extraction step (Step 2.6). Promoting this into one importable helper is the core engineering of the issue.
- The typed-nav contract defines more entry kinds than the projection walks: top-level `link` and `cta` anchors, optional clickable dropdown group `headerHref`, mega-menu `categories[]`, `footer.columns[]`; `mobile.items: "inherit"` reuses `desktop.items`, so spec-level closure needs no separate mobile pass. The closure walk is therefore strictly broader than the projection walk and the two must remain distinct exports.
- The non-navigable-route concept already exists: `kit/nonindexable-archetypes.json` drives noindex stamping via page-assembly finalize, recorded in `.indexability-intent.json` and enforced by the `archetype-intent` gate, which also validates that manifest rows correspond to built routes — the precedent for both the exclusion manifest shape and its staleness posture.
- The per-section residency HALT is real but opt-in: a page is checked for navigation residency only when it declares a `dataSource`-fed `related-page-routes` rail; non-resident then HALTs as `CANONICAL_VARIANT_UNKNOWN`.

## Decision

All forks are resolved; no user choice remains. The consultant round converged from both directions (each side independently conceded the same points in rebuttal), and the round-2 exchange turned the last disagreement into two implementation guardrails.

1. **Exclusion declaration: project-root sidecar manifest `.navigation-closure-intent.json`** (Codex naming, unanimous mechanism). Shape mirrors `.indexability-intent.json`: `schemaVersion: 1`, `routes: [{route, reason}]` with `reason` required. Passed to the gate as `--navigation-closure-intent-path`. Rejected alternatives: a field inside `_navigation-spec.json` (would bump the `navigation-spec-v1` schema pinned in `canonical-data-source.js` for a concern that is not navigation inventory) and gate-registry args (not reviewable as project intent). Manifest integrity is enforced (Claude addition, adopted by Codex): HALT on malformed manifest and on stale rows — an excluded route that no longer builds, that has become nav-resident, or that has become noindex.
2. **Residency resolution: one shared helper under `scripts/lib/navigation/`, two named walks** (Codex single-implementation, guarded by Claude's non-conflation condition). Exports: (a) the shared href-normalization primitive; (b) a `projectRelatedPageRoutes`-equivalent preserving the existing three-container projection semantics byte-for-byte — `verify-canonical-data-source-fixtures.js` imports it and drops its inline copy; (c) a closure-specific walk enumerating every internal nav href (top-level `link`, `cta`, dropdown items and `headerHref`, mega-menu items, footer columns) with container/source metadata, used only by the closure gate. The `canonical-data-sources.md` sentence describing the fixtures as exercising an inline reference implementation is updated in the same change.
3. **Route-set sourcing: reuse the existing shared primitives directly** (Codex formulation, Claude conceded after live verification). The gate calls `extractMetaSlice(distPath)` and classifies via the `sitemap-slice.js` exports `expectedRoutes(records)` and `normalizePathname(pathname)`. No code is extracted from or coupled to `verify-sitemap.js`; both gates depend on the same shared primitive.
4. **Gate input pinned**: the gate reads the project's `_navigation-spec.json` and validates it as `navigation-spec-v1` via the shared helper — not any derived rendering artifact.
5. **Gate mechanics**: id `nav-closure`, script `scripts/verify-nav-closure.js`, `blocking: true`, `phases: ["development"]`, `${project_path}` + manifest-path args, 15000 ms timeout unless fixture runtime proves otherwise. Orphan predicate per built route: indexable (no robots noindex per meta-slice) ∧ not declared in the intent manifest ∧ resolved by zero nav entries → `NAV_CLOSURE_ORPHAN_PAGE:<route>`. Dangling predicate per nav entry: internal path-style href (skip absolute-external, fragment, `tel:`, `mailto:`) ∧ no built route after normalization → `NAV_CLOSURE_DANGLING_TARGET:<href>`.

Deferred to implementation planning (not a planning fork): exact handling of the root route `/` (resident via any nav href resolving to `/`, e.g. the logo link, versus explicit spec-walk exemption) — must be settled there and covered by the root-route fixture.

## Detailed Checklist

### Workstream A — Shared navigation helper (`scripts/lib/navigation/`)
- [ ] Href-normalization primitive shared by both walks (trailing-slash folding for non-root paths, fragment dropping), consistent with the fixture runner's existing self-exclusion normalization and the `sitemap-slice.js` pathname posture.
- [ ] `projectRelatedPageRoutes`-equivalent export: three-container order (dropdown `groups[]` → mega-menu `categories[]` → `footer.columns[]`) and normalized-href self-exclusion preserved exactly.
- [ ] Closure walk export: every internal nav href across top-level `link`, `cta`, dropdown `groups[]` items and clickable `headerHref`, mega-menu `categories[]` items, `footer.columns[]` links, each with container/source metadata.
- [ ] Nav-spec loading + `navigation-spec-v1` validation entry point used by the gate.
- [ ] `verify-canonical-data-source-fixtures.js` imports the projection export; inline `projectRelatedPageRoutes` removed; the seven existing agent-mediated fixtures pass unchanged.

### Workstream B — Closure gate (`scripts/verify-nav-closure.js`, standalone)
- [ ] Route enumeration via `extractMetaSlice(distPath)`; indexable/noindex classification via `expectedRoutes(records)`; route equality via `normalizePathname`.
- [ ] Navigation input: project `_navigation-spec.json`, schema-validated through the shared helper.
- [ ] Emit `NAV_CLOSURE_ORPHAN_PAGE:<route>` per routable, indexable, non-declared page resolved by zero nav entries.
- [ ] Emit `NAV_CLOSURE_DANGLING_TARGET:<href>` per internal nav href with no built route; skip external URLs, fragment anchors, `tel:`, `mailto:`.
- [ ] Noindex auto-exemption consistent with `verify-sitemap.js` noindex handling.
- [ ] Register `nav-closure` in `verification-gates.json`: `blocking: true`, `phases: ["development"]`, description, args (`${project_path}`, `--navigation-closure-intent-path`), 15000 ms timeout.

### Workstream C — Exclusion manifest (`.navigation-closure-intent.json`)
- [ ] Contract: `schemaVersion: 1`, `routes: [{route, reason}]`, `reason` required per row.
- [ ] Gate consumes via `--navigation-closure-intent-path`; every applied exclusion printed with route and reason.
- [ ] HALT on malformed manifest (schema mismatch, missing reason).
- [ ] HALT on stale rows: declared route not built, nav-resident, or noindex.

### Workstream D — Contracts and docs
- [ ] `NAV_CLOSURE_*` HALT codes added to the canonical HALT vocabulary documentation (`validation.md`).
- [ ] Phase Contract classification for the closed-graph guarantee.
- [ ] `canonical-data-sources.md`: global closure documented as a blocking build contract; the "fixtures exercise an inline reference implementation" sentence rewritten to reflect the shared-helper import in the same change.
- [ ] `reference-index.md` rows for the new script, helper, fixtures, and changed docs at merge time.

### Workstream E — Fixtures and verification
- [ ] Fixture: orphaned-page HALT.
- [ ] Fixture: dangling-nav-target HALT.
- [ ] Fixture: declared-exclusion pass (exclusion named in output).
- [ ] Fixture: fully-closed-graph pass.
- [ ] Fixture: noindex-auto-exempt pass.
- [ ] Fixture: trailing-slash href-normalization pass.
- [ ] Fixture: stale-exclusion HALT.
- [ ] Fixture: malformed-manifest HALT.
- [ ] Fixture: root-route case (per the implementation-planning decision).
- [ ] Regression: seven existing canonical-data-source fixtures pass through the imported shared projection; `sitemap-shape`, `composition-coverage`, `archetype-intent` fixture runners stay green.
- [ ] `bun run hooks:typecheck` / existing verify entry points remain green.

## Acceptance Criteria

- A new standalone blocking gate fails with `NAV_CLOSURE_ORPHAN_PAGE:<route>` when a routable, indexable, non-declared page is resident in zero navigation entries (all entry kinds counted: top-level links, CTAs, dropdown items and clickable headers, mega-menu items, footer columns).
- The same gate fails with `NAV_CLOSURE_DANGLING_TARGET:<href>` when an internal navigation href in any container references a route that does not build; external/anchor/tel/mailto entries never trigger it.
- Closure is asserted spec-level (project `_navigation-spec.json`, validated as `navigation-spec-v1`, vs the built dist route set via meta-slice); no dist-HTML anchor scanning.
- Noindex-stamped routes pass the orphan check automatically; indexable non-navigable routes pass only via `.navigation-closure-intent.json` rows carrying a reason, and every applied exclusion is named in gate output.
- Stale or malformed manifest rows HALT the gate; exclusions cannot rot silently.
- Exactly one executable implementation of navigation-spec walking exists after the change (the shared helper); the fixture runner imports the projection export and the existing seven fixtures pass unchanged; `related-page-routes` projection semantics are unwidened.
- The gate is registered `blocking: true` in `verification-gates.json` from day one and carries a Phase Contract classification.
- Fixture coverage includes all nine cases listed in Workstream E.

## Done Means

A framework build with an unreachable shipped page or a dead navigation entry HALTs with a named finding, deliberately non-navigable routes ship only through a declared, auditable exclusion, and navigation-spec walking has exactly one production-code owner.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup map used to narrow the verifier and gate surfaces (Skills section consulted; remainder not needed for this issue).
- `.claude/skills/dev-build-astro/verification-gates.json` - blocking gate registry; registration surface and gate-shape pattern.
- `.claude/skills/dev-build-astro/scripts/verify-sitemap.js` - consumer of the shared route enumeration/classification the closure gate reuses.
- `.claude/skills/dev-build-astro/scripts/sitemap-slice.js` - exports `expectedRoutes` and `normalizePathname`; the shared route-classification primitive.
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` - existing canonical-coverage and orphan HALT owner.
- `.claude/skills/dev-build-astro/scripts/lib/composition/canonical-data-source.js` - canonical dataSource validation (`navigation-spec-v1` literal); placement precedent for `lib/` domain folders.
- `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js` - `projectRelatedPageRoutes` reference implementation slated for promotion; non-resident → `CANONICAL_VARIANT_UNKNOWN` semantics.
- `.claude/skills/dev-build-astro/scripts/verify-archetype-intent.js` - intent-manifest gate precedent (manifest arg, built-route staleness posture).
- `.claude/skills/dev-build-astro/kit/nonindexable-archetypes.json` - existing utility-route exclusion concept.
- `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md` - nav entry kinds (`link`, `cta`, `headerHref`, categories, footer) and mobile `inherit` contract.
- `.claude/docs/canonical-data-sources.md` - vocabulary source for canonical data sources, projections, and residency semantics; doc surface updated by this issue.

## Doc/Code Tensions

- Seed claim "the two inputs a bijection check needs are already produced by framework code" is only half-true on the live surface: built-route enumeration/classification is shared production code (`extractMetaSlice` + `sitemap-slice.js` exports), but navigation-residency resolution exists in script form only as the inline reference implementation `projectRelatedPageRoutes` inside `verify-canonical-data-source-fixtures.js` — production projection is an agent-mediated extraction step per `canonical-data-sources.md`. The decision promotes that resolution into the shared helper. (diverged, recorded; resolved by Decision 2)
- `canonical-data-sources.md` states the seven agent-mediated fixtures exercise an inline reference implementation; Decision 2 makes that sentence false once the fixture runner imports the shared helper, so the doc is updated in the same change. (tension pre-registered; Workstream D item)
- `canonical-data-sources.md` frames navigation as the authoritative traversal inventory while the enforced surface is per-section opt-in residency — the scope gap the seed captures; confirmed against `verify-canonical-data-source-fixtures.js` non-resident fixture semantics. (confirmed)
- `reference-index.md` rows for `verification-gates.json`, `verify-sitemap.js`, and `verify-composition-coverage.js` spot-checked against the live files during the planning passes; no drift observed.

## Addendum Log

- 2026-07-08: Issue imported from seed `issues/open/navigation-residency-coverage.md` via consult-issue portable-seed import flow; planning grill pass requested by operator.
- 2026-07-08: Grill round 1 — operator locked residency scope, spec-level enforcement, dual exclusion surface, all-container dangling check, standalone gate placement, day-one blocking, and NAV_CLOSURE_* HALT codes.
- 2026-07-08: Planning synthesis — both independent positions, both rebuttals, and both operator-requested round-2 counter-rebuttals merged; all three open forks resolved (intent-manifest sidecar with staleness HALTs, single shared navigation helper with two named walks, direct reuse of meta-slice + sitemap-slice classifiers); root-route handling deferred to implementation planning.
