# Declared facts: Slot B final-shape check, round 1

The shape needs the corrections below before handoff. These are source mismatches, unnamed affected consumers and unresolved mechanism details. Earlier preference disagreements are not repeated. Evidence is T3, inspected live source on 2026-10-29. No implementation or new runtime measurement was performed.

## FC1. Q1: “works pre- and post-build” is false for checks requiring page files

Replacing page-map lookup with file routing removes the missing-map problem for selecting a pathname. It does not make page existence, imports, render order or overflow implementation available before page assembly.

`subroutines/phases/pre-page-gate.md`, Gate 2, explicitly runs before assembly and calls `verify-astro-architecture.js` with compositions. That script invokes `checkCompositionParity`, `checkOverflowCompliance` and `checkCustomPageFileStrategy` at lines 983, 997 and 1011. `checkCompositionParity` reports a missing CUSTOM page rather than treating the pre-assembly state as a planned pathname. The pre-page caller remains broken by the proposed missing-record/page policy.

Required correction: state when the three page-dependent checks run and update this caller accordingly. Retain pre-page checks of data/components that actually exist. File routing alone is not the lifecycle fix.

## FC2. Q1: “two candidates is a named finding” does not implement Astro routing

For `/blog/example`, both `src/pages/blog/[slug].astro` and `src/pages/[...rest].astro` can match. Astro orders these valid overlapping routes by specificity. A blanket two-pattern error would reject such a site even though Astro selects a route.

Evidence: installed Astro `node_modules/astro/dist/core/routing/priority.js`, `routeComparator`, prioritizes static segments, mixed/dynamic segments and non-spread segments. `core/routing/match.js`, `matchRoute`, chooses the first ordered match. `dist/prerender/routing.js`, `getSortedPreloadedMatches`, also applies prerender-specific ordering. Its build path obtains actual generated paths through `core/build/generate.js` and the prerenderer.

Required correction: distinguish multiple pattern matches with an Astro-defined winner from genuinely unsupported/ambiguous resolution. Specify how a dynamic pattern's ability to match an address is distinguished from that route actually emitting the member through `getStaticPaths`. A pattern alone does not prove generated membership. If the resolver intentionally supports a narrower routing subset, name that limit rather than calling it Astro's routing behavior.

## FC3. Q1: family-membership interface and gate-input propagation are unfinished

`family-membership.ts check` and `resolveFamilies` return `{families, custom, secondary}` containing unit IDs, not member route records. `loadWriterManifest` is the exported reader that returns `units[].route`. The shape must name that distinction so an implementer does not expect routes from the CLI result. Page assembly's existing resolver use establishes membership, not an existing route-valued CLI contract.

“Explicit gate argument” also needs its actual binding source. `verification-gates.json` currently supplies no writer-manifest argument to either checker. Hook `posttool/skill-completion.ts`, `bindDeclaredKey`, refuses an undeclared, untyped or unbound placeholder with `GATE_INPUT_UNBOUND`. Merely adding a placeholder to the gate JSON will not wire it.

Required correction: name the loader/join and the declared handoff input or output carrying the manifest path, including the relevant route input declarations. Specify that writer-manifest resolution is needed for TEMPLATE members rather than making it an unconditional requirement for CUSTOM-only builds. Direct callers such as `.claude/hooks/tests/reader-consistency.test.ts` and coverage fixture runners must receive the corresponding binding when they exercise templates. These consumers are not named in Taken.

## FC4. Q1: component source resolution needs its permitted states and bound root

`_shared/libraries/component-loader/index.js`, `componentFileFor`, deliberately returns null for map entries whose status is not `matched`. An `inline` entry may have no separate `astroComponent` file. A null result here is not necessarily a missing record. The new resolver's import/parity/overflow behavior for that permitted state is unspecified.

The same function requires the caller's component root. `verify-composition-coverage.js` already supports `--component-root`, defaulting to `<project>/src/components`. `page-assembly.md`, Offer-Scoped Paths, requires offer components under `src/offers/<slug>/components` and forbids importing the shared component tree. Passing the map directory or always using the default root would inspect the wrong source for an offer build.

Required correction: preserve the loader's state contract, define how an inline section participates in parity/overflow, and carry the existing bound component root into the common resolver. Name offer-scoped callers and the existing component-loader tests in `composition-spine.test.ts` as affected consumers. Do not classify every non-file component as a missing-record failure.

## FC5. Q3: there is no existing post-navigation settle wait

`verify-script-execution.js`, `verifyScriptExecution`, proceeds from successful `navigate` directly to the poll deadline and provider polls at line 416. Its 2000 ms sleeps are on failed launch/navigation retry paths. They do not occur after a successful first navigation. Polling sleeps happen only after the first observation.

Required correction: remove “today's settle wait.” If the pre-grant snapshot requires a wait or readiness condition, specify it as new behavior and include it in the stub operation sequence. The recorded manual probe's delay does not establish an existing gate delay.

## FC6. Q3: the external-CMP event payload/target is not a declared common contract

The `external_cmp-denied-pass` fixture listens on `window` and ignores event detail. This proves that a window event can exercise that fixture. It does not define the `CustomEvent` initialization object represented by the ellipsis in Taken.

`verify-consent-lifecycle.js`, `hasCmpBridge`, recognizes an `addEventListener('consent_update', ...)` block containing a consent update. Its matcher does not require the `window` target or any detail schema. The consent-lifecycle Dispatch Mode Closure text says CMP/dataLayer event but does not declare a common DOM-event payload. An accepted listener on `document`, or one that reads a particular `event.detail` shape, is not guaranteed to respond to the proposed dispatch.

Required correction: declare the target and analytics/ad-signal payload expected by the producer bridge, then dispatch that exact contract. Keep the result labelled bridge coverage. “In the shape the bridge reads” currently leaves the implementer to invent or infer a per-site protocol.

## FC7. Q3: existing verifier and EmDash fixtures omit the newly read consent fields

The current `script-execution-gate/gtm-pass/analytics-config.yaml` and `ga4-pass/analytics-config.yaml` contain a container and public-ID sink, with no `privacy.consent`. The verifier's self-test uses them. `dev-build-emdash/test/gates/script-execution-base-url.test.ts` also writes a minimal container-only config.

The unnamed production wrapper `dev-build-emdash/scripts/gate-script-execution.ts`, `main`, invokes this verifier first against dist and then, when appropriate, against a live origin. Its tests exercise the same config-reading path. Adding an unconditional `config.privacy.consent.mode` read will break these fixtures before the intended browser behavior is tested.

Required correction: update affected analytics fixtures to the selected consent contract and retain the verifier's existing no-config/no-container noop paths. Name the EmDash wrapper/base-URL tests in the leaf's validation scope. Do not invent an implicit-granted fallback to preserve incomplete fixtures.

## FC8. Q4: the new semantic unresolved reason needs a review contract

The new aria-hidden mechanism is explicit, so its selection is not disputed again here. Its claimed reuse of the existing review path is incomplete: `text-contrast-measurement.md`, Unresolved handling, currently describes obtaining numeric pixel evidence for a background or repairing image/gradient, opacity and pseudo-element styling. It does not describe reviewing whether visible aria-hidden text is decorative, or how a confirmed meaningful-text contrast failure is recorded after the script unconditionally returns unresolved.

Required correction: define that semantic review outcome and update the subroutine consuming the new reason. Keep unresolved separate from a measured pass. The current subroutine permits unresolved findings to remain unexamined, so do not claim that the existing mechanism guarantees review of every real defect.

Also make the positioned-layer boundary explicit: a positioned box's own opaque background must count as local backing, just like an opaque descendant. Otherwise “at or before the first opaque layer” versus “inside it” can produce opposite results for an opaque header. `resolveBackground` currently stops on the first supported opaque layer, and the retained scratch prototype checked opacity before crossing the positioned boundary. Preserve that behavior in the final wording and fixtures.
