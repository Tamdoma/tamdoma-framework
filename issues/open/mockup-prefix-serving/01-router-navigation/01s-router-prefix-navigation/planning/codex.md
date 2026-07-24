# Position

The leaf should make `dev-build-astro` the single owner of the mockup build shape. `design-create-mockup` produces standalone HTML prototypes, while `dev-build-astro` owns the generated Astro project, its `BaseLayout`, its production build, and the blocking build checks; putting Astro artifact conversion in the design skill would create a second build pipeline. `.claude/skills/design-create-mockup/SKILL.md`; `.claude/skills/dev-build-astro/SKILL.md`; `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md#Phase 15: Build`

Add one advertised mockup-build subroutine to `dev-build-astro`, backed by a framework-owned transformer rather than a client-local script. The subroutine should invoke Astro in an explicit mockup mode, transform the resulting static artifact for prefix serving, and verify that artifact before Lens upload. Lens should remain a validating mirror boundary: its live contract explicitly says upload pre-validation never rewrites artifacts and only proves a closed HTML-attribute inventory. `integrations/lens/README.md#Publishing Mockups`

For router gating, retain `enableViewTransitions` as the existing page-level override, but combine it with the build mode in the layout template so mockup mode always wins and production keeps the current `true` default. This avoids threading a new prop through every generated page while preserving explicit per-page production control. The layout already carries the prop and conditionally emits `<ViewTransitions />`; no parallel router abstraction is needed. `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro#Props`; `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro#View Transitions: Enable SPA-like navigation (when enabled)`

For initialization, use one init function per consumer with a **mode-selected trigger**, not two unconditional listeners and not a new custom lifecycle event. Router builds keep `astro:page-load`; routerless mockup builds invoke the same init function once on native document readiness. Conditional trigger selection prevents initial-load double initialization, which is especially important for analytics page views. The current consumers include layout-level motion, GTM, direct GA4, and typed navigation; the current verifier also hard-codes the router-only motion listener and must be updated with the doctrine. `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro#INLINE SCRIPT COMPLIANCE`; `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md#SPA Page View Tracking`; `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md#SPA Page View Tracking`; `.claude/skills/dev-build-astro/kit/typed-header-template.astro`; `.claude/skills/dev-build-astro/scripts/lib/architecture/motion-check.js#checkMotionMount`

The static prefix transformer belongs in the same mockup-build subroutine and should include CSS `url()` values in inline `style` attributes as part of this leaf. Existing `parse5` and `postcss` dependencies are sufficient primitives for structure-aware HTML and CSS handling, so the implementation should not add a regex-only rewriter or another dependency. Script text remains excluded for leaf 02. `package.json#dependencies`; `integrations/lens/README.md#Publishing Mockups`

Keep the navigation gate separate from leaf 02's script-text gate. This leaf needs a runtime, multi-page prefixed-serve check because the defect appears only after navigation; leaf 02 needs a static/runtime URL-emission check over scripts. They may later share one mockup-build verification command, but they should remain separately attributable checks so each leaf retains independent acceptance.

# Recommended Direction

1. Add a `dev-build-astro` mockup-build subroutine and typed framework script; do not add a new skill and do not move rewriting into Lens upload.
2. Build with an explicit mockup mode. In the layout, compute router enablement as the existing `enableViewTransitions` choice constrained by “not mockup mode.” Production remains unchanged by default.
3. Standardize a mode-selected init trigger across every kit-shipped `astro:page-load` consumer:
   - router build: register the existing `astro:page-load` handler and router teardown where applicable;
   - mockup build: invoke the same init function exactly once on native document load;
   - never register both paths unconditionally.
4. Update the layout template, view-transition doctrine, analytics subroutines, typed-header template, motion guide, verification prose, and executable motion check together. The guide currently prohibits `DOMContentLoaded` globally, and the executable motion check requires the exact router-only listener, so changing only the layout would leave contradictory generated guidance and a failing gate. `.claude/skills/dev-build-astro/libraries/view-transitions-guide.md#Inline Script Compliance (MANDATORY)`; `.claude/skills/dev-build-astro/libraries/motion-mount-guide.md#Required Mount`; `.claude/skills/dev-build-astro/scripts/lib/architecture/motion-check.js#checkMotionMount`
5. Extend the mockup artifact transformer to inline-style `url()` values using the same CSS rewrite primitive used for stylesheet/style-block URLs. Explicitly exclude executable script text for leaf 02.
6. Add a mockup-only prefixed-serve navigation verifier that proves:
   - the mockup artifact omits the client router;
   - clicking home-to-subpage performs the intended native full-document navigation;
   - stylesheet, script, font, and image requests stay under the test prefix with zero host-root 404s;
   - motion, typed navigation, and the selected analytics provider initialize exactly once on the destination document;
   - a normal production build still emits the router and passes the existing production gates.
7. Clarify acceptance wording to “no **manual** hard-reload workaround.” Routerless navigation is intentionally a native full-document load; claiming both “no hard reload” and “every navigation is a full document load” is internally contradictory.

# Risks

- **Double initialization:** Listening to both `DOMContentLoaded` and `astro:page-load` without mode selection can double-count the initial analytics page view and duplicate component listeners. Require one trigger per build mode.
- **Verifier drift:** `checkMotionMount` currently rejects any mount shape that does not contain the exact `astro:page-load` registration. The verifier, fixtures, prose, and template must change atomically. `.claude/skills/dev-build-astro/scripts/lib/architecture/motion-check.js#checkMotionMount`
- **Incomplete consumer inventory:** Typed navigation also initializes only on `astro:page-load`; limiting the work to analytics and motion would leave routerless mockup navigation controls uninitialized. `.claude/skills/dev-build-astro/kit/typed-header-template.astro`
- **Mode leakage:** A mutable source edit that flips the layout default to `false` could accidentally ship routerless production. The mockup mode must be build-scoped, with a production-build regression assertion.
- **Regex corruption:** Rewriting HTML/CSS with broad text replacement can damage external URLs, fragments, data URLs, or script text. Use the existing parsers and preserve the closed rewrite inventory.
- **False confidence from upload validation:** Lens validates one document at a time and does not scan CSS or JavaScript text; passing upload validation does not prove cross-document navigation. `integrations/lens/README.md#Publishing Mockups`

# Simpler Alternative

Post-process every internal mockup link with `data-astro-reload` while leaving `<ViewTransitions />` in the artifact. This would force native loads for ordinary anchors and avoid changing lifecycle doctrine because `astro:page-load` still fires on each fresh document.

Do not choose it. It leaves unnecessary router code in review artifacts, depends on complete anchor coverage, does not govern programmatic navigation, and weakens the operator-locked direction that mockup builds omit the router. It is useful only as a short-lived repro control, not the durable contract.

# Checklist

- [ ] Confirm `dev-build-astro` as the mockup-build owner and reject `design-create-mockup` and Lens upload as parallel build owners.
- [ ] Define the explicit mockup mode and its production-default preservation rule.
- [ ] Specify router gating through the existing `enableViewTransitions` surface.
- [ ] Inventory and update layout motion, GTM, GA4 direct, typed navigation, the motion guide, the view-transition guide, verification prose, and `checkMotionMount`.
- [ ] Require mode-selected, exactly-once initialization; add analytics duplicate-page-view coverage.
- [ ] Put inline-style `url()` handling in the static transformer and keep script text out of this leaf.
- [ ] Reuse `parse5` and `postcss`; add fixture coverage for relative, root-absolute, external, protocol-relative, fragment, query, and data URL cases.
- [ ] Add the prefixed multi-page runtime navigation check and production-router regression check.
- [ ] Keep the leaf 01 runtime-navigation gate separately attributable from leaf 02's script-URL gate.
- [ ] Rewrite “no hard reload” acceptance language to distinguish native full-document navigation from a manual reload workaround.

## Rebuttal Addendum

Claude and I agree on the durable ownership boundary: `dev-build-astro` should own mockup-mode Astro output, Lens must remain a validator/mirror rather than a rewriter, inline-style `url()` coverage belongs in this leaf, and production must retain the router. That matches the live skill split and Lens contract. `.claude/skills/dev-build-astro/SKILL.md#Purpose`; `.claude/skills/design-create-mockup/SKILL.md#Purpose`; `integrations/lens/README.md#Publishing Mockups`

Claude's bridge shim is a better DRY answer than my original per-consumer trigger selection, with one constraint: it must be a mockup-only compatibility bridge that dispatches exactly one synthetic `astro:page-load` after all shipped consumers have registered. The current kit has separate router-event listeners in layout motion, typed navigation, GTM, and direct GA4, while both doctrine and the executable motion check require that event; changing each consumer to a second native-load path would multiply the same mode branch and enlarge verifier churn. `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro#INLINE SCRIPT COMPLIANCE`; `.claude/skills/dev-build-astro/kit/typed-header-template.astro`; `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md#SPA Page View Tracking`; `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md#SPA Page View Tracking`; `.claude/skills/dev-build-astro/scripts/lib/architecture/motion-check.js#checkMotionMount`

The synthesis should therefore adopt the bridge, but tighten its contract: production never emits it; mockup mode emits it once; analytics and component initialization are verified exactly once; and the guide states that the synthetic event means “native document DOM ready,” not Astro router swap completion. This resolves the live contradiction where the layout claims router-disabled safety although it only registers router events, without introducing `DOMContentLoaded` branches throughout generated components. `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro#INLINE SCRIPT COMPLIANCE`; `.claude/skills/dev-build-astro/libraries/view-transitions-guide.md#Inline Script Compliance (MANDATORY)`

One part of Claude's mode proposal is too weak: the environment mode cannot merely change the default value of the existing prop. A generated page can explicitly pass `enableViewTransitions={true}`, which would override that default and put the router back into a mockup. The layout must instead derive emission as `!mockupBuild && enableViewTransitions`; mockup mode is an invariant, while the existing prop remains the production page-level override. The live template destructures the prop with a default and emits `<ViewTransitions />` directly from that value, so default-only wiring would not guarantee router absence. `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro#Props`; `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro#View Transitions: Enable SPA-like navigation (when enabled)`

Claude's sitemap-finalizer analogy also needs a boundary clarification. The existing finalizer is explicitly dependency-free and copied unchanged into consumer projects, whereas the proposed structured transformer relies on the framework root's `parse5` and `postcss` dependencies. The plan should make the transformer a framework-side CLI invoked by the advertised mockup-build subroutine, rather than implying that the dependency-bearing transformer is copied into each generated project without declaring how its dependencies arrive. `.claude/skills/dev-build-astro/kit/pattern-sitemap-finalizer.cjs#FINALIZER_CONTRACT_VERSION`; `package.json#dependencies`; `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md#Step 1: Run Production Build`

On verification, Claude's “one gate extended by leaf 02” and my “separately attributable checks” can both hold. Use one mockup verification command and shared file walker, but preserve separate diagnostic modules, fixtures, and failure codes for leaf 01 router/navigation behavior versus leaf 02 script-emitted URLs. The existing gate system already permits one registered command to aggregate multiple checks, and the skill already has a shared cached walker; sharing traversal does not require collapsing acceptance ownership. `.claude/skills/dev-build-astro/verification-gates.json#architecture-compliance`; `.claude/skills/dev-build-astro/scripts/lib/walk-files.js`

Net: accept Claude's bridge and shared-gate shape, retain Codex's mockup-mode override invariant and framework-side transformer execution boundary, and carry all four points into synthesis. No user decision is needed for these forks.

## Addendum Log

- 2026-07-24: Scaffold created at series materialization; independent position and rebuttal remain pending until their pass is run.
- 2026-07-24: Added Codex's independent planning position from the canonical brief and live framework surfaces; rebuttal remains pending.
- 2026-07-24: Added Codex's planning rebuttal to Claude's independent position; accepted the bridge and shared verifier while tightening router override and transformer execution contracts.
