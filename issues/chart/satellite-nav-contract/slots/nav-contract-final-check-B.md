# Slot B: focused final-shape check

## F1: item 4 breaks freshly generated stub captures

The new verifier requires the new desktop fields, but the proposed measurement leaf does not update the other desktop measurement producer: `STUB_STATE_MEASURE.header` in `.claude/skills/_shared/libraries/satellite-site-capture.ts`. It still emits `{ rows: 1, overflow_px: 0 }`. `captureSite(siteRoot, null)` writes that shape for fresh 1024/1440 header captures. Item 4 would reject those captures with `REVIEW_CAPTURE_RECAPTURE`, and recapturing through the same stub path cannot resolve it.

This breaks existing rendered-review fixtures that generate stub captures and then call the real verifier. Update the desktop stub to a passing instance of the new measured shape in `desktop-nav-measure`, alongside the real producer and verifier. Keep the required-field check.

Evidence: **better-than-training**, inspected 2026-10-29:

- `.claude/skills/_shared/libraries/satellite-site-capture.ts:307–329,432–447`: desktop stub value, width-based shape selection and stub capture emission.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:1854–1873,1923`: stub captures feed reviews with passing entries for every captured tuple, then `verifyRenderedReview` runs against them.

This is a source-confirmed producer/consumer mismatch under the proposed change. The change is not implemented, so no post-change test failure was executed. No other concrete defect found in the shape or split. Held dissents were not reopened.
