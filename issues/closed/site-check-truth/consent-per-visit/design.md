# Design: consent-per-visit

## Binding decisions, verbatim

### Signposts (issues/chart/site-check-truth/forks/signposts.md `## Taken`)

A's picks under Full autopilot, 2026-12-17, not operator words: 1a 2a 3a 4a 5a.

1a by the operator's word "consolidate". 2a by the evidence. 3a and 4a by the operator's words quoted in Q3. 5a by the operator's words quoted in Q5. Rejected: 1b, 2b, 3b, 4b, 5b for the costs above.

Traps avoided: 1a a full process for a half-fixed report; 2a evidence lost while small work lands; 3a one more exception per token; 4a a second path kept in step forever; 5a leftovers at an outside service.

Nothing dropped.

What they mean here: 3a, remove the cause with what the repo has and prefer deleting over adding. 5a, new runs only and free local proofs. 1a, 2a and 4a order or close other work and do not bind this leaf.

### consent-per-visit (issues/chart/site-check-truth/forks/consent-per-visit.md `## Taken`)

A's picks under Full autopilot, 2026-12-17, not operator words: 1a 2a, by signpost 3a.

- Each route and width captures in its own case browser, closed on success and on failure. The light pass is unchanged.
- The capture clicks the first visible `[data-consent-accept]`, where visible means `checkVisibility` with both `checkVisibilityCSS` and `checkOpacity`. A hidden or fully transparent duplicate is passed over. The check after the click uses the same test. No text guessing and no forced hiding.
- `consent` records whether a visible accept control existed before and after the click, so a bar that stays up is not reported as dismissed.
- After a click, first-screen positions are measured again and kept beside the first-visit ones. The first-visit fields keep their meaning.
- `finished-site-review.md` says the first tile is the first visit, and later tiles come after the click when one happened. Whether the bar went away is read from the recorded visibility, not from the tile order.

Rejected: 1b, 1c, 2b for the costs above.

### Standing design

/home/ivan/.akrogon/releases/e4a87d1efc3fc89763cbde21d5485540f4d1f4c8/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: one recorded run of the real capture on a small local build proves criteria 1 to 6. The same throwaway script proves criterion 7: it lists the live browser contexts before and after a good capture and one made to fail, before the shared browser closes. The base has no field for a visible accept button, so its side of criterion 1 is read from the tile and `first_screen.actions`, by the button's label. `.claude/skills/test-verify/kit/fixtures/storefront-capture/` already holds a consent page to start from. No kept browser test is added. A kept test of the probe is added only if it runs without a browser and the keep rule holds.

## Leaf architecture

Owned surfaces:
- `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts`: `captureRoute` (one `openCaseBrowser` per width, closed in `finally`), `EXPR_CONSENT_STATE` (whether a visible accept control exists), `routeScrollEvidence` (the click rule and the second first-screen read), and the comment above it that says a click needs a covering overlay.
- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md`: the Step 1 sentence that describes `consent` and the tiles, the `first-screen` row and its rule.

Literal rule: the accept control is the first `[data-consent-accept]` for which `checkVisibility({ checkVisibilityCSS: true, checkOpacity: true })` is true. The element clicked is that element, not the first selector match.

Reused as is: `openCaseBrowser` and `closeCaseBrowser` in `page-measure.mjs`. `satellite-site-capture.ts` already passes a case browser to the same page operations.

Consumers of the changed state:
- `consent` and `first_screen` are in `REVIEW_EVIDENCE_FIELDS`, so the first run after this change judges every page again. Wanted.
- `first_screen` keeps its meaning, the first visit. Put the second read inside `consent.measurements`.
- `selectRoutes` reads only the light pass, which is unchanged.
- The stub path (`browser === null`) opens no context.

Exclusions:
- `consent-verification.js` and the analytics gate.
- The satellite capture.
- Saving the review, owned by `review-record-save`.
