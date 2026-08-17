# Seeded Issue

## User Intent Snapshot

An operator reported a marketing-critical tag ("GTM not firing, though I can see it in the page source") and asked, before any task is handed back to them, for assurance that the build workflow actually checks that third-party scripts are not blocked — "if this is all done through an AI workflow, the workflow needs to be adjusted to handle this." The intent is that the page-generation skill, not the operator, should be the party that confirms declared third-party scripts (tag manager, pixels, call-tracking, booking embeds) actually execute in a real browser before the work is presented as done.

## Observed Symptom

For the pages under investigation the tag was, in fact, firing: loaded in a real browser, the tag-manager bootstrap ran, its container initialized, the container script request completed, and every downstream tag (call-tracking dynamic-number-insertion, ads conversion, social pixel, analytics) fired. The reported "not firing" was therefore attributable to causes outside the generated page code (a different/undeployed surface, a container-side tag/consent configuration, or a client-side blocker).

The systemic symptom surfaced only because a human went looking with browser tooling. The page-generation skill's own verification suite proves script *presence and shape* in the built HTML — a declared analytics ID appears in `dist`, an inline script is a literal rather than a bundled module, the consent lifecycle has the right HTML shape — but no gate ever loads a built page in a browser and observes that the scripts *run*. The subroutine that installs the tag manager delegates that last check to a person: it instructs "use the browser DevTools Network tab to verify." Presence is gated by the machine; execution is gated by the operator's eyes.

## Expected Behavior

A page-generation workflow that installs third-party scripts should verify the behavior it installs them *for* — that the scripts execute and reach their endpoints — not merely that their text is present and well-formed in the output. The renderer's intent is "this container/pixel/embed runs for a real visitor"; the framework builder that already renders the page and already ships browser automation should be able to assert that intent automatically, and should not be able to hand a page-generation task back as complete while the only proof that the scripts run is a manual human check.

## Violated Intent

The workflow's implicit promise — "when this skill reports a page as built and verified, its declared third-party integrations work" — is only partly kept. The skill guarantees the scripts are *shipped correctly as text*; it does not guarantee they *do anything*. The operator asked to be removed from the role of last-line script-execution checker, and today the contract structurally keeps them in it.

## Why This Is Systemic

This is not about one tag on one site. It is a property of the shared build-and-verify contract:

- The failure mode it guards against is generic to the renderer. The builder can, by omitting the "ship verbatim, run in place" directive on a `<script>`, cause the bundler to relocate that script into a deferred module and silently break any tag manager or pixel that must run in place. The same class of silent break is reachable through a content-security-policy interaction, a consent-gate misconfiguration, or a mis-ordered init — none of which a static HTML scan reliably catches.
- The verification suite is defined once, centrally, and applied to every page the skill builds. Its gates are uniformly static: they read the built output as files. There is no runtime-behavior gate in the set, even though the framework already ships the exact capability one would need (a browser-automation connector and a reusable browser-pack invocation path used elsewhere for live verification).
- The only place the contract acknowledges runtime verification, it offloads it to a human ("verify in DevTools"). That makes operator vigilance a structural dependency of correctness rather than a backstop.

Because the gap lives in the shared verification contract and the analytics subroutines of the builder skill — not in any one generated page — it recurs for every site and every future page the skill produces.

## Broken Systemic Contract

The build-verification contract asserts, in effect: "static conformance of the built output is sufficient evidence that a page's declared behavior is correct." For behaviors that are purely structural (routes exist, IDs present, one H1, sitemap parity) that holds. For behaviors that are *executed at runtime by third parties* — a tag manager booting, a pixel firing, an embed loading — static conformance is necessary but not sufficient, and the contract currently treats it as sufficient. The missing invariant: **a declared runtime integration must be proven to execute in a real browser before the build is reported verified.**

## Scope Of The Problem

- The centrally-defined verification-gate set of the framework's Astro page-builder skill, which today contains only static gates.
- The analytics/third-party-script subroutines of that skill, which document runtime verification as a manual operator step rather than an owned automated gate.
- The reusable browser-automation / browser-pack invocation surface the framework already ships, which is the natural engine for the missing gate but is not wired into the builder's gate set.

Out of scope: any one consumer project's pages. The consumer pages that exposed this already ship the correct "run in place" directive on every tag-manager script; they are evidence, not scope.

## Recommended Direction

Add a blocking **runtime script-execution gate** to the page-builder skill's verification set, analogous to the existing static analytics-ID-presence gate but observing behavior instead of text:

- Load each built page (or a representative, config-declared subset) in a real browser via the framework's existing browser-automation/browser-pack path.
- Assert, for each declared integration, the runtime facts that prove it fired — for a tag manager: the data layer received its start event, the container object initialized for the declared container id, and the container-script network request completed; for other declared embeds/pixels: their loader request completed and their expected global/DOM effect is present.
- Drive the gate from the same analytics/embed configuration the builder already consumes, so it verifies exactly what was declared, and pass trivially (no-op) when a project declares no third-party scripts.
- Fail closed and block handoff on any declared integration that does not execute, with a diagnostic that distinguishes "script absent/misbuilt" from "script present but did not run."
- Retire the manual "verify in DevTools" instruction in the analytics subroutine in favor of the owned gate, keeping DevTools only as an optional debugging aid.

## Acceptance Criteria

- The builder skill's verification-gate set includes a runtime gate that loads built pages in a browser and asserts declared third-party scripts execute; it is blocking and runs before task handoff.
- A page whose tag-manager script is (deliberately, in a fixture) demoted from "run in place" to a bundled/deferred module — so it is still present in output but does not run — fails the new gate, while the existing static gates still pass. This proves the gate catches what static checks miss.
- A page with correctly-firing integrations passes the gate; a project with no declared third-party scripts passes trivially.
- The analytics subroutine no longer names manual DevTools inspection as the verification of record for script execution.
- The gate reuses the framework's existing browser-automation/browser-pack capability rather than introducing a parallel browser stack.

## Constraints And Exclusions

- Do not fix or restructure any individual consumer project's pages as part of this issue; they are evidence only.
- Do not introduce a second, parallel browser-automation mechanism; the framework already ships one and the raw engine path is policy-gated in favor of the connector/browser-pack surface.
- Do not overreach into container-side configuration correctness (e.g., whether a specific tag has the right trigger inside the tag-manager dashboard) or into third-party blockers/consent choices a visitor controls; the gate's remit is "the declared script executes and reaches its endpoint from a clean browser," not "every downstream tag is business-correctly configured."
- Related sibling seed `render-behavior-unverified` covers the deploy-time worker-routing precedence for the review widget; keep this issue scoped to build-time third-party *script execution* in the page-builder skill and do not merge the two contracts.

## Sanitized Evidence Summary

- During investigation of a reported "tag manager not firing" symptom, a live browser probe showed the tag manager and all downstream tags executing correctly, while the page-builder skill's own verification suite — which had no reason to flag anything — contains only static output checks and no runtime-execution check.
- The builder's tag-manager subroutine mandates the "run in place" script directive (so presence/shape is protected) but records runtime verification as a manual human DevTools step, leaving script *execution* ungated by the machine.
- The framework already ships a browser-automation connector and a reusable browser-pack invocation path used elsewhere for live verification, so the capability to close the gap exists and is unused by the builder's gate set.

## Grounding Anchors

- issues/config.yaml
- .claude/skills/dev-build-astro/verification-gates.json
- .claude/skills/dev-build-astro/subroutines/analytics/gtm.md
- .claude/skills/_shared/subroutines/invoke/browser-pack.md
- .claude/skills/_shared/subroutines/connectors/browser-automation.md
- issues/open/render-behavior-unverified.md

## Doc/Code Tensions

- The tag-manager subroutine (`analytics/gtm.md`) documents runtime verification as a manual operator action ("Use DevTools Network tab to verify"), while the skill's gate manifest (`verification-gates.json`) claims to be the authority for verifying built output. The tension: the document assigns the runtime-execution check to a human, and the gate system silently declines to own it — so no automated surface owns "the declared scripts actually run," even though the framework ships the browser capability to do so.
