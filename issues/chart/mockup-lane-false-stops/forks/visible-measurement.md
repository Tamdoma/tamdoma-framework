# visible-measurement

## Question

Q1: #391 What guarantees a visible document when a probe measures?

### Carries

- Operator values (autopilot switch-on, INTAKE.md): simplicity, function over form, removing over adding, systems thinking, speed and price.

## Findings

See [merged notes](../slots/g1-merged.md#visible-measurement), blind maps in ../slots/map-A.md, map-B.md, map-C.md.

Rebuttals: ../slots/g1-rebuttal-B.md (proof path, no new status, scope attribution), ../slots/g1-rebuttal-C.md (activation sites, stop rule, judgment rule).

## Taken

A's pick under autopilot (2026-10-25), round 2 answer `1a 2a`:

- 1a: a motion-probe-local helper activates the tab and reads `document.visibilityState`, run after each click in `probeControls` (open and modal close) and before the snapshot in `loadState` (reduced-motion and script-disabled loads). Still hidden after activation records `status: 'unknown'`, `status_reason: 'document_hidden'` (and the `loads{}` value `unknown` with a `_reason`), never `not_visible`. `rendered-variant-review.md` judges a `document_hidden` unknown as a harness coverage gap: never P1, never a design repair, never pass evidence. No new status enum, so `motion-probe-judgment.test.ts`'s closed list is unchanged (B). Shared `page-measure.mjs` `evalOnPage` stays untouched (B). Scrolled and initial behaviour is preserved.
- 2a: in `clickSnapExpr`'s after-state poll, stable geometry does not end the poll while the target has a running animation or transition (`getAnimations({subtree: true})`); visible still ends it at once (B F3, C).
- Proof: a local integration test through production `runMotionProbe` and the installed browser adapter, failing before the fix: a toggle revealing its target with a 150-200 ms opacity transition records `visible`; a control that does nothing still records its failure; a forced hidden document records `unknown`/`document_hidden`. Local headless Chrome only, no model run.
- Rejected: new top-level harness status (widens two closed lists and judgment with no function `unknown` lacks); activation in shared `evalOnPage` (cost across unrelated probes); poll to deadline (full wait for every hidden target); fast-forward animations (changes what is proven).
- Attribution correction: B O1 was activation after every state-changing operation with verification, not a single controlled-branch call; 1a matches it.
- Standing dissent: none.

Clarification 2026-10-25 (A, from leaf review ../slots/g1-leaves-B.md and g1-leaves-C.md): the 2a stop check counts only finite animations in running or pending state on the target or an ancestor; the hidden-document logic is proven at the probe's activate-and-verify step with a test-supplied page evaluator; the existing runner proves the visible-tab fixtures and its comparison logic is not extended.
