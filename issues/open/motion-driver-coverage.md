# Seeded Framework Issue

## User Intent Snapshot

The operator ran the `local-business-website` blueprint end to end. After the page-assembly phase passed every registered blocking gate, the operator opened the built site for checkpoint review and found large portions of every page invisible. The operator asked for the failure to be diagnosed, fixed locally, and — because the failure escaped all deterministic verification — reported upstream as a framework issue.

## Observed Symptom

On the assembled Astro site, dozens of elements per route (roughly 48 on the homepage alone, with equivalents across all 38 routes) rendered at computed `opacity: 0` permanently. The content existed in the built HTML — text, images, and structure were all present — but the scroll-reveal choreography inherited from the approved mockup never fired, so the elements never became visible. Every blocking development gate passed, including the architecture gate's motion mount check, and the build reached operator checkpoint review before a human noticed.

## Expected Behavior

Any element that ships hidden-by-default via reveal-choreography CSS must have a runtime driver in the shipped JavaScript that reveals it, or the build must HALT at a named gate. The mockup-approved visual (all content visible after scroll-reveal) must survive the design-to-development boundary, and the deterministic gates must be able to detect when it does not.

## Violated Framework Intent

`framework-overview.md` (`## Verification`) states that cross-phase promises must name an existing enforcement layer before a downstream phase relies on them. The design tier makes an implicit cross-phase promise — "every element the mockup hides for reveal choreography will be revealed at runtime" — and no enforcement layer anywhere in the blueprint names or checks that promise. The motion-vocabulary contract (`_shared/libraries/motion-vocabulary/README.md`) establishes `data-animate` as the single framework-owned reveal namespace precisely so exactly one runtime can guarantee reveals; the failure shows a second, uncontracted reveal vocabulary flowing through the pipeline with no owner.

## Broken Systemic Contract

The reveal-visibility guarantee silently narrows at the design→development boundary:

1. **The mockup tier legitimizes a class-based reveal vocabulary.** `design-create-mockup/libraries/animation-strategy.md` teaches the Tier-1 pattern verbatim: `.reveal { opacity: 0 } / .reveal.visible` plus an inline mockup-local IntersectionObserver. `motion-patterns.md` forbids only `data-reveal` *attributes*; nothing forbids `.reveal`-style *classes*, so mockups following the skill's own library ship them.
2. **The mockup tier validates against the wide vocabulary.** The mockup-side reveal/validation selector is contractually required to cover `[data-animate]`, `.reveal`, **and** inline `opacity: 0` styles (`animation-strategy.md` "Reveal selector" row; `kit/pattern-mockup-template.html` failsafe). Mockup validation therefore passes because the mockup carries its own inline driver.
3. **Component extraction carries the classes but strips the driver.** `design-create-components/subroutines/build/component-construction.md` requires class strings preserved verbatim and explicitly requires components to "consume the shared motion observer rather than inlining a component-level observer." The mockup's inline script does not travel; the classes do.
4. **The build tier drives only the narrow vocabulary.** `dev-build-astro/kit/pattern-motion-observer.js` queries exactly `[data-animate]` and toggles `motion-visible`. Nothing ever adds `.visible` to `.reveal` elements.
5. **The gate verifies mount, not coverage.** Check 23 (`dev-build-astro/scripts/lib/architecture/motion-check.js`, blocking) asserts the observer module is imported, initialized on `astro:page-load`, torn down on `astro:before-swap`, motion CSS imported once, reduced-motion media query present — and *forbids* component-tier IntersectionObservers, closing the only channel that could have compensated. No check anywhere asserts that every hide-by-default selector in shipped CSS has a matching driver in shipped JS.

Net effect: the mockup promises visibility over three vocabularies, the build delivers it over one, and the gap between them is both unverified and (via the component-observer prohibition) uncompensatable.

## Why This Is Framework-Owned

The framework can fix every layer of this without any consumer-app internals: the vocabulary contract, the mockup animation-strategy library, the component-construction extraction rules, the shared kit observer, and the architecture gate are all framework surfaces. The defect reproduces in **any** consumer project whose approved mockup uses the skill-library-sanctioned Tier-1 class-toggle pattern — the consumer did nothing off-contract. (The consumer project also applied a local runtime repair; that remediation is app-local and out of scope here.)

## Scope Of The Framework Problem

- Affects the `design-create-mockup` → `design-create-components` → `dev-build-astro` pipeline in any blueprint that assembles Astro pages from approved mockups.
- `dev-create-pitch` consumes the same kit pattern family (`kit/pattern-motion-observer.js`, `verify-pitch-motion-mount.js`) and inherits the same mount-only verification shape; per the motion-vocabulary ownership boundary, both consuming kits must be considered.
- Failure class is broader than `.reveal` specifically: any hide-by-default choreography vocabulary the mockup legitimately carries (custom classes, inline `opacity: 0`) that is not `data-animate` has no build-side driver and no gate.
- Severity is high: the failure mode is silent, site-wide, ships past all blocking gates, and is only caught by human visual review.

## Recommended Direction

Diagnosis-plus-direction only; full planning belongs to `consult-issue` in the framework repo.

1. **Close the vocabulary loophole at the source.** Extend the motion-vocabulary constraint from "do not introduce `data-reveal` attributes" to cover class-based reveal vocabularies: either require the mockup-refine/finalize path to re-express Tier-1 class-toggle choreography as `data-animate` before `final.html` is handed downstream, or update `animation-strategy.md` so the taught Tier-1 pattern *is* `data-animate`-based.
2. **Add a reconciliation obligation at the boundary.** In `design-create-components` extraction or `dev-build-astro` component-build: inventory hide-by-default selectors in carried CSS (e.g., `opacity: 0` outside reduced-motion media), and for each either map it onto the shared observer contract or HALT with a named code.
3. **Extend deterministic verification.** Widen Check 23 (or add a sibling blocking gate) to statically assert every hide-by-default selector in shipped CSS has a matching driver selector in the shipped observer runtime; optionally add a rendered computed-visibility smoke to the render-verification subroutines as defense in depth.

Any one layer closes the escape; the vocabulary fix plus the gate fix together prevent both recurrence and regression.

## Acceptance Criteria

- A consumer mockup carrying skill-library-sanctioned Tier-1 class-toggle reveal choreography either builds to a site where every hidden element gains its visible state at runtime, or the build HALTs at a named blocking gate before checkpoint review.
- A regression fixture reproduces this escape (hide-by-default class in carried CSS, driver absent) and fails the relevant gate.
- The reveal-selector coverage contract (which vocabularies must be driven) is defined in exactly one shared source of truth consumed by mockup validation, the build-tier runtime, and the gate.
- Both consuming kits named by the motion-vocabulary ownership boundary (`dev-build-astro/kit/`, `dev-create-pitch/kit/`) honor the widened contract.
- The cross-phase visibility promise is named in the blueprint's `## Phase Contracts` enforcement classification.

## Constraints And Exclusions

- No consumer-app remediation is in scope; the consumer project's local runtime repair is evidence, not deliverable.
- Do not restrict mockup-side creative choreography choices; the fix governs the handoff contract and verification, not design freedom.
- Tier 2/3 (GSAP / Motion.js) escalation paths may carry analogous risk but can be handled as follow-up; this issue is the Tier-1/class-toggle escape.
- Mockup-side validation is not the defect — it correctly covers all three vocabularies where the mockup's own driver exists; do not weaken it.

## Sanitized Evidence Summary

- During page assembly for a local-business consumer build, components carried the approved mockup's `.reveal` scroll-choreography classes verbatim (per extraction contract) and the global stylesheet carried the matching `opacity: 0` / `.visible` rules verbatim, but the only shipped reveal driver was the kit observer querying `[data-animate]` — so every `.reveal` element stayed permanently invisible on all routes.
- All blocking development gates passed, including the architecture gate's Check 23, which verifies the observer is mounted, torn down on view transitions, and not duplicated at component tier — but never that the shipped CSS's hide-by-default selectors are driven.
- Structural DOM comparison against the mockup during review also passed, because the content was present in the DOM; only computed visibility differed.
- The escape was found by a human at operator checkpoint review, fixed locally by widening the consumer's observer to both vocabularies, and verified visually — confirming the defect is the contract gap, not the consumer's usage.

## Framework Context Anchors

### Skills

- `.claude/skills/_shared/libraries/motion-vocabulary/README.md`
- `.claude/skills/design-create-mockup/libraries/animation-strategy.md`
- `.claude/skills/design-create-mockup/libraries/motion-patterns.md`
- `.claude/skills/design-create-mockup/kit/pattern-mockup-template.html`
- `.claude/skills/design-create-components/subroutines/build/component-construction.md`
- `.claude/skills/dev-build-astro/libraries/motion-mount-guide.md`
- `.claude/skills/dev-build-astro/kit/pattern-motion-observer.js`
- `.claude/skills/dev-build-astro/scripts/lib/architecture/motion-check.js`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md` (`## Verification` — cross-phase promises must name an enforcement layer)
- `.claude/docs/architecture.md` (gate-type taxonomy)

### Workflow

- None consulted beyond activation-marker verification of `.claude/workflow/orchestrator.md`.

### Principles

- None consulted.

### Root Artifacts

- `issues/config.yaml` (output-location verification only).

## Doc/Code Tensions

1. `_shared/libraries/motion-vocabulary/README.md` forbids introducing `data-reveal` **attributes** but is silent on `.reveal` **classes**, while `design-create-mockup/libraries/animation-strategy.md` actively teaches the `.reveal { opacity: 0 } / .reveal.visible` class-toggle pattern as the Tier-1 default — the vocabulary contract's exclusion list has a loophole the same skill's own teaching library walks through.
2. The mockup tier's reveal-selector contract requires coverage of `[data-animate]`, `.reveal`, and inline `opacity: 0` (`animation-strategy.md`; `kit/pattern-mockup-template.html`), but the build tier's shipped runtime (`dev-build-astro/kit/pattern-motion-observer.js`) and its gate (Check 23) cover only `[data-animate]` — the documented visibility guarantee narrows silently across the design→development boundary with no doc acknowledging the narrowing.
3. Check 23 prohibits component-tier IntersectionObservers (correctly, per motion-mount-guide.md), while `component-construction.md` requires class strings preserved verbatim — together these two honored contracts make the escape *mandatory* rather than accidental: the component may not ship the driver its carried classes need.
4. Terminology resolution recorded per the vocabulary surfaces: what the bug statement called "the kit motion observer" is the shared motion observer runtime at `dev-build-astro/kit/pattern-motion-observer.js`; "Check 23" is `checkMotionMount` in the blocking architecture-compliance gate; "the fidelity gate" is not a registered verification gate but a review-time structural DOM comparison, which is why it is described here as review evidence rather than a gate failure.
