# Declared facts: Slot B disagreement-only rebuttal

Evidence date: 2026-10-29. T3 means inspected primary code/documentation. Proposed failure scenarios below are reasoning from those contracts, not new runtime measurements.

## RB1. Q1: the pre-page caller makes my original map requirement incomplete

C identified a consumer I missed. A required built `.page-map.json` cannot be introduced unchanged into every invocation of the architecture checker. The merged A/B route-resolution option needs this qualification before handoff.

The pre-page checkpoint runs before page assembly and invokes architecture with `--composition-maps-path`. Page bindings are collected during assembly, and the map is written at build end. Name this consumer explicitly in the compatibility work. Schedule checks requiring assembled pages/bindings after those outputs exist. Keep pre-page verification of its available data/components. Do not add an old-guess fallback to make the premature invocation pass.

This is also a lifecycle problem independently of page-map: a page-existence/parity check cannot prove pages that have not been assembled. Choosing a source pathname from the URL does not remove that timing problem.

Evidence, T3: `dev-build-astro/subroutines/phases/pre-page-gate.md`, Gate 2: Pre-Page Assembly, especially “Runs before page assembly” and its composition-primary automated command. `verify-astro-architecture.js:983,997,1011` invokes checks 16–18 when called. `subroutines/phases/page-assembly.md`, CUSTOM step 7 and named-template step 8, records bindings during assembly. `subroutines/finalize/page-assembly-finalize.md`, Steps 11–12, collects bindings and installs the build-end writer.

## RB2. Q1: matching a template by its rendered component set is still inference

I reject C's proposed `[param]` route selection by component set. Two template families may use the same section components, and conditional/atom rendering can change the apparent set. Neither contract guarantees a unique component set per family. A first match could inspect the wrong route while all component checks pass.

Keep membership and route identity as explicit joins. Also qualify the merged description of B's writer-manifest proposal: page assembly already uses family-membership for membership, but that does not prove the architecture/coverage gates already consume the writer manifest's route mapping. Wiring that input is part of my proposed change, not an existing guarantee.

Evidence, T3: `design-create-compositions/kit/contracts.md`, Required Fields (template-level), defines `pages[]` as writer unit IDs. `dev-build-astro/subroutines/phases/page-assembly.md`, Page File Strategy Gate, says membership comes from family-membership, while file selection uses the page's URL. Its Named Template Types section permits conditional sections and atom rendering. `_shared/scripts/family-membership.ts:206` exposes writer unit IDs and routes. Current `verification-gates.json` architecture/coverage arguments do not pass that manifest.

## RB3. Q2: widening actions to every link container is additional scope

Keep the first supported action in footer entries. Sharing `invalidLink` does not itself justify permitting actions in dropdowns, mega-menu categories and header items. That would expand rendering and interaction contracts beyond the reported footer defect.

All consumers of footer links must still handle the new union, including related-page projection and the EmDash seed consumer identified by C. Consumer compatibility is necessary work, distinct from allowing the action in additional containers.

Evidence, T3: `scripts/lib/navigation/index.js:109,154` calls the same link validator from several distinct containers. The existing composition Navigation Spec Schema and `libraries/typed-nav-rendering.md`, Dispatch Table, define separate desktop render shapes. They do not establish an action contract for those shapes. The merged #484 input specifically concerns `footer.columns[].links[]`.

## RB4. Q2: validator/projection/closure fixtures cannot prove reopening

I reject A/C's fixtures-only proof set if the leaf also introduces `data-consent-open` and its handler. Those fixtures can pass with an inert button. Add one real browser regression that dismisses the consent UI, activates the footer button by keyboard, and proves the same UI reopens without changing the stored choice merely by opening it.

Evidence, T3: `verify-nav-closure.js`, `verifyProject`, reads the navigation spec and built route metadata. `lib/navigation/index.js`, `projectRelatedPageRoutes`, produces link data. Neither executes a button handler. `subroutines/analytics/consent-lifecycle.md`, Dispatch Mode Closure, currently declares acceptance/persistence and the CMP bridge, not a tested reopen interaction.

## RB5. Q3: preserve the valid mode/default distinction and static marker policy

Replace the merged “`none` or granted default: unchanged” with “valid `none/granted`: unchanged.” My position did not include treating `none/denied` as an ordinary immediate-load configuration. The existing static lifecycle gate rejects that open lifecycle. This wording correction does not require duplicating its configuration validation in the runtime gate.

I also disagree with making the static gate's missing accept marker blocking merely so both gates have the same verdict. The static check can retain its review-only marker finding. The runtime gate should fail explicitly when its declared interaction target is absent. These checks prove different properties. Align the documentation with those responsibilities rather than copying the runtime requirement into another blocker.

Evidence, T3: `verify-consent-lifecycle.js:293` rejects `none/denied`; its simple-banner branch records `CONSENT_ACCEPT_MARKER_MISSING` as a review finding. The existing self-test `simple_banner-marker-review-pass` preserves that policy. Consent-lifecycle, Dispatch Mode Closure and Verifier detection shape, documents the distinction. My original proving-test recommendation explicitly retained it.

## RB6. Q3: the successful adapter probe does not replace a browser regression

The merged real blepsis probe is useful evidence that the proposed operation sequence works today. I still reject stub-only regression coverage for the new grant behavior. A stub returning success cannot catch an inert accept handler or an incorrect CMP dispatch target. Preserve a real transition fixture alongside operation-order assertions in the stub self-test.

For external CMPs, record bridge coverage precisely. Dispatching the bridge event is not proof that a visitor can operate the vendor's UI.

Evidence, T3: `verify-script-execution.js`, `selfTest`, substitutes the fixture `bin/blepsis` and virtual clock. `test/lead-trigger/e2e/shared-gtm-deferred.spec.ts` already demonstrates a real deferred-GTM accept interaction. `scripts/fixtures/consent-lifecycle/external_cmp-denied-pass/dist/index.html:13` registers a `window` event listener, establishing the bridge target but not a vendor UI path. The merged A probe is a one-time measurement, not an automated regression.

## RB7. Q4: do not replace the bounded fix with a hit-test paint model

I still reject A's `elementsFromPoint` implementation as the initial fix. A hit-test stack does not establish every painted backing layer. Handling pointer-events exclusions, pseudo-elements and mixed text-line backgrounds would add a larger model that still returns unresolved for many images. Use the existing unresolved review path for the unsupported positioned-background case.

Evidence, T3: `measure-text-contrast.ts`, `collectPageEvidence` and `resolveBackground`, already treats pseudo/image/opacity evidence as unresolved. `subroutines/verify/text-contrast-measurement.md`, Unresolved handling, already supports pixel evidence. My scratch experiment recorded in the merged notes proves that the smaller positioned-boundary change removes the reproduced false failures while preserving the existing self-test suite. It does not prove full paint reconstruction.

## RB8. Q4: aria-hidden alone must not remove a visible contrast failure

I reject both A's automatic non-failing treatment and C's skip-and-count treatment when based only on `aria-hidden`. That attribute can hide meaningful visible text from accessibility APIs. Keep the visible text measured. Apply a decorative exemption only after establishing its function, not from the attribute or approved mockup alone.

Evidence, T3: W3C [WAI-ARIA 1.2, aria-hidden](https://www.w3.org/TR/wai-aria-1.2/#aria-hidden), consulted 2026-10-29, explicitly permits the attribute on visibly rendered content to alter accessibility exposure. W3C [Understanding Contrast Minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), consulted the same date, defines the pure-decoration exception by absence of information/function. My recommendation follows from the different meanings of those contracts. The current collector does not exempt aria-hidden text.
