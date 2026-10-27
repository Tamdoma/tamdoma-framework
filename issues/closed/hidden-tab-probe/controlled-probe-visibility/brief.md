# Brief: controlled-probe-visibility

## What

Make the motion probe (`.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs`) measure controlled items and load states in a visible document: a probe-local step activates the tab and verifies `document.visibilityState` after each click in `probeControls` (open and modal close) and before the snapshot in `loadState` (every item's loads). A document still hidden after activation records `status: 'unknown'` with `status_reason: 'document_hidden'` (and `unknown` with a reason in `loads{}`), never `not_visible`. The after-click poll in `clickSnapExpr` does not stop on stable geometry while a finite animation or transition is running or pending on the target or one of its ancestors. (A,C) `rendered-variant-review.md` judges a `document_hidden` unknown as a harness coverage gap.

## Why

A controlled toggle whose target fades in recorded `not_visible` in headless Chrome because the tab was hidden while the probe clicked and polled, so the rendered review raised a false P1 (framework #391). Only the scrolled branch activated the tab. Separately, an opacity-only reveal never moves, so the poll's stable-geometry stop can end before the fade paints even in a visible tab.

## Done-criteria

1. Through the real motion probe and its installed browser adapter, a fixture toggle that reveals its target with a 150-200 ms opacity transition records `visible`; failing on current main.
2. A fixture control that changes nothing still records `control_no_effect`, and a target that never becomes visible still records `not_visible`.
3. A document hidden at the click and visible after activation is measured and the fade-in target records `visible`. (C)
4. A document still hidden after activation records `unknown` with `status_reason: 'document_hidden'` for the controlled item and an `unknown` load value with its reason, never `not_visible`.
5. The rendered-variant review text judges a `document_hidden` unknown as a coverage gap that is never a P1, never a design repair and never pass evidence.
6. Scrolled and initial items on the existing motion-probe fixture pages keep their current statuses.
