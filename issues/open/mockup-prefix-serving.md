# Seeded Issue Series

## User Intent Snapshot

Mockups are reviewed on the Lens mockup host, where each client build is served under a path prefix (`/<client_slug>/`). The operator wants a prefix-served mockup to behave like the real site: every internal navigation renders fully styled, and every asset URL — static or JavaScript-emitted — resolves under the prefix, with no per-component hand-rolled corrections and no failure class that ships silently. This series consolidates the two former sibling seeds `mockup-router-subpath.md` and `mockup-subpath-base.md`, which overlapped on the same build-pipeline surfaces and could not be planned as independent issues without colliding.

## Observed Gap

Two structural gaps in the same mockup build pipeline:

1. **In-page navigation breaks under a prefix.** The build rewrites root-absolute asset references to per-file-relative paths (correct for full document loads), while the shared layout ships a client-side router (view-transition navigation) that re-resolves those relative URLs against the wrong base during in-page navigation — assets fetch from the host root and `404`, leaving subpages unstyled.
2. **JavaScript-emitted URLs are rebased by nobody.** The build-side rewriter and the upload-side pre-validation both scope their prefix-safety guarantee to a closed static inventory (HTML attributes, plus CSS `url()` on the build side); URLs a component computes at runtime (`define:vars`, inline scripts) keep their build-time leading slash and `404` at the host root.

## Expected Behavior

A prefix-served mockup renders every internal page fully styled on first in-page navigation, and all asset URLs — static and JS-emitted — resolve under the served prefix from a single shared, slug-independent mechanism, with a gate that fails a build shipping an unrebased root-absolute URL.

## Constraints And Operator-Locked Decisions

- **Locked (planning grill, 2026-07-24): the durable fix surface is the framework generator kit** — `dev-build-astro` layout/kit templates and the mockup skills — so every future client project inherits the fix. The client project where the symptoms were observed was the surfacing site, not the owner.
- **Locked: sequential series, router leaf first.** The two former seeds overlap on the same layout/rewriter surfaces (`files_disjoint` fails between them), so they run as sequential single-leaf phases: the router decision changes the runtime the JS-URL work is planned against.
- The originating client project's `scripts/build-mockup.ts` and `src/layouts/BaseLayout.astro` are not present on this machine; the framework repo has no mockup-build/prefix-rewrite step today. Framework-side systemization is net-new work whose exact home (kit template, `design-create-mockup`, `dev-build-astro`, or a new skill) is a planning fork inside the leaves.
- Excluded: HTML caching/freshness — tracked as `mockup-html-cache` in the tamdoma-lens repo (Mockups Worker serving policy).
- Excluded: missing content assets (`images/shared/why-choose-us.jpg`, hero images) — content defects on correct paths.
- Must not regress production root serving (`/`) or remove its client-side router; keep every fix slug-independent.

## Recommended Direction

Phase 01 settles in-page navigation: omit the client-side router in mockup builds only (proven direction — every navigation becomes a full document load where per-file-relative paths already resolve), restore a non-router init path for components that depend on router lifecycle events, and extend the static rewrite to inline-style `url()`. Phase 02 then closes the JS-emitted URL gap against the post-01 runtime: one shared base-resolution mechanism (framework-side runtime asset-base or boundary-side correction) plus a detection gate that fails a build shipping an unrebased root-absolute URL in script text.

## Series-Wide Acceptance Criteria

- A prefix-served mockup renders every internal page fully styled on first in-page navigation, with all static and JS-emitted assets resolving under the prefix, verified across a representative multi-page build.
- The "prefix-safe references" contract is restated to cover in-page navigation and JS-emitted URLs, with an explicit owner.
- A build or upload gate fails when a shipped mockup would resolve an asset at the host root under the prefix.
- Production root serving keeps its router and is unaffected; no client slug is hardcoded anywhere.

### Issue Series Breakdown

```yaml
series_slug: mockup-prefix-serving
phases:
  - phase_folder: 01-router-navigation
    parallelization_claim:
      files_disjoint: single-leaf phase; no intra-phase parallelism claimed
      runtime_independent: single-leaf phase; no intra-phase parallelism claimed
      acceptance_independent: leaf acceptance is verifiable alone via a prefixed-serve in-page-navigation check
    dependency_barrier: leaf 01's mockup-build router decision (router omission mode plus non-router init fallback) is settled and merged before phase 02 planning runs against the resulting runtime
    is_integration_phase: false
    leaves:
      - leaf_slug: router-prefix-navigation
        leaf_file: 01s-router-prefix-navigation.md
        execution_mode: sequential
        summary: Make prefix-served mockup in-page navigation render subpages fully styled by resolving the router/relative-path incompatibility in the framework generator kit.
        scope: Framework kit layout template and mockup-build mode (router gating, non-router component init fallback, inline-style url() rewrite coverage).
        observed_symptom: Clicking any internal link on a prefix-served mockup yields an unstyled subpage because the client-side router re-resolves per-file-relative asset URLs at the host root, returning 404s.
        expected_behavior: Every internal navigation on a prefix-served mockup is a correctly resolved, fully styled page render with no hard reload, while production keeps its router.
        recommended_direction: Omit the client-side router in mockup builds only, restore a native-load init fallback for router-lifecycle-dependent components, and extend the static rewrite to inline-style url().
        acceptance_criteria: A prefixed-serve verification confirms home-to-subpage in-page navigation resolves all assets under the prefix across a representative multi-page build, with router-dependent components still initializing.
        constraints_and_exclusions: JS-emitted URL rebasing stays in leaf 02; HTML caching stays in tamdoma-lens mockup-html-cache; production root serving and its router must not regress; no client slug hardcoded.
  - phase_folder: 02-script-urls
    parallelization_claim:
      files_disjoint: single-leaf phase; no intra-phase parallelism claimed
      runtime_independent: single-leaf phase; no intra-phase parallelism claimed
      acceptance_independent: leaf acceptance is verifiable alone via a prefixed-serve JS-emitted-asset check
    is_integration_phase: false
    leaves:
      - leaf_slug: script-url-rebase
        leaf_file: 02s-script-url-rebase.md
        execution_mode: sequential
        summary: Give JS-emitted asset URLs one shared prefix-safe base-resolution mechanism plus a detection gate so the class of defect cannot ship silently.
        scope: Framework kit shared base-resolution mechanism for JS-emitted URLs plus a build/upload detection gate over shipped script text.
        observed_symptom: Asset URLs produced by component JavaScript keep their build-time leading slash and 404 at the host root under prefix serving; no build or upload gate catches them.
        expected_behavior: All JS-emitted asset URLs resolve under the served prefix slug-independently from one documented mechanism, and a build shipping an unrebased root-absolute script URL fails a gate.
        recommended_direction: Generalize the per-component correction into one shared runtime base-resolver owned by the framework kit, decide build-vs-boundary ownership explicitly, and add the detection gate.
        acceptance_criteria: A prefixed-serve verification confirms static and JS-emitted assets both resolve across a representative multi-page build, and the gate fails a build containing an unrebased root-absolute URL in script text.
        constraints_and_exclusions: Runs after the phase 01 router decision; the one-off gallery correction is context not scope; missing-content assets excluded; production root serving unaffected; no client slug hardcoded.
```

## Grounding Anchors

- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` — ships `<ViewTransitions />` by default (`enableViewTransitions = true`); the router the mockup build must gate.
- `.claude/skills/dev-build-astro/libraries/view-transitions-guide.md` — the kit's router doctrine the fix amends.
- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` / `ga4-direct.md` — components and analytics initialize on `astro:page-load`, the router-lifecycle dependency needing a non-router fallback.
- `integrations/lens/README.md` — upload pre-validation scope (closed HTML-attribute inventory; never script text) and the `/<client_slug>/` serving contract.
- `.claude/docs/reference-index.md` — kit surface lookup.

## Doc/Code Tensions

- Both former seeds anchored `scripts/build-mockup.ts`, `src/layouts/BaseLayout.astro`, and client components that resolve to nothing in this repo (or anywhere on this machine) — they are client-project paths from the machine where the symptoms were observed. The framework-side contracts they describe (upload gate scope, kit router default, `astro:page-load` dependency) were re-grounded against the live framework surfaces listed above and confirmed. The mockup-build prefix-rewrite step itself has no framework-side implementation — a grounded absence the leaves treat as net-new work, not an existing primitive.

## Addendum Log

- 2026-07-24: Series seed authored from `mockup-router-subpath.md` and `mockup-subpath-base.md` (both consumed into this series; full seed content carried into the leaf planning briefs). Planning grill round 1 locked: framework-generator-kit ownership, sequential two-leaf shape, router leaf first.
