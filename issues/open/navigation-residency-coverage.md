# Seeded Framework Issue

## User Intent Snapshot

While rebuilding a website that consumes the framework, the operator found — by manual scrub, not by any automated gate — that shipped pages could be **unreachable from the site's navigation**, and that a therapy page expected from the source content **did not exist at all**, with the build still passing green. The operator asked whether this was their own mistake or a systemic framework gap worth seeding. Diagnosis: the presence-and-reachability of a built page inside the canonical navigation inventory is not verified as a global invariant, so unreachable pages and dangling nav entries pass every existing gate.

## Observed Symptom

A routable page was generated and shipped while being absent from every navigation container. No build gate failed. The only detector was a human clicking through the live site and comparing it, by hand, against the intended page set. The symptom appeared in two shapes:

- A built page existed and was even present in a secondary directory listing, yet was not present in — or not reachably linked from — the header navigation inventory, so a visitor navigating by menu could not arrive at it.
- Conversely, the navigation model treats itself as the authoritative source of routable families, but nothing forces an authored/generated page **into** that model, so a page can be silently orphaned from navigation without any HALT.

## Expected Behavior

The build should refuse to pass — or at minimum emit a blocking, human-reviewable report — when the set of built/routable pages and the set of navigation-resident, reachably-linked pages diverge. Concretely:

- Every routable non-utility page resolves to at least one navigation container in the canonical navigation inventory (reachable, not merely present in a flat directory).
- Every navigation entry resolves to a page that actually builds.
- Divergence in either direction surfaces at build time with a named HALT, the same way canonical `dataSource` orphan/residency divergences already HALT for the narrow `related-links` case.

## Violated Framework Intent

The framework designates the navigation inventory (`navigation-spec-v1` / `_navigation-spec.json`) as a **Canonical Data Source** — the single authority pages derive their inventories and cross-links from, "instead of writer copy." Canonical-source coverage is already treated as a first-class, fail-closed concern: `verify-composition-coverage` HALTs on orphan datasets, non-resident pages, and empty canonical slices (`CANONICAL_VARIANT_UNKNOWN`, `CANONICAL_DATASET_EMPTY`), and `sitemap-shape` enforces indexable-route parity between built routes and the sitemap.

The unstated-but-implied promise of a canonical navigation authority is that the navigable graph is complete and closed: if navigation is the source of truth for how users and crawlers traverse the site, then a shipped page that no navigation container reaches contradicts that authority. That completeness is asserted **per-section, on opt-in** (only where a page declares a `dataSource`-fed `related-links` rail), never globally across the page set. The intent — navigation as authoritative, closed traversal graph — is therefore only partially enforced.

## Why This Is Framework-Owned

The framework can close this without any consumer-app internals:

- It owns the canonical navigation inventory contract and its schema (`navigation-spec-v1`).
- It owns the blocking gate registry (`dev-build-astro/verification-gates.json`) and the verifier that already computes both the built-page set (`dist/**`, route data) and the navigation-resident set (`verify-composition-coverage`, `verify-sitemap`, typed-nav rendering). The two inputs a bijection check needs are already produced by framework code; no gate consumes them together.
- The existing narrow residency HALT proves the framework already accepts residency as its responsibility — the gap is scope (per-section, opt-in) not ownership.

A consumer symptom (a specific missing/unreachable page) is only the evidence that exposed the gap; the fix lives entirely in framework gate coverage.

## Broken Systemic Contract

There is no global, build-time invariant asserting a bijection between **routable built pages** and **navigation-resident, reachably-linked pages**. Residency is enforced only for pages that opt into a canonical `dataSource` rail; page presence in navigation is otherwise unverified. As a result, two failure modes ship green:

1. **Orphaned page** — a routable page reachable by no navigation container (unreachable by menu traversal; excluded from the navigable link graph).
2. **Dangling nav target** — a navigation entry pointing to a route that does not build (only partially caught today, and only where a secondary directory happens to mirror the pages).

## Scope Of The Framework Problem

In scope (framework):

- A new blocking gate (or an extension of the existing canonical-coverage verifier) that computes the routable-page set and the navigation-resident-reachable set and HALTs on divergence, registered in the build gate registry alongside the existing canonical/sitemap gates.
- A named HALT vocabulary consistent with the existing canonical HALTs (e.g. an orphaned-page HALT and a dangling-nav-target HALT), and a Phase Contract entry so downstream phases can rely on the closed-graph guarantee.
- A reviewer affordance for legitimately non-navigable routes (utility/conversion/non-indexable archetypes already have a concept in the framework), so intentional exclusions are declared rather than silently passing.

Out of scope (see Constraints):

- Any comparison against a consumer's **external, pre-existing (non-framework) site** as a completeness oracle.
- Any content-depth / word-count-floor heuristic.

## Recommended Direction

Extend the framework's canonical-coverage verification from per-section residency to a **whole-site navigation-closure** invariant:

- Reuse the built-route enumeration that `sitemap-shape` already performs and the navigation-residency resolution that the canonical `dataSource` verifier already performs; intersect them.
- HALT when a routable, indexable, non-utility page is resolved by zero navigation containers (orphaned page), and when a navigation entry resolves to no built route (dangling target).
- Let non-navigable routes be excluded only by an explicit archetype/exclusion declaration, mirroring the existing non-indexable-archetype pattern, so the exclusion is auditable.
- Register the check in the blocking gate registry and add its Phase Contract classification so the closed-graph promise names a real enforcement layer.

Stop at diagnosis-plus-direction; the consuming framework repo's planning workflow (`consult-issue`) should design the exact HALT codes, gate placement, and exclusion-declaration surface.

## Acceptance Criteria

- A build gate exists that fails (or emits a blocking, reviewable report) when a routable, indexable, non-utility page is reachable from zero navigation containers.
- The same gate fails when a navigation entry references a route that does not build.
- Intentionally non-navigable routes pass only via an explicit, auditable exclusion declaration — not by silence.
- The gate is registered in the framework's blocking gate registry and carries a Phase Contract classification.
- Fixture coverage mirrors the existing canonical-coverage fixture pattern: orphaned-page HALT, dangling-target HALT, declared-exclusion pass, fully-closed-graph pass.

## Constraints And Exclusions

- **Exclude external-site parity.** Diffing a consumer's prior, non-framework live site against the new build is app-local tooling (a project-level check in the consumer repo, analogous to its existing directory-link check). The framework must not take a dependency on an external legacy site as a source of truth.
- **Exclude content-depth floors.** Word-count / thinness heuristics are editorial and consumer-specific; they are not a navigation-closure concern and do not belong in this framework gate.
- **No consumer file paths as contract.** The consumer symptom is evidence only; the fix and its tests live against framework fixtures and the framework gate registry.
- **Preserve intentional non-navigability.** Utility/conversion routes that are deliberately not in menus must remain shippable through an explicit exclusion, not be forced into navigation.

## Sanitized Evidence Summary

- During a website build, a routable page shipped while resolved by zero navigation containers; every existing blocking gate passed, and only a manual human scrub detected the unreachable page.
- The framework designates navigation as a canonical, authoritative inventory and already fail-closes on canonical-source orphan/residency divergence — but only per-section, where a page opts into a canonical rail. No gate asserts the whole-site invariant that the built-page set and the navigation-reachable set coincide.
- Both required inputs (built-route enumeration; navigation-residency resolution) are already computed by existing framework verifiers; no gate currently consumes them jointly to assert closure.

## Framework Context Anchors

### Skills

- `.claude/skills/dev-build-astro/verification-gates.json` — identified via `reference-index.md` as the blocking gate registry (composition coverage, sitemap-shape, archetype intent, etc.); named as the registration surface for the proposed gate. Not opened this turn.
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` — identified via `reference-index.md` as the verifier that already checks canonical `dataSource` coverage, orphan keys, and non-resident pages. Not opened this turn.
- `.claude/skills/dev-build-astro/scripts/verify-sitemap.js` — identified via `reference-index.md` as the gate computing built-route/indexable-route parity. Not opened this turn.
- `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md` — identified via `reference-index.md` as the typed-navigation render contract bound to `canonical-data-sources.md`. Not opened this turn.

### Documentation

- `.claude/docs/framework-overview.md` — opened; established the Canonical Data Source concept, the blueprint/phase/skill model, and the `framework:verify` / Phase Contracts verification surface.
- `.claude/docs/canonical-data-sources.md` — opened; established `navigation-spec-v1` as the canonical navigation inventory, the route projections derived from it, and the per-section navigation-residency HALTs (`CANONICAL_VARIANT_UNKNOWN`, `CANONICAL_DATASET_EMPTY`).
- `.claude/docs/reference-index.md` — consulted as the lookup map for the verification-gate and verifier surfaces above.

### Workflow

- None consulted this turn.

### Principles

- None consulted this turn.

### Root Artifacts

- `issues/` — seed report destination.

## Doc/Code Tensions

- `canonical-data-sources.md` presents `_navigation-spec.json` as the authoritative inventory that pages derive traversal and cross-links from, and frames navigation-residency as a fail-closed obligation — but the live HALT it documents is scoped to pages that declare a `dataSource`-fed `related-links` section. The doc's authoritative-navigation framing implies a closed, complete traversal graph, while the enforced surface only guarantees residency per opt-in section. This scope gap between the doc's implied authority and the enforced invariant is the tension this seed captures. (Grounded via the two opened docs plus reference-index descriptions of the verifier surfaces; the verifier scripts themselves were not opened this turn, so the precise per-script boundary is asserted from the index, not from source.)
