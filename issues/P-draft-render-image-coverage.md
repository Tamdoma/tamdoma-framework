# Seeded Framework Issue

## User Intent Snapshot

A consumer project ran the full blueprint including the `verify/render-coverage` subroutine of `test-verify` after page-assembly. The expectation was that the verifier would catch obvious rendering defects — including the case where photographic content is supposed to appear but does not, because either the asset is missing or the component prop is not wired.

## Observed Symptom

The verifier passed every page even though every page rendered with empty image slots. Components fell through to their dark-rectangle fallback shapes, producing pages that looked "designed" (the fallback shape is intentional and styled) but were visually broken. The verifier passed because it audited HTML structure, JSON-LD, alt text presence, and meta tags — but not whether images referenced by components actually resolved to live assets.

## Expected Behavior

`verify/render-coverage` should fail when a component declares an `image` prop whose value is null or empty, OR when an `<img src="...">` in the rendered HTML cannot be resolved to a real file in the build output. Empty image slots are a rendering defect, not a styling choice, when the design system has reserved a slot for an image.

## Violated Framework Intent

The verifier's stated job is to surface fidelity-sensitive defects after a lossy rendering step (page-assembly). Visual emptiness in slots designed for images is exactly the kind of defect the verifier is supposed to catch — but the current pass set has no rule for it.

## Why This Is Framework-Owned

The verifier is part of the framework. Adding the rule once benefits every consumer. Local consumers patching their own image wiring without the verifier check means the next project will silently regress.

## Broken Systemic Contract

The contract that "verify/render-coverage will catch rendering regressions before they reach the operator review checkpoint" is not honored for the image-slot class of defects. The verifier's existing pass set leaves a blind spot.

## Scope Of The Framework Problem

- Add a verifier rule: for every component invocation that the design system has declared as image-bearing, the rendered HTML must contain a non-empty `<img src="...">` whose `src` resolves to a real file in the build output.
- Add a verifier rule: for every `<img>` in the rendered HTML, the referenced asset must exist in the static-assets directory or be marked as known-external.
- Surface the defect with severity BLOCKER (not WARNING), since empty image slots represent a launch-blocking visual defect.

## Recommended Direction

1. Extend `verify/render-coverage` (or add a new `verify/image-coverage` subroutine) that walks every component invocation and every `<img>` tag.
2. Cross-reference each image reference against the build's static-assets directory.
3. Cross-reference each image-bearing component invocation against the component's slot manifest from `design-bootstrap-image-slots`.
4. Fail the build (or the verifier checkpoint) on any miss.
5. Document the rule and emit a clear remediation hint in the verifier output.

## Acceptance Criteria

- A project where any image-bearing component is invoked without a wired `image` prop produces a verifier failure naming the page and the component.
- A project where an `<img src="..."` points at a file that does not exist in the build output produces a verifier failure.
- The verifier failure carries enough context (page route, component name, expected slot, observed shape) for the operator to remediate without manual debugging.

## Constraints And Exclusions

- This issue does not propose image optimization checks (size, format, dimensions). Those are downstream concerns.
- It does not propose visual regression testing. The check is "does the image exist?", not "is the image the right one?".
- It does not propose a heavier verifier framework — the existing `test-verify` skill is the right home.

## Sanitized Evidence Summary

In one consumer project, every page rendered with at least 3 empty image slots. The verifier passed all 10 pre-launch verification passes. Visual inspection in a browser was the only path to surfacing the defect. The verifier's existing pass set covered route coverage, HTML structure, internal links, alt text, JSON-LD, SEO meta, immutable-component drift, artifact presence, GTM injection, and consent banner — but did not check image-slot resolution. Adding the rule once at the framework level would have caught the defect before any human screenshot review.
