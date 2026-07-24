# Planning Brief

Parent seed: `issues/open/mockup-prefix-serving.md`
Series: `issues/open/mockup-prefix-serving/`
Phase: `01-router-navigation`
Issue root: `issues/open/mockup-prefix-serving/01-router-navigation/01s-router-prefix-navigation/`

## User Intent Snapshot

Make prefix-served mockup in-page navigation render subpages fully styled by resolving the router/relative-path incompatibility in the framework generator kit.

Requested change: Gate the kit's client-side router out of mockup builds and give router-lifecycle-dependent components a native-load init fallback, so prefix-served mockups navigate like the real site.
Outcome sought: A reviewer clicks any internal nav link on a prefix-served mockup and lands on a fully styled subpage — no hard reload, private window, or cache trick.
Why this matters now: Every mockup produced by this pipeline and served under `/<client_slug>/` breaks the same way on the exact interaction a reviewer performs; the failure ships silently because no single-document validation can see it.
Constraints and exclusions: Production keeps its router; JS-emitted URL rebasing belongs to leaf 02; HTML caching belongs to the tamdoma-lens `mockup-html-cache` issue; keep everything slug-independent.
Decision trigger: Operator locked framework-generator-kit ownership and the sequential series shape at the planning grill (2026-07-24); planning resolves the kit-surface forks below.

## Observed Symptom

Clicking any internal navigation link on a prefix-served mockup yields an unstyled subpage because the client-side router re-resolves per-file-relative asset URLs at the host root, returning 404s.

On the observed build: the entry page renders correctly, but during in-page navigation the browser refetches the stylesheet, scripts, and fonts from `/_astro/...` instead of `/<client_slug>/_astro/...`, and every request 404s. A hard reload of the same subpath renders correctly. Framework-side evidence: the kit layout template ships `<ViewTransitions />` by default (`enableViewTransitions = true` in `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`), and the analytics subroutines (`gtm.md`, `ga4-direct.md`) plus the motion doctrine initialize on the router's `astro:page-load` event — so every generated client site inherits both the router and the lifecycle dependency.

## Expected Behavior

Every internal navigation on a prefix-served mockup is a correctly resolved, fully styled page render with no hard reload, while production keeps its router.

With the router absent from the mockup artifact, each navigation is a full document load, where the build's per-file-relative asset paths already resolve correctly under any prefix. Components that today initialize on `astro:page-load` (galleries, modals, analytics, reveal motion) still initialize on a native load.

## Scope Of The Leaf

Framework kit layout template and mockup-build mode (router gating, non-router component init fallback, inline-style url() rewrite coverage).

Named-surface inventory:

- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` — the `enableViewTransitions` prop and `<ViewTransitions />` emission; the gating point.
- `.claude/skills/dev-build-astro/libraries/view-transitions-guide.md` — router doctrine; must document the mockup-mode exception.
- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`, `ga4-direct.md`, `apply-config.md`, `subroutines/phases/verification-gates.md` — every `astro:page-load` initialization pattern needs the documented native-load fallback shape.
- The mockup-build step itself: **no framework-side implementation exists today** (grounded absence — `scripts/build-mockup.ts` lives only in the originating client project, which is not on this machine). Where the mockup-build mode and the root-absolute→relative rewriter (including inline-style `url()` coverage) live framework-side is a decision this leaf must make.
- Detection-gate placement for navigation-time host-root resolution (may land here or be consolidated with leaf 02's gate — a decision fork).

## Non-Goals

- JavaScript-emitted asset URLs (`define:vars`, inline-script URL lists) — leaf 02 (`script-url-rebase`).
- HTML caching/freshness — `mockup-html-cache` in the tamdoma-lens repo.
- Missing content assets (hero images, `why-choose-us.jpg`) — content defects on correct paths, also affecting production.
- Removing or altering the router for production root serving.
- The observed client project's local fixes — the fix must land in the generator kit, not be re-applied per client.

## Deliverables

- Kit-level mockup-build gating of `<ViewTransitions />` (mode flag or equivalent), production default unchanged.
- A documented native-load init fallback pattern for every `astro:page-load` consumer the kit ships, applied across the kit's subroutines.
- Framework-side home for the mockup-build rewrite step with inline-style `url()` coverage (or an explicit decision that the rewrite lives elsewhere), recorded as the restated contract.
- Restated "prefix-safe references" contract covering in-page navigation.
- Verification: a prefixed-serve multi-page check that home-to-subpage in-page navigation resolves all assets under the prefix and router-dependent components initialize.

## Inputs Reviewed

- Parent seed `issues/open/mockup-prefix-serving.md` and the consumed source seed `mockup-router-subpath.md` (full content carried here; original file removed at series materialization).
- Operator-locked decisions (grill 2026-07-24): framework-generator-kit ownership; sequential shape, this leaf first.
- Live kit surfaces: `pattern-layout-template.astro`, `view-transitions-guide.md`, analytics `astro:page-load` subroutines.
- `integrations/lens/README.md` — upload gate scope and `/<client_slug>/` serving contract.

## Findings

- The kit layout template emits `<ViewTransitions />` with `enableViewTransitions` defaulting to `true` — the gating hook already exists as a prop; what's missing is a mockup-build mode that sets it and a contract that mandates it.
- The kit's analytics and motion doctrines are explicitly router-coupled (`astro:page-load` with `{ once: false }` patterns in `gtm.md`/`ga4-direct.md`/`verification-gates.md`); omitting the router without a fallback silently kills analytics page views and reveal motion in mockups.
- The upload-side pre-validation (`integrations/lens/README.md`, "Publishing Mockups") reasons about single-document static text only; it cannot catch a cross-document navigation failure — consistent with the seed's "unowned interaction defect" framing.
- The root-absolute→relative rewriter the seed describes has no framework implementation; the observed client carried it locally. Its framework home is net-new (grounded absence per the searched surfaces listed in Grounding Anchors).
- The seed's evidence: omitting the router in a mockup-only build mode eliminated all host-root 404s across a multi-page verification on the observed project — the direction is proven, the systemization is the work.

## Recommended Direction

Omit the client-side router in mockup builds only, restore a native-load init fallback for router-lifecycle-dependent components, and extend the static rewrite to inline-style url().

Reasoning the parent seed and grounding support: the alternative (keep the router, inject a base) is not viable — the host rejects root-absolute `<base href>`, and relative paths under view-transition navigation are unreliable by design. A review mockup does not need in-page transition animations. The kit already parameterizes the router (`enableViewTransitions`), so the change is a mode contract plus fallback doctrine, not a new abstraction.

## Decision Framing

1. **Where does the mockup-build mode live?** In `design-create-mockup`, in `dev-build-astro` (a build-mode flag surfaced to page assembly), or as a new framework-owned build-mockup script? Known option space; inherited lock: it must be in the framework kit, not per-client.
2. **Fallback shape for `astro:page-load` consumers** — a shared init helper that listens to both `astro:page-load` and `DOMContentLoaded`, vs. conditional emission per mode. Which does the kit's existing pattern language support with least parallel-path risk?
3. **Detection gate here or in leaf 02?** A navigation-time host-root-resolution gate overlaps leaf 02's script-text gate; decide single consolidated gate (and which leaf owns it) vs. two scoped gates.
4. **Inline-style `url()` rewrite** — part of this leaf's rewrite-coverage restatement or deferred into the framework home decided in fork 1.

## Detailed Checklist

### Workstream 1 — Router gating

- [ ] Define the mockup-build mode contract (fork 1) and gate `<ViewTransitions />` behind it via the existing `enableViewTransitions` prop.
- [ ] Keep production default `true`; assert no change to production-generated layouts.
- [ ] Document the mode in `view-transitions-guide.md`.

### Workstream 2 — Non-router init fallback

- [ ] Inventory every kit-shipped `astro:page-load` consumer (analytics SPA page views, motion mounts, component init patterns in `verification-gates.md`).
- [ ] Specify the fallback shape (fork 2) and update each doctrine surface.
- [ ] Verify analytics and reveal motion still function in a routerless mockup build.

### Workstream 3 — Rewrite coverage and contract

- [ ] Decide the framework home for the mockup rewrite step (fork 1) and record inline-style `url()` coverage (fork 4).
- [ ] Restate the "prefix-safe references" contract to cover in-page navigation, naming the owner.

### Workstream 4 — Verification and regression

- [ ] Prefixed-serve verification: home-to-subpage in-page navigation resolves all assets under the prefix across a representative multi-page build, zero host-root 404s.
- [ ] Router-dependent components initialize in the mockup build (galleries, modals, analytics, motion).
- [ ] Production root serving keeps the router; existing dev-build-astro gates (motion coverage, consent lifecycle, analytics) still pass on production builds.
- [ ] No client slug appears in build output or components.

## Acceptance Criteria

A prefixed-serve verification confirms home-to-subpage in-page navigation resolves all assets under the prefix across a representative multi-page build, with router-dependent components still initializing.

Individually checkable:

- A prefix-served mockup renders every internal page fully styled on the first in-page navigation, with no hard reload, private window, or query-string trick.
- The chosen owner of in-page-navigation behavior in the mockup build is explicit, and the "assets resolve under the prefix" contract is restated to cover in-page navigation.
- Components that relied on router lifecycle events still initialize in the mockup build.
- Production serving at root keeps its client-side router and is otherwise unaffected.

## Constraints And Exclusions

Runs first in the series; JS-emitted URL rebasing stays in leaf 02; HTML caching stays in tamdoma-lens mockup-html-cache; production root serving and its router must not regress; no client slug hardcoded.

Inherited operator-locked decisions: framework-generator-kit ownership (not client-project patches); sequential execution — the phase 02 leaf plans against this leaf's merged router decision.

## Done Means

A reviewer can click through every page of a prefix-served mockup and see each one fully styled, and the kit guarantees the same for every future client build.

## Grounding Anchors

- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` - live router default (`enableViewTransitions = true`, `<ViewTransitions />`); the gating point.
- `.claude/skills/dev-build-astro/libraries/view-transitions-guide.md` - router doctrine this leaf amends.
- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` - `astro:page-load` SPA page-view dependency needing a fallback.
- `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md` - same dependency, direct-GA4 provider.
- `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md` - analytics coordinator and validation contract that requires router lifecycle tracking.
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md` - kit component-init patterns on `astro:page-load`.
- `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md` - existing production build subroutine that the mockup-build capability must complement.
- `.claude/skills/dev-build-astro/kit/typed-header-template.astro` - typed navigation also initializes only on `astro:page-load`.
- `.claude/skills/dev-build-astro/kit/pattern-sitemap-finalizer.cjs` - dependency-free copied-runtime precedent, contrasted with the dependency-bearing mockup transformer.
- `.claude/skills/dev-build-astro/libraries/motion-mount-guide.md` - router-event motion mount doctrine.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/motion-check.js` - executable gate currently requires the exact router-only motion listener.
- `.claude/skills/dev-build-astro/scripts/lib/walk-files.js` - shared cached traversal primitive available to the mockup verifier.
- `.claude/skills/dev-build-astro/verification-gates.json` - registered-gate shape and aggregate architecture-check precedent.
- `.claude/skills/design-create-mockup/SKILL.md` - confirms the design skill produces standalone HTML mockups rather than Astro build artifacts.
- `.claude/skills/dev-build-astro/SKILL.md` - confirms ownership of generated Astro projects and their build path.
- `package.json` - existing `parse5` and `postcss` parser dependencies available to a framework-owned transformer.
- `integrations/lens/README.md` - upload pre-validation scope and `/<client_slug>/` serving contract.
- `.claude/docs/llm-context.md` - framework skill/subroutine vocabulary and ownership model.
- `.claude/docs/framework-overview.md` - framework execution and integration ownership vocabulary.
- `.claude/docs/reference-index.md` - kit surface lookup (partial: Skills section consulted for dev-build-astro rows).
- `issues/config.yaml` - configured grounding entry points for this consult pass.
- `issues/.scripts/lifecycle.ts` - authoritative series phase transition and created-timestamp validation behavior.
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- The source seed anchored `scripts/build-mockup.ts`, `src/layouts/BaseLayout.astro`, `SectionBeforeAfter.astro`, `ConsultationModal.astro`, and `astro.config.mjs` — none exist in this repo; they are client-project paths from the machine where the symptom was observed. The framework-side contracts were re-grounded: kit router default **confirmed** (`pattern-layout-template.astro`), `astro:page-load` lifecycle dependency **confirmed** (analytics subroutines), upload-gate static-text scope **confirmed** (`integrations/lens/README.md`).
- The mockup-build rewrite step (root-absolute→relative) asserted by the seed has **no framework implementation** — grounded absence across the searched surfaces (`.claude/docs/reference-index.md` skills/integration sections, `integrations/lens/README.md`, repo-wide filename search for `build-mockup`); this leaf treats it as net-new work, not an existing primitive.
- The layout template comments that its init wiring is “Safe for both View Transitions enabled and disabled,” but the live script only registers `astro:page-load`/`astro:before-swap`; the view-transition guide also globally prohibits `DOMContentLoaded`. The claimed routerless safety has no native-load branch in the live template.
- The planning brief's initial lifecycle inventory was incomplete: `typed-header-template.astro` also initializes only on `astro:page-load`, and `scripts/lib/architecture/motion-check.js` executable enforcement requires the exact router-only motion listener. Both must be included in implementation planning.
- The `integrations/lens/README.md` index row describes the API guide but omits its substantive mockup publishing, prefix-validation, and serving contracts. The live README remains authoritative for this issue; the index row is partially stale as a lookup summary.
- The acceptance phrase “no hard reload” conflicts with the selected routerless behavior, which intentionally uses a native full-document load. Planning should resolve the term as “no manual hard-reload workaround” while retaining native document navigation as the desired behavior.
- The lifecycle contract describes a guarded transition, but the live series transition writes the requested phase before validating physical leaf timestamps. Because this series scaffold was still uncommitted and carried date-only `created` values, the first transition failed after leaving a partial working-tree phase update; the scaffold was committed with exact Git-author timestamps, reset to `P-draft`, and then transitioned successfully. This is lifecycle-tooling drift discovered during state sync, not router-navigation implementation scope.

## Addendum Log

- 2026-07-24: Materialized from parent seed `issues/open/mockup-prefix-serving.md` (source seed `mockup-router-subpath.md`, consumed). Planning grill round 1 (series-level) locked kit ownership and sequential shape.
