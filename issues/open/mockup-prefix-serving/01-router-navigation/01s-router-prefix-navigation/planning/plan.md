# Planning Brief

Parent seed: `issues/open/mockup-prefix-serving.md`
Series: `issues/open/mockup-prefix-serving/`
Phase: `01-router-navigation`
Issue root: `issues/open/mockup-prefix-serving/01-router-navigation/01s-router-prefix-navigation/`

## User Intent Snapshot

Make prefix-served mockup in-page navigation render subpages fully styled by resolving the router/relative-path incompatibility in the framework generator kit.

Requested change: Gate the kit's client-side router out of mockup builds and give router-lifecycle-dependent components a native-load init fallback, so prefix-served mockups navigate like the real site.
Outcome sought: A reviewer clicks any internal nav link on a prefix-served mockup and lands on a fully styled subpage — no manual hard-reload workaround, private window, or cache trick.
Why this matters now: Every mockup produced by this pipeline and served under `/<client_slug>/` breaks the same way on the exact interaction a reviewer performs; the failure ships silently because no single-document validation can see it.
Constraints and exclusions: Production keeps its router; JS-emitted URL rebasing belongs to leaf 02; HTML caching belongs to the tamdoma-lens `mockup-html-cache` issue; keep everything slug-independent.
Decision trigger: Operator locked framework-generator-kit ownership and the sequential series shape at the planning grill (2026-07-24); planning synthesis (below) resolves the kit-surface forks.

## Observed Symptom

Clicking any internal navigation link on a prefix-served mockup yields an unstyled subpage because the client-side router re-resolves per-file-relative asset URLs at the host root, returning 404s.

On the observed build: the entry page renders correctly, but during in-page navigation the browser refetches the stylesheet, scripts, and fonts from `/_astro/...` instead of `/<client_slug>/_astro/...`, and every request 404s. A hard reload of the same subpath renders correctly. Framework-side evidence: the kit layout template ships `<ViewTransitions />` by default (`enableViewTransitions = true` in `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`), and the analytics subroutines (`gtm.md`, `ga4-direct.md`), the typed-header template, and the motion doctrine all initialize on the router's `astro:page-load` event — so every generated client site inherits both the router and the lifecycle dependency.

## Expected Behavior

Every internal navigation on a prefix-served mockup is a correctly resolved, fully styled page render — a native full-document load, with no manual hard-reload workaround — while production keeps its router.

With the router absent from the mockup artifact, each navigation is a full document load, where the build's per-file-relative asset paths already resolve correctly under any prefix. Components that today initialize on `astro:page-load` (galleries, modals, analytics, typed navigation, reveal motion) still initialize exactly once per document via the bridge shim decided below.

## Scope Of The Leaf

Framework kit layout template and mockup-build mode (router gating, non-router component init fallback, inline-style url() rewrite coverage).

Named-surface inventory:

- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` — the `enableViewTransitions` prop and `<ViewTransitions />` emission; the gating point; also home of the mode-conditional bridge shim.
- `.claude/skills/dev-build-astro/libraries/view-transitions-guide.md` — router doctrine; documents the mockup-mode exception and the bridge shim's semantics.
- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`, `ga4-direct.md`, `apply-config.md`, `subroutines/phases/verification-gates.md` — `astro:page-load` consumer doctrine; each gets a one-line bridge note, no listener changes.
- `.claude/skills/dev-build-astro/kit/typed-header-template.astro` — typed navigation initializes only on `astro:page-load`; in verification scope, unchanged in code.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/motion-check.js` — executable motion-mount gate; must keep passing on mockup-mode layouts.
- A new advertised `dev-build-astro` mockup-build subroutine plus a framework-side transformer CLI (net-new; grounded absence — `scripts/build-mockup.ts` lives only in the originating client project, which is not on this machine).
- `.claude/skills/dev-build-astro/verification-gates.json` — registration point for the mockup verification command.

## Non-Goals

- JavaScript-emitted asset URLs (`define:vars`, inline-script URL lists) — leaf 02 (`script-url-rebase`).
- HTML caching/freshness — `mockup-html-cache` in the tamdoma-lens repo.
- Missing content assets (hero images, `why-choose-us.jpg`) — content defects on correct paths, also affecting production.
- Removing or altering the router for production root serving.
- The observed client project's local fixes — the fix lands in the generator kit, not per client.
- Moving any rewriting into the Lens upload boundary — Lens stays a validating mirror that never rewrites artifacts (`integrations/lens/README.md`, Publishing Mockups).

## Deliverables

- An advertised `dev-build-astro` mockup-build subroutine: invoke Astro in an explicit mockup mode, run the framework-side prefix transformer over the resulting dist, run the mockup verification command.
- Layout-template router invariant: `<ViewTransitions />` emission computed as `!mockupBuild && enableViewTransitions`; production default and page-level override behavior unchanged.
- Mockup-only native-load bridge shim in the layout template, dispatching one synthetic `astro:page-load` per document, with its timing semantics documented.
- Framework-side transformer CLI (reusing root `parse5`/`postcss`) covering the HTML attribute inventory, CSS `url()`, and inline `style` attribute `url()`; slug-independent.
- Doctrine updates: mockup-mode section in `view-transitions-guide.md`; one-line bridge notes in the analytics subroutines and verification prose; `DOMContentLoaded` ban retained for consumers with the shim as the sole sanctioned exception.
- Restated "prefix-safe references" contract covering in-page navigation, naming `dev-build-astro` as owner.
- Mockup verification command registered in `verification-gates.json`: shared traversal, separately attributable leaf 01 checks (router absence, zero root-absolute references, prefixed-serve navigation behavior), structured for leaf 02 to add script-text checks with their own failure codes.

## Inputs Reviewed

- Parent seed `issues/open/mockup-prefix-serving.md` and the consumed source seed `mockup-router-subpath.md` (full content carried here; original file removed at series materialization).
- Operator-locked decisions (grill 2026-07-24): framework-generator-kit ownership; sequential shape, this leaf first.
- Both consultant positions and both rebuttal addendums (`planning/claude.md`, `planning/codex.md`).
- Live kit surfaces: `pattern-layout-template.astro`, `view-transitions-guide.md`, analytics subroutines, `typed-header-template.astro`, `motion-check.js`, `verification-gates.json`, `pattern-sitemap-finalizer.cjs`, `walk-files.js`, `package.json`.
- `integrations/lens/README.md` — upload gate scope and `/<client_slug>/` serving contract.

## Findings

- The kit layout template destructures `enableViewTransitions = true` from `Astro.props` and emits `{enableViewTransitions && <ViewTransitions />}` directly — so a build-mode change that only flips the *default* is defeated by any page that passes the prop explicitly; router absence in mockups must be an invariant composed with the prop, not a default swap.
- Astro dispatches `astro:page-load` only from the client router; a routerless build never fires it. Every kit-shipped consumer — layout motion init, GTM and GA4 SPA page views (`{ once: false }` patterns), typed navigation — registers only that event, so omitting the router without a bridge silently kills them all.
- The executable motion gate (`checkMotionMount`) requires the literal `document.addEventListener('astro:page-load', init)` registration in the generated layout. Any fallback design that changes consumer registrations forces an atomic template+verifier+fixture+doc change; a design that leaves registrations untouched keeps the gate valid as-is.
- `pattern-sitemap-finalizer.cjs` is dependency-free (`fs`/`path` only), which is what makes it copyable into consumer projects. A structure-aware transformer needs `parse5`/`postcss` (present in the framework root `package.json`), so it must run framework-side as a CLI invoked by the subroutine, not be copied into generated projects.
- `verification-gates.json` already registers single commands that aggregate many checks (`architecture-compliance`), and the skill centralizes traversal in `scripts/lib/walk-files.js` — precedent for one mockup verification command with separately attributable checks.
- The upload-side pre-validation (`integrations/lens/README.md`, "Publishing Mockups") scopes to a closed HTML-attribute inventory on single documents, never scans CSS or JavaScript text, and never rewrites; it cannot catch a cross-document navigation failure.
- The seed's evidence: omitting the router in a mockup-only build mode eliminated all host-root 404s across a multi-page verification on the observed project — the direction is proven, the systemization is the work.

## Judge Synthesis

Both consultants agreed independently on ownership (`dev-build-astro`, not `design-create-mockup`, not Lens), on gating through the existing `enableViewTransitions` surface, on inline-style `url()` in this leaf, on structure-aware parsing over regex, and on rejecting `data-astro-reload` post-processing. The rebuttal round resolved the one real fork and produced two corrections, all adopted on evidence:

- **Fallback shape — Claude's bridge shim, adopted by both sides.** Codex's original mode-selected per-consumer trigger would branch four consumer surfaces and force `checkMotionMount`, fixtures, and doctrine to change atomically; the shim leaves every consumer's `astro:page-load` registration untouched (the exact shape the gate enforces), fires exactly once per document in mockup builds, and is never emitted in production. Codex's tightening is incorporated: the shim dispatches after all shipped consumers have registered, and its documented meaning is "native document DOM ready," not router-swap completion.
- **Router invariant — Codex's correction, adopted.** Mode must be composed as `!mockupBuild && enableViewTransitions` in the layout, because the live template emits directly from the prop and a page-level `enableViewTransitions={true}` would override a default-only flip. Mockup mode is an invariant; the prop remains the production page-level override.
- **Transformer boundary — Codex's correction, adopted.** The sitemap-finalizer copy-into-project analogy does not carry: the transformer depends on `parse5`/`postcss` and therefore runs as a framework-side CLI invoked by the mockup-build subroutine.
- **Gate shape — merged.** One registered mockup verification command with shared traversal (matching the `architecture-compliance` aggregation precedent), but separately attributable checks, fixtures, and failure codes so leaf 01 (router/navigation) and leaf 02 (script-text URLs) each keep independent acceptance.
- **Acceptance wording — Codex's repair, adopted.** "No hard reload" contradicted the chosen behavior (routerless navigation *is* a native full-document load); the criterion is now "no manual hard-reload workaround."

No unresolved fork remains; no user choice is required within the planning scope.

## Decision

1. **Home:** `dev-build-astro` owns the mockup build as an advertised subroutine; Lens remains a validating mirror; `design-create-mockup` is untouched.
2. **Mode and router:** an explicit build-scoped mockup mode; the layout computes `<ViewTransitions />` emission as `!mockupBuild && enableViewTransitions`; production default `true` and the page-level prop override are unchanged.
3. **Init fallback:** a mockup-only inline bridge shim in the layout dispatches one synthetic `astro:page-load` per document on native DOM readiness, after shipped consumers have registered; no consumer code changes; production never emits the shim; doctrine documents the shim as the sole sanctioned `DOMContentLoaded` use and states its timing semantics.
4. **Transformer:** a framework-side CLI (root `parse5`/`postcss`) rewrites root-absolute → per-file-relative across the HTML attribute inventory, stylesheet/style-block `url()`, and inline `style` attribute `url()`; slug-independent; script text excluded for leaf 02.
5. **Verification:** one mockup verification command registered in `verification-gates.json` with shared traversal and separately attributable checks: router absence, zero root-absolute references in the covered inventory, prefixed-serve multi-page navigation behavior with exactly-once init, and production-router regression; leaf 02 extends the same command with script-text checks under its own failure codes.

## Detailed Checklist

### Workstream 1 — Mode contract and router invariant

- [ ] Define the mockup-build mode contract in `dev-build-astro` (flag name, invocation, "identical build except router gating + bridge shim + post-build transform" pin).
- [ ] Wire the layout template so `<ViewTransitions />` emission is `!mockupBuild && enableViewTransitions`; keep the prop's `true` default and page-level override semantics.
- [ ] Assert production-generated layouts are unchanged from today's output when mockup mode is off.
- [ ] Document the mode in `view-transitions-guide.md` as the sanctioned mockup exception to router-on-by-default.

### Workstream 2 — Bridge shim and doctrine

- [ ] Add the mockup-only inline bridge shim to the layout template: dispatch one synthetic `astro:page-load` on native DOM readiness, positioned after all kit-shipped consumer registrations.
- [ ] Document the shim's timing contract ("native document DOM ready, not router-swap completion") in `view-transitions-guide.md`.
- [ ] Add one-line bridge notes to `gtm.md`, `ga4-direct.md`, `apply-config.md`, `subroutines/phases/verification-gates.md`, and `motion-mount-guide.md`; retain the consumer `DOMContentLoaded` ban with the shim as the sole exception.
- [ ] Confirm `checkMotionMount` passes unchanged on mockup-mode layouts (consumer registrations are untouched); adjust only if the shim's presence trips an existing pattern.
- [ ] Verify exactly-once initialization per document for motion, typed navigation, and the selected analytics provider in a mockup build (no duplicate page views).

### Workstream 3 — Transformer and contract

- [ ] Author the framework-side transformer CLI using root `parse5`/`postcss`: HTML attribute inventory + stylesheet/style-block `url()` + inline `style` attribute `url()`, root-absolute → per-file-relative, slug-independent.
- [ ] State the covered inventory relative to the Lens upload gate's attribute list so the two contracts cannot silently diverge; script text explicitly excluded for leaf 02.
- [ ] Fixture coverage: relative, root-absolute, external, protocol-relative, fragment, query, and data URLs.
- [ ] Wire the advertised mockup-build subroutine (complementing the existing `build-verify.md` production path): mockup-mode Astro build → transformer → verification.
- [ ] Restate the "prefix-safe references" contract to cover in-page navigation, naming `dev-build-astro` as owner.

### Workstream 4 — Verification and regression

- [ ] Register the mockup verification command in `verification-gates.json` (shared cached traversal per `walk-files.js`); separately attributable leaf 01 checks with their own failure codes, structured for leaf 02 extension.
- [ ] Static checks: mockup dist HTML contains no router emission; zero root-absolute references across the covered inventory.
- [ ] Prefixed-serve check: serve the transformed dist under an arbitrary local prefix; home-to-subpage navigation across a representative multi-page build resolves stylesheets, scripts, fonts, and images under the prefix with zero host-root requests.
- [ ] Behavior check: motion, typed navigation, and analytics initialize exactly once on each destination document.
- [ ] Regression: production build emits the router and passes all existing dev-build-astro gates unchanged; no client slug appears in build output, components, or transformer.

## Acceptance Criteria

A prefixed-serve verification confirms home-to-subpage in-page navigation resolves all assets under the prefix across a representative multi-page build, with router-dependent components still initializing.

Individually checkable:

- A prefix-served mockup renders every internal page fully styled on the first in-page navigation — a native full-document load with no manual hard-reload workaround, private window, or query-string trick.
- `dev-build-astro` is the explicit owner of mockup in-page-navigation behavior, and the "assets resolve under the prefix" contract is restated to cover in-page navigation.
- Components that relied on router lifecycle events (motion, typed navigation, analytics) initialize exactly once per document in the mockup build.
- Production serving at root keeps its client-side router, its page-level `enableViewTransitions` override, and passes all existing gates unchanged.
- The mockup verification command fails a build whose dist ships router emission or a root-absolute reference in the covered inventory.

## Constraints And Exclusions

Runs first in the series; JS-emitted URL rebasing stays in leaf 02; HTML caching stays in tamdoma-lens mockup-html-cache; production root serving and its router must not regress; no client slug hardcoded; Lens never rewrites artifacts.

Inherited operator-locked decisions: framework-generator-kit ownership (not client-project patches); sequential execution — the phase 02 leaf plans against this leaf's merged router decision.

## Done Means

A reviewer can click through every page of a prefix-served mockup and see each one fully styled, and the kit guarantees the same for every future client build.

## Grounding Anchors

- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` - live router prop (`enableViewTransitions = true`, direct `{enableViewTransitions && <ViewTransitions />}` emission); the gating point and shim home.
- `.claude/skills/dev-build-astro/libraries/view-transitions-guide.md` - router doctrine this leaf amends; consumer `DOMContentLoaded` ban.
- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` - `astro:page-load` SPA page-view dependency bridged by the shim.
- `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md` - same dependency, direct-GA4 provider.
- `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md` - analytics coordinator and validation contract that requires router lifecycle tracking.
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md` - kit component-init patterns on `astro:page-load`.
- `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md` - existing production build subroutine that the mockup-build capability must complement.
- `.claude/skills/dev-build-astro/kit/typed-header-template.astro` - typed navigation initializes only on `astro:page-load`.
- `.claude/skills/dev-build-astro/kit/pattern-sitemap-finalizer.cjs` - dependency-free copied-runtime precedent; the boundary the dependency-bearing transformer cannot cross.
- `.claude/skills/dev-build-astro/libraries/motion-mount-guide.md` - router-event motion mount doctrine.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/motion-check.js` - executable gate requiring the exact router-event motion registration the shim design preserves.
- `.claude/skills/dev-build-astro/scripts/lib/walk-files.js` - shared cached traversal primitive available to the mockup verifier.
- `.claude/skills/dev-build-astro/verification-gates.json` - `architecture-compliance` precedent for one command aggregating separately attributable checks; registration point.
- `.claude/skills/design-create-mockup/SKILL.md` - confirms the design skill produces standalone HTML mockups rather than Astro build artifacts.
- `.claude/skills/dev-build-astro/SKILL.md` - confirms ownership of generated Astro projects and their build path.
- `package.json` - existing `parse5` and `postcss` parser dependencies powering the framework-side transformer.
- `integrations/lens/README.md` - upload pre-validation scope (never rewrites; attribute-only) and `/<client_slug>/` serving contract.
- `.claude/docs/llm-context.md` - framework skill/subroutine vocabulary and ownership model.
- `.claude/docs/framework-overview.md` - framework execution and integration ownership vocabulary.
- `.claude/docs/reference-index.md` - kit surface lookup (partial: Skills section consulted for dev-build-astro rows).
- `issues/config.yaml` - configured grounding entry points for this consult pass.
- `issues/.scripts/lifecycle.ts` - authoritative series phase transition and created-timestamp validation behavior.
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- The source seed anchored `scripts/build-mockup.ts`, `src/layouts/BaseLayout.astro`, `SectionBeforeAfter.astro`, `ConsultationModal.astro`, and `astro.config.mjs` — none exist in this repo; they are client-project paths from the machine where the symptom was observed. The framework-side contracts were re-grounded: kit router default **confirmed** (`pattern-layout-template.astro`), `astro:page-load` lifecycle dependency **confirmed** (analytics subroutines, `typed-header-template.astro`), upload-gate static-text scope **confirmed** (`integrations/lens/README.md`).
- The mockup-build rewrite step (root-absolute→relative) asserted by the seed has **no framework implementation** — grounded absence across the searched surfaces (`.claude/docs/reference-index.md` skills/integration sections, `integrations/lens/README.md`, repo-wide filename search for `build-mockup`); the transformer and subroutine are net-new work, not an existing primitive.
- The layout template comments that its init wiring is "Safe for both View Transitions enabled and disabled," but the live script only registers `astro:page-load`/`astro:before-swap`, and the view-transition guide globally prohibits `DOMContentLoaded`. The claimed routerless safety has no native-load branch in the live template — the exact contradiction the bridge shim resolves.
- The planning brief's initial lifecycle inventory was incomplete: `typed-header-template.astro` also initializes only on `astro:page-load`, and `scripts/lib/architecture/motion-check.js` executable enforcement requires the exact router-only motion listener. Both are now carried in scope and verification.
- The `integrations/lens/README.md` index row describes the API guide but omits its substantive mockup publishing, prefix-validation, and serving contracts. The live README remains authoritative for this issue; the index row is partially stale as a lookup summary.
- Resolved during synthesis: the acceptance phrase "no hard reload" conflicted with the selected routerless behavior (intentionally a native full-document load); the brief now reads "no manual hard-reload workaround" throughout.
- Resolved during synthesis: an environment flag that only changes the `enableViewTransitions` *default* would be silently overridden by any page passing the prop explicitly (`pattern-layout-template.astro` emits directly from the destructured prop); the decision therefore mandates the `!mockupBuild && enableViewTransitions` invariant.
- The lifecycle contract describes a guarded transition, but the live series transition writes the requested phase before validating physical leaf timestamps. Because this series scaffold was still uncommitted and carried date-only `created` values, the first transition failed after leaving a partial working-tree phase update; the scaffold was committed with exact Git-author timestamps, reset to `P-draft`, and then transitioned successfully. This is lifecycle-tooling drift discovered during state sync, not router-navigation implementation scope.

## Addendum Log

- 2026-07-24: Materialized from parent seed `issues/open/mockup-prefix-serving.md` (source seed `mockup-router-subpath.md`, consumed). Planning grill round 1 (series-level) locked kit ownership and sequential shape.
- 2026-07-24: Planning synthesis — merged both consultant positions and rebuttals into the decision above (bridge shim adopted from Claude; router invariant, transformer execution boundary, and acceptance-wording repairs adopted from Codex; gate shape merged). No unresolved fork remains.
