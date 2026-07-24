# Planning Brief

Parent seed: `issues/open/mockup-prefix-serving.md`
Series: `issues/open/mockup-prefix-serving/`
Phase: `02-script-urls`
Issue root: `issues/open/mockup-prefix-serving/02-script-urls/02s-script-url-rebase/`

## User Intent Snapshot

Give JS-emitted asset URLs one shared prefix-safe base-resolution mechanism plus a detection gate so the class of defect cannot ship silently.

Requested change: Replace per-component base-path corrections with a single framework-kit mechanism that makes JavaScript-emitted asset URLs resolve under the served `/<client_slug>/` prefix, and add a gate that fails a build shipping an unrebased root-absolute URL in script text.
Outcome sought: A component author never needs to know the mockup is served under a prefix, and a build that would 404 JS-driven assets is caught before a reviewer sees it.
Why this matters now: The "prefix-safe references" contract is honored only over static markup; every JS-driven component (carousels, lightboxes, maps, filtered panels) reproduces the identical host-root 404 with no gate to catch it — the one exposed component was patched locally, a pattern that invites silent recurrence.
Constraints and exclusions: Runs after the phase 01 router decision; the one-off gallery correction is context not scope; missing-content assets excluded; production root serving unaffected; no client slug hardcoded.
Decision trigger: Phase 01's router decision is merged (dependency barrier); operator locked framework-generator-kit ownership at the planning grill (2026-07-24); planning resolves the ownership and gate forks below.

## Observed Symptom

Asset URLs produced by component JavaScript keep their build-time leading slash and 404 at the host root under prefix serving; no build or upload gate catches them.

Concrete instance from the source seed: a before/after gallery's featured image (static `<img src>`) rendered fine while every lightbox image from its JS-embedded image list 404'd — the page looked partly working, the failure confined to the JS-driven surface. Framework-side evidence: the upload pre-validation scans only a closed HTML-attribute inventory and "does not... scan CSS or JavaScript text" and "never rewrites artifacts" (`integrations/lens/README.md`, Publishing Mockups).

## Expected Behavior

All JS-emitted asset URLs resolve under the served prefix slug-independently from one documented mechanism, and a build shipping an unrebased root-absolute script URL fails a gate.

A component author should not need to know about the prefix; a violation should fail loudly at build or upload time, never surface as a visual-review discovery.

## Scope Of The Leaf

Framework kit shared base-resolution mechanism for JS-emitted URLs plus a build/upload detection gate over shipped script text.

Named-surface inventory:

- The shared base-resolution mechanism: net-new kit surface (runtime asset-base value injected once by the build, consumed by any component emitting URLs from JS — e.g. `define:vars` patterns in kit component templates). Its exact home follows the phase 01 fork-1 decision on where the mockup-build mode lives.
- Kit component templates that emit URLs from JavaScript (inventory to be established during planning against the post-01 kit state).
- The detection gate: a build- or upload-side check over shipped script text for root-absolute URLs that would resolve at the host root under a prefix. Candidate homes: a dev-build-astro verification gate (the kit's established gate registry pattern in `verification-gates.json`) or the upload pre-validation in the Lens integration (`integrations/lens/README.md` documents rewriting/scanning script text as an explicitly-out-of-scope "possible future opt-in").
- Contract restatement: "prefix-safe references" extended to JS-emitted URLs with an explicit owner.

## Non-Goals

- In-page navigation/router behavior — settled by leaf 01 (`router-prefix-navigation`).
- HTML caching/freshness — `mockup-html-cache` in the tamdoma-lens repo.
- The existing per-component gallery correction — incidental context; re-editing one component is not the systemic remedy.
- Missing content assets (`images/shared/why-choose-us.jpg`) — separate content defect.
- URLs the framework does not author (arbitrary partner-uploaded scripts) beyond what the detection gate can honestly scan.

## Deliverables

- One shared, documented, slug-independent base-resolution mechanism for JS-emitted asset URLs in the framework kit.
- Migration of the kit's JS-URL-emitting component patterns onto that mechanism (no component re-derives the prefix).
- A detection gate that fails a build/upload containing an unrebased root-absolute URL in shipped script text.
- The restated "prefix-safe references" contract naming the owner (build pipeline vs. serving/upload boundary).
- Prefixed-serve verification covering static and JS-emitted assets across a representative multi-page build.

## Inputs Reviewed

- Parent seed `issues/open/mockup-prefix-serving.md` and the consumed source seed `mockup-subpath-base.md` (full content carried here; original file removed at series materialization).
- Operator-locked decisions (grill 2026-07-24): framework-generator-kit ownership; sequential shape — this leaf plans against leaf 01's merged runtime.
- `integrations/lens/README.md` — upload pre-validation scope (closed HTML-attribute inventory; CSS/JS text explicitly unscanned; rewriting documented as future opt-in).
- `.claude/skills/dev-build-astro/verification-gates.json` pattern (via `.claude/docs/reference-index.md`) — the kit's established home for blocking build gates.

## Findings

- The upload gate's self-declared scope limit is confirmed live: it proves prefix compatibility "for the closed HTML-attribute inventory only" and does not scan script text (`integrations/lens/README.md`).
- The source seed weighs two ownership directions: (A) framework-side shared runtime base-resolver — realistic interim, requires JS components to opt in; (B) boundary-side correction (serve-time base injection, per-slug origin, or shipping the future opt-in rewriter over CSS/JS) — durable but changes the serving/upload contract. Seed evidence favors (B) as durable target with (A) as interim; the operator's kit-ownership lock constrains but does not fully resolve this — serve-time options live in the tamdoma-lens repo and would need a cross-repo follow-up seed.
- Leaf 01's router outcome changes this leaf's runtime: with the router omitted from mockups, every load is a full document load, so a document-relative base (e.g. derived from `document.baseURI` or served depth) is stable in ways it is not under view-transition navigation.
- The kit's gate registry (`verification-gates.json` + gate scripts pattern in dev-build-astro) is the established extension point for a blocking build-side detection gate — no new gate infrastructure is needed, only a new gate.

## Recommended Direction

Generalize the per-component correction into one shared runtime base-resolver owned by the framework kit, decide build-vs-boundary ownership explicitly, and add the detection gate.

Reasoning the parent seed and grounding support: the per-component pattern demonstrably does not scale (the one fixed component was fixed locally and the class stayed open). The kit-ownership lock makes the shared resolver the deliverable; the boundary-side durable option is recorded as an explicit ownership decision this leaf's synthesis must take a position on (including whether to seed a lens-side follow-up).

## Decision Framing

1. **Resolver mechanism** — how the build injects the asset-base value (post-01 runtime: full document loads only) and how components consume it: a kit-provided helper consumed by `define:vars` patterns, vs. a global the layout emits once. Which fits the kit's existing pattern language?
2. **Gate home** — dev-build-astro verification gate over built script text, vs. upload pre-validation extension in `integrations/lens` (currently documented as out-of-scope future opt-in), vs. both. Leaf 01 fork 3 may have consolidated gate ownership here — honor that outcome.
3. **Gate precision** — root-absolute URL detection in script text without false-positives on legitimate absolute URLs (external origins, data URIs, intentional host-root references in production builds). Scope the gate to mockup-mode builds only?
4. **Boundary-side durable option** — record as resolved-here or spawn a lens-side follow-up seed (serve-time correction), so the ownership question this seed exists to answer is answered explicitly either way.

## Detailed Checklist

### Workstream 1 — Shared base-resolution mechanism

- [ ] Inventory kit component patterns that emit URLs from JavaScript (post-01 kit state).
- [ ] Design the resolver per fork 1 (injection point, consumption contract, slug-independence).
- [ ] Migrate every inventoried pattern; remove the concept of per-component prefix derivation from kit doctrine.
- [ ] Document the mechanism where component authors will find it.

### Workstream 2 — Detection gate

- [ ] Decide the gate home (fork 2) honoring leaf 01's gate-consolidation outcome.
- [ ] Implement the gate with fixture coverage: unrebased root-absolute script URL fails; external/absolute/data URIs and production root-absolute references pass per fork 3.
- [ ] Register it through the established gate registry if build-side (`verification-gates.json` pattern).

### Workstream 3 — Contract restatement

- [ ] Restate "prefix-safe references" to cover JS-emitted URLs, naming the explicit owner (fork 4).
- [ ] Record the boundary-side durable option's disposition (resolved or follow-up seed).

### Workstream 4 — Verification and regression

- [ ] Prefixed-serve verification: static and JS-emitted assets both resolve across a representative multi-page build.
- [ ] Gate verification: a build containing an unrebased root-absolute URL in script text fails.
- [ ] Production root serving unaffected; no client slug in build output or components.
- [ ] Existing dev-build-astro gates still pass on production builds.

## Acceptance Criteria

A prefixed-serve verification confirms static and JS-emitted assets both resolve across a representative multi-page build, and the gate fails a build containing an unrebased root-absolute URL in script text.

Individually checkable:

- A single, documented mechanism resolves JS-emitted asset URLs under the served prefix; no component re-derives the base independently.
- A build or upload gate fails when a shipped mockup contains a root-absolute URL in script text that would resolve at the host root under the prefix.
- The chosen owner (build pipeline vs. serving/upload boundary) is explicit, and the "prefix-safe references" contract is restated to cover JS-emitted URLs.
- Production serving at root (`/`) is unaffected.

## Constraints And Exclusions

Runs after the phase 01 router decision; the one-off gallery correction is context not scope; missing-content assets excluded; production root serving unaffected; no client slug hardcoded.

Inherited operator-locked decisions: framework-generator-kit ownership; dependency barrier — this leaf's planning consumes leaf 01's merged router decision before its consultant positions are written.

## Done Means

Any kit component that computes an asset URL in JavaScript resolves it correctly under the served prefix with zero component-local knowledge, and a violating build cannot reach a reviewer.

## Grounding Anchors

- `integrations/lens/README.md` - upload pre-validation scope (closed HTML-attribute inventory; script text explicitly unscanned; rewriting a future opt-in) and the `/<client_slug>/` serving contract.
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` - the layout surface where a build-injected asset-base value would be emitted.
- `.claude/docs/reference-index.md` - kit surface lookup (partial: Skills section consulted for dev-build-astro gate-registry rows; `verification-gates.json` row confirms the established blocking-gate extension point).
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- The source seed anchored `scripts/build-mockup.ts`, `SectionBeforeAfter.astro`, and `astro.config.mjs` — none exist in this repo; they are client-project paths from the observing machine. Framework-side contracts re-grounded: upload-gate static-only scope **confirmed** (`integrations/lens/README.md`); the build-side rewriter and the per-component gallery correction have **no framework implementation** — grounded absence across the searched surfaces (`.claude/docs/reference-index.md` skills/integration sections, repo-wide filename search for `build-mockup`); the shared resolver is net-new work, not a reshape of an existing primitive.
- The source seed's direction (B) (boundary-side serve/upload correction) partially lives outside this repo (the Mockups Worker is in tamdoma-lens); the operator's kit-ownership lock plus fork 4 keep that tension explicit instead of silently dropping direction (B).

## Addendum Log

- 2026-07-24: Materialized from parent seed `issues/open/mockup-prefix-serving.md` (source seed `mockup-subpath-base.md`, consumed). Planning grill round 1 (series-level) locked kit ownership and sequential shape; this leaf waits on the phase 01 dependency barrier.
