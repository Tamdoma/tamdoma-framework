# Slot B: disagreement-only rebuttal

## R1. The two-pass filter excludes failures the requested contract must catch

Disagree with requiring an initially hidden element to become visible after load before it can fail. A custom observer that leaves hero text hidden until scroll fails the intake's first-viewport requirement, yet passes this filter. The merged notes explicitly acknowledge that failure for the bottom 10%. Fixing the kit does not remove the same failure in carried custom code. An initially inactive carousel slide that automatically activates before the second snapshot can also be flagged incorrectly.

Evidence: operator tier, intake #336 and requested scope, 2026-10-21. Better-than-training tier, merged Q2 and “Pitfalls and removals,” 2026-10-21, explicitly describe the filter and its missed custom-observer case. Practitioner tier, Matt Zeunert, [DebugBear opacity/LCP investigation](https://www.debugbear.com/blog/opacity-animation-poor-lcp), updated 2025-11-10, checked 2026-10-21: an invisible large element can be absent from LCP candidates.

Change: define initial primary/active content independently of whether it eventually reveals. Fail when that content remains hidden too. Use the second pass as diagnostic evidence, not as a condition for failure. Lock how inactive UI is identified before handoff rather than treating eventual visibility as its definition.

## R2. The stub pass does not establish visibility through normal initialization

Disagree with the statement that B's initialization concern is covered by the JS-on start pass. Replacing IntersectionObserver changes application execution. More importantly, reading styles after scripts have run can miss a class-based hidden state that scripts already removed. The local proof demonstrates the supplied IO/CSS fixture, not every hidden start allowed by the current candidate description.

Evidence: better-than-training tier, merged Q2 “Method,” “Driver,” and “A proof,” 2026-10-21: the pass suppresses intersection delivery and samples the altered page. Previously inspected `kit/pattern-motion-observer.js:54` adds the hidden-state attribute during initialization. [Playwright's documented pre-script hook](https://playwright.dev/docs/api/class-browsercontext#browser-context-add-init-script), checked 2026-10-21, guarantees installation timing, not subsequent paint coverage.

Change: blepsis with server injection is acceptable as a delivery mechanism. Retain the stub probe for the behavior it proves, but add validated normal-execution observation if the guarantee includes visibility through initialization. Require a fixture that hides and reveals without IntersectionObserver. If that coverage is declined, narrow the stated guarantee explicitly instead of claiming initialization visibility is covered.

## R3. Freezing currently running animations can miss a completed hidden start

Disagree with treating `document.getAnimations()` followed by time-zero seeking as sufficient initial-keyframe coverage. A short animation with no retained fill can finish and disappear before the probe. The remaining computed style is visible and there is no animation left to rewind. Server-injecting an IO stub does not itself freeze CSS animations early.

Evidence: better-than-training tier, merged Q2 method and proof, 2026-10-21: the described sequence pauses animations after page scripts and demonstrates only the retained fixture animation. The proof supplies no completed-animation case.

Change: lock an early capture mechanism that preserves animation-start evidence, and validate a short opacity-zero animation with no fill plus a delayed animation before choosing this implementation. Do not silently reduce “first animation keyframe” to “animations still present when inspected.”

## R4. Candidate geometry must precede hiding transforms

Disagree with the unqualified candidate rule “every element intersecting the first viewport.” A hero line translated outside its clipped wrapper or viewport can be omitted before opacity is inspected. This is candidate-selection failure even when general clipping detection remains out of scope.

Evidence: better-than-training tier, previously inspected `design-create-mockup/libraries/motion-reference.md:89`, 2026-10-21, teaches a 115% translated headline inside an overflow-hidden wrapper. Merged Q2 selects by current intersection and lists masked hides as uncovered.

Change: preserve the explicit primary hero/LCP candidate independently of current transformed geometry. Define viewport membership using intended layout before reveal transforms, and include a transformed hero fixture. Keeping clipping diagnostics out of scope must not make the primary headline disappear from the candidate set.
