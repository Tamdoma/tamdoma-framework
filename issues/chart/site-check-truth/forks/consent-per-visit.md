# Consent on each captured page (#1082)

## Question

Q1. What makes a capture a first visit?
Research: better-than-training, `site-capture.ts` `captureRoute`, `page-measure.mjs` `openCaseBrowser`, `satellite-site-capture.ts`, read 2026-12-17. One browser's storage is shared by every route and both widths. Three other captures already open one context per case.
- 1a. One `openCaseBrowser` per route and width. Cost: one browser context per capture, no new launch.
- 1b. One per route. Cost: 1440 still inherits the click made at 360.
- 1c. Clear known storage keys. Cost: a list of keys that each banner can outgrow.

Q2. When does the capture click accept?
Research: better-than-training, `routeScrollEvidence` and `EXPR_CONSENT_STATE`, read 2026-12-17. Today it clicks only when an overlay covers an action, so an in-flow bar stays in every tile.
- 2a. Whenever a marked accept control is visible. Cost: pages with an in-flow bar now change during capture.
- 2b. Keep the overlay test and add an in-flow case. Cost: two rules for one action.

## Findings

- slots/merged/map.md P8 to P12 and its rebuttal section. No standing dissent. Final check slots/literal-settings-final-check-1-B.md (seat B, t6q4): F1 opacity and F2 tile wording, both taken.

## Charting proofs

2026-12-17, local, free, framework@09af4f9289. Two pages on one loopback server with `page-measure.mjs` `measurePage`. `/a/` has a fixed bar, `/b/` an in-flow bar, both store the choice in localStorage.

| context | page | width | bar before click | action top before | bar after | action top after |
|---|---|---|---|---|---|---|
| shared browser | /a/ | 360 | yes | 618 | no | 618 |
| shared browser | /a/ | 1440 | no | 618 | no | 618 |
| shared browser | /b/ | 360 and 1440 | no | 618 | no | 618 |
| case browser | /a/ | 360 and 1440 | yes | 618 | no | 618 |
| case browser | /b/ | 360 and 1440 | yes | 858 | no | 618 |

Limits: a written page, not the consumer's site. Both cleanups ran, the browser was removed.

## Taken

A's picks under Full autopilot, 2026-12-17, not operator words: 1a 2a, by signpost 3a.

- Each route and width captures in its own case browser, closed on success and on failure. The light pass is unchanged.
- The capture clicks the first visible `[data-consent-accept]`, where visible means `checkVisibility` with both `checkVisibilityCSS` and `checkOpacity`. A hidden or fully transparent duplicate is passed over. The check after the click uses the same test. No text guessing and no forced hiding.
- `consent` records whether a visible accept control existed before and after the click, so a bar that stays up is not reported as dismissed.
- After a click, first-screen positions are measured again and kept beside the first-visit ones. The first-visit fields keep their meaning.
- `finished-site-review.md` says the first tile is the first visit, and later tiles come after the click when one happened. Whether the bar went away is read from the recorded visibility, not from the tile order.

Rejected: 1b, 1c, 2b for the costs above.
